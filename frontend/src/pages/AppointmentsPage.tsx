import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Brain } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { api } from '../lib/api';

const STATUS_COLORS: Record<string, string> = {
  SCHEDULED: 'bg-blue-100 text-blue-700',
  CONFIRMED: 'bg-indigo-100 text-indigo-700',
  CHECKED_IN: 'bg-emerald-100 text-emerald-700',
  IN_PROGRESS: 'bg-amber-100 text-amber-700',
  COMPLETED: 'bg-slate-100 text-slate-700',
  CANCELLED: 'bg-red-100 text-red-700',
};

export default function AppointmentsPage() {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState<Record<string, unknown>[]>([]);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    api.getAppointments({ date }).then(setAppointments).finally(() => setLoading(false));
  };

  useEffect(load, [date]);

  const handleCheckIn = async (id: string) => {
    await api.checkInAppointment(id);
    load();
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold">Appointments</h1>
          <p className="text-slate-500">Manage clinic appointments and queue</p>
        </div>
        {(user!.role === 'RECEPTIONIST' || user!.role === 'ADMIN') && (
          <Link to="/book" className="btn-primary flex items-center gap-2">
            <Plus className="w-4 h-4" /> Book Appointment
          </Link>
        )}
      </div>

      <div className="mb-6">
        <label className="label">Date</label>
        <input type="date" className="input max-w-xs" value={date} onChange={(e) => setDate(e.target.value)} />
      </div>

      <div className="card overflow-hidden">
        <table className="w-full">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="text-left px-6 py-3 text-xs font-medium text-slate-500 uppercase">Time</th>
              <th className="text-left px-6 py-3 text-xs font-medium text-slate-500 uppercase">Patient</th>
              <th className="text-left px-6 py-3 text-xs font-medium text-slate-500 uppercase">Type</th>
              <th className="text-left px-6 py-3 text-xs font-medium text-slate-500 uppercase">Doctor</th>
              <th className="text-left px-6 py-3 text-xs font-medium text-slate-500 uppercase">Status</th>
              <th className="text-left px-6 py-3 text-xs font-medium text-slate-500 uppercase">AI Risk</th>
              <th className="text-left px-6 py-3 text-xs font-medium text-slate-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={7} className="px-6 py-8 text-center text-slate-500">Loading...</td></tr>
            ) : appointments.length === 0 ? (
              <tr><td colSpan={7} className="px-6 py-8 text-center text-slate-500">No appointments found</td></tr>
            ) : (
              appointments.map((apt) => {
                const patient = apt.patient as Record<string, string>;
                const doctor = apt.doctor as Record<string, string> | null;
                return (
                  <tr key={apt.id as string} className="hover:bg-slate-50">
                    <td className="px-6 py-4 text-sm">
                      {new Date(apt.scheduledAt as string).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      {apt.queueNumber != null && <span className="ml-2 text-xs text-slate-400">Q#{apt.queueNumber as number}</span>}
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-medium">{patient?.firstName} {patient?.lastName}</p>
                      <p className="text-xs text-slate-500">{apt.reason as string}</p>
                    </td>
                    <td className="px-6 py-4 text-sm">{apt.type as string}</td>
                    <td className="px-6 py-4 text-sm">{doctor ? `Dr. ${doctor.lastName}` : '—'}</td>
                    <td className="px-6 py-4">
                      <span className={`badge ${STATUS_COLORS[apt.status as string] || 'bg-slate-100'}`}>
                        {apt.status as string}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {apt.noShowRiskScore != null ? (
                        <span className="flex items-center gap-1 text-sm">
                          <Brain className="w-4 h-4 text-clinic-600" />
                          {Math.round((apt.noShowRiskScore as number) * 100)}%
                        </span>
                      ) : '—'}
                    </td>
                    <td className="px-6 py-4 space-x-2">
                      {(user!.role === 'RECEPTIONIST' || user!.role === 'ADMIN') && apt.status === 'CONFIRMED' && (
                        <button onClick={() => handleCheckIn(apt.id as string)} className="btn-primary text-xs py-1 px-2">
                          Check In
                        </button>
                      )}
                      {(user!.role === 'DOCTOR' || user!.role === 'NURSE') && ['CHECKED_IN', 'IN_PROGRESS'].includes(apt.status as string) && (
                        <Link to={`/consultation/${apt.id}`} className="btn-primary text-xs py-1 px-2">
                          Consult
                        </Link>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
