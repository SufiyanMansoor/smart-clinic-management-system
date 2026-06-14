import { useState } from 'react';
import { Search, UserPlus } from 'lucide-react';
import { api } from '../lib/api';

export default function PatientsPage() {
  const [query, setQuery] = useState('');
  const [patients, setPatients] = useState<Record<string, unknown>[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    firstName: '', lastName: '', email: '', phone: '', dateOfBirth: '', gender: '', insuranceInfo: '', allergies: '',
  });
  const [selected, setSelected] = useState<Record<string, unknown> | null>(null);

  const search = async () => {
    if (!query.trim()) return;
    const results = await api.searchPatients(query);
    setPatients(results);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const patient = await api.createPatient(form);
    setPatients([patient as Record<string, unknown>, ...patients]);
    setShowForm(false);
    setForm({ firstName: '', lastName: '', email: '', phone: '', dateOfBirth: '', gender: '', insuranceInfo: '', allergies: '' });
  };

  const viewPatient = async (id: string) => {
    const patient = await api.getPatient(id);
    setSelected(patient as Record<string, unknown>);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold">Patients</h1>
          <p className="text-slate-500">Search and register patients</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} className="btn-primary flex items-center gap-2">
          <UserPlus className="w-4 h-4" /> Register Patient
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="card p-6 mb-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div><label className="label">First Name</label><input className="input" required value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} /></div>
          <div><label className="label">Last Name</label><input className="input" required value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} /></div>
          <div><label className="label">Email</label><input type="email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          <div><label className="label">Phone</label><input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
          <div><label className="label">Date of Birth</label><input type="date" className="input" value={form.dateOfBirth} onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })} /></div>
          <div><label className="label">Gender</label><select className="input" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}><option value="">Select</option><option>Male</option><option>Female</option><option>Other</option></select></div>
          <div><label className="label">Insurance ID</label><input className="input" value={form.insuranceInfo} onChange={(e) => setForm({ ...form, insuranceInfo: e.target.value })} /></div>
          <div><label className="label">Allergies</label><input className="input" value={form.allergies} onChange={(e) => setForm({ ...form, allergies: e.target.value })} /></div>
          <div className="md:col-span-2 flex gap-2">
            <button type="submit" className="btn-primary">Register</button>
            <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button>
          </div>
        </form>
      )}

      <div className="flex gap-2 mb-6">
        <input
          className="input flex-1"
          placeholder="Search by name, MRN, or phone..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && search()}
        />
        <button onClick={search} className="btn-primary flex items-center gap-2">
          <Search className="w-4 h-4" /> Search
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card divide-y divide-slate-100">
          {patients.length === 0 ? (
            <p className="p-6 text-slate-500 text-sm">Search for patients to view results</p>
          ) : (
            patients.map((p) => (
              <button
                key={p.id as string}
                onClick={() => viewPatient(p.id as string)}
                className="w-full text-left p-4 hover:bg-slate-50 transition-colors"
              >
                <p className="font-medium">{p.firstName as string} {p.lastName as string}</p>
                <p className="text-sm text-slate-500">{p.mrn as string} · {p.phone as string}</p>
              </button>
            ))
          )}
        </div>

        {selected && (
          <div className="card p-6">
            <h2 className="font-semibold text-lg mb-4">{selected.firstName as string} {selected.lastName as string}</h2>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-slate-500">MRN</dt><dd>{selected.mrn as string}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Email</dt><dd>{(selected.email as string) || '—'}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Phone</dt><dd>{(selected.phone as string) || '—'}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Insurance</dt><dd>{(selected.insuranceInfo as string) || '—'}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">Allergies</dt><dd>{(selected.allergies as string) || 'None'}</dd></div>
            </dl>
            {(selected.appointments as Record<string, unknown>[])?.length > 0 && (
              <div className="mt-6">
                <h3 className="font-medium mb-2">Recent Appointments</h3>
                {(selected.appointments as Record<string, unknown>[]).map((a) => (
                  <div key={a.id as string} className="text-sm py-2 border-t border-slate-100">
                    {new Date(a.scheduledAt as string).toLocaleDateString()} — {a.status as string}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
