'use strict';

require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const morgan  = require('morgan');

const authRoutes        = require('./routes/auth');
const batchRoutes       = require('./routes/batches');
const participantRoutes = require('./routes/participants');

const app  = express();
const PORT = process.env.PORT || 4000;

// ── Middleware ─────────────────────────────────────────────────
app.use(cors({ origin: 'http://localhost:3000', credentials: true }));
app.use(express.json());
app.use(morgan('dev'));

// ── Routes ─────────────────────────────────────────────────────
app.use('/api/auth',         authRoutes);
app.use('/api/batches',      batchRoutes);
app.use('/api/participants', participantRoutes);

// ── Health check ───────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ── Error handler ──────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`🍺 Beer Supply Chain API running on http://localhost:${PORT}`);
});

module.exports = app;
