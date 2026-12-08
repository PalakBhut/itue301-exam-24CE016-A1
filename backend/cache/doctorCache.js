const NodeCache = require('node-cache');

const DOCTORS_CACHE_KEY = 'doctors:all';

// Shared cache instance with a 60-second TTL for doctor listings.
const doctorCache = new NodeCache({
  stdTTL: 60,
  checkperiod: 15,
});

module.exports = {
  doctorCache,
  DOCTORS_CACHE_KEY,
};
