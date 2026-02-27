'use strict';

const { Gateway, Wallets } = require('fabric-network');
const FabricCAServices    = require('fabric-ca-client');
const path  = require('path');
const fs    = require('fs');
const { buildConnectionProfile, orgs, NETWORK_PATH } = require('../config/fabric');

const CHANNEL_NAME   = process.env.CHANNEL_NAME   || 'beerchannel';
const CHAINCODE_NAME = process.env.CHAINCODE_NAME || 'beer';

// In-memory wallet (swap for FileSystemWallet in production)
const wallets = {};

async function getWallet(mspId) {
  if (!wallets[mspId]) {
    wallets[mspId] = await Wallets.newInMemoryWallet();
  }
  return wallets[mspId];
}

/**
 * Enroll an admin identity for an org using crypto material on disk.
 */
async function enrollAdmin(mspId) {
  const org    = orgs[mspId];
  const wallet = await getWallet(mspId);

  const adminId = `admin-${mspId}`;
  const existing = await wallet.get(adminId);
  if (existing) return adminId;

  // Read admin cert and key from crypto material
  const adminCertPath = path.join(
    org.cryptoPath, 'users', `Admin@${org.peer.replace('peer0.', '')}`, 'msp', 'signcerts'
  );
  const adminKeyPath = path.join(
    org.cryptoPath, 'users', `Admin@${org.peer.replace('peer0.', '')}`, 'msp', 'keystore'
  );

  const certFiles = fs.readdirSync(adminCertPath);
  const keyFiles  = fs.readdirSync(adminKeyPath);

  if (!certFiles.length || !keyFiles.length) {
    throw new Error(`Crypto material not found for ${mspId}`);
  }

  const certificate  = fs.readFileSync(path.join(adminCertPath, certFiles[0])).toString();
  const privateKey   = fs.readFileSync(path.join(adminKeyPath,  keyFiles[0])).toString();

  const identity = {
    credentials: { certificate, privateKey },
    mspId,
    type: 'X.509',
  };

  await wallet.put(adminId, identity);
  return adminId;
}

/**
 * Get a connected Fabric gateway for a given org.
 */
async function getGateway(mspId) {
  const profile  = buildConnectionProfile(mspId);
  const wallet   = await getWallet(mspId);
  const identity = await enrollAdmin(mspId);

  const gateway = new Gateway();
  await gateway.connect(profile, {
    wallet,
    identity,
    discovery: { enabled: false },
  });

  return gateway;
}

/**
 * Submit a transaction (invoke) to the chaincode.
 */
async function submitTransaction(mspId, fnName, ...args) {
  const gateway = await getGateway(mspId);
  try {
    const network  = await gateway.getNetwork(CHANNEL_NAME);
    const contract = network.getContract(CHAINCODE_NAME);
    const result   = await contract.submitTransaction(fnName, ...args);
    return result && result.length > 0 ? JSON.parse(result.toString()) : { success: true };
  } finally {
    gateway.disconnect();
  }
}

/**
 * Evaluate a transaction (query) from the chaincode.
 */
async function evaluateTransaction(mspId, fnName, ...args) {
  const gateway = await getGateway(mspId);
  try {
    const network  = await gateway.getNetwork(CHANNEL_NAME);
    const contract = network.getContract(CHAINCODE_NAME);
    const result   = await contract.evaluateTransaction(fnName, ...args);
    return JSON.parse(result.toString());
  } finally {
    gateway.disconnect();
  }
}

module.exports = { submitTransaction, evaluateTransaction, enrollAdmin };
