import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen, Play, Users, Clock, AlertCircle, ChevronRight,
  Stethoscope, Monitor, Terminal, LogIn,
} from 'lucide-react';
import {
  ALL_ROLE_GUIDES, HOW_TO_RUN, LOGIN_INFO, DAILY_CLINIC_FLOW,
  COMMON_PROBLEMS, RoleGuide,
} from '../data/userGuide';
import { UserRole } from '../lib/api';

type Tab = 'run' | 'login' | 'roles' | 'flow' | 'help';

const ROLE_COLORS: Record<string, string> = {
  emerald: 'border-emerald-500 bg-emerald-50',
  teal: 'border-teal-500 bg-teal-50',
  blue: 'border-blue-500 bg-blue-50',
  purple: 'border-purple-500 bg-purple-50',
  slate: 'border-slate-600 bg-slate-50',
};

function RoleGuideDetail({ guide }: { guide: RoleGuide }) {
  return (
    <div className="space-y-6">
      <div className={`card p-6 border-l-4 ${ROLE_COLORS[guide.color]}`}>
        <h2 className="text-xl font-bold">{guide.label}</h2>
        <p className="text-slate-600">{guide.labelUr}</p>
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <div className="p-3 bg-white rounded-lg">
            <p className="text-slate-500">Login Email</p>
            <p className="font-mono font-medium">{guide.email}</p>
          </div>
          <div className="p-3 bg-white rounded-lg">
            <p className="text-slate-500">Password</p>
            <p className="font-mono font-medium">{guide.password}</p>
          </div>
        </div>
        <p className="mt-3 text-sm"><strong>Roz ka kaam:</strong> {guide.dailyWork} ({guide.dailyWorkUr})</p>
        <p className="text-sm text-slate-500 mt-1"><strong>Sidebar menus:</strong> {guide.sidebarItems.join(' • ')}</p>
      </div>

      <div className="card p-6">
        <h3 className="font-bold text-lg mb-1">Software Use Kaise Karein — Qadam ba Qadam</h3>
        <p className="text-slate-500 text-sm mb-6">Neeche har step follow karein. Menu aur button ke naam bhi likhe hain.</p>
        <div className="space-y-5">
          {guide.steps.map((s) => (
            <div key={s.step} className="flex gap-4 pb-5 border-b border-slate-100 last:border-0">
              <div className="w-10 h-10 rounded-full bg-clinic-600 text-white flex items-center justify-center font-bold shrink-0">
                {s.step}
              </div>
              <div className="flex-1">
                <h4 className="font-semibold text-lg">{s.title}</h4>
                <p className="text-sm text-clinic-700 font-medium">{s.titleUr}</p>
                <p className="text-slate-700 mt-2">{s.detail}</p>
                <p className="text-slate-500 text-sm mt-1">{s.detailUr}</p>
                {(s.menu || s.button) && (
                  <div className="flex flex-wrap gap-2 mt-3">
                    {s.menu && <span className="badge bg-blue-100 text-blue-800">📂 Menu: {s.menu}</span>}
                    {s.button && <span className="badge bg-green-100 text-green-800">🔘 Button: {s.button}</span>}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="card p-5 bg-green-50 border-green-200">
          <h4 className="font-semibold text-green-800 mb-3">✓ Ye Karein</h4>
          <ul className="space-y-2 text-sm text-green-900">
            {guide.dosDonts.map((d, i) => <li key={i}>• {d.do}</li>)}
          </ul>
        </div>
        <div className="card p-5 bg-red-50 border-red-200">
          <h4 className="font-semibold text-red-800 mb-3">✗ Ye Na Karein</h4>
          <ul className="space-y-2 text-sm text-red-900">
            {guide.dosDonts.map((d, i) => <li key={i}>• {d.dont}</li>)}
          </ul>
        </div>
      </div>
    </div>
  );
}

export default function HelpPageContent({ showLoginLink = true }: { showLoginLink?: boolean }) {
  const [tab, setTab] = useState<Tab>('run');
  const [selectedRole, setSelectedRole] = useState<UserRole>('RECEPTIONIST');

  const selectedGuide = ALL_ROLE_GUIDES.find((g) => g.role === selectedRole)!;

  const tabs: { key: Tab; label: string; icon: typeof Play }[] = [
    { key: 'run', label: 'Software Chalana', icon: Terminal },
    { key: 'login', label: 'Login Kaise Karein', icon: LogIn },
    { key: 'roles', label: 'Har Role Ki Guide', icon: Users },
    { key: 'flow', label: 'Din Bhar Ka Kaam', icon: Clock },
    { key: 'help', label: 'Masail Hal', icon: AlertCircle },
  ];

  return (
    <div className="max-w-5xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold flex items-center gap-3">
          <BookOpen className="w-8 h-8 text-clinic-600" />
          Smart Clinic — User Guide
        </h1>
        <p className="text-slate-600 mt-2 text-lg">
          Software kaise chalayein aur Nurse, Staff, Doctor, Lab, Admin — sab kaise use karein
        </p>
        {showLoginLink && (
          <Link to="/login" className="btn-primary mt-4 inline-flex items-center gap-2">
            <LogIn className="w-4 h-4" /> Ab Login Karein
          </Link>
        )}
      </div>

      <div className="flex gap-2 mb-8 overflow-x-auto pb-2">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-medium whitespace-nowrap transition-all ${
              tab === t.key ? 'bg-clinic-600 text-white shadow-md' : 'bg-white border border-slate-200 hover:border-clinic-300'
            }`}
          >
            <t.icon className="w-4 h-4" /> {t.label}
          </button>
        ))}
      </div>

      {tab === 'run' && (
        <div className="space-y-6">
          <div className="card p-6 bg-amber-50 border-amber-200">
            <h2 className="font-bold text-lg text-amber-900 flex items-center gap-2">
              <AlertCircle className="w-5 h-5" />
              Zaroori: Software chalne ke liye 2 terminals chahiye
            </h2>
            <p className="text-amber-800 mt-2 text-sm">
              Agar aap sirf <strong>use</strong> karna chahte hain (nurse/doctor/reception) — admin se kahin wo pehle server start kare.
              Agar aap <strong>admin/IT</strong> hain — neeche steps follow karein.
            </p>
          </div>

          <div className="card p-6">
            <h2 className="font-bold text-lg mb-4 flex items-center gap-2">
              <Terminal className="w-5 h-5 text-clinic-600" />
              Pehli Baar Setup (Sirf ek baar)
            </h2>
            {HOW_TO_RUN.firstTime.map((item) => (
              <div key={item.step} className="mb-4 p-4 bg-slate-50 rounded-xl">
                <p className="font-medium mb-2">Step {item.step}: {item.title}</p>
                <code className="block p-2 bg-slate-900 text-green-400 rounded text-sm">{item.cmd}</code>
                <code className="block p-2 bg-slate-900 text-green-400 rounded text-sm mt-1">{item.cmd2}</code>
                {item.cmd3 && <code className="block p-2 bg-slate-900 text-green-400 rounded text-sm mt-1">{item.cmd3}</code>}
              </div>
            ))}
          </div>

          <div className="card p-6">
            <h2 className="font-bold text-lg mb-4 flex items-center gap-2">
              <Play className="w-5 h-5 text-emerald-600" />
              Rozana Subah Ye Karein (Har din)
            </h2>
            {HOW_TO_RUN.daily.map((item) => (
              <div key={item.step} className="mb-4 p-4 border border-emerald-200 bg-emerald-50/50 rounded-xl">
                <p className="font-semibold text-emerald-900">Step {item.step}: {item.title}</p>
                <code className="block p-2 bg-slate-900 text-green-400 rounded text-sm mt-2">{item.cmd}</code>
                <code className="block p-2 bg-slate-900 text-green-400 rounded text-sm mt-1">{item.cmd2}</code>
                <p className="text-sm text-emerald-700 mt-2">💡 {item.note}</p>
              </div>
            ))}
          </div>

          <div className="card p-6">
            <h2 className="font-bold mb-3 flex items-center gap-2"><Monitor className="w-5 h-5" /> Browser mein kholein</h2>
            <p className="text-2xl font-mono text-clinic-600">{LOGIN_INFO.url}</p>
            <p className="text-slate-500 mt-2">Band karne ke liye: dono terminals mein <kbd className="px-2 py-1 bg-slate-200 rounded text-sm">Ctrl + C</kbd></p>
          </div>
        </div>
      )}

      {tab === 'login' && (
        <div className="space-y-6">
          <div className="card p-6">
            <h2 className="font-bold text-lg mb-4">Login Kaise Karein — Sab Staff Ke Liye</h2>
            <ol className="space-y-4">
              <li className="flex gap-3">
                <span className="w-8 h-8 rounded-full bg-clinic-600 text-white flex items-center justify-center font-bold shrink-0">1</span>
                <div>
                  <p className="font-medium">Browser kholein (Chrome / Edge)</p>
                  <p className="text-clinic-600 font-mono">{LOGIN_INFO.url}</p>
                </div>
              </li>
              <li className="flex gap-3">
                <span className="w-8 h-8 rounded-full bg-clinic-600 text-white flex items-center justify-center font-bold shrink-0">2</span>
                <div>
                  <p className="font-medium">Apna Email likhein</p>
                  <p className="text-slate-500 text-sm">Admin ne jo email di hai — neeche table se apni role ka email dekhein</p>
                </div>
              </li>
              <li className="flex gap-3">
                <span className="w-8 h-8 rounded-full bg-clinic-600 text-white flex items-center justify-center font-bold shrink-0">3</span>
                <div>
                  <p className="font-medium">Password likhein</p>
                  <p className="font-mono">password123 <span className="text-slate-500 font-sans">(demo — production mein badal dein)</span></p>
                </div>
              </li>
              <li className="flex gap-3">
                <span className="w-8 h-8 rounded-full bg-clinic-600 text-white flex items-center justify-center font-bold shrink-0">4</span>
                <div>
                  <p className="font-medium">"Sign In" button dabayein</p>
                  <p className="text-slate-500 text-sm">Dashboard khulega — sidebar left side par menus hain</p>
                </div>
              </li>
            </ol>
          </div>

          <div className="card overflow-hidden">
            <div className="p-4 bg-clinic-600 text-white">
              <h3 className="font-bold">Har Role Ka Login — Copy Karein</h3>
            </div>
            <table className="w-full text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <th className="text-left p-4">Role / عہدہ</th>
                  <th className="text-left p-4">Email</th>
                  <th className="text-left p-4">Password</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {ALL_ROLE_GUIDES.map((g) => (
                  <tr key={g.role} className="hover:bg-slate-50">
                    <td className="p-4 font-medium">{g.label}</td>
                    <td className="p-4 font-mono text-xs">{g.email}</td>
                    <td className="p-4 font-mono">{g.password}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'roles' && (
        <div>
          <p className="text-slate-600 mb-4">Apni role select karein — poori step-by-step guide milegi:</p>
          <div className="flex flex-wrap gap-2 mb-6">
            {ALL_ROLE_GUIDES.map((g) => (
              <button
                key={g.role}
                onClick={() => setSelectedRole(g.role)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  selectedRole === g.role
                    ? 'bg-clinic-600 text-white'
                    : 'bg-white border border-slate-200 hover:bg-slate-50'
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>
          <RoleGuideDetail guide={selectedGuide} />
        </div>
      )}

      {tab === 'flow' && (
        <div className="space-y-6">
          <div className="card p-6">
            <h2 className="font-bold text-lg mb-4">Ek Din Mein Clinic Mein Kya Hota Hai</h2>
            <p className="text-slate-500 mb-6">Sab staff mil kar ye flow follow karte hain:</p>
            <div className="space-y-3">
              {DAILY_CLINIC_FLOW.map((item, i) => (
                <div key={i} className="flex gap-4 items-start p-4 bg-slate-50 rounded-xl">
                  <div className="text-sm font-mono text-clinic-600 w-24 shrink-0">{item.time}</div>
                  <div className="badge bg-clinic-100 text-clinic-800 shrink-0">{item.role}</div>
                  <p className="text-sm flex-1">{item.action}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="card p-6">
            <h2 className="font-bold text-lg mb-4">Patient Ka Poora Safar</h2>
            <div className="flex flex-wrap items-center gap-2">
              {['Reception: Register', '→', 'Book Appointment', '→', 'Check In', '→', 'Nurse: Vitals', '→', 'Doctor: Consult', '→', 'Lab: Tests', '→', 'Billing', '→', 'Done'].map((s, i) =>
                s === '→' ? <ChevronRight key={i} className="w-4 h-4 text-slate-400" /> :
                <span key={i} className="px-3 py-2 bg-clinic-50 text-clinic-800 rounded-lg text-sm font-medium">{s}</span>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'help' && (
        <div className="space-y-4">
          <h2 className="font-bold text-lg">Aam Masail aur Hal</h2>
          {COMMON_PROBLEMS.map((item, i) => (
            <div key={i} className="card p-5">
              <p className="font-semibold text-red-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4" /> {item.problem}
              </p>
              <p className="text-slate-700 mt-2 text-sm"><strong>Hal:</strong> {item.solution}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// Public page (login se pehle bhi)
export function PublicHelpPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-clinic-700 text-white p-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Stethoscope className="w-6 h-6" />
            <span className="font-bold">Smart Clinic — User Guide</span>
          </div>
          <Link to="/login" className="text-sm bg-white/20 hover:bg-white/30 px-4 py-2 rounded-lg">
            Login Page
          </Link>
        </div>
      </header>
      <main className="p-6 md:p-10">
        <HelpPageContent showLoginLink={true} />
      </main>
    </div>
  );
}

// Logged-in page (sidebar se)
export default function GuidePage() {
  return (
    <div>
      <HelpPageContent showLoginLink={false} />
    </div>
  );
}
