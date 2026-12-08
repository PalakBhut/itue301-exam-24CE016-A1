const mongoose = require('mongoose');
const Doctor = require('../models/Doctor');
const { Appointment } = require('../models/Appointment');
const appointmentEvents = require('../events/appointmentEvents');

const NEXT_STATUS = {
  booked: 'checked-in',
  'checked-in': 'in-consultation',
  'in-consultation': 'completed',
};

function generateAppointmentNo() {
  const randomDigits = Math.floor(100 + Math.random() * 900);
  return `MS${Date.now()}${randomDigits}`;
}

/**
 * POST /api/v1/appointments
 * Patient-only booking endpoint enforcing availability, slot uniqueness, and server-side fee calculation.
 */
async function createAppointment(req, res, next) {
  try {
    const { doctorId, dateUtc, timeSlot, visitType } = req.validatedAppointment;

    const doctor = await Doctor.findById(doctorId);
    if (!doctor || !doctor.isAvailable) {
      return res.status(400).json({
        success: false,
        message: 'Doctor does not exist or is currently unavailable',
      });
    }

    const existingBooking = await Appointment.findOne({
      doctorId,
      date: dateUtc,
      timeSlot,
      status: { $ne: 'cancelled' },
    });

    if (existingBooking) {
      return res.status(409).json({
        success: false,
        message: 'This time slot is already booked for the selected doctor',
      });
    }

    // Fee is always derived on the server; client-supplied fee values are ignored.
    const computedFee =
      visitType === 'video'
        ? Math.round(doctor.consultationFee * 0.8)
        : doctor.consultationFee;

    const appointment = await Appointment.create({
      appointmentNo: generateAppointmentNo(),
      patientId: req.user.id,
      doctorId,
      date: dateUtc,
      timeSlot,
      visitType,
      fee: computedFee,
      status: 'booked',
    });

    await appointment.populate('doctorId', 'name specialization');

    // Emit reminder event asynchronously; do not block HTTP 201 response.
    appointmentEvents.emit('appointment-booked', {
      appointmentNo: appointment.appointmentNo,
      doctorName: doctor.name,
      date: appointment.date,
      timeSlot: appointment.timeSlot,
    });

    return res.status(201).json({
      success: true,
      appointment,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/v1/appointments/my
 * Patient-only endpoint returning the logged-in patient's appointments sorted newest first.
 */
async function getMyAppointments(req, res, next) {
  try {
    const appointments = await Appointment.find({ patientId: req.user.id })
      .sort({ date: -1, createdAt: -1 })
      .populate('doctorId', 'name specialization');

    return res.status(200).json({
      success: true,
      appointments,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PATCH /api/v1/appointments/:id/cancel
 * Authenticated owner-only cancellation; permitted only when status is booked.
 */
async function cancelAppointment(req, res, next) {
  try {
    const appointment = await Appointment.findById(req.params.id).populate(
      'doctorId',
      'name specialization'
    );

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found',
      });
    }

    if (appointment.patientId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to cancel this appointment',
      });
    }

    if (appointment.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel an appointment with status '${appointment.status}'`,
      });
    }

    appointment.status = 'cancelled';
    await appointment.save();

    return res.status(200).json({
      success: true,
      appointment,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PATCH /api/v1/appointments/:id/status
 * Doctor-only forward status transition: booked -> checked-in -> in-consultation -> completed.
 */
async function updateAppointmentStatus(req, res, next) {
  try {
    const identifier = String(req.params.id || '').trim();
    const isObjectId =
      /^[a-fA-F0-9]{24}$/.test(identifier) && mongoose.isValidObjectId(identifier);

    const appointment = await (
      isObjectId
        ? Appointment.findById(identifier)
        : Appointment.findOne({ appointmentNo: identifier })
    ).populate('doctorId', 'name specialization');

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found',
      });
    }

    const nextPermitted = NEXT_STATUS[appointment.status];
    if (!nextPermitted) {
      return res.status(400).json({
        success: false,
        message: `Appointment in '${appointment.status}' status cannot transition further`,
      });
    }

    const requestedStatus = req.body?.status;
    if (requestedStatus !== undefined && requestedStatus !== nextPermitted) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition from '${appointment.status}' to '${requestedStatus}'. Next permitted status is '${nextPermitted}'`,
      });
    }

    appointment.status = nextPermitted;
    await appointment.save();

    return res.status(200).json({
      success: true,
      appointment,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  createAppointment,
  getMyAppointments,
  cancelAppointment,
  updateAppointmentStatus,
};
