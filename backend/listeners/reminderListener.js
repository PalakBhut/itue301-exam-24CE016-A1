const appointmentEvents = require('../events/appointmentEvents');

let listenerRegistered = false;

/**
 * Registers the asynchronous appointment reminder listener once at server startup.
 */
function registerReminderListener() {
  if (listenerRegistered) {
    return;
  }

  appointmentEvents.on('appointment-booked', async (payload) => {
    try {
      const { appointmentNo, doctorName, date, timeSlot } = payload || {};
      const formattedDate =
        date instanceof Date ? date.toISOString().slice(0, 10) : String(date || '');

      console.log(
        `[REMINDER] start ${new Date().toISOString()} | appointmentNo=${appointmentNo} | doctor=${doctorName} | date=${formattedDate} | timeSlot=${timeSlot}`
      );

      // Simulate asynchronous SMS gateway delay (2 seconds).
      await new Promise((resolve) => setTimeout(resolve, 2000));

      console.log(
        `[REMINDER] done ${new Date().toISOString()} | appointmentNo=${appointmentNo} | SMS reminder sent`
      );
    } catch (err) {
      console.error(`[REMINDER] error ${new Date().toISOString()} | ${err.message}`);
    }
  });

  listenerRegistered = true;
}

module.exports = registerReminderListener;
