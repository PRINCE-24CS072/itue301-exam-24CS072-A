const express = require('express');
const bcrypt = require('bcryptjs');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const User = require('../models/User');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const asyncHandler = require('../utils/asyncHandler');
const doctorCache = require('../cache/doctorCache');
const { DOCTORS_CACHE_KEY } = require('../constants');

const router = express.Router();
const nextStatus = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};
const userFields = 'name email phone role createdAt';

const requireCurrentAdmin = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.user.id).select('role');
  if (!user || user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Administrator access is required.' });
  }
  return next();
});

router.use(authGuard, authorize('admin'), requireCurrentAdmin);

router.get(
  '/overview',
  asyncHandler(async (req, res) => {
    const [users, doctors, appointments, statusCounts] = await Promise.all([
      User.countDocuments(),
      Doctor.countDocuments(),
      Appointment.countDocuments(),
      Appointment.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    ]);
    return res.json({
      success: true,
      data: {
        users,
        doctors,
        appointments,
        appointmentsByStatus: Object.fromEntries(statusCounts.map(({ _id, count }) => [_id, count])),
      },
    });
  }),
);

router.get(
  '/users',
  asyncHandler(async (req, res) => {
    const users = await User.find().select(userFields).sort({ createdAt: -1 }).lean();
    return res.json({ success: true, data: users });
  }),
);

router.post(
  '/users',
  asyncHandler(async (req, res) => {
    const { name, email, password, phone, role } = req.body || {};
    if (typeof password !== 'string' || password.length < 8) {
      return res.status(400).json({ success: false, message: 'Password must be at least 8 characters.' });
    }
    if (!['patient', 'doctor', 'admin'].includes(role)) {
      return res.status(400).json({ success: false, message: 'Choose a valid user role.' });
    }
    const user = await User.create({
      name,
      email,
      phone,
      password: await bcrypt.hash(password, 12),
      role,
    });
    return res.status(201).json({
      success: true,
      data: { _id: user.id, name: user.name, email: user.email, phone: user.phone, role: user.role, createdAt: user.createdAt },
    });
  }),
);

router.patch(
  '/users/:id',
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });

    const body = req.body || {};
    const updates = {};
    for (const field of ['name', 'email', 'phone']) {
      if (Object.hasOwn(body, field)) updates[field] = body[field];
    }
    if (Object.hasOwn(body, 'role')) {
      if (!['patient', 'doctor', 'admin'].includes(body.role)) {
        return res.status(400).json({ success: false, message: 'Choose a valid user role.' });
      }
      if (user.id === req.user.id && body.role !== 'admin') {
        return res.status(400).json({ success: false, message: 'You cannot remove your own administrator role.' });
      }
      if (user.role === 'admin' && body.role !== 'admin' && await User.countDocuments({ role: 'admin' }) <= 1) {
        return res.status(409).json({ success: false, message: 'The last administrator cannot be demoted.' });
      }
      updates.role = body.role;
    }
    if (Object.hasOwn(body, 'password') && body.password !== '') {
      if (typeof body.password !== 'string' || body.password.length < 8) {
        return res.status(400).json({ success: false, message: 'Password must be at least 8 characters.' });
      }
      updates.password = await bcrypt.hash(body.password, 12);
    }
    if (!Object.keys(updates).length) {
      return res.status(400).json({ success: false, message: 'Provide at least one user field to update.' });
    }

    Object.assign(user, updates);
    await user.save();
    return res.json({
      success: true,
      data: { _id: user.id, name: user.name, email: user.email, phone: user.phone, role: user.role, createdAt: user.createdAt },
    });
  }),
);

router.patch(
  '/users/:id/role',
  asyncHandler(async (req, res) => {
    const role = req.body?.role;
    if (!['patient', 'doctor', 'admin'].includes(role)) {
      return res.status(400).json({ success: false, message: 'Choose a valid user role.' });
    }
    if (req.params.id === req.user.id && role !== 'admin') {
      return res.status(400).json({ success: false, message: 'You cannot remove your own administrator role.' });
    }

    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
    if (user.role === 'admin' && role !== 'admin' && await User.countDocuments({ role: 'admin' }) <= 1) {
      return res.status(409).json({ success: false, message: 'The last administrator cannot be demoted.' });
    }

    user.role = role;
    await user.save();
    return res.json({
      success: true,
      data: { _id: user.id, name: user.name, email: user.email, phone: user.phone, role: user.role, createdAt: user.createdAt },
    });
  }),
);

