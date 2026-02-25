const express = require('express');
const path = require('path');
const fs = require('fs');
const session = require('express-session');

// configuration values (could come from env vars)
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';
const SESSION_SECRET = process.env.SESSION_SECRET || 'change-me';

const app = express();
const PORT = process.env.PORT || 3000;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.urlencoded({ extended: false }));
app.use(express.json());
app.use(session({
  secret: SESSION_SECRET,
  resave: false,
  saveUninitialized: false
}));
app.use('/public', express.static(path.join(__dirname, 'public')));

const SAMPLE_FILE = path.join(__dirname, 'data', 'sample_problems.json');
const SUBMISSIONS_FILE = path.join(__dirname, 'data', 'submissions.json');

function readJson(filePath) {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (err) {
    return [];
  }
}

function saveSubmission(sub) {
  let arr = [];
  try {
    arr = JSON.parse(fs.readFileSync(SUBMISSIONS_FILE, 'utf8'));
  } catch (err) {
    arr = [];
  }
  arr.push(sub);
  fs.writeFileSync(SUBMISSIONS_FILE, JSON.stringify(arr, null, 2), 'utf8');
}

function saveProblems(problems) {
  try {
    fs.writeFileSync(SAMPLE_FILE, JSON.stringify(problems, null, 2), 'utf8');
  } catch (err) {
    throw err;
  }
}

app.get('/', (req, res) => {
  const problems = readJson(SAMPLE_FILE);
  res.render('index', { problems });
});

app.get('/submit', (req, res) => {
  // always supply a form object so the template can safely access its properties
  res.render('submit', { form: {} });
});

app.post('/submit', (req, res) => {
  const { title, description, email, nom, prenom } = req.body;
  // all four fields except email are mandatory
  if (!nom || !prenom || !title || !description) {
    return res.status(400).render('submit', { error: 'Veuillez remplir tous les champs requis.', form: req.body });
  }
  const sub = {
    id: Date.now(),
    nom,
    prenom,
    title,
    description,
    email: email || null,
    createdAt: new Date().toISOString()
  };
  try {
    saveSubmission(sub);
  } catch (err) {
    return res.status(500).render('submit', { error: 'Erreur serveur lors de l\'enregistrement.' , form: req.body});
  }
  res.render('thanks', { sub });
});

app.get('/submissions', (req, res) => {
  const subs = readJson(SUBMISSIONS_FILE);
  res.json(subs);
});

// middleware to protect admin routes
function requireAdmin(req, res, next) {
  if (req.session && req.session.isAdmin) {
    return next();
  }
  res.redirect('/admin/login');
}

// login form for admin
app.get('/admin/login', (req, res) => {
  res.render('admin-login', { error: null });
});

app.post('/admin/login', (req, res) => {
  const { password } = req.body;
  if (password === ADMIN_PASSWORD) {
    req.session.isAdmin = true;
    return res.redirect('/admin');
  }
  res.render('admin-login', { error: 'Mot de passe incorrect' });
});

app.get('/admin/logout', (req, res) => {
  req.session.destroy(() => {
    res.redirect('/');
  });
});

// simple admin dashboard showing all submitted problems
app.get('/admin', requireAdmin, (req, res) => {
  const subs = readJson(SUBMISSIONS_FILE);
  res.render('dashboard', { submissions: subs });
});

// Admin CRUD for sample problems (add / edit / delete)
app.get('/admin/problems', requireAdmin, (req, res) => {
  const problems = readJson(SAMPLE_FILE);
  res.render('admin-problems', { problems });
});

app.get('/admin/problems/new', requireAdmin, (req, res) => {
  res.render('admin-problem-form', { problem: {}, action: '/admin/problems/new', isNew: true, error: null });
});

app.post('/admin/problems/new', requireAdmin, (req, res) => {
  const { title, description, solution } = req.body;
  if (!title || !description) {
    return res.status(400).render('admin-problem-form', { problem: req.body, action: '/admin/problems/new', isNew: true, error: 'Veuillez fournir au moins un titre et une description.' });
  }
  const problems = readJson(SAMPLE_FILE);
  const nextId = problems.length ? Math.max(...problems.map(p => p.id)) + 1 : 1;
  problems.push({ id: nextId, title, description, solution: solution || '' });
  try {
    saveProblems(problems);
    res.redirect('/admin/problems');
  } catch (err) {
    res.status(500).render('admin-problem-form', { problem: req.body, action: '/admin/problems/new', isNew: true, error: 'Impossible d\'enregistrer le problème.' });
  }
});

app.get('/admin/problems/:id/edit', requireAdmin, (req, res) => {
  const id = parseInt(req.params.id, 10);
  const problems = readJson(SAMPLE_FILE);
  const problem = problems.find(p => p.id === id);
  if (!problem) return res.redirect('/admin/problems');
  res.render('admin-problem-form', { problem, action: `/admin/problems/${id}/edit`, isNew: false, error: null });
});

app.post('/admin/problems/:id/edit', requireAdmin, (req, res) => {
  const id = parseInt(req.params.id, 10);
  const { title, description, solution } = req.body;
  if (!title || !description) {
    const problem = { id, title, description, solution };
    return res.status(400).render('admin-problem-form', { problem, action: `/admin/problems/${id}/edit`, isNew: false, error: 'Veuillez fournir au moins un titre et une description.' });
  }
  const problems = readJson(SAMPLE_FILE);
  const idx = problems.findIndex(p => p.id === id);
  if (idx === -1) return res.redirect('/admin/problems');
  problems[idx] = { id, title, description, solution: solution || '' };
  try {
    saveProblems(problems);
    res.redirect('/admin/problems');
  } catch (err) {
    res.status(500).render('admin-problem-form', { problem: { id, title, description, solution }, action: `/admin/problems/${id}/edit`, isNew: false, error: 'Impossible d\'enregistrer le problème.' });
  }
});

app.post('/admin/problems/:id/delete', requireAdmin, (req, res) => {
  const id = parseInt(req.params.id, 10);
  let problems = readJson(SAMPLE_FILE);
  problems = problems.filter(p => p.id !== id);
  try {
    saveProblems(problems);
    res.redirect('/admin/problems');
  } catch (err) {
    res.status(500).send('Erreur lors de la suppression.');
  }
});

app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
