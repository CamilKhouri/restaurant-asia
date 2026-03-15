const express = require('express');
const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3001;

// ===== Data directory =====
const dataDir = process.env.DATA_DIR || path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
}

// ===== Database =====
const db = new Database(path.join(dataDir, 'asia.db'));
db.pragma('journal_mode = WAL');

db.exec(`
    CREATE TABLE IF NOT EXISTS reservations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        first_name TEXT NOT NULL,
        last_name TEXT NOT NULL,
        email TEXT NOT NULL,
        phone TEXT NOT NULL,
        date TEXT NOT NULL,
        time TEXT NOT NULL,
        guests INTEGER NOT NULL,
        notes TEXT,
        status TEXT DEFAULT 'confirmee',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
`);

// ===== Middleware =====
app.use(express.json());
app.use(express.static(path.join(__dirname)));

// ===== API Routes =====

// Create reservation
app.post('/api/reservations', (req, res) => {
    const { firstName, lastName, email, phone, date, time, guests, notes } = req.body;

    if (!firstName || !lastName || !email || !phone || !date || !time || !guests) {
        return res.status(400).json({ error: 'Tous les champs obligatoires doivent être remplis.' });
    }

    const stmt = db.prepare(`
        INSERT INTO reservations (first_name, last_name, email, phone, date, time, guests, notes)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const result = stmt.run(firstName, lastName, email, phone, date, time, guests, notes || '');

    res.status(201).json({
        id: result.lastInsertRowid,
        message: 'Réservation enregistrée avec succès'
    });
});

// Get all reservations (admin)
app.get('/api/reservations', (req, res) => {
    const { status, date } = req.query;

    let query = 'SELECT * FROM reservations';
    const conditions = [];
    const params = [];

    if (status && status !== 'all') {
        conditions.push('status = ?');
        params.push(status);
    }

    if (date) {
        conditions.push('date = ?');
        params.push(date);
    }

    if (conditions.length > 0) {
        query += ' WHERE ' + conditions.join(' AND ');
    }

    query += ' ORDER BY date ASC, time ASC';

    const reservations = db.prepare(query).all(...params);
    res.json(reservations);
});

// Update reservation status
app.patch('/api/reservations/:id/status', (req, res) => {
    const { status } = req.body;
    const validStatuses = ['confirmee', 'arrivee', 'terminee', 'annulee', 'no_show'];

    if (!validStatuses.includes(status)) {
        return res.status(400).json({ error: 'Statut invalide' });
    }

    const result = db.prepare('UPDATE reservations SET status = ? WHERE id = ?').run(status, req.params.id);

    if (result.changes === 0) {
        return res.status(404).json({ error: 'Réservation introuvable' });
    }

    res.json({ message: 'Statut mis à jour', status });
});

// Delete reservation
app.delete('/api/reservations/:id', (req, res) => {
    const result = db.prepare('DELETE FROM reservations WHERE id = ?').run(req.params.id);

    if (result.changes === 0) {
        return res.status(404).json({ error: 'Réservation introuvable' });
    }

    res.json({ message: 'Réservation supprimée' });
});

// Stats
app.get('/api/stats', (req, res) => {
    const today = new Date().toISOString().split('T')[0];

    const todayReservations = db.prepare('SELECT COUNT(*) as count FROM reservations WHERE date = ?').get(today).count;
    const todayGuests = db.prepare('SELECT COALESCE(SUM(guests), 0) as total FROM reservations WHERE date = ? AND status != ?').get(today, 'annulee').total;
    const confirmed = db.prepare("SELECT COUNT(*) as count FROM reservations WHERE status = 'confirmee' AND date >= ?").get(today).count;
    const arrived = db.prepare("SELECT COUNT(*) as count FROM reservations WHERE status = 'arrivee' AND date = ?").get(today).count;
    const upcoming = db.prepare("SELECT COUNT(*) as count FROM reservations WHERE date > ? AND status = 'confirmee'").get(today).count;

    res.json({ todayReservations, todayGuests, confirmed, arrived, upcoming });
});

// Serve admin
app.get('/admin', (req, res) => {
    res.sendFile(path.join(__dirname, 'admin', 'index.html'));
});

// ===== Start =====
app.listen(PORT, () => {
    console.log(`\n  ╔════════════════════════════════════════════╗`);
    console.log(`  ║   ☯  Asia Rognonas - Serveur actif         ║`);
    console.log(`  ╠════════════════════════════════════════════╣`);
    console.log(`  ║                                            ║`);
    console.log(`  ║  Site:       http://localhost:${PORT}          ║`);
    console.log(`  ║  Dashboard:  http://localhost:${PORT}/admin    ║`);
    console.log(`  ║                                            ║`);
    console.log(`  ╚════════════════════════════════════════════╝\n`);
});
