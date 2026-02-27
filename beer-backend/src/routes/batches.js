'use strict';

const express = require('express');
const router  = express.Router();
const { authMiddleware } = require('../middleware/auth');
const { submitTransaction, evaluateTransaction } = require('../services/fabricService');

// All routes require auth
router.use(authMiddleware);

// GET /api/batches - list all batches
router.get('/', async (req, res) => {
  try {
    const result = await evaluateTransaction(req.user.mspId, 'ListBatches');
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/batches/mine - list batches owned by caller org
router.get('/mine', async (req, res) => {
  try {
    const result = await evaluateTransaction(req.user.mspId, 'ListBatchesByOwner');
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/batches/:id - get single batch
router.get('/:id', async (req, res) => {
  try {
    const result = await evaluateTransaction(req.user.mspId, 'QueryBatch', req.params.id);
    res.json(result);
  } catch (err) {
    res.status(404).json({ error: err.message });
  }
});

// GET /api/batches/:id/history - audit trail
router.get('/:id/history', async (req, res) => {
  try {
    const result = await evaluateTransaction(req.user.mspId, 'GetBatchHistory', req.params.id);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/batches - create batch (manufacturer only)
router.post('/', async (req, res) => {
  try {
    if (req.user.role !== 'manufacturer') {
      return res.status(403).json({ error: 'Only manufacturers can create batches' });
    }
    const { batchId, beerType, quantity, manufacturerId, productionDate, expirationDate, ingredients } = req.body;
    const result = await submitTransaction(
      req.user.mspId,
      'CreateBeerBatch',
      batchId,
      beerType,
      String(quantity),
      manufacturerId,
      productionDate,
      expirationDate,
      JSON.stringify(ingredients || {})
    );
    res.status(201).json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// PUT /api/batches/:id/transfer - transfer batch
router.put('/:id/transfer', async (req, res) => {
  try {
    const { toParticipantId } = req.body;
    if (!toParticipantId) {
      return res.status(400).json({ error: 'toParticipantId is required' });
    }
    const result = await submitTransaction(
      req.user.mspId,
      'TransferBatch',
      req.params.id,
      toParticipantId
    );
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// PUT /api/batches/:id - update batch
router.put('/:id', async (req, res) => {
  try {
    const result = await submitTransaction(
      req.user.mspId,
      'UpdateBatch',
      req.params.id,
      JSON.stringify(req.body)
    );
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// POST /api/batches/:id/sale - record sale (retailer only)
router.post('/:id/sale', async (req, res) => {
  try {
    if (req.user.role !== 'retailer') {
      return res.status(403).json({ error: 'Only retailers can record sales' });
    }
    const { quantitySold, saleInfo } = req.body;
    const result = await submitTransaction(
      req.user.mspId,
      'RecordSale',
      req.params.id,
      String(quantitySold),
      JSON.stringify(saleInfo || {})
    );
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;
