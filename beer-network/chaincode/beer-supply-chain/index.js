'use strict';

const { Contract } = require('fabric-contract-api');

// ============================================================
// Asset Prefixes (for key namespacing)
// ============================================================
const BATCH_PREFIX       = 'BATCH';
const PARTICIPANT_PREFIX = 'PARTICIPANT';

// ============================================================
// Valid Roles
// ============================================================
const ROLES = {
  SUPPLIER:     'supplier',
  MANUFACTURER: 'manufacturer',
  DISTRIBUTOR:  'distributor',
  RETAILER:     'retailer',
};

// ============================================================
// MSP → Role mapping
// ============================================================
const MSP_ROLE_MAP = {
  SupplierMSP:     ROLES.SUPPLIER,
  ManufacturerMSP: ROLES.MANUFACTURER,
  DistributorMSP:  ROLES.DISTRIBUTOR,
  RetailerMSP:     ROLES.RETAILER,
};

class BeerSupplyChain extends Contract {

  // ==========================================================
  // Helpers
  // ==========================================================

  /**
   * Return caller's MSP ID from the client identity.
   */
  _getMSP(ctx) {
    return ctx.clientIdentity.getMSPID();
  }

  /**
   * Return caller's role derived from their MSP.
   */
  _getRole(ctx) {
    const msp = this._getMSP(ctx);
    const role = MSP_ROLE_MAP[msp];
    if (!role) throw new Error(`Unknown MSP: ${msp}`);
    return role;
  }

  /**
   * Build a composite key for a batch.
   */
  _batchKey(ctx, batchId) {
    return ctx.stub.createCompositeKey(BATCH_PREFIX, [batchId]);
  }

  /**
   * Build a composite key for a participant.
   */
  _participantKey(ctx, participantId) {
    return ctx.stub.createCompositeKey(PARTICIPANT_PREFIX, [participantId]);
  }

  /**
   * Read and parse JSON from state. Throws if not found.
   */
  async _getState(ctx, key, label) {
    const bytes = await ctx.stub.getState(key);
    if (!bytes || bytes.length === 0) {
      throw new Error(`${label} not found for key: ${key}`);
    }
    return JSON.parse(bytes.toString());
  }

  /**
   * Serialize and write JSON to state.
   */
  async _putState(ctx, key, obj) {
    await ctx.stub.putState(key, Buffer.from(JSON.stringify(obj)));
  }

  /**
   * Validate that a string is non-empty.
   */
  _require(value, name) {
    if (!value || String(value).trim() === '') {
      throw new Error(`Field '${name}' is required and cannot be empty`);
    }
  }

  // ==========================================================
  // Initialization
  // ==========================================================

  async InitLedger(ctx) {
    console.log('BeerSupplyChain chaincode initialized');
    return { success: true, message: 'Ledger initialized' };
  }

  // ==========================================================
  // PARTICIPANT MANAGEMENT
  // ==========================================================

  /**
   * RegisterParticipant
   * Registers a participant on-chain. Any authorized MSP member can call this.
   *
   * @param {string} participantId  - Unique ID
   * @param {string} name           - Display name
   * @param {string} role           - supplier | manufacturer | distributor | retailer
   * @param {string} contactInfo    - Email or phone
   */
  async RegisterParticipant(ctx, participantId, name, role, contactInfo) {
    this._require(participantId, 'participantId');
    this._require(name, 'name');
    this._require(role, 'role');
    this._require(contactInfo, 'contactInfo');

    const validRoles = Object.values(ROLES);
    if (!validRoles.includes(role.toLowerCase())) {
      throw new Error(`Invalid role '${role}'. Must be one of: ${validRoles.join(', ')}`);
    }

    const mspId = this._getMSP(ctx);
    const key   = this._participantKey(ctx, participantId);

    // Check uniqueness
    const existing = await ctx.stub.getState(key);
    if (existing && existing.length > 0) {
      throw new Error(`Participant '${participantId}' already exists`);
    }

    const participant = {
      docType:       'participant',
      participantId,
      name,
      role:          role.toLowerCase(),
      mspId,
      contactInfo,
      registeredAt:  new Date().toISOString(),
    };

    await this._putState(ctx, key, participant);

    ctx.stub.setEvent('ParticipantRegistered', Buffer.from(JSON.stringify({
      participantId,
      name,
      role: participant.role,
      mspId,
    })));

    return participant;
  }

