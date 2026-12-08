const EventEmitter = require('events');

/**
 * Custom EventEmitter for appointment lifecycle events.
 */
class AppointmentEvents extends EventEmitter {}

// Export one shared singleton instance across the backend process.
const appointmentEvents = new AppointmentEvents();

module.exports = appointmentEvents;
