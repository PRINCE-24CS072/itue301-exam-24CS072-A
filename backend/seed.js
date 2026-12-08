require('dotenv').config();
const mongoose = require('mongoose');
const Doctor = require('./models/Doctor');

const doctors = [
  { name: 'Dr. Aanya Mehta', specialization: 'Cardiology', consultationFee: 800, isAvailable: true },
  { name: 'Dr. Kabir Shah', specialization: 'Dermatology', consultationFee: 600, isAvailable: true },
  { name: 'Dr. Riya Desai', specialization: 'Pediatrics', consultationFee: 500, isAvailable: false },
];

async function seed() {
  if (!process.env.MONGO_URI) throw new Error('MONGO_URI must be set.');
  await mongoose.connect(process.env.MONGO_URI);
  for (const doctor of doctors) {
    await Doctor.updateOne({ name: doctor.name }, { $set: doctor }, { upsert: true, runValidators: true });
  }
  console.log('Seeded three MediSlot doctors.');
  await mongoose.disconnect();
}

seed().catch(async (error) => {
  console.error('[SEED ERROR]', error.message);
  await mongoose.disconnect();
  process.exitCode = 1;
});
