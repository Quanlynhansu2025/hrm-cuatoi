const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { User, Employee } = require('./models');

const router = express.Router();

const getJwtSecret = () => process.env.JWT_SECRET || 'dev_secret';

// auth: register (admin) and login
router.post('/auth/register', async (req, res) => {
  const { email, password, role } = req.body;
  if (!email || !password) return res.status(400).json({ message: 'email and password required' });
  try {
    const hash = await bcrypt.hash(password, 10);
    const user = await User.create({ email, password_hash: hash, role: role || 'employee' });
    res.status(201).json({ id: user.id, email: user.email, role: user.role });
  } catch (err) {
    res.status(400).json({ message: 'error creating user', error: err.message });
  }
});

router.post('/auth/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ message: 'email and password required' });
  const user = await User.findOne({ where: { email }});
  if (!user) return res.status(401).json({ message: 'invalid credentials' });
  const ok = await bcrypt.compare(password, user.password_hash);
  if (!ok) return res.status(401).json({ message: 'invalid credentials' });
  const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, getJwtSecret(), { expiresIn: '8h' });
  res.json({ token });
});

// middleware
function authMiddleware(roles = []) {
  return (req, res, next) => {
    const auth = req.headers.authorization;
    if (!auth) return res.status(401).json({ message: 'no token' });
    const token = auth.split(' ')[1];
    try {
      const payload = require('jsonwebtoken').verify(token, getJwtSecret());
      req.user = payload;
      if (roles.length && !roles.includes(payload.role)) return res.status(403).json({ message: 'forbidden' });
      next();
    } catch (err) {
      return res.status(401).json({ message: 'invalid token' });
    }
  };
}

// Employees CRUD
router.get('/employees', authMiddleware(['admin','hr','manager']), async (req, res) => {
  const emps = await Employee.findAll();
  res.json(emps);
});

router.post('/employees', authMiddleware(['admin','hr']), async (req, res) => {
  const data = req.body;
  try {
    const emp = await Employee.create(data);
    res.status(201).json(emp);
  } catch (err) {
    res.status(400).json({ message: 'error creating employee', error: err.message });
  }
});

router.get('/employees/:id', authMiddleware(['admin','hr','manager']), async (req, res) => {
  const emp = await Employee.findByPk(req.params.id);
  if (!emp) return res.status(404).json({ message: 'not found' });
  res.json(emp);
});

router.put('/employees/:id', authMiddleware(['admin','hr']), async (req, res) => {
  const emp = await Employee.findByPk(req.params.id);
  if (!emp) return res.status(404).json({ message: 'not found' });
  await emp.update(req.body);
  res.json(emp);
});

router.delete('/employees/:id', authMiddleware(['admin','hr']), async (req, res) => {
  const emp = await Employee.findByPk(req.params.id);
  if (!emp) return res.status(404).json({ message: 'not found' });
  await emp.destroy();
  res.json({ message: 'deleted' });
});

module.exports = router;
