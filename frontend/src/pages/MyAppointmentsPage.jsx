import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AppointmentCard from '../components/AppointmentCard';
import { useAuth } from '../context/AuthContext';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

const STATUS_OPTIONS = [
  'All',
  'booked',
  'checked-in',
  'in-consultation',
  'completed',
  'cancelled',
];

const VISIT_OPTIONS = ['All', 'in-person', 'video'];

function MyAppointmentsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');

  const [statusFilter, setStatusFilter] = useState('All');
  const [visitFilter, setVisitFilter] = useState('All');

  useEffect(() => {
    let ignore = false;

    async function loadAppointments() {
      setLoading(true);
      setError('');

      try {
        const response = await fetch(`${API_BASE}/appointments/my`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (response.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }

        if (!response.ok) {
          throw new Error('Request failed');
        }

        const data = await response.json();
        if (!ignore) {
          setAppointments(data.appointments || []);
        }
      } catch {
        if (!ignore) {
          setError('Unable to load your appointments. Please try again.');
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    loadAppointments();
    return () => {
      ignore = true;
    };
  }, [token, logout, navigate]);

  async function handleCancel(appointmentNo) {
    setActionError('');
    const target = appointments.find((item) => item.appointmentNo === appointmentNo);
    if (!target) return;

    try {
      const response = await fetch(`${API_BASE}/appointments/${target._id}/cancel`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }

      const data = await response.json();
      if (!response.ok) {
        setActionError(data.message || 'Unable to cancel appointment.');
        return;
      }

      const updated = data.appointment;
      setAppointments((prev) =>
        prev.map((item) => (item._id === updated._id ? updated : item))
      );
    } catch {
      setActionError('Network error while cancelling appointment.');
    }
  }

  const filteredAppointments = appointments.filter((item) => {
    const matchesStatus = statusFilter === 'All' || item.status === statusFilter;
    const matchesVisit = visitFilter === 'All' || item.visitType === visitFilter;
    return matchesStatus && matchesVisit;
  });

  return (
    <section className="page-container">
      <div className="page-header-row">
        <div>
          <h1>My Appointments</h1>
          <p className="subtitle">View and filter your clinic consultations or cancel booked slots.</p>
        </div>
        <Link to="/book" className="btn btn-primary">
          + Book New Appointment
        </Link>
      </div>

      <div className="filters-bar">
        <div className="form-group">
          <label htmlFor="statusFilter">Status</label>
          <select
            id="statusFilter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="visitFilter">Visit Type</label>
          <select
            id="visitFilter"
            value={visitFilter}
            onChange={(e) => setVisitFilter(e.target.value)}
          >
            {VISIT_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading && <div className="status-banner">Loading your appointments…</div>}

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {actionError && (
        <div className="alert alert-error" role="alert">
          {actionError}
        </div>
      )}

      {!loading && !error && filteredAppointments.length === 0 && (
        <div className="empty-state">
          <p>No appointments match your current filter selection.</p>
        </div>
      )}

      {!loading && !error && filteredAppointments.length > 0 && (
        <div className="appointments-grid">
          {filteredAppointments.map((appt) => (
            <AppointmentCard
              key={appt._id || appt.appointmentNo}
              appointmentNo={appt.appointmentNo}
              doctorName={appt.doctorId?.name || 'Assigned Doctor'}
              date={appt.date}
              timeSlot={appt.timeSlot}
              visitType={appt.visitType}
              status={appt.status}
              fee={appt.fee}
              onCancel={handleCancel}
            />
          ))}
        </div>
      )}
    </section>
  );
}

export default MyAppointmentsPage;
