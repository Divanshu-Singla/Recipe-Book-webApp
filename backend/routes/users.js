const express = require('express');
const fs = require('fs');
const bcrypt = require('bcrypt');
const router = express.Router();
const User = require('../models/User');

const SESSION_FILE = './session.json';
const SALT_ROUNDS = 10;

function loadSession() {
    if (!fs.existsSync(SESSION_FILE)) return null;
    try {
        return JSON.parse(fs.readFileSync(SESSION_FILE, 'utf-8'));
    } catch {
        return null;
    }
}

function saveSession(session) {
    fs.writeFileSync(SESSION_FILE, JSON.stringify(session, null, 2));
}

async function ensureDefaultUsers() {
    const guest = await User.findOne({ role: 'guest' });
    if (!guest) {
        await User.create({ name: 'Guest User', email: 'guest@site.com', password: '', role: 'guest' });
    }

    const admin = await User.findOne({ role: 'admin' });
    if (!admin) {
        const hashed = await bcrypt.hash('admin123', SALT_ROUNDS);
        await User.create({ name: 'Admin', email: 'admin@site.com', password: hashed, role: 'admin' });
    }
}
ensureDefaultUsers();

// SIGNUP
router.post('/signup', async (req, res) => {
    const { name, email, password, role = 'registered' } = req.body;

    if (!name || !email || !password) {
        return res.status(400).json({ message: 'All fields are required' });
    }

    const existing = await User.findOne({ email });
    if (existing) return res.status(400).json({ message: 'Email already exists' });

    const hashed = await bcrypt.hash(password, SALT_ROUNDS);
    const newUser = await User.create({ name, email, password: hashed, role });

    const session = { userId: newUser._id, role: newUser.role };
    saveSession(session);

    res.status(201).json({ message: 'Signup successful', user: { ...newUser._doc, password: undefined } });
});

// LOGIN
router.post('/login', async (req, res) => {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) return res.status(401).json({ message: 'Invalid credentials' });

    if (user.role === 'guest') {
        const session = { userId: user._id, role: user.role };
        saveSession(session);
        return res.json({ message: 'Guest login successful', user });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(401).json({ message: 'Invalid credentials' });

    const session = { userId: user._id, role: user.role };
    saveSession(session);

    res.status(200).json({ message: 'Login successful', user: { ...user._doc, password: undefined } });
});

// Guest login route
router.get('/guest-login', async (req, res) => {
    const guest = await User.findOne({ role: 'guest' });
    if (!guest) return res.status(404).json({ message: 'Guest user not found' });

    const session = { userId: guest._id, role: guest.role };
    saveSession(session);

    res.json({ message: 'Guest login successful', user: guest });
});

// Update password
router.put('/:id', async (req, res) => {
    const { password } = req.body;
    if (!password) return res.status(400).json({ message: 'Password is required' });

    const hashed = await bcrypt.hash(password, SALT_ROUNDS);
    const updated = await User.findByIdAndUpdate(req.params.id, { password: hashed }, { new: true });

    if (!updated) return res.status(404).json({ message: 'User not found' });

    res.json({ message: 'Password updated successfully', user: { ...updated._doc, password: undefined } });
});

// Delete user
router.delete('/:id', async (req, res) => {
    const session = loadSession();

    if (!session || (session.userId !== req.params.id && session.role !== 'admin')) {
        return res.status(403).json({ message: 'Unauthorized' });
    }

    await User.findByIdAndDelete(req.params.id);
    res.json({ message: 'User deleted successfully' });
});

// Get all users (admin only)
router.get('/', async (req, res) => {
    const session = loadSession();

    if (!session || session.role !== 'admin') {
        return res.status(403).json({ message: 'Forbidden' });
    }

    const users = await User.find();
    const safeUsers = users.map(({ password, ...rest }) => rest);
    res.json(safeUsers);
});

// Get session
router.get('/session', (req, res) => {
    const session = loadSession();
    if (!session) return res.status(401).json({ message: 'No active session' });
    res.json(session);
});

module.exports = router;
