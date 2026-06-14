import { useEffect, useState } from 'react';
import {
  Sparkles, Brain, Pill, Video, HeartPulse, MessageCircle, Bell,
  Scan, TrendingUp, Globe, Syringe, ShieldAlert, AlertTriangle, CheckCircle,
} from 'lucide-react';
import { useAuth } from '../lib/auth';
import { api } from '../lib/api';

type FeatureTab = 'triage' | 'drugs' | 'tele' | 'chronic' | 'reminders' | 'radiology' | 'revenue' | 'chatbot' | 'vaccines' | 'fraud' | 'alerts';

const FEATURE_TABS: { key: FeatureTab; label: string; icon: typeof Brain; roles: string[] }[] = [
  { key: 'triage', label: 'AI Triage', icon: Brain, roles: ['NURSE', 'RECEPTIONIST', 'DOCTOR', 'ADMIN'] },
  { key: 'drugs', label: 'Drug Check', icon: Pill, roles: ['DOCTOR', 'NURSE', 'ADMIN'] },
  { key: 'tele', label: 'Teleconsult', icon: Video, roles: ['DOCTOR', 'RECEPTIONIST'] },
  { key: 'chronic', label: 'Chronic Risk', icon: HeartPulse, roles: ['DOCTOR', 'ADMIN'] },
  { key: 'reminders', label: 'WhatsApp/SMS', icon: Bell, roles: ['RECEPTIONIST', 'ADMIN'] },
  { key: 'radiology', label: 'Radiology AI', icon: Scan, roles: ['LAB_TECH', 'DOCTOR', 'ADMIN'] },
  { key: 'revenue', label: 'Revenue AI', icon: TrendingUp, roles: ['ADMIN'] },
  { key: 'chatbot', label: 'Chatbot', icon: Globe, roles: ['RECEPTIONIST', 'ADMIN', 'DOCTOR', 'NURSE'] },
  { key: 'vaccines', label: 'Vaccinations', icon: Syringe, roles: ['DOCTOR', 'NURSE', 'ADMIN'] },
  { key: 'fraud', label: 'Fraud Check', icon: ShieldAlert, roles: ['ADMIN', 'RECEPTIONIST'] },
  { key: 'alerts', label: 'Smart Alerts', icon: AlertTriangle, roles: ['DOCTOR', 'NURSE', 'LAB_TECH', 'ADMIN', 'RECEPTIONIST'] },
];

