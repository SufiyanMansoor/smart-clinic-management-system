import { useEffect, useState } from 'react';
import { WifiOff, ExternalLink } from 'lucide-react';

const API_ROOT = import.meta.env.VITE_API_URL?.replace(/\/$/, '') || '';
const IS_LIVE = import.meta.env.PROD && !API_ROOT;

export default function ApiStatus() {
  const [online, setOnline] = useState<boolean | null>(null);

  useEffect(() => {
    if (!API_ROOT) {
      setOnline(false);
      return;
    }
    const check = async () => {
      try {
        const res = await fetch(`${API_ROOT}/health`, { signal: AbortSignal.timeout(8000) });
        setOnline(res.ok);
      } catch {
        setOnline(false);
      }
    };
    check();
    const id = setInterval(check, 30000);
    return () => clearInterval(id);
  }, []);

  if (online === null || online) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 max-w-sm flex flex-col gap-2 px-4 py-3 bg-slate-900 text-white rounded-xl shadow-xl text-sm">
      <div className="flex items-center gap-2">
        <WifiOff className="w-4 h-4 text-red-400 shrink-0" />
        <span className="font-medium">Backend server offline</span>
      </div>
      <p className="text-slate-300 text-xs leading-relaxed">
        {IS_LIVE
          ? 'Live demo ke liye backend Render par deploy karein. README mein steps hain.'
          : 'Local use: backend folder mein npm run dev chalayein (port 3001).'}
      </p>
      {IS_LIVE && (
        <a
          href="https://github.com/SufiyanMansoor/smart-clinic-management-system#step-3-deploy-backend-on-render-free"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-xs text-blue-300 hover:text-blue-200"
        >
          Deploy guide <ExternalLink className="w-3 h-3" />
        </a>
      )}
    </div>
  );
}
