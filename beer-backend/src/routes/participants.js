'use strict';

const express = require('express');
const router  = express.Router();
const { authMiddleware } = require('../middleware/auth');
const { submitTransaction, evaluateTransaction } = require('../services/fabricService');

router.use(authMiddleware);

// GET /api/participants
router.get('/', async (req, res) => {
  try {
    const result = await evaluateTransaction(req.user.mspId, 'ListParticipants');
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/participants/:id
router.get('/:id', async (req, res) => {
  try {
    const result = await evaluateTransaction(req.user.mspId, 'GetParticipant', req.params.id);
    res.json(result);
  } catch (err) {
    res.status(404).json({ error: err.message });
  }
});

// POST /api/participants
router.post('/', async (req, res) => {
  try {
    const { participantId, name, role, contactInfo } = req.body;
    const result = await submitTransaction(
      req.user.mspId,
      'RegisterParticipant',
      participantId,
      name,
      role,
      contactInfo
    );
    res.status(201).json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;