  /**
   * GetParticipant - Query a participant by ID.
   */
  async GetParticipant(ctx, participantId) {
    this._require(participantId, 'participantId');
    const key = this._participantKey(ctx, participantId);
    return this._getState(ctx, key, 'Participant');
  }

  /**
   * ListParticipants - Return all registered participants.
   */
  async ListParticipants(ctx) {
    const iterator = await ctx.stub.getStateByPartialCompositeKey(PARTICIPANT_PREFIX, []);
    const results  = [];

    for await (const result of iterator) {
      results.push(JSON.parse(result.value.toString()));
    }

    return results;
  }

  // ==========================================================
  // BEER BATCH MANAGEMENT
  // ==========================================================

  /**
   * CreateBeerBatch
   * Only the Manufacturer can create a new beer batch.
   *
   * @param {string} batchId         - Unique batch ID
   * @param {string} beerType        - lager | ale | stout | pilsner | etc.
   * @param {number} quantity        - Number of units (bottles/cans)
   * @param {string} manufacturerId  - Registered participant ID of manufacturer
   * @param {string} productionDate  - ISO date string
   * @param {string} expirationDate  - ISO date string
   * @param {string} ingredients     - JSON string: { hops, barley, water, ... }
   */
  async CreateBeerBatch(ctx, batchId, beerType, quantity, manufacturerId, productionDate, expirationDate, ingredients) {
    // Access control: only manufacturer
    const role = this._getRole(ctx);
    if (role !== ROLES.MANUFACTURER) {
      throw new Error(`Access denied: only Manufacturer can create beer batches. Caller role: ${role}`);
    }

    this._require(batchId,        'batchId');
    this._require(beerType,       'beerType');
    this._require(quantity,       'quantity');
    this._require(manufacturerId, 'manufacturerId');
    this._require(productionDate, 'productionDate');
    this._require(expirationDate, 'expirationDate');

    const qty = parseInt(quantity);
    if (isNaN(qty) || qty <= 0) {
      throw new Error(`Quantity must be a positive integer, got: ${quantity}`);
    }

    // Check batch uniqueness
    const key = this._batchKey(ctx, batchId);
    const existing = await ctx.stub.getState(key);
    if (existing && existing.length > 0) {
      throw new Error(`Beer batch '${batchId}' already exists`);
    }

    // Validate manufacturer participant exists
    const mfgKey = this._participantKey(ctx, manufacturerId);
    const mfg    = await ctx.stub.getState(mfgKey);
    if (!mfg || mfg.length === 0) {
      throw new Error(`Manufacturer participant '${manufacturerId}' not found. Register them first.`);
    }

    let parsedIngredients = {};
    if (ingredients) {
      try {
        parsedIngredients = JSON.parse(ingredients);
      } catch (e) {
        throw new Error(`Invalid JSON for ingredients: ${e.message}`);
      }
    }

    const batch = {
      docType:         'beerBatch',
      batchId,
      beerType,
      quantity:        qty,
      manufacturerId,
      mspId:           this._getMSP(ctx),
      productionDate,
      expirationDate,
      ingredients:     parsedIngredients,
      currentLocation: 'MANUFACTURER',
      currentOwnerId:  manufacturerId,
      status:          'PRODUCED',
      createdAt:       new Date().toISOString(),
      updatedAt:       new Date().toISOString(),
    };

    await this._putState(ctx, key, batch);

    ctx.stub.setEvent('BatchCreated', Buffer.from(JSON.stringify({
      batchId,
      beerType,
      quantity: qty,
      manufacturerId,
    })));

    return batch;
  }

