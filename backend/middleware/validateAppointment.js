const mongoose = require('mongoose');
const { ALLOWED_TIME_SLOTS, ALLOWED_VISIT_TYPES } = require('../models/Appointment');

/**
 * Parses a date input into midnight UTC and verifies it is a valid calendar date.
 */
function parseUtcDate(rawDate) {
  if (typeof rawDate !== 'string' || !rawDate.trim()) {
    return null;
  }

  const trimmed = rawDate.trim();
  const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);

  if (dateOnlyMatch) {
    const year = Number(dateOnlyMatch[1]);
    const month = Number(dateOnlyMatch[2]);
    const day = Number(dateOnlyMatch[3]);
    const utcDate = new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));

    if (
      utcDate.getUTCFullYear() !== year ||
      utcDate.getUTCMonth() !== month - 1 ||
      utcDate.getUTCDate() !== day
    ) {
      return null;
    }
    return utcDate;
  }

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }
  return new Date(
    Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate(), 0, 0, 0, 0)
  );
}

/**
 * Validates appointment payload before any database query is executed.
 */
function validateAppointment(req, res, next) {
  const { doctorId, date, timeSlot, visitType } = req.body || {};

  if (
    !doctorId ||
    typeof doctorId !== 'string' ||
    !/^[a-fA-F0-9]{24}$/.test(doctorId) ||
    !mongoose.Types.ObjectId.isValid(doctorId)
  ) {
    return res.status(400).json({
      success: false,
      message: 'Valid doctorId is required',
    });
  }

  const appointmentDateUtc = parseUtcDate(date);
  if (!appointmentDateUtc) {
    return res.status(400).json({
      success: false,
      message: 'Valid appointment date (YYYY-MM-DD) is required',
    });
  }

  const now = new Date();
  const todayUtc = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0, 0)
  );
  if (appointmentDateUtc < todayUtc) {
    return res.status(400).json({
      success: false,
      message: 'Appointment date cannot be in the past',
    });
  }

  if (!timeSlot || !ALLOWED_TIME_SLOTS.includes(timeSlot)) {
    return res.status(400).json({
      success: false,
      message: `timeSlot must be one of: ${ALLOWED_TIME_SLOTS.join(', ')}`,
    });
  }

  const resolvedVisitType = visitType === undefined ? 'in-person' : visitType;
  if (!ALLOWED_VISIT_TYPES.includes(resolvedVisitType)) {
    return res.status(400).json({
      success: false,
      message: 'visitType must be either in-person or video',
    });
  }

  req.validatedAppointment = {
    doctorId,
    dateUtc: appointmentDateUtc,
    timeSlot,
    visitType: resolvedVisitType,
  };

  return next();
}

module.exports = validateAppointment;
