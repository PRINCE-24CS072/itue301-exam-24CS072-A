import { CalendarDays, Clock3, Video, X } from 'lucide-react';

const statusColors = {
  booked: 'blue',
  'checked-in': 'teal',
  'in-consultation': 'orange',
  completed: 'green',
  cancelled: 'gray',
};

function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

export default function AppointmentCard({
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
}) {
  const statusClass = statusColors[status] || 'gray';
  return (
    <article className="appointment-card">
      <div className="appointment-card-top">
        <div>
          <div className="appointment-ref">APPOINTMENT <span>{appointmentNo}</span></div>
          <h3>{doctorName || 'Doctor details unavailable'}</h3>
          <span className="appointment-specialty">Clinic visit</span>
        </div>
        <span className={`status-pill status-${statusClass}`}><i />{status}</span>
      </div>
      <div className="appointment-info">
        <span><CalendarDays size={16} />{formatDate(date)}</span>
        <span><Clock3 size={16} />{timeSlot}</span>
        {visitType === 'video'
          ? <span className="video-tag"><Video size={14} /> VIDEO</span>
          : <span className="visit-type-label">IN PERSON</span>}
      </div>
      <div className="appointment-card-bottom">
        <span className="fee-label">Consultation fee <strong>₹{fee}</strong></span>
        {status === 'booked' && (
          <button className="cancel-button" onClick={() => onCancel?.(appointmentNo)}>
            <X size={15} /> Cancel
          </button>
        )}
      </div>
    </article>
  );
}
