import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Users, FlaskConical, Package, DollarSign, Cpu, AlertTriangle, Brain, BookOpen } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { api, UserRole } from '../lib/api';

interface Stats {
  todayAppointments: number;
  checkedIn: number;
  completed: number;
  pendingLabs: number;
  lowStockItems: number;
  activeModules: number;
  todayRevenue: number;
}

function StatCard({ icon: Icon, label, value, color }: { icon: typeof Calendar; label: string; value: string | number; color: string }) {
  return (
    <div className="card p-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-slate-500">{label}</p>
          <p className="text-3xl font-bold mt-1">{value}</p>
        </div>
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color}`}>
          <Icon className="w-6 h-6" />
        </div>
      </div>
    </div>
  );
}

const ROLE_DASHBOARDS: Record<UserRole, { title: string; subtitle: string }> = {
  DOCTOR: { title: 'Clinical Dashboard', subtitle: 'Your patients and consultations for today' },
  RECEPTIONIST: { title: 'Front Desk Dashboard', subtitle: 'Check-ins, queue, and appointments' },
  NURSE: { title: 'Nursing Dashboard', subtitle: 'Triage queue and patient preparation' },
  LAB_TECH: { title: 'Laboratory Dashboard', subtitle: 'Pending orders and result verification' },
  ADMIN: { title: 'Executive Dashboard', subtitle: 'Organization overview and KPIs' },
};

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState<Stats | null>(null);
  const [appointments, setAppointments] = useState<Record<string, unknown>[]>([]);

  useEffect(() => {
    api.getDashboardStats().then(setStats).catch(console.error);
    api.getAppointments({ date: new Date().toISOString().split('T')[0] }).then(setAppointments).catch(console.error);
  }, []);

  const dash = ROLE_DASHBOARDS[user!.role];

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold">{dash.title}</h1>
        <p className="text-slate-500">{dash.subtitle}</p>
      </div>

      <div className="mb-6 card p-4 bg-clinic-50 border-clinic-200 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <BookOpen className="w-5 h-5 text-clinic-600" />
          <div>
            <p className="font-medium text-sm text-clinic-900">User Guide — Software kaise use karein?</p>
            <p className="text-xs text-clinic-700">Nurse, Staff, Doctor, Admin — har role ki guide</p>
          </div>
        </div>
        <Link to="/guide" className="btn-primary text-sm py-1.5 px-3">Guide Kholein</Link>
      </div>

      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatCard icon={Calendar} label="Today's Appointments" value={stats.todayAppointments} color="bg-blue-100 text-blue-600" />
          <StatCard icon={Users} label="Checked In" value={stats.checkedIn} color="bg-emerald-100 text-emerald-600" />
          {(user!.role === 'LAB_TECH' || user!.role === 'ADMIN') && (
            <StatCard icon={FlaskConical} label="Pending Labs" value={stats.pendingLabs} color="bg-purple-100 text-purple-600" />
          )}
          {(user!.role === 'ADMIN' || user!.role === 'NURSE') && (
            <StatCard icon={Package} label="Low Stock Items" value={stats.lowStockItems} color="bg-amber-100 text-amber-600" />
          )}
          {user!.role === 'ADMIN' && (
            <>
              <StatCard icon={DollarSign} label="Today's Revenue" value={`$${stats.todayRevenue.toFixed(2)}`} color="bg-green-100 text-green-600" />
              <StatCard icon={Cpu} label="Active Smart Modules" value={stats.activeModules} color="bg-indigo-100 text-indigo-600" />
            </>
          )}
          <StatCard icon={Users} label="Completed Today" value={stats.completed} color="bg-teal-100 text-teal-600" />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <div className="p-6 border-b border-slate-100">
            <h2 className="font-semibold">Today's Schedule</h2>
          </div>
          <div className="divide-y divide-slate-100">
            {appointments.length === 0 ? (
              <p className="p-6 text-slate-500 text-sm">No appointments scheduled for today</p>
            ) : (
              appointments.slice(0, 8).map((apt: Record<string, unknown>) => {
                const patient = apt.patient as Record<string, string>;
                return (
                  <div key={apt.id as string} className="p-4 flex items-center justify-between hover:bg-slate-50">
                    <div>
                      <p className="font-medium">{patient?.firstName} {patient?.lastName}</p>
                      <p className="text-sm text-slate-500">
                        {new Date(apt.scheduledAt as string).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        {' · '}{apt.type as string}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {apt.noShowRiskScore != null && (
                        <span className={`badge ${(apt.noShowRiskScore as number) > 0.3 ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                          <Brain className="w-3 h-3 mr-1" />
                          {Math.round((apt.noShowRiskScore as number) * 100)}% risk
                        </span>
                      )}
                      <span className="badge bg-slate-100 text-slate-700">{apt.status as string}</span>
                      {(user!.role === 'DOCTOR' || user!.role === 'NURSE') && apt.status === 'CHECKED_IN' && (
                        <Link to={`/consultation/${apt.id}`} className="btn-primary text-xs py-1 px-2">
                          Start
                        </Link>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="card">
          <div className="p-6 border-b border-slate-100">
            <h2 className="font-semibold">Smart Features Active</h2>
          </div>
          <div className="p-6 space-y-3">
            {[
              { name: 'AI Scheduling', desc: 'No-show prediction & slot optimization' },
              { name: 'Auto Coding', desc: 'ICD-11 & CPT from clinical notes' },
              { name: 'Voice Notes', desc: 'Dictation to SOAP notes' },
              { name: 'Smart Billing', desc: 'Insurance eligibility check' },
              { name: 'Sentiment AI', desc: 'Patient feedback analysis' },
              { name: 'Inventory Alerts', desc: 'Real-time stock warnings' },
              { name: 'AI Triage', desc: 'Emergency/urgent/routine detection' },
              { name: 'Drug Interaction', desc: 'Prescription safety checks' },
              { name: 'Teleconsult Recording', desc: 'Video session transcripts' },
              { name: 'Chronic Risk AI', desc: 'Disease risk prediction' },
              { name: 'WhatsApp Reminders', desc: 'Auto appointment reminders' },
              { name: 'Radiology AI', desc: 'Imaging analysis assistant' },
              { name: 'Revenue Forecast', desc: 'AI revenue projections' },
              { name: 'Multi-lang Chatbot', desc: 'Urdu/English/Arabic support' },
              { name: 'Vaccination Tracker', desc: 'Immunization schedules' },
              { name: 'Fraud Detection', desc: 'Billing anomaly alerts' },
            ].map((f) => (
              <div key={f.name} className="flex items-start gap-3">
                <div className="w-2 h-2 rounded-full bg-green-500 mt-2" />
                <div>
                  <p className="font-medium text-sm">{f.name}</p>
                  <p className="text-xs text-slate-500">{f.desc}</p>
                </div>
              </div>
            ))}
            {user!.role === 'ADMIN' && (
              <Link to="/modules" className="btn-secondary text-sm mt-4 inline-block mr-2">
                Manage Smart Modules
              </Link>
            )}
            <Link to="/smart" className="btn-secondary text-sm mt-4 inline-block mr-2">
              Open Smart Features Hub
            </Link>
            <Link to="/guide" className="btn-secondary text-sm mt-4 inline-block">
              User Guide
            </Link>
          </div>
        </div>
      </div>

      {stats && stats.lowStockItems > 0 && (user!.role === 'ADMIN' || user!.role === 'NURSE') && (
        <div className="mt-6 card p-4 border-amber-200 bg-amber-50 flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600" />
          <p className="text-sm text-amber-800">
            {stats.lowStockItems} inventory item(s) below reorder level.{' '}
            <Link to="/inventory" className="underline font-medium">View inventory</Link>
          </p>
        </div>
      )}
    </div>
  );
}
