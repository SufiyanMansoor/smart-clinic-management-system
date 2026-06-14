import { useEffect, useState } from 'react';
import { Wifi, WifiOff } from 'lucide-react';

const API_ROOT = import.meta.env.VITE_API_URL?.replace(/\/$/, '') || '';

export default function ApiStatus() {
  const [online, setOnline] = useState<boolean | null>(null);

  useEffect(() => {
    const check = async () => {
      try {
        const url = API_ROOT ? `${API_ROOT}/health` : '/health';
        const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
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
    <div className="fixed bottom-4 right-4 z-50 flex items-center gap-2 px-4 py-3 bg-red-600 text-white rounded-xl shadow-lg text-sm animate-pulse">
      <WifiOff className="w-4 h-4" />
      <span>Server offline — backend start karein ya admin se contact karein</span>
    </div>
  );
}
