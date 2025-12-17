const express = require('express');
const router = express.Router();
const db = require('../database/db');
const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

// Auth Middleware
function isAuthenticated(req, res, next) {
    if (req.session.userId) {
        return next();
    }
    res.redirect('/login');
}

router.use(isAuthenticated);

// Dashboard
router.get('/dashboard', (req, res) => {
    const userId = req.session.userId;
    db.get("SELECT * FROM users WHERE id = ?", [userId], (err, user) => {
        if (err || !user) return res.redirect('/logout');
        
        db.all("SELECT * FROM transactions WHERE user_id = ? ORDER BY id DESC LIMIT 5", [userId], (err, transactions) => {
             res.render('dashboard', { user: user, transactions: transactions, message: null });
        });
    });
});

// Deposit
router.post('/deposit', (req, res) => {
    const amount = parseFloat(req.body.amount);
    const userId = req.session.userId;

    if (amount <= 0) return res.redirect('/atm/dashboard');

    db.run("UPDATE users SET balance = balance + ? WHERE id = ?", [amount, userId], (err) => {
        if (err) return res.send("Error updating balance");
        
        const date = new Date().toLocaleString();
        db.run("INSERT INTO transactions (user_id, type, amount, date) VALUES (?, ?, ?, ?)", 
            [userId, 'Deposit', amount, date], (err) => {
            res.redirect('/atm/dashboard');
        });
    });
});

// Withdraw
router.post('/withdraw', (req, res) => {
    const amount = parseFloat(req.body.amount);
    const userId = req.session.userId;

    db.get("SELECT balance FROM users WHERE id = ?", [userId], (err, row) => {
        if (row.balance < amount) {
             // We need to pass a message, but for simplicity in this structure let's just reload.
             // Ideally we should use flash messages or render with error.
             // Let's re-render dashboard with error.
             return db.all("SELECT * FROM transactions WHERE user_id = ? ORDER BY id DESC LIMIT 5", [userId], (err, transactions) => {
                 db.get("SELECT * FROM users WHERE id = ?", [userId], (err, user) => {
                    res.render('dashboard', { user: user, transactions: transactions, message: "Insufficient Funds" });
                 });
             });
        }

        db.run("UPDATE users SET balance = balance - ? WHERE id = ?", [amount, userId], (err) => {
            const date = new Date().toLocaleString();
            db.run("INSERT INTO transactions (user_id, type, amount, date) VALUES (?, ?, ?, ?)", 
                [userId, 'Withdraw', amount, date], (err) => {
                res.redirect('/atm/dashboard');
            });
        });
    });
});

// Transfer
router.post('/transfer', (req, res) => {
    const amount = parseFloat(req.body.amount);
    const targetAccount = req.body.account_number;
    const userId = req.session.userId;

    if (amount <= 0) return res.redirect('/atm/dashboard');

    db.get("SELECT * FROM users WHERE id = ?", [userId], (err, sender) => {
        if (sender.balance < amount) {
             return db.all("SELECT * FROM transactions WHERE user_id = ? ORDER BY id DESC LIMIT 5", [userId], (err, transactions) => {
                 res.render('dashboard', { user: sender, transactions: transactions, message: "Insufficient Funds" });
             });
        }

        db.get("SELECT * FROM users WHERE account_number = ?", [targetAccount], (err, receiver) => {
            if (!receiver || receiver.id === sender.id) {
                 return db.all("SELECT * FROM transactions WHERE user_id = ? ORDER BY id DESC LIMIT 5", [userId], (err, transactions) => {
                     res.render('dashboard', { user: sender, transactions: transactions, message: "Invalid Account Number" });
                 });
            }

            // Perform Transfer
            db.serialize(() => {
                db.run("UPDATE users SET balance = balance - ? WHERE id = ?", [amount, sender.id]);
                db.run("UPDATE users SET balance = balance + ? WHERE id = ?", [amount, receiver.id]);
                
                const date = new Date().toLocaleString();
                
                // Transaction for Sender
                db.run("INSERT INTO transactions (user_id, type, amount, date, related_account) VALUES (?, ?, ?, ?, ?)", 
                    [sender.id, 'Transfer Sent', amount, date, targetAccount]);
                
                // Transaction for Receiver
                db.run("INSERT INTO transactions (user_id, type, amount, date, related_account) VALUES (?, ?, ?, ?, ?)", 
                    [receiver.id, 'Transfer Received', amount, date, sender.account_number]);
                
                res.redirect('/atm/dashboard');
            });
        });
    });
});

// Generate PDF Statement
router.get('/statement', (req, res) => {
    const userId = req.session.userId;
    
    db.get("SELECT * FROM users WHERE id = ?", [userId], (err, user) => {
        db.all("SELECT * FROM transactions WHERE user_id = ? ORDER BY id DESC", [userId], (err, transactions) => {
            
            const doc = new PDFDocument();
            const filename = `Statement-${user.account_number}-${Date.now()}.pdf`;

            res.setHeader('Content-disposition', 'attachment; filename="' + filename + '"');
            res.setHeader('Content-type', 'application/pdf');

            doc.pipe(res);

            doc.fontSize(20).text('ATM Transaction Statement', { align: 'center' });
            doc.moveDown();
            doc.fontSize(12).text(`Account Name: ${user.name}`);
            doc.text(`Account Number: ${user.account_number}`);
            doc.text(`Current Balance: $${user.balance}`);
            doc.moveDown();
            doc.text('------------------------------------------------------------------');
            
            transactions.forEach(t => {
                doc.text(`${t.date} - ${t.type}: $${t.amount} ${t.related_account ? '(Acc: ' + t.related_account + ')' : ''}`);
            });
            
            doc.end();
        });
    });
});

module.exports = router;
