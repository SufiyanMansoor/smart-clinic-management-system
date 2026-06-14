import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Calendar, Users, FlaskConical, Package,
  Cpu, LogOut, Stethoscope, CalendarPlus, BookOpen, Sparkles,
} from 'lucide-react';
import { useAuth } from '../lib/auth';
import { UserRole } from '../lib/api';

const ROLE_THEMES: Record<UserRole, { sidebar: string; accent: string; label: string }> = {
  DOCTOR: { sidebar: 'bg-clinic-900', accent: 'text-blue-400', label: 'Clinician Portal' },
  RECEPTIONIST: { sidebar: 'bg-emerald-900', accent: 'text-emerald-400', label: 'Front Desk' },
  NURSE: { sidebar: 'bg-teal-900', accent: 'text-teal-400', label: 'Nursing Station' },
  LAB_TECH: { sidebar: 'bg-purple-900', accent: 'text-purple-400', label: 'Lab & Imaging' },
  ADMIN: { sidebar: 'bg-slate-900', accent: 'text-amber-400', label: 'Administration' },
};

const NAV_ITEMS: { path: string; label: string; icon: typeof LayoutDashboard; roles: UserRole[] }[] = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard, roles: ['DOCTOR', 'RECEPTIONIST', 'NURSE', 'LAB_TECH', 'ADMIN'] },
  { path: '/appointments', label: 'Appointments', icon: Calendar, roles: ['DOCTOR', 'RECEPTIONIST', 'NURSE', 'ADMIN'] },
  { path: '/book', label: 'Book Appointment', icon: CalendarPlus, roles: ['RECEPTIONIST', 'ADMIN'] },
  { path: '/patients', label: 'Patients', icon: Users, roles: ['DOCTOR', 'RECEPTIONIST', 'NURSE', 'ADMIN'] },
  { path: '/lab', label: 'Lab Queue', icon: FlaskConical, roles: ['LAB_TECH', 'DOCTOR', 'ADMIN'] },
  { path: '/inventory', label: 'Inventory', icon: Package, roles: ['NURSE', 'LAB_TECH', 'ADMIN'] },
  { path: '/modules', label: 'Smart Modules', icon: Cpu, roles: ['ADMIN'] },
  { path: '/guide', label: 'User Guide', icon: BookOpen, roles: ['DOCTOR', 'RECEPTIONIST', 'NURSE', 'LAB_TECH', 'ADMIN'] },
  { path: '/smart', label: 'Smart Features', icon: Sparkles, roles: ['DOCTOR', 'RECEPTIONIST', 'NURSE', 'LAB_TECH', 'ADMIN'] },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const theme = ROLE_THEMES[user!.role];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = NAV_ITEMS.filter((item) => item.roles.includes(user!.role));

  return (
    <div className="min-h-screen flex">
      <aside className={`w-64 ${theme.sidebar} text-white flex flex-col`}>
        <div className="p-6 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/10 rounded-lg flex items-center justify-center">
              <Stethoscope className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-bold text-lg">Smart Clinic</h1>
              <p className={`text-xs ${theme.accent}`}>{theme.label}</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          {navItems.map(({ path, label, icon: Icon }) => (
            <NavLink
              key={path}
              to={path}
              end={path === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-2.5 rounded-lg transition-colors ${
                  isActive ? 'bg-white/15 text-white' : 'text-white/70 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <Icon className="w-5 h-5" />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-white/10">
          <div className="px-4 py-2 mb-2">
            <p className="font-medium text-sm">{user!.firstName} {user!.lastName}</p>
            <p className="text-xs text-white/60">{user!.role.replace('_', ' ')}</p>
            <p className="text-xs text-white/40 mt-1">{user!.clinicName || user!.organizationName}</p>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 w-full px-4 py-2.5 rounded-lg text-white/70 hover:bg-white/10 hover:text-white transition-colors"
          >
            <LogOut className="w-5 h-5" />
            Sign Out
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-auto">
        <div className="p-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
