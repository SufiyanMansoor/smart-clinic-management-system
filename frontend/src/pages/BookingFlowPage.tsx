import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Brain, Shield, CheckCircle } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';

type Step = 'patient' | 'details' | 'slots' | 'insurance' | 'confirm';

export default function BookingFlowPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>('patient');
  const [query, setQuery] = useState('');
  const [patients, setPatients] = useState<Record<string, unknown>[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<Record<string, unknown> | null>(null);
  const [departments, setDepartments] = useState<Record<string, unknown>[]>([]);
  const [staff, setStaff] = useState<Record<string, unknown>[]>([]);
  const [form, setForm] = useState({
    departmentId: '',
    doctorId: '',
    type: 'ONLINE' as string,
    date: new Date().toISOString().split('T')[0],
    reason: '',
  });
  const [suggestions, setSuggestions] = useState<Record<string, unknown>[]>([]);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [eligibility, setEligibility] = useState<Record<string, unknown> | null>(null);
  const [created, setCreated] = useState<Record<string, unknown> | null>(null);

  useEffect(() => {
    api.getDepartments().then(setDepartments).catch(console.error);
    api.getStaff().then(setStaff).catch(console.error);
  }, []);

  const searchPatients = async () => {
    const results = await api.searchPatients(query);
    setPatients(results);
  };

  const loadSuggestions = async () => {
    if (!selectedPatient || !form.doctorId) return;
    const slots = await api.suggestSlots({
      patientId: selectedPatient.id as string,
      doctorId: form.doctorId,
      date: form.date,
    });
    setSuggestions(slots);
    setStep('slots');
  };

  const checkInsurance = async () => {
    const ins = selectedPatient?.insuranceInfo as string;
    if (ins) {
      const result = await api.checkEligibility(ins);
      setEligibility(result as Record<string, unknown>);
    }
    setStep('insurance');
  };

  const confirmBooking = async () => {
    const appointment = await api.createAppointment({
      patientId: selectedPatient!.id,
      doctorId: form.doctorId || undefined,
      departmentId: form.departmentId,
      clinicId: user!.clinicId,
      type: form.type,
      scheduledAt: selectedSlot || new Date(`${form.date}T10:00:00`).toISOString(),
      reason: form.reason,
    });
    setCreated(appointment as Record<string, unknown>);
    setStep('confirm');
  };

  const doctors = staff.filter((s) => s.role === 'DOCTOR');

  const STEPS: { key: Step; label: string }[] = [
    { key: 'patient', label: 'Select Patient' },
    { key: 'details', label: 'Appointment Details' },
    { key: 'slots', label: 'AI Slot Selection' },
    { key: 'insurance', label: 'Insurance Check' },
    { key: 'confirm', label: 'Confirmation' },
  ];

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Book Appointment</h1>
        <p className="text-slate-500">Complete patient booking flow with AI scheduling & eligibility check</p>
      </div>

      <div className="flex gap-2 mb-8 overflow-x-auto">
        {STEPS.map((s, i) => (
          <div key={s.key} className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm ${
            step === s.key ? 'bg-clinic-600 text-white' : 'bg-slate-100 text-slate-500'
          }`}>
            <span className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center text-xs font-bold">{i + 1}</span>
            {s.label}
          </div>
        ))}
      </div>

      <div className="max-w-2xl">
        {step === 'patient' && (
          <div className="card p-6 space-y-4">
            <h2 className="font-semibold">Step 1: Select Patient</h2>
            <div className="flex gap-2">
              <input className="input flex-1" placeholder="Search patient..." value={query} onChange={(e) => setQuery(e.target.value)} />
              <button onClick={searchPatients} className="btn-primary">Search</button>
            </div>
            <div className="divide-y divide-slate-100">
              {patients.map((p) => (
                <button
                  key={p.id as string}
                  onClick={() => { setSelectedPatient(p); setStep('details'); }}
                  className="w-full text-left p-3 hover:bg-slate-50"
                >
                  <p className="font-medium">{p.firstName as string} {p.lastName as string}</p>
                  <p className="text-sm text-slate-500">{p.mrn as string}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 'details' && selectedPatient && (
          <div className="card p-6 space-y-4">
            <h2 className="font-semibold">Step 2: Appointment Details</h2>
            <p className="text-sm text-slate-500">Patient: {selectedPatient.firstName as string} {selectedPatient.lastName as string}</p>
            <div>
              <label className="label">Appointment Type</label>
              <select className="input" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                <option value="ONLINE">Online Scheduled</option>
                <option value="WALK_IN">Walk-in</option>
                <option value="TELECONSULTATION">Teleconsultation</option>
              </select>
            </div>
            <div>
              <label className="label">Department</label>
              <select className="input" value={form.departmentId} onChange={(e) => setForm({ ...form, departmentId: e.target.value })}>
                <option value="">Select department</option>
                {departments.map((d) => <option key={d.id as string} value={d.id as string}>{d.name as string}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Doctor</label>
              <select className="input" value={form.doctorId} onChange={(e) => setForm({ ...form, doctorId: e.target.value })}>
                <option value="">Select doctor</option>
                {doctors.map((d) => <option key={d.id as string} value={d.id as string}>Dr. {d.lastName as string}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Date</label>
              <input type="date" className="input" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            </div>
            <div>
              <label className="label">Reason for Visit</label>
              <textarea className="input" rows={2} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
            </div>
            <button onClick={loadSuggestions} className="btn-primary" disabled={!form.departmentId}>Next: AI Slot Selection</button>
          </div>
        )}

        {step === 'slots' && (
          <div className="card p-6 space-y-4">
            <h2 className="font-semibold flex items-center gap-2"><Brain className="w-5 h-5" /> Step 3: AI-Recommended Slots</h2>
            <p className="text-sm text-slate-500">Slots ranked by no-show risk and optimal timing</p>
            <div className="space-y-2">
              {suggestions.map((slot) => (
                <button
                  key={slot.time as string}
                  onClick={() => setSelectedSlot(slot.time as string)}
                  className={`w-full text-left p-4 rounded-lg border transition-colors ${
                    selectedSlot === slot.time ? 'border-clinic-600 bg-clinic-50' : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex justify-between items-center">
                    <span className="font-medium">
                      {new Date(slot.time as string).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                    <div className="flex gap-2">
                      {Boolean(slot.recommended) && <span className="badge bg-green-100 text-green-700">Recommended</span>}
                      <span className="badge bg-slate-100">Score: {slot.score as number}</span>
                      <span className="badge bg-blue-100 text-blue-700">No-show: {Math.round((slot.noShowRisk as number) * 100)}%</span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
            <button onClick={checkInsurance} className="btn-primary" disabled={!selectedSlot && form.type !== 'WALK_IN'}>
              Next: Insurance Check
            </button>
          </div>
        )}

        {step === 'insurance' && (
          <div className="card p-6 space-y-4">
            <h2 className="font-semibold flex items-center gap-2"><Shield className="w-5 h-5" /> Step 4: Insurance Eligibility</h2>
            {eligibility ? (
              <div className="p-4 bg-slate-50 rounded-lg space-y-2 text-sm">
                <div className="flex justify-between"><span>Status</span><span className={`font-medium ${eligibility.eligible ? 'text-green-600' : 'text-red-600'}`}>{eligibility.status as string}</span></div>
                <div className="flex justify-between"><span>Plan</span><span>{eligibility.planName as string}</span></div>
                <div className="flex justify-between"><span>Est. Copay</span><span>${eligibility.copay as number}</span></div>
                <div className="flex justify-between"><span>Deductible Remaining</span><span>${eligibility.deductibleRemaining as number}</span></div>
              </div>
            ) : (
              <p className="text-slate-500 text-sm">No insurance on file — proceeding without eligibility check</p>
            )}
            <button onClick={confirmBooking} className="btn-primary">Confirm Booking</button>
          </div>
        )}

        {step === 'confirm' && created && (
          <div className="card p-6 text-center space-y-4">
            <CheckCircle className="w-16 h-16 text-green-500 mx-auto" />
            <h2 className="font-semibold text-lg">Appointment Booked Successfully</h2>
            <p className="text-slate-500">
              {form.type} appointment scheduled for{' '}
              {new Date((created.scheduledAt as string) || selectedSlot).toLocaleString()}
            </p>
            {created.noShowRiskScore != null && (
              <p className="text-sm">AI No-show risk: {Math.round((created.noShowRiskScore as number) * 100)}%</p>
            )}
            <button onClick={() => navigate('/appointments')} className="btn-primary">View Appointments</button>
          </div>
        )}
      </div>
    </div>
  );
}
