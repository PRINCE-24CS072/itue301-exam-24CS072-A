const express = require('express');
const Doctor = require('../models/Doctor');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const asyncHandler = require('../utils/asyncHandler');
const doctorCache = require('../cache/doctorCache');
const { DOCTORS_CACHE_KEY } = require('../constants');

const router = express.Router();

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const cachedDoctors = doctorCache.get(DOCTORS_CACHE_KEY);
    if (cachedDoctors) {
      res.set('X-Cache', 'HIT');
      return res.json({ success: true, data: cachedDoctors });
    }
    const doctors = await Doctor.find().select('name specialization consultationFee isAvailable').sort({ name: 1 }).lean();
    doctorCache.set(DOCTORS_CACHE_KEY, doctors);
    res.set('X-Cache', 'MISS');
    return res.json({ success: true, data: doctors });
  }),
);

router.patch(
  '/:id',
  authGuard,
  authorize('doctor'),
  asyncHandler(async (req, res) => {
    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) return res.status(404).json({ success: false, message: 'Doctor not found.' });
    doctor.isAvailable = !doctor.isAvailable;
    await doctor.save();
    doctorCache.del(DOCTORS_CACHE_KEY);
    return res.json({ success: true, data: doctor });
  }),
);

module.exports = router;