  /**
   * TransferBatch
   * Transfer ownership of a batch between participants.
   *
   * Rules:
   *   MANUFACTURER → DISTRIBUTOR  (called by Manufacturer)
   *   DISTRIBUTOR  → RETAILER     (called by Distributor)
   *
   * @param {string} batchId          - Batch to transfer
   * @param {string} toParticipantId  - Recipient participant ID
   */
  async TransferBatch(ctx, batchId, toParticipantId) {
    this._require(batchId,         'batchId');
    this._require(toParticipantId, 'toParticipantId');

    const role = this._getRole(ctx);
    const msp  = this._getMSP(ctx);

    // Only manufacturer and distributor can transfer
    if (role !== ROLES.MANUFACTURER && role !== ROLES.DISTRIBUTOR) {
      throw new Error(`Access denied: only Manufacturer or Distributor can transfer batches. Caller role: ${role}`);
    }

    // Load batch
    const key   = this._batchKey(ctx, batchId);
    const batch = await this._getState(ctx, key, 'Beer batch');

    // Validate caller owns the batch
    if (batch.mspId !== msp) {
      throw new Error(`Access denied: batch '${batchId}' does not belong to your organization (${msp})`);
    }

    // Load recipient participant
    const toKey  = this._participantKey(ctx, toParticipantId);
    const toPart = await this._getState(ctx, toKey, 'Recipient participant');

    // Enforce transfer rules
    if (role === ROLES.MANUFACTURER && toPart.role !== ROLES.DISTRIBUTOR) {
      throw new Error(`Manufacturer can only transfer to a Distributor, not to '${toPart.role}'`);
    }
    if (role === ROLES.DISTRIBUTOR && toPart.role !== ROLES.RETAILER) {
      throw new Error(`Distributor can only transfer to a Retailer, not to '${toPart.role}'`);
    }

    const previousOwner = batch.currentOwnerId;
    const previousMsp   = batch.mspId;

    // Update batch
    batch.currentOwnerId  = toParticipantId;
    batch.mspId           = toPart.mspId;
    batch.currentLocation = toPart.role.toUpperCase();
    batch.status          = 'IN_TRANSIT';
    batch.updatedAt       = new Date().toISOString();

    await this._putState(ctx, key, batch);

    ctx.stub.setEvent('BatchTransferred', Buffer.from(JSON.stringify({
      batchId,
      fromParticipantId: previousOwner,
      fromMsp:           previousMsp,
      toParticipantId,
      toMsp:             toPart.mspId,
      newLocation:       batch.currentLocation,
    })));

    return batch;
  }

  /**
   * UpdateBatch
   * Update batch metadata such as quantity or location.
   * Only the current owner's MSP can update.
   *
   * @param {string} batchId   - Batch ID
   * @param {string} updates   - JSON string of fields to update
   */
  async UpdateBatch(ctx, batchId, updates) {
    this._require(batchId, 'batchId');
    this._require(updates, 'updates');

    const msp   = this._getMSP(ctx);
    const key   = this._batchKey(ctx, batchId);
    const batch = await this._getState(ctx, key, 'Beer batch');

    if (batch.mspId !== msp) {
      throw new Error(`Access denied: batch '${batchId}' does not belong to your organization (${msp})`);
    }

    let parsedUpdates;
    try {
      parsedUpdates = JSON.parse(updates);
    } catch (e) {
      throw new Error(`Invalid JSON for updates: ${e.message}`);
    }

    // Allowed fields to update
    const allowed = ['quantity', 'currentLocation', 'status', 'beerType'];
    for (const field of Object.keys(parsedUpdates)) {
      if (!allowed.includes(field)) {
        throw new Error(`Field '${field}' is not updatable. Allowed fields: ${allowed.join(', ')}`);
      }
    }

    if (parsedUpdates.quantity !== undefined) {
      const qty = parseInt(parsedUpdates.quantity);
      if (isNaN(qty) || qty < 0) {
        throw new Error('Quantity must be a non-negative integer');
      }
      parsedUpdates.quantity = qty;
    }

    Object.assign(batch, parsedUpdates);
    batch.updatedAt = new Date().toISOString();

    await this._putState(ctx, key, batch);

    ctx.stub.setEvent('BatchUpdated', Buffer.from(JSON.stringify({
      batchId,
      updatedFields: Object.keys(parsedUpdates),
      updatedBy:     msp,
    })));

    return batch;
  }

