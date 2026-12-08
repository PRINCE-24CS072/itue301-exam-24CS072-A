const appointmentEvents = require('../events/appointmentEvents');

const timestamp = () => new Date().toISOString();

appointmentEvents.on('appointment-booked', async ({ appointmentNo, doctorName, date, timeSlot }) => {
  try {
    console.log(`[REMINDER] start ${timestamp()} appointment=${appointmentNo}`);
    await new Promise((resolve) => setTimeout(resolve, 2000));
    console.log(
      `[REMINDER] done ${timestamp()} appointment=${appointmentNo} doctor=${doctorName} date=${date} time=${timeSlot}`,
    );
  } catch (error) {
    console.error(`[REMINDER] failed ${timestamp()}`, error);
  }
});
