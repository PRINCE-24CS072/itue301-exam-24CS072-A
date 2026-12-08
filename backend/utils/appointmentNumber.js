const crypto = require('crypto');

module.exports = () => `MS${Date.now()}${crypto.randomInt(1000, 10000)}`;
