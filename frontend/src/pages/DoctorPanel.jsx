import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

function DoctorPanel() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [doctorMessage, setDoctorMessage] = useState('');
  const [doctorError, setDoctorError] = useState('');

  const [appointmentId, setAppointmentId] = useState('');
  const [targetStatus, setTargetStatus] = useState('checked-in');
  const [statusLoading, setStatusLoading] = useState(false);
  const [statusResult, setStatusResult] = useState('');
  const [statusError, setStatusError] = useState('');

  useEffect(() => {
    let ignore = false;

    async function fetchDoctors() {
      setLoadingDoctors(true);
      try {
        const response = await fetch(`${API_BASE}/doctors`);
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.message || 'Unable to load doctors');
        }
        if (!ignore) {
          setDoctors(data.doctors || []);
        }
      } catch (err) {
        if (!ignore) {
          setDoctorError(err.message || 'Unable to load doctors');
        }
      } finally {
        if (!ignore) {
          setLoadingDoctors(false);
        }
      }
    }

    fetchDoctors();
    return () => {
      ignore = true;
    };
  }, []);

  async function handleToggleAvailability(id) {
    setDoctorError('');
    setDoctorMessage('');

    try {
      const response = await fetch(`${API_BASE}/doctors/${id}`, {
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
        setDoctorError(data.message || 'Failed to update doctor availability');
        return;
      }

      setDoctors((prev) =>
        prev.map((doc) => (doc._id === data.doctor._id ? data.doctor : doc))
      );
      setDoctorMessage(
        `${data.doctor.name} is now ${data.doctor.isAvailable ? 'Available' : 'Unavailable'}. Doctor cache invalidated.`
      );
    } catch {
      setDoctorError('Network error while updating availability.');
    }
  }

  async function handleStatusUpdate(e) {
    e.preventDefault();
    if (statusLoading) return;

    const identifier = appointmentId.trim();
    if (!identifier) {
      setStatusError('Please enter an appointment number or MongoDB ID.');
      return;
    }

    setStatusError('');
    setStatusResult('');
    setStatusLoading(true);

    try {
      const response = await fetch(
        `${API_BASE}/appointments/${encodeURIComponent(identifier)}/status`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ status: targetStatus }),
        }
      );

      if (response.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }

      const data = await response.json();
      if (!response.ok) {
        setStatusError(data.message || 'Failed to update appointment status');
        return;
      }

      setStatusResult(
        `Appointment ${data.appointment.appointmentNo} updated to '${data.appointment.status}'.`
      );
    } catch {
      setStatusError('Network error while updating appointment status.');
    } finally {
      setStatusLoading(false);
    }
  }

  return (
    <section className="page-container">
      <div className="panel">
        <div className="panel-header">
          <h1>Doctor Panel</h1>
          <p className="subtitle">
            Clinic workspace for advancing patient appointment stages and toggling doctor availability.
          </p>
        </div>

        <div className="doctor-section">
          <h2>Appointment Status Update</h2>
          <p className="placeholder-note">
            Status-update workflow placeholder: advance appointments strictly along{' '}
            <code>booked → checked-in → in-consultation → completed</code>.
          </p>

          {statusError && (
            <div className="alert alert-error" role="alert">
              {statusError}
            </div>
          )}
          {statusResult && (
            <div className="alert alert-success" role="status">
              {statusResult}
            </div>
          )}

          <form onSubmit={handleStatusUpdate} className="inline-form">
            <div className="form-group">
              <label htmlFor="appointmentId">Appointment Number or MongoDB ID</label>
              <input
                id="appointmentId"
                type="text"
                value={appointmentId}
                onChange={(e) => setAppointmentId(e.target.value)}
                placeholder="e.g. MS1796720735947448 or MongoDB _id"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="targetStatus">Next Status</label>
              <select
                id="targetStatus"
                value={targetStatus}
                onChange={(e) => setTargetStatus(e.target.value)}
              >
                <option value="checked-in">checked-in</option>
                <option value="in-consultation">in-consultation</option>
                <option value="completed">completed</option>
              </select>
            </div>

            <button type="submit" className="btn btn-primary" disabled={statusLoading}>
              {statusLoading ? 'Updating…' : 'Update Status'}
            </button>
          </form>
        </div>

        <div className="doctor-section">
          <h2>Doctor Availability & Cache Control</h2>
          {doctorError && (
            <div className="alert alert-error" role="alert">
              {doctorError}
            </div>
          )}
          {doctorMessage && (
            <div className="alert alert-success" role="status">
              {doctorMessage}
            </div>
          )}

          {loadingDoctors ? (
            <div className="status-banner">Loading clinic doctors…</div>
          ) : (
            <div className="doctor-list">
              {doctors.map((doc) => (
                <div key={doc._id} className="doctor-row">
                  <div>
                    <strong>{doc.name}</strong>
                    <div className="subtitle">
                      {doc.specialization} · ₹{doc.consultationFee}
                    </div>
                  </div>
                  <div className="doctor-row-actions">
                    <span
                      className={`status-badge ${
                        doc.isAvailable ? 'status-green' : 'status-grey'
                      }`}
                    >
                      {doc.isAvailable ? 'Available' : 'Unavailable'}
                    </span>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => handleToggleAvailability(doc._id)}
                    >
                      Toggle Availability
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export default DoctorPanel;
