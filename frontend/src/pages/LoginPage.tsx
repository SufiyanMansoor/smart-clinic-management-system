import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Stethoscope, BookOpen } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { useToast } from '../lib/toast';
import { ALL_ROLE_GUIDES } from '../data/userGuide';

export default function LoginPage() {
  const [email, setEmail] = useState('reception@healthfirst.com');
  const [password, setPassword] = useState('password123');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const { success, error: toastError } = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(email, password);
      success('Welcome back! Dashboard load ho raha hai...');
      navigate('/');
    } catch (err) {
      toastError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const quickLogin = (accountEmail: string) => {
    setEmail(accountEmail);
    setPassword('password123');
  };

  return (
    <div className="min-h-screen flex">
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-clinic-700 to-clinic-900 text-white p-12 flex-col justify-between">
        <div>
          <div className="flex items-center gap-3 mb-8">
            <Stethoscope className="w-10 h-10" />
            <span className="text-2xl font-bold">Smart Clinic</span>
          </div>
          <h2 className="text-3xl font-bold mb-4">Clinic Management System</h2>
          <p className="text-blue-200 text-lg max-w-md mb-8">
            Nurse, Receptionist, Doctor, Lab aur Admin — sab ke liye alag dashboard.
          </p>
          <Link
            to="/help"
            className="inline-flex items-center gap-2 bg-white text-clinic-700 px-6 py-3 rounded-xl font-semibold hover:bg-blue-50 transition-colors"
          >
            <BookOpen className="w-5 h-5" />
            User Guide — Software kaise chalayein?
          </Link>
        </div>
        <div className="text-sm text-blue-200">
          <p>Pehli baar? Guide mein setup aur har role ki instructions hain.</p>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          <h1 className="text-2xl font-bold mb-2">Sign In</h1>
          <p className="text-slate-600 mb-2">Apna staff account se login karein</p>
          <Link to="/help" className="text-clinic-600 text-sm hover:underline flex items-center gap-1 mb-6 lg:hidden">
            <BookOpen className="w-4 h-4" /> User Guide dekhein
          </Link>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label">Email</label>
              <input type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div>
              <label className="label">Password</label>
              <input type="password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>
            <button type="submit" className="btn-primary w-full" disabled={loading}>
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Signing in...
                </span>
              ) : 'Sign In'}
            </button>
          </form>

          <div className="mt-8">
            <p className="text-sm font-medium text-slate-700 mb-3">Quick Login — apni role par click karein:</p>
            <div className="space-y-2">
              {ALL_ROLE_GUIDES.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => quickLogin(acc.email)}
                  className="w-full text-left px-4 py-3 rounded-lg text-sm bg-slate-50 hover:bg-clinic-50 hover:ring-2 hover:ring-clinic-500 transition-all border border-slate-100"
                >
                  <span className="font-semibold block">{acc.label}</span>
                  <span className="text-slate-500 text-xs">{acc.email} • password123</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