  /**
   * RecordSale
   * Retailer records a sale event reducing quantity.
   *
   * @param {string} batchId       - Batch being sold
   * @param {number} quantitySold  - Units sold
   * @param {string} saleInfo      - JSON string with sale details (optional)
   */
  async RecordSale(ctx, batchId, quantitySold, saleInfo) {
    this._require(batchId,      'batchId');
    this._require(quantitySold, 'quantitySold');

    const role = this._getRole(ctx);
    const msp  = this._getMSP(ctx);

    if (role !== ROLES.RETAILER) {
      throw new Error(`Access denied: only Retailer can record sales. Caller role: ${role}`);
    }

    const qty = parseInt(quantitySold);
    if (isNaN(qty) || qty <= 0) {
      throw new Error('Quantity sold must be a positive integer');
    }

    const key   = this._batchKey(ctx, batchId);
    const batch = await this._getState(ctx, key, 'Beer batch');

    if (batch.mspId !== msp) {
      throw new Error(`Access denied: batch '${batchId}' does not belong to your organization (${msp})`);
    }

    if (batch.quantity < qty) {
      throw new Error(`Insufficient stock: available ${batch.quantity}, requested ${qty}`);
    }

    let parsedSaleInfo = {};
    if (saleInfo) {
      try {
        parsedSaleInfo = JSON.parse(saleInfo);
      } catch (e) {
        throw new Error(`Invalid JSON for saleInfo: ${e.message}`);
      }
    }

    batch.quantity  -= qty;
    batch.status     = batch.quantity === 0 ? 'SOLD_OUT' : 'PARTIALLY_SOLD';
    batch.updatedAt  = new Date().toISOString();

    if (!batch.salesHistory) batch.salesHistory = [];
    batch.salesHistory.push({
      quantitySold: qty,
      soldAt:       new Date().toISOString(),
      retailerId:   batch.currentOwnerId,
      ...parsedSaleInfo,
    });

    await this._putState(ctx, key, batch);

    ctx.stub.setEvent('BatchSaleRecorded', Buffer.from(JSON.stringify({
      batchId,
      quantitySold: qty,
      remainingQuantity: batch.quantity,
      retailerMsp: msp,
    })));

    return batch;
  }

  // ==========================================================
  // QUERY FUNCTIONS
  // ==========================================================

  /**
   * QueryBatch - Get a single batch by ID. Any participant can query.
   */
  async QueryBatch(ctx, batchId) {
    this._require(batchId, 'batchId');
    const key = this._batchKey(ctx, batchId);
    return this._getState(ctx, key, 'Beer batch');
  }

  /**
   * ListBatches - Return all batches. Optionally filter by owner MSP.
   */
  async ListBatches(ctx) {
    const iterator = await ctx.stub.getStateByPartialCompositeKey(BATCH_PREFIX, []);
    const results  = [];

    for await (const result of iterator) {
      results.push(JSON.parse(result.value.toString()));
    }

    return results;
  }

  /**
   * ListBatchesByOwner - Return batches belonging to the calling org.
   */
  async ListBatchesByOwner(ctx) {
    const msp      = this._getMSP(ctx);
    const iterator = await ctx.stub.getStateByPartialCompositeKey(BATCH_PREFIX, []);
    const results  = [];

    for await (const result of iterator) {
      const batch = JSON.parse(result.value.toString());
      if (batch.mspId === msp) {
        results.push(batch);
      }
    }

    return results;
  }

  /**
   * GetBatchHistory - Full audit trail for a batch (all state changes).
   */
  async GetBatchHistory(ctx, batchId) {
    this._require(batchId, 'batchId');

    const key      = this._batchKey(ctx, batchId);
    const iterator = await ctx.stub.getHistoryForKey(key);
    const history  = [];

    for await (const result of iterator) {
      const record = {
        txId:      result.txId,
        timestamp: result.timestamp,
        isDelete:  result.isDelete,
        value:     result.isDelete ? null : JSON.parse(result.value.toString()),
      };
      history.push(record);
    }

    if (history.length === 0) {
      throw new Error(`No history found for batch '${batchId}'`);
    }

    return history;
  }

  /**
   * QueryBatchesByStatus - Rich query (requires CouchDB).
   * Returns all batches with the given status.
   */
  async QueryBatchesByStatus(ctx, status) {
    this._require(status, 'status');

    const queryString = JSON.stringify({
      selector: {
        docType: 'beerBatch',
        status:  status.toUpperCase(),
      },
    });

    const iterator = await ctx.stub.getQueryResult(queryString);
    const results  = [];

    for await (const result of iterator) {
      results.push(JSON.parse(result.value.toString()));
    }

    return results;
  }

  /**
   * QueryBatchesByManufacturer - Rich query (requires CouchDB).
   */
  async QueryBatchesByManufacturer(ctx, manufacturerId) {
    this._require(manufacturerId, 'manufacturerId');

    const queryString = JSON.stringify({
      selector: {
        docType:       'beerBatch',
        manufacturerId,
      },
    });

    const iterator = await ctx.stub.getQueryResult(queryString);
    const results  = [];

    for await (const result of iterator) {
      results.push(JSON.parse(result.value.toString()));
    }

    return results;
  }
}

module.exports = BeerSupplyChain;
