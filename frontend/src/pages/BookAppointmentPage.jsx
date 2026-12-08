import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

const ALLOWED_TIME_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
];

function getTodayDateString() {
  return new Date().toISOString().slice(0, 10);
}

function BookAppointmentPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [doctorsLoading, setDoctorsLoading] = useState(true);
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState(getTodayDateString());
  const [timeSlot, setTimeSlot] = useState('09:00');
  const [visitType, setVisitType] = useState('in-person');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [bookedAppointmentNo, setBookedAppointmentNo] = useState('');

  useEffect(() => {
    let ignore = false;

    async function fetchDoctors() {
      setDoctorsLoading(true);
      try {
        const response = await fetch(`${API_BASE}/doctors`);
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.message || 'Failed to load doctors');
        }
        if (!ignore) {
          const list = data.doctors || [];
          setDoctors(list);
          const firstAvailable = list.find((d) => d.isAvailable);
          if (firstAvailable) {
            setDoctorId(firstAvailable._id);
          }
        }
      } catch (err) {
        if (!ignore) {
          setError(err.message || 'Unable to load available doctors');
        }
      } finally {
        if (!ignore) {
          setDoctorsLoading(false);
        }
      }
    }

    fetchDoctors();
    return () => {
      ignore = true;
    };
  }, []);

  // Derive payable fee during render rather than storing it separately in state.
  const selectedDoctor = doctors.find((doc) => doc._id === doctorId);
  const payableFee = selectedDoctor
    ? visitType === 'video'
      ? Math.round(selectedDoctor.consultationFee * 0.8)
      : selectedDoctor.consultationFee
    : 0;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setBookedAppointmentNo('');
    setSubmitting(true);

    try {
      const response = await fetch(`${API_BASE}/appointments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          doctorId,
          date,
          timeSlot,
          visitType,
        }),
      });

      if (response.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }

      const data = await response.json();
      if (!response.ok) {
        setError(data.message || 'Failed to book appointment');
        return;
      }

      setBookedAppointmentNo(data.appointment?.appointmentNo || '');
    } catch {
      setError('Network error while booking your appointment.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="page-container">
      <div className="panel">
        <div className="panel-header">
          <h1>Book Clinic Appointment</h1>
          <p className="subtitle">
            Select an available doctor, date, time slot, and visit mode. Video visits include a 20% fee discount.
          </p>
        </div>

        {doctorsLoading && <div className="status-banner">Loading doctors…</div>}

        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}

        {bookedAppointmentNo && (
          <div className="alert alert-success" role="status">
            Appointment confirmed! Your appointment number is{' '}
            <strong>{bookedAppointmentNo}</strong>.{' '}
            <Link to="/my-appointments" className="inline-link">
              View My Appointments
            </Link>
          </div>
        )}

        <form onSubmit={handleSubmit} className="form-grid">
          <div className="form-group">
            <label htmlFor="doctor">Doctor</label>
            <select
              id="doctor"
              value={doctorId}
              onChange={(e) => setDoctorId(e.target.value)}
              disabled={doctorsLoading}
              required
            >
              <option value="">-- Select a Doctor --</option>
              {doctors.map((doc) => (
                <option key={doc._id} value={doc._id} disabled={!doc.isAvailable}>
                  {doc.name} — {doc.specialization} (₹{doc.consultationFee})
                  {!doc.isAvailable ? ' [Unavailable]' : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="date">Appointment Date</label>
            <input
              id="date"
              type="date"
              value={date}
              min={getTodayDateString()}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="timeSlot">Time Slot</label>
            <select
              id="timeSlot"
              value={timeSlot}
              onChange={(e) => setTimeSlot(e.target.value)}
              required
            >
              {ALLOWED_TIME_SLOTS.map((slot) => (
                <option key={slot} value={slot}>
                  {slot}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="visitType">Visit Type</label>
            <select
              id="visitType"
              value={visitType}
              onChange={(e) => setVisitType(e.target.value)}
              required
            >
              <option value="in-person">In-Person Consultation</option>
              <option value="video">Video Consultation (20% Off)</option>
            </select>
          </div>

          <div className="fee-summary">
            <span>Payable Consultation Fee</span>
            <strong>{selectedDoctor ? `₹${payableFee}` : '—'}</strong>
          </div>

          <div className="form-actions">
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting || doctorsLoading || !doctorId}
            >
              {submitting ? 'Booking Appointment…' : 'Confirm Appointment'}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}

export default BookAppointmentPage;
