'use strict';

const jwt = require('jsonwebtoken');

// Hardcoded org users (replace with DB in production)
const USERS = {
  'supplier@beer.com':     { password: 'supplier123',     mspId: 'SupplierMSP',     name: 'Kigali Hops Ltd',       role: 'supplier',     participantId: 'SUP001' },
  'manufacturer@beer.com': { password: 'manufacturer123', mspId: 'ManufacturerMSP', name: 'Bralirwa Brewery',      role: 'manufacturer', participantId: 'MFG001' },
  'distributor@beer.com':  { password: 'distributor123',  mspId: 'DistributorMSP',  name: 'Rwanda Distributors',   role: 'distributor',  participantId: 'DIST001' },
  'retailer@beer.com':     { password: 'retailer123',     mspId: 'RetailerMSP',     name: 'Kigali Supermarket',    role: 'retailer',     participantId: 'RET001' },
};

function login(email, password) {
  const user = USERS[email];
  if (!user || user.password !== password) {
    throw new Error('Invalid email or password');
  }
  const token = jwt.sign(
    { email, mspId: user.mspId, role: user.role, name: user.name, participantId: user.participantId },
    process.env.JWT_SECRET || 'beer-secret',
    { expiresIn: '8h' }
  );
  return { token, user: { email, mspId: user.mspId, role: user.role, name: user.name, participantId: user.participantId } };
}

function authMiddleware(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token provided' });
  }
  try {
    const token = header.split(' ')[1];
    req.user = jwt.verify(token, process.env.JWT_SECRET || 'beer-secret');
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

module.exports = { login, authMiddleware, USERS };
