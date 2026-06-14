import { useEffect, useState } from 'react';
import { api } from '../lib/api';

export default function LabPage() {
  const [orders, setOrders] = useState<Record<string, unknown>[]>([]);
  const [selected, setSelected] = useState<Record<string, unknown> | null>(null);
  const [resultJson, setResultJson] = useState('{"value": "normal", "units": "standard"}');
  const [critical, setCritical] = useState(false);

  const load = () => api.getLabOrders().then(setOrders).catch(console.error);
  useEffect(() => { load(); }, []);

  const submitResults = async () => {
    if (!selected) return;
    await api.submitLabResults(selected.id as string, { resultJson, critical, sampleId: `SMP-${Date.now()}` });
    setSelected(null);
    load();
  };

  const verify = async (id: string) => {
    await api.verifyLabOrder(id);
    load();
  };

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Laboratory Queue</h1>
        <p className="text-slate-500">Process orders, enter results, and verify releases</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card divide-y divide-slate-100">
          {orders.length === 0 ? (
            <p className="p-6 text-slate-500">No lab orders in queue</p>
          ) : (
            orders.map((order) => {
              const enc = order.encounter as Record<string, unknown>;
              const apt = enc?.appointment as Record<string, unknown>;
              const patient = apt?.patient as Record<string, string>;
              return (
                <div key={order.id as string} className="p-4 flex items-center justify-between hover:bg-slate-50">
                  <div>
                    <p className="font-medium">{order.testName as string}</p>
                    <p className="text-sm text-slate-500">{patient?.firstName} {patient?.lastName}</p>
                    <span className={`badge mt-1 ${order.status === 'VERIFIED' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                      {order.status as string}
                    </span>
                  </div>
                  <div className="space-x-2">
                    {order.status === 'PENDING' && (
                      <button onClick={() => setSelected(order)} className="btn-primary text-xs py-1 px-2">Enter Results</button>
                    )}
                    {order.status === 'COMPLETED' && (
                      <button onClick={() => verify(order.id as string)} className="btn-primary text-xs py-1 px-2">Verify</button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {selected && (
          <div className="card p-6 space-y-4">
            <h2 className="font-semibold">Enter Results — {selected.testName as string}</h2>
            <div>
              <label className="label">Result JSON</label>
              <textarea className="input font-mono text-sm" rows={6} value={resultJson} onChange={(e) => setResultJson(e.target.value)} />
            </div>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={critical} onChange={(e) => setCritical(e.target.checked)} />
              <span className="text-sm">Critical value — notify ordering clinician</span>
            </label>
            <div className="flex gap-2">
              <button onClick={submitResults} className="btn-primary">Submit Results</button>
              <button onClick={() => setSelected(null)} className="btn-secondary">Cancel</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
