const express = require('express');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateAppointment = require('../middleware/validateAppointment');
const asyncHandler = require('../utils/asyncHandler');
const createAppointmentNumber = require('../utils/appointmentNumber');
const appointmentEvents = require('../events/appointmentEvents');

const router = express.Router();

router.post(
  '/',
  authGuard,
  authorize('patient'),
  validateAppointment,
  asyncHandler(async (req, res) => {
    const doctor = await Doctor.findById(req.body.doctorId);
    if (!doctor || !doctor.isAvailable) {
      return res.status(400).json({ success: false, message: 'This doctor is unavailable. Please choose another doctor.' });
    }

    const date = new Date(req.body.date);
    date.setUTCHours(0, 0, 0, 0);
    const existing = await Appointment.findOne({
      doctorId: doctor.id,
      date,
      timeSlot: req.body.timeSlot,
      status: { $ne: 'cancelled' },
    });
    if (existing) {
      return res.status(409).json({ success: false, message: 'This doctor and time slot are already booked.' });
    }

    const fee = req.body.visitType === 'video'
      ? Math.round(doctor.consultationFee * 0.8)
      : doctor.consultationFee;
    const appointment = await Appointment.create({
      appointmentNo: createAppointmentNumber(),
      patientId: req.user.id,
      doctorId: doctor.id,
      date,
      timeSlot: req.body.timeSlot,
      visitType: req.body.visitType,
      fee,
    });
    const responseAppointment = await Appointment.findById(appointment.id).populate('doctorId', 'name specialization');

    setImmediate(() => {
      appointmentEvents.emit('appointment-booked', {
        appointmentNo: appointment.appointmentNo,
        doctorName: doctor.name,
        date: date.toISOString().slice(0, 10),
        timeSlot: appointment.timeSlot,
      });
    });

    return res.status(201).json({ success: true, data: responseAppointment });
  }),
);

router.get(
  '/my',
  authGuard,
  authorize('patient'),
  asyncHandler(async (req, res) => {
    const appointments = await Appointment.find({ patientId: req.user.id })
      .populate('doctorId', 'name specialization')
      .sort({ date: -1, createdAt: -1 });
    return res.json({ success: true, data: appointments });
  }),
);

router.patch(
  '/:id/cancel',
  authGuard,
  asyncHandler(async (req, res) => {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) return res.status(404).json({ success: false, message: 'Appointment not found.' });
    if (appointment.patientId.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'You can only cancel your own appointments.' });
    }
    if (appointment.status !== 'booked') {
      return res.status(400).json({ success: false, message: 'Only booked appointments can be cancelled.' });
    }
    appointment.status = 'cancelled';
    await appointment.save();
    await appointment.populate('doctorId', 'name specialization');
    return res.json({ success: true, data: appointment });
  }),
);

router.patch(
  '/:id/status',
  authGuard,
  authorize('doctor'),
  asyncHandler(async (req, res) => {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) return res.status(404).json({ success: false, message: 'Appointment not found.' });
    const nextStatus = {
      booked: 'checked-in',
      'checked-in': 'in-consultation',
      'in-consultation': 'completed',
    }[appointment.status];
    if (!nextStatus || req.body.status !== nextStatus) {
      return res.status(400).json({ success: false, message: 'Appointment status must move forward by one step.' });
    }
    appointment.status = nextStatus;
    await appointment.save();
    await appointment.populate('doctorId', 'name specialization');
    return res.json({ success: true, data: appointment });
  }),
);

module.exports = router;
