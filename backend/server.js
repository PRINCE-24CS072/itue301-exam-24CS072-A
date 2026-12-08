require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const requestLogger = require('./middleware/requestLogger');
const errorHandler = require('./middleware/errorHandler');
require('./listeners/reminderListener');

const app = express();
const allowedOrigins = [
  ...((process.env.FRONTEND_URL || '').split(',').map((origin) => origin.trim()).filter(Boolean)),
  'http://localhost:5173',
  'http://127.0.0.1:5173',
];

app.use(requestLogger);
app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: '100kb' }));

app.get('/api/v1/health', (req, res) => res.json({ success: true, message: 'MediSlot API is running.' }));
app.use('/api/v1/auth', require('./routes/authRoutes'));
app.use('/api/v1/admin', require('./routes/adminRoutes'));
app.use('/api/v1/doctors', require('./routes/doctorRoutes'));
app.use('/api/v1/appointments', require('./routes/appointmentRoutes'));

app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found.' });
});
app.use(errorHandler);

async function startServer() {
  if (!process.env.MONGO_URI || !process.env.JWT_SECRET) {
    throw new Error('MONGO_URI and JWT_SECRET must be set.');
  }
  await mongoose.connect(process.env.MONGO_URI);
  const port = process.env.PORT || 5000;
  app.listen(port, () => console.log(`MediSlot API listening on port ${port}`));
}

if (require.main === module) {
  startServer().catch((error) => {
    console.error('[STARTUP ERROR]', error.message);
    process.exitCode = 1;
  });
}

module.exports = { app, startServer };
