const TIME_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
];

const APPOINTMENT_STATUSES = [
  'booked',
  'checked-in',
  'in-consultation',
  'completed',
  'cancelled',
];

const DOCTORS_CACHE_KEY = 'doctors:all';

module.exports = { TIME_SLOTS, APPOINTMENT_STATUSES, DOCTORS_CACHE_KEY };