router.delete(
  '/users/:id',
  asyncHandler(async (req, res) => {
    if (req.params.id === req.user.id) {
      return res.status(400).json({ success: false, message: 'You cannot delete your own administrator account.' });
    }
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
    if (user.role === 'admin' && await User.countDocuments({ role: 'admin' }) <= 1) {
      return res.status(409).json({ success: false, message: 'The last administrator cannot be deleted.' });
    }
    if (await Appointment.exists({ patientId: user.id })) {
      return res.status(409).json({ success: false, message: 'Users with appointment history cannot be deleted.' });
    }
    await User.findByIdAndDelete(user.id);
    return res.json({ success: true, message: 'User deleted.' });
  }),
);

router.get(
  '/doctors',
  asyncHandler(async (req, res) => {
    const doctors = await Doctor.find().sort({ name: 1 }).lean();
    return res.json({ success: true, data: doctors });
  }),
);

router.post(
  '/doctors',
  asyncHandler(async (req, res) => {
    const { name, specialization, consultationFee, isAvailable = true } = req.body || {};
    if (typeof isAvailable !== 'boolean') {
      return res.status(400).json({ success: false, message: 'isAvailable must be a Boolean.' });
    }
    const doctor = await Doctor.create({ name, specialization, consultationFee, isAvailable });
    doctorCache.del(DOCTORS_CACHE_KEY);
    return res.status(201).json({ success: true, data: doctor });
  }),
);

router.patch(
  '/doctors/:id',
  asyncHandler(async (req, res) => {
    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) return res.status(404).json({ success: false, message: 'Doctor not found.' });

    const body = req.body || {};
    const updates = {};
    for (const field of ['name', 'specialization']) {
      if (Object.hasOwn(body, field)) {
        if (typeof body[field] !== 'string' || !body[field].trim()) {
          return res.status(400).json({ success: false, message: `${field} must be a non-empty string.` });
        }
        updates[field] = body[field].trim();
      }
    }
    if (Object.hasOwn(body, 'consultationFee')) {
      if (typeof body.consultationFee !== 'number' || !Number.isFinite(body.consultationFee)) {
        return res.status(400).json({ success: false, message: 'consultationFee must be a number.' });
      }
      updates.consultationFee = body.consultationFee;
    }
    if (Object.hasOwn(body, 'isAvailable')) {
      if (typeof body.isAvailable !== 'boolean') {
        return res.status(400).json({ success: false, message: 'isAvailable must be a Boolean.' });
      }
      updates.isAvailable = body.isAvailable;
    }
    if (!Object.keys(updates).length) {
      return res.status(400).json({ success: false, message: 'Provide at least one doctor field to update.' });
    }

    Object.assign(doctor, updates);
    await doctor.save();
    doctorCache.del(DOCTORS_CACHE_KEY);
    return res.json({ success: true, data: doctor });
  }),
);

router.delete(
  '/doctors/:id',
  asyncHandler(async (req, res) => {
    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) return res.status(404).json({ success: false, message: 'Doctor not found.' });
    if (await Appointment.exists({ doctorId: doctor.id })) {
      return res.status(409).json({ success: false, message: 'Doctors with appointment history cannot be deleted.' });
    }
    await Doctor.findByIdAndDelete(doctor.id);
    doctorCache.del(DOCTORS_CACHE_KEY);
    return res.json({ success: true, message: 'Doctor deleted.' });
  }),
);

router.get(
  '/appointments',
  asyncHandler(async (req, res) => {
    const appointments = await Appointment.find()
      .populate('patientId', 'name email phone')
      .populate('doctorId', 'name specialization')
      .sort({ date: -1, createdAt: -1 });
    return res.json({ success: true, data: appointments });
  }),
);

router.patch(
  '/appointments/:id/status',
  asyncHandler(async (req, res) => {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) return res.status(404).json({ success: false, message: 'Appointment not found.' });
    if (!nextStatus[appointment.status] || req.body?.status !== nextStatus[appointment.status]) {
      return res.status(400).json({ success: false, message: 'Appointment status must move forward by one step.' });
    }
    appointment.status = req.body.status;
    await appointment.save();
    await appointment.populate([
      { path: 'patientId', select: 'name email phone' },
      { path: 'doctorId', select: 'name specialization' },
    ]);
    return res.json({ success: true, data: appointment });
  }),
);

router.patch(
  '/appointments/:id/cancel',
  asyncHandler(async (req, res) => {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) return res.status(404).json({ success: false, message: 'Appointment not found.' });
    if (appointment.status !== 'booked') {
      return res.status(400).json({ success: false, message: 'Only booked appointments can be cancelled.' });
    }
    appointment.status = 'cancelled';
    await appointment.save();
    await appointment.populate([
      { path: 'patientId', select: 'name email phone' },
      { path: 'doctorId', select: 'name specialization' },
    ]);
    return res.json({ success: true, data: appointment });
  }),
);

module.exports = router;
