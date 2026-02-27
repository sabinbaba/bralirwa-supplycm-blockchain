'use strict';

const path = require('path');

const NETWORK_PATH = process.env.FABRIC_NETWORK_PATH
  ? path.resolve(__dirname, '..', '..', process.env.FABRIC_NETWORK_PATH)
  : path.resolve(__dirname, '..', '..', '..', 'beer-network');

const orgs = {
  SupplierMSP: {
    mspId:    'SupplierMSP',
    role:     'supplier',
    peer:     'peer0.supplier.example.com',
    peerUrl:  'grpc://localhost:7051',
    caUrl:    'http://localhost:8054',
    caName:   'ca-supplier',
    adminUser:'admin',
    adminPass:'supplierpw',
    cryptoPath: path.join(NETWORK_PATH, 'organizations', 'peerOrganizations', 'supplier.example.com'),
  },
  ManufacturerMSP: {
    mspId:    'ManufacturerMSP',
    role:     'manufacturer',
    peer:     'peer0.manufacturer.example.com',
    peerUrl:  'grpc://localhost:8051',
    caUrl:    'http://localhost:9054',
    caName:   'ca-manufacturer',
    adminUser:'admin',
    adminPass:'manufacturerpw',
    cryptoPath: path.join(NETWORK_PATH, 'organizations', 'peerOrganizations', 'manufacturer.example.com'),
  },
  DistributorMSP: {
    mspId:    'DistributorMSP',
    role:     'distributor',
    peer:     'peer0.distributor.example.com',
    peerUrl:  'grpc://localhost:9051',
    caUrl:    'http://localhost:10054',
    caName:   'ca-distributor',
    adminUser:'admin',
    adminPass:'distributorpw',
    cryptoPath: path.join(NETWORK_PATH, 'organizations', 'peerOrganizations', 'distributor.example.com'),
  },
  RetailerMSP: {
    mspId:    'RetailerMSP',
    role:     'retailer',
    peer:     'peer0.retailer.example.com',
    peerUrl:  'grpc://localhost:10051',
    caUrl:    'http://localhost:11054',
    caName:   'ca-retailer',
    adminUser:'admin',
    adminPass:'retailerpw',
    cryptoPath: path.join(NETWORK_PATH, 'organizations', 'peerOrganizations', 'retailer.example.com'),
  },
};

// Build connection profile dynamically
function buildConnectionProfile(mspId) {
  const org = orgs[mspId];
  if (!org) throw new Error(`Unknown MSP: ${mspId}`);

  return {
    name: 'beer-supply-chain',
    version: '1.0.0',
    client: {
      organization: mspId,
      connection: { timeout: { peer: { endorser: '300' } } },
    },
    organizations: {
      [mspId]: {
        mspid: mspId,
        peers: [org.peer],
        certificateAuthorities: [org.caName],
      },
    },
    peers: {
      [org.peer]: {
        url: org.peerUrl,
        grpcOptions: { 'ssl-target-name-override': org.peer },
      },
    },
    certificateAuthorities: {
      [org.caName]: {
        url: org.caUrl,
        caName: org.caName,
        httpOptions: { verify: false },
      },
    },
  };
}

module.exports = { orgs, buildConnectionProfile, NETWORK_PATH };
