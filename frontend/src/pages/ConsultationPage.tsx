import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Mic, Brain, FileText, FlaskConical, CheckCircle } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { api } from '../lib/api';

export default function ConsultationPage() {
  const { appointmentId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [encounter, setEncounter] = useState<Record<string, unknown> | null>(null);
  const [step, setStep] = useState(1);
  const [vitals, setVitals] = useState({ bloodPressure: '', heartRate: '', temperature: '', spO2: '', weight: '', chiefComplaint: '' });
  const [note, setNote] = useState('');
  const [voiceInput, setVoiceInput] = useState('');
  const [coding, setCoding] = useState<Record<string, unknown>[]>([]);
  const [labTest, setLabTest] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!appointmentId) return;
    api.startEncounter(appointmentId).then(setEncounter).catch(console.error);
  }, [appointmentId]);

  if (!encounter) {
    return <div className="flex items-center justify-center h-64"><div className="animate-spin w-8 h-8 border-4 border-clinic-600 border-t-transparent rounded-full" /></div>;
  }

  const apt = encounter.appointment as Record<string, unknown>;
  const patient = apt.patient as Record<string, string>;

  const handleVitals = async () => {
    await api.recordVitals(encounter.id as string, {
      ...vitals,
      heartRate: vitals.heartRate ? parseInt(vitals.heartRate) : undefined,
      temperature: vitals.temperature ? parseFloat(vitals.temperature) : undefined,
      spO2: vitals.spO2 ? parseInt(vitals.spO2) : undefined,
      weight: vitals.weight ? parseFloat(vitals.weight) : undefined,
    });
    try {
      const triage = await api.runTriage({
        chiefComplaint: vitals.chiefComplaint,
        vitals: { heartRate: vitals.heartRate ? parseInt(vitals.heartRate) : undefined, bloodPressure: vitals.bloodPressure },
        appointmentId: appointmentId,
      });
      setMessage(`Vitals recorded | AI Triage: ${(triage as Record<string, string>).urgency?.toUpperCase()} — ${(triage as Record<string, string>).recommendation}`);
    } catch {
      setMessage('Vitals recorded');
    }
    setStep(2);
  };

  const handleVoiceNote = async () => {
    const result = await api.voiceNote(encounter.id as string, voiceInput || note);
    setNote((result as Record<string, string>).content);
    setMessage('Voice note converted to SOAP format');
  };

  const handleSaveNote = async () => {
    await api.saveNote(encounter.id as string, note);
    setMessage('Clinical note saved');
    setStep(3);
  };

  const handleCoding = async () => {
    const suggestions = await api.suggestCoding(encounter.id as string);
    setCoding(suggestions);
    setMessage('AI coding suggestions generated');
    setStep(4);
  };

  const handleLabOrder = async () => {
    if (!labTest) return;
    await api.createLabOrder(encounter.id as string, { testName: labTest, testCode: 'LAB-GEN' });
    setMessage(`Lab order created: ${labTest}`);
    setLabTest('');
  };

  const handleSign = async () => {
    await api.signEncounter(encounter.id as string);
    setMessage('Encounter signed and completed');
    setStep(5);
  };

  const STEPS = [
    { n: 1, label: 'Vitals & Triage', roles: ['NURSE', 'DOCTOR'] },
    { n: 2, label: 'Clinical Notes', roles: ['DOCTOR'] },
    { n: 3, label: 'AI Coding', roles: ['DOCTOR'] },
    { n: 4, label: 'Orders', roles: ['DOCTOR'] },
    { n: 5, label: 'Sign & Complete', roles: ['DOCTOR'] },
  ];

  return (
    <div>
      <div className="mb-8">
        <button onClick={() => navigate('/appointments')} className="text-sm text-clinic-600 hover:underline mb-2">← Back to appointments</button>
        <h1 className="text-2xl font-bold">Consultation — {patient.firstName} {patient.lastName}</h1>
        <p className="text-slate-500">{apt.reason as string} · {apt.type as string}</p>
      </div>

      {message && (
        <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg text-green-800 text-sm">{message}</div>
      )}

      <div className="flex gap-2 mb-8 overflow-x-auto">
        {STEPS.filter((s) => s.roles.includes(user!.role)).map((s) => (
          <button
            key={s.n}
            onClick={() => setStep(s.n)}
            className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap ${
              step === s.n ? 'bg-clinic-600 text-white' : 'bg-slate-100 text-slate-600'
            }`}
          >
            {s.n}. {s.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          {step === 1 && (user!.role === 'NURSE' || user!.role === 'DOCTOR') && (
            <div className="card p-6 space-y-4">
              <h2 className="font-semibold flex items-center gap-2"><FileText className="w-5 h-5" /> Vitals & Chief Complaint</h2>
              <div className="grid grid-cols-2 gap-4">
                <div><label className="label">Blood Pressure</label><input className="input" placeholder="120/80" value={vitals.bloodPressure} onChange={(e) => setVitals({ ...vitals, bloodPressure: e.target.value })} /></div>
                <div><label className="label">Heart Rate</label><input className="input" placeholder="72" value={vitals.heartRate} onChange={(e) => setVitals({ ...vitals, heartRate: e.target.value })} /></div>
                <div><label className="label">Temperature (°F)</label><input className="input" placeholder="98.6" value={vitals.temperature} onChange={(e) => setVitals({ ...vitals, temperature: e.target.value })} /></div>
                <div><label className="label">SpO2 (%)</label><input className="input" placeholder="98" value={vitals.spO2} onChange={(e) => setVitals({ ...vitals, spO2: e.target.value })} /></div>
                <div><label className="label">Weight (kg)</label><input className="input" placeholder="70" value={vitals.weight} onChange={(e) => setVitals({ ...vitals, weight: e.target.value })} /></div>
              </div>
              <div><label className="label">Chief Complaint</label><textarea className="input" rows={3} value={vitals.chiefComplaint} onChange={(e) => setVitals({ ...vitals, chiefComplaint: e.target.value })} /></div>
              <button onClick={handleVitals} className="btn-primary">Save Vitals</button>
            </div>
          )}

          {step === 2 && user!.role === 'DOCTOR' && (
            <div className="card p-6 space-y-4">
              <h2 className="font-semibold flex items-center gap-2"><Mic className="w-5 h-5" /> Clinical Notes</h2>
              <div>
                <label className="label">Voice dictation input</label>
                <textarea className="input" rows={2} placeholder="Dictate or type clinical findings..." value={voiceInput} onChange={(e) => setVoiceInput(e.target.value)} />
                <button onClick={handleVoiceNote} className="btn-secondary mt-2 flex items-center gap-2"><Mic className="w-4 h-4" /> Convert to SOAP Note</button>
              </div>
              <div>
                <label className="label">Clinical Note (SOAP)</label>
                <textarea className="input font-mono text-sm" rows={10} value={note} onChange={(e) => setNote(e.target.value)} />
              </div>
              <button onClick={handleSaveNote} className="btn-primary">Save Note</button>
            </div>
          )}

          {step === 3 && user!.role === 'DOCTOR' && (
            <div className="card p-6 space-y-4">
              <h2 className="font-semibold flex items-center gap-2"><Brain className="w-5 h-5" /> AI Medical Coding</h2>
              <p className="text-sm text-slate-500">Generate ICD-11 and CPT code suggestions from clinical notes</p>
              <button onClick={handleCoding} className="btn-primary">Generate Code Suggestions</button>
              {coding.length > 0 && (
                <div className="space-y-2 mt-4">
                  {coding.map((c) => (
                    <div key={c.id as string} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                      <div>
                        <span className="badge bg-clinic-100 text-clinic-700 mr-2">{c.system as string}</span>
                        <span className="font-mono font-medium">{c.code as string}</span>
                        <p className="text-sm text-slate-500 mt-1">{c.description as string}</p>
                      </div>
                      <span className="text-sm text-slate-500">{Math.round((c.confidence as number) * 100)}% conf.</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {step === 4 && user!.role === 'DOCTOR' && (
            <div className="card p-6 space-y-4">
              <h2 className="font-semibold flex items-center gap-2"><FlaskConical className="w-5 h-5" /> Lab Orders</h2>
              <div className="flex gap-2">
                <input className="input flex-1" placeholder="Test name (e.g., Complete Blood Count)" value={labTest} onChange={(e) => setLabTest(e.target.value)} />
                <button onClick={handleLabOrder} className="btn-primary">Order</button>
              </div>
            </div>
          )}

          {step === 5 && user!.role === 'DOCTOR' && (
            <div className="card p-6 space-y-4 text-center">
              <CheckCircle className="w-16 h-16 text-green-500 mx-auto" />
              <h2 className="font-semibold text-lg">Ready to Sign Encounter</h2>
              <p className="text-slate-500">Signing will lock the clinical record and mark the appointment as completed.</p>
              <button onClick={handleSign} className="btn-primary">Sign & Complete Consultation</button>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="card p-6">
            <h3 className="font-semibold mb-3">Patient Info</h3>
            <dl className="space-y-2 text-sm">
              <div><dt className="text-slate-500">Name</dt><dd className="font-medium">{patient.firstName} {patient.lastName}</dd></div>
              <div><dt className="text-slate-500">Allergies</dt><dd>{(patient as Record<string, string>).allergies || 'None recorded'}</dd></div>
            </dl>
          </div>
          <div className="card p-6">
            <h3 className="font-semibold mb-3">Smart Features</h3>
            <ul className="text-sm space-y-2 text-slate-600">
              <li>🎤 Voice-to-text note generation</li>
              <li>🧠 ICD-11 / CPT auto-coding</li>
              <li>🔬 Lab order integration</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
