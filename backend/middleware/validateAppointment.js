const mongoose = require('mongoose');
const { TIME_SLOTS } = require('../constants');

module.exports = function validateAppointment(req, res, next) {
  const { doctorId, date, timeSlot, visitType } = req.body;
  const parsedDate = new Date(date);
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  if (!mongoose.isValidObjectId(doctorId)) {
    return res.status(400).json({ success: false, message: 'A valid doctorId is required.' });
  }
  if (!date || Number.isNaN(parsedDate.getTime()) || parsedDate < today) {
    return res.status(400).json({ success: false, message: 'A valid appointment date that is not in the past is required.' });
  }
  if (!TIME_SLOTS.includes(timeSlot)) {
    return res.status(400).json({ success: false, message: 'Choose a valid appointment time slot.' });
  }
  if (!['in-person', 'video'].includes(visitType)) {
    return res.status(400).json({ success: false, message: 'Visit type must be in-person or video.' });
  }
  return next();
};