export default function SmartHubPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState<FeatureTab>('triage');
  const [features, setFeatures] = useState<Record<string, unknown>[]>([]);
  const [result, setResult] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Form states
  const [triageInput, setTriageInput] = useState({ chiefComplaint: 'chest pain and breathing difficulty', heartRate: '110', bloodPressure: '160/95' });
  const [drugMeds, setDrugMeds] = useState('Amoxicillin, Ibuprofen');
  const [drugAllergies, setDrugAllergies] = useState('Penicillin');
  const [teleApptId, setTeleApptId] = useState('');
  const [chronicPatientId, setChronicPatientId] = useState('');
  const [reminderApptId, setReminderApptId] = useState('');
  const [radioTest, setRadioTest] = useState('Chest X-Ray');
  const [chatMsg, setChatMsg] = useState('');
  const [chatLang, setChatLang] = useState('en');
  const [chatHistory, setChatHistory] = useState<Record<string, unknown>[]>([]);
  const [vaccinePatientId, setVaccinePatientId] = useState('');
  const [vaccinations, setVaccinations] = useState<Record<string, unknown>[]>([]);
  const [fraudEncounterId, setFraudEncounterId] = useState('');
  const [fraudAmount, setFraudAmount] = useState('5500');
  const [alerts, setAlerts] = useState<Record<string, unknown>[]>([]);
  const [reminders, setReminders] = useState<Record<string, unknown>[]>([]);
  const [revenue, setRevenue] = useState<Record<string, unknown> | null>(null);
  const [patients, setPatients] = useState<Record<string, unknown>[]>([]);
  const [appointments, setAppointments] = useState<Record<string, unknown>[]>([]);

  useEffect(() => {
    api.getSmartFeatures().then(setFeatures).catch(console.error);
    api.searchPatients('').then(() => {}).catch(() => {});
    api.searchPatients('MRN').then(setPatients).catch(() => api.searchPatients('John').then(setPatients).catch(console.error));
    api.getAppointments().then(setAppointments).catch(console.error);
    loadAlerts();
  }, []);

  const loadAlerts = () => api.getSmartAlerts().then(setAlerts).catch(console.error);

  const run = async (fn: () => Promise<Record<string, unknown> | Record<string, unknown>[]>) => {
    setLoading(true); setError(''); setResult(null);
    try {
      const data = await fn();
      setResult(Array.isArray(data) ? { items: data, count: data.length } : data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed');
    } finally {
      setLoading(false);
    }
  };

  const visibleTabs = FEATURE_TABS.filter((t) => t.roles.includes(user!.role));

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Sparkles className="w-7 h-7 text-clinic-600" />
          Smart Features Hub
        </h1>
        <p className="text-slate-500 mt-1">
          Tamam AI smart features yahan se use karein — {features.length} modules active
        </p>
      </div>

      <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
        {visibleTabs.map((t) => (
          <button
            key={t.key}
            onClick={() => { setTab(t.key); setResult(null); setError(''); }}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap ${
              tab === t.key ? 'bg-clinic-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            <t.icon className="w-4 h-4" /> {t.label}
          </button>
        ))}
      </div>

      {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">{error}</div>}
      {result && (
        <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg">
          <p className="font-medium text-green-800 mb-2 flex items-center gap-2"><CheckCircle className="w-4 h-4" /> Result</p>
          <pre className="text-xs text-green-900 overflow-x-auto whitespace-pre-wrap">{JSON.stringify(result, null, 2)}</pre>
        </div>
      )}

      <div className="card p-6">
        {tab === 'triage' && (
          <div className="space-y-4">
            <h2 className="font-semibold">AI Triage Assistant</h2>
            <p className="text-sm text-slate-500">Walk-in / emergency urgency detect karta hai</p>
            <div><label className="label">Chief Complaint</label>
              <textarea className="input" rows={2} value={triageInput.chiefComplaint} onChange={(e) => setTriageInput({ ...triageInput, chiefComplaint: e.target.value })} /></div>
            <div className="grid grid-cols-2 gap-4">
              <div><label className="label">Heart Rate</label><input className="input" value={triageInput.heartRate} onChange={(e) => setTriageInput({ ...triageInput, heartRate: e.target.value })} /></div>
              <div><label className="label">Blood Pressure</label><input className="input" value={triageInput.bloodPressure} onChange={(e) => setTriageInput({ ...triageInput, bloodPressure: e.target.value })} /></div>
            </div>
            <button className="btn-primary" disabled={loading} onClick={() => run(() => api.runTriage({
              chiefComplaint: triageInput.chiefComplaint,
              vitals: { heartRate: parseInt(triageInput.heartRate), bloodPressure: triageInput.bloodPressure },
            }))}>Run AI Triage</button>
          </div>
        )}

        {tab === 'drugs' && (
          <div className="space-y-4">
            <h2 className="font-semibold">Drug Interaction Checker</h2>
            <div><label className="label">Medications (comma separated)</label><input className="input" value={drugMeds} onChange={(e) => setDrugMeds(e.target.value)} /></div>
            <div><label className="label">Patient Allergies</label><input className="input" value={drugAllergies} onChange={(e) => setDrugAllergies(e.target.value)} /></div>
            <button className="btn-primary" disabled={loading} onClick={() => run(() => api.checkDrugInteraction({
              medications: drugMeds.split(',').map((m) => m.trim()),
              allergies: drugAllergies,
            }))}>Check Interactions</button>
          </div>
        )}

        {tab === 'tele' && (
          <div className="space-y-4">
            <h2 className="font-semibold">Teleconsultation Recording</h2>
            <div><label className="label">Appointment ID</label>
              <select className="input" value={teleApptId} onChange={(e) => setTeleApptId(e.target.value)}>
                <option value="">Select teleconsultation appointment</option>
                {appointments.filter((a) => a.type === 'TELECONSULTATION').map((a) => (
                  <option key={a.id as string} value={a.id as string}>{a.id as string} — {((a.patient as Record<string, string>)?.firstName)}</option>
                ))}
              </select>
            </div>
            <div className="flex gap-2">
              <button className="btn-primary" disabled={loading || !teleApptId} onClick={() => run(() => api.startTeleconsult({ appointmentId: teleApptId, consentGiven: true }))}>Start Session</button>
              <button className="btn-secondary" disabled={loading || !teleApptId} onClick={() => run(() => api.endTeleconsult({ appointmentId: teleApptId, notes: 'Patient reports improved symptoms' }))}>End & Transcript</button>
            </div>
          </div>
        )}

        {tab === 'chronic' && (
          <div className="space-y-4">
            <h2 className="font-semibold">Chronic Disease Risk Predictor</h2>
            <div><label className="label">Patient</label>
              <select className="input" value={chronicPatientId} onChange={(e) => setChronicPatientId(e.target.value)}>
                <option value="">Select patient</option>
                {patients.map((p) => <option key={p.id as string} value={p.id as string}>{p.firstName as string} {p.lastName as string}</option>)}
              </select>
            </div>
            <button className="btn-primary" disabled={loading || !chronicPatientId} onClick={() => run(() => api.predictChronicRisk({ patientId: chronicPatientId, history: 'hypertension family history' }))}>Predict Risk</button>
          </div>
        )}

        {tab === 'reminders' && (
          <div className="space-y-4">
            <h2 className="font-semibold">WhatsApp / SMS Reminders</h2>
            <div><label className="label">Appointment</label>
              <select className="input" value={reminderApptId} onChange={(e) => setReminderApptId(e.target.value)}>
                <option value="">Select appointment</option>
                {appointments.map((a) => <option key={a.id as string} value={a.id as string}>{((a.patient as Record<string, string>)?.firstName)} — {new Date(a.scheduledAt as string).toLocaleString()}</option>)}
              </select>
            </div>
            <button className="btn-primary" disabled={loading || !reminderApptId} onClick={() => run(async () => {
              const r = await api.sendReminder({ appointmentId: reminderApptId, channel: 'whatsapp' });
              const list = await api.getReminders(); setReminders(list);
              return r;
            })}>Send WhatsApp Reminder</button>
            {reminders.length > 0 && (
              <div className="mt-4 space-y-2">
                <p className="font-medium text-sm">Recent Reminders</p>
                {reminders.slice(0, 5).map((r) => (
                  <div key={r.id as string} className="p-3 bg-slate-50 rounded text-xs">{r.message as string}</div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'radiology' && (
          <div className="space-y-4">
            <h2 className="font-semibold">Radiology AI Assistant</h2>
            <div><label className="label">Imaging Test</label>
              <select className="input" value={radioTest} onChange={(e) => setRadioTest(e.target.value)}>
                <option>Chest X-Ray</option><option>Brain MRI</option><option>Abdominal CT</option>
              </select>
            </div>
            <button className="btn-primary" disabled={loading} onClick={() => run(() => api.analyzeRadiology({ testName: radioTest }))}>Analyze Imaging</button>
          </div>
        )}

        {tab === 'revenue' && (
          <div className="space-y-4">
            <h2 className="font-semibold">Revenue Forecasting AI</h2>
            <button className="btn-primary" disabled={loading} onClick={() => run(async () => {
              const r = await api.getRevenueForecast(); setRevenue(r); return r;
            })}>Generate Forecast</button>
            {revenue && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
                <div className="p-4 bg-slate-50 rounded-lg"><p className="text-xs text-slate-500">Current Revenue</p><p className="text-xl font-bold">${revenue.currentMonthRevenue as number}</p></div>
                <div className="p-4 bg-slate-50 rounded-lg"><p className="text-xs text-slate-500">Projected</p><p className="text-xl font-bold">${revenue.projectedMonthRevenue as number}</p></div>
                <div className="p-4 bg-slate-50 rounded-lg"><p className="text-xs text-slate-500">Growth</p><p className="text-xl font-bold">{revenue.growthRate as number}%</p></div>
                <div className="p-4 bg-slate-50 rounded-lg"><p className="text-xs text-slate-500">Trend</p><p className="text-xl font-bold capitalize">{revenue.trend as string}</p></div>
              </div>
            )}
          </div>
        )}

        {tab === 'chatbot' && (
          <div className="space-y-4">
            <h2 className="font-semibold">Multi-Language Chatbot</h2>
            <div className="flex gap-2">
              <select className="input max-w-xs" value={chatLang} onChange={(e) => setChatLang(e.target.value)}>
                <option value="en">English</option><option value="ur">Urdu</option><option value="ar">Arabic</option>
              </select>
            </div>
            <div className="flex gap-2">
              <input className="input flex-1" placeholder="Type a message..." value={chatMsg} onChange={(e) => setChatMsg(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && chatMsg && run(async () => {
                const r = await api.chatbotMessage({ message: chatMsg, language: chatLang });
                setChatMsg(''); const h = await api.getChatHistory(); setChatHistory(h); return r;
              })} />
              <button className="btn-primary" disabled={loading || !chatMsg} onClick={() => run(async () => {
                const r = await api.chatbotMessage({ message: chatMsg, language: chatLang });
                setChatMsg(''); const h = await api.getChatHistory(); setChatHistory(h); return r;
              })}>Send</button>
            </div>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {chatHistory.map((m) => (
                <div key={m.id as string} className="text-sm">
                  <p className="text-slate-700"><strong>Patient:</strong> {m.message as string}</p>
                  <p className="text-clinic-700"><strong>Bot:</strong> {m.response as string}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'vaccines' && (
          <div className="space-y-4">
            <h2 className="font-semibold">Vaccination Tracker</h2>
            <div><label className="label">Patient (pediatric)</label>
              <select className="input" value={vaccinePatientId} onChange={(e) => setVaccinePatientId(e.target.value)}>
                <option value="">Select patient</option>
                {patients.map((p) => <option key={p.id as string} value={p.id as string}>{p.firstName as string} {p.lastName as string}</option>)}
              </select>
            </div>
            <div className="flex gap-2">
              <button className="btn-primary" disabled={loading || !vaccinePatientId} onClick={() => run(async () => {
                const r = await api.generateVaccinationSchedule(vaccinePatientId);
                const v = await api.getVaccinations(vaccinePatientId); setVaccinations(v); return { schedule: r };
              })}>Generate Schedule</button>
              <button className="btn-secondary" disabled={!vaccinePatientId} onClick={() => api.getVaccinations(vaccinePatientId).then(setVaccinations)}>Load Records</button>
            </div>
            {vaccinations.length > 0 && (
              <table className="w-full text-sm mt-4">
                <thead><tr className="bg-slate-50"><th className="text-left p-2">Vaccine</th><th className="text-left p-2">Dose</th><th className="text-left p-2">Due</th><th className="text-left p-2">Status</th><th className="p-2"></th></tr></thead>
                <tbody>{vaccinations.map((v) => (
                  <tr key={v.id as string} className="border-t">
                    <td className="p-2">{v.vaccineName as string}</td>
                    <td className="p-2">{v.doseNumber as number}</td>
                    <td className="p-2">{new Date(v.dueDate as string).toLocaleDateString()}</td>
                    <td className="p-2"><span className={`badge ${v.status === 'given' ? 'bg-green-100 text-green-700' : v.status === 'overdue' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'}`}>{v.status as string}</span></td>
                    <td className="p-2">{v.status !== 'given' && <button className="text-xs text-clinic-600 hover:underline" onClick={() => api.markVaccineGiven(v.id as string).then(() => api.getVaccinations(vaccinePatientId).then(setVaccinations))}>Mark Given</button>}</td>
                  </tr>
                ))}</tbody>
              </table>
            )}
          </div>
        )}

        {tab === 'fraud' && (
          <div className="space-y-4">
            <h2 className="font-semibold">Billing Fraud Detection</h2>
            <div><label className="label">Encounter ID</label><input className="input font-mono text-sm" value={fraudEncounterId} onChange={(e) => setFraudEncounterId(e.target.value)} placeholder="Enter encounter UUID" /></div>
            <div><label className="label">Invoice Amount ($)</label><input className="input" value={fraudAmount} onChange={(e) => setFraudAmount(e.target.value)} /></div>
            <button className="btn-primary" disabled={loading} onClick={() => run(() => api.checkFraud({ encounterId: fraudEncounterId || '00000000-0000-0000-0000-000000000001', amount: parseFloat(fraudAmount) }))}>Run Fraud Check</button>
          </div>
        )}

        {tab === 'alerts' && (
          <div className="space-y-4">
            <h2 className="font-semibold">Smart Alerts ({alerts.length})</h2>
            <button className="btn-secondary text-sm" onClick={loadAlerts}>Refresh</button>
            {alerts.length === 0 ? <p className="text-slate-500 text-sm">No active alerts</p> : (
              <div className="space-y-2">
                {alerts.map((a) => (
                  <div key={a.id as string} className={`p-4 rounded-lg border ${a.severity === 'critical' ? 'bg-red-50 border-red-200' : a.severity === 'high' ? 'bg-amber-50 border-amber-200' : 'bg-slate-50 border-slate-200'}`}>
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="badge bg-slate-200 mr-2">{a.type as string}</span>
                        <span className={`badge ${a.severity === 'critical' ? 'bg-red-200 text-red-800' : 'bg-amber-200 text-amber-800'}`}>{a.severity as string}</span>
                        <p className="font-medium mt-2">{a.title as string}</p>
                        <p className="text-xs text-slate-500 mt-1">{new Date(a.createdAt as string).toLocaleString()}</p>
                      </div>
                      <button className="text-xs text-clinic-600 hover:underline" onClick={() => api.acknowledgeAlert(a.id as string).then(loadAlerts)}>Acknowledge</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="mt-6 card p-6">
        <h3 className="font-semibold mb-3">Active Modules ({features.length})</h3>
        <div className="flex flex-wrap gap-2">
          {features.map((f) => (
            <span key={f.id as string} className="badge bg-clinic-100 text-clinic-700">{f.name as string}</span>
          ))}
        </div>
      </div>
    </div>
  );
}
