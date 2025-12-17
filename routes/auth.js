const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const multer = require('multer');
const path = require('path');
const db = require('../database/db');

// Multer Setup for Image Upload
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'public/images/');
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});
const upload = multer({ storage: storage });

// Register Page
router.get('/register', (req, res) => {
    res.render('register', { error: null });
});

// Register Logic
router.post('/register', upload.single('image'), (req, res) => {
    const { name, account_number, pin } = req.body;
    const image_path = req.file ? '/images/' + req.file.filename : null;

    if (!name || !account_number || !pin) {
        return res.render('register', { error: 'All fields are required.' });
    }

    bcrypt.hash(pin, 10, (err, hash) => {
        if (err) return res.send("Error hashing password.");

        const stmt = db.prepare("INSERT INTO users (name, account_number, pin, balance, image_path) VALUES (?, ?, ?, ?, ?)");
        stmt.run(name, account_number, hash, 0, image_path, function(err) {
            if (err) {
                if (err.message.includes("UNIQUE constraint failed")) {
                    return res.render('register', { error: 'Account number already exists.' });
                }
                return res.send("Database error: " + err.message);
            }
            res.redirect('/login');
        });
        stmt.finalize();
    });
});

// Login Page
router.get('/login', (req, res) => {
    res.render('login', { error: null });
});

// Login Logic
router.post('/login', (req, res) => {
    const { account_number, pin } = req.body;

    db.get("SELECT * FROM users WHERE account_number = ?", [account_number], (err, user) => {
        if (err) return res.send("Database error.");
        if (!user) return res.render('login', { error: 'Invalid Account Number or PIN.' });

        bcrypt.compare(pin, user.pin, (err, result) => {
            if (result) {
                req.session.userId = user.id;
                req.session.userName = user.name;
                res.redirect('/atm/dashboard');
            } else {
                res.render('login', { error: 'Invalid Account Number or PIN.' });
            }
        });
    });
});

// Logout
router.get('/logout', (req, res) => {
    req.session.destroy(() => {
        res.redirect('/login');
    });
});

module.exports = router;
