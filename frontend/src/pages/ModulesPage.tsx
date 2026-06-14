import { useEffect, useState } from 'react';
import { Upload, CheckCircle, XCircle, Play, Square, Shield } from 'lucide-react';
import { api } from '../lib/api';

export default function ModulesPage() {
  const [modules, setModules] = useState<Record<string, unknown>[]>([]);
  const [uploadJson, setUploadJson] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const load = () => api.getModules().then(setModules).catch(console.error);
  useEffect(() => { load(); }, []);

  const handleUpload = async () => {
    setError('');
    setMessage('');
    try {
      const manifest = JSON.parse(uploadJson);
      await api.uploadModule(manifest);
      setMessage('Module uploaded successfully. Run validation before activation.');
      setUploadJson('');
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    }
  };

  const handleValidate = async (id: string) => {
    const result = await api.validateModule(id);
    setMessage(`Validation ${(result as Record<string, string>).status}: sandbox tests passed`);
    load();
  };

  const handleActivate = async (id: string) => {
    await api.activateModule(id);
    setMessage('Module activated');
    load();
  };

  const handleDeactivate = async (id: string) => {
    await api.deactivateModule(id);
    setMessage('Module deactivated');
    load();
  };

  const sampleManifest = {
    manifest_version: '1.0',
    module_id: 'custom-triage-v1',
    name: 'Custom Triage Assistant',
    version: '1.0.0',
    author: 'Clinic Admin',
    permissions: ['read:patient_demographics', 'write:appointment.priority'],
    hooks: ['appointment.created', 'walkin.registered'],
    runtime: 'webhook',
    entrypoint: 'https://example.com/hook',
  };

  const statusIcon = (status: string) => {
    if (status === 'ACTIVE') return <CheckCircle className="w-5 h-5 text-green-500" />;
    if (status === 'FAILED') return <XCircle className="w-5 h-5 text-red-500" />;
    return <Shield className="w-5 h-5 text-amber-500" />;
  };

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Smart Module Manager</h1>
        <p className="text-slate-500">Upload, validate, sandbox, and activate smart features dynamically</p>
      </div>

      {message && <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg text-green-800 text-sm">{message}</div>}
      {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-800 text-sm">{error}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className="card p-6">
          <h2 className="font-semibold flex items-center gap-2 mb-4">
            <Upload className="w-5 h-5" /> Upload Smart Module
          </h2>
          <p className="text-sm text-slate-500 mb-4">
            Paste a JSON manifest or upload a .json / .scmspkg package. The system validates permissions, runs sandbox tests, then allows activation.
          </p>
          <textarea
            className="input font-mono text-xs mb-4"
            rows={12}
            placeholder="Paste module manifest JSON..."
            value={uploadJson}
            onChange={(e) => setUploadJson(e.target.value)}
          />
          <div className="flex gap-2">
            <button onClick={handleUpload} className="btn-primary flex items-center gap-2" disabled={!uploadJson.trim()}>
              <Upload className="w-4 h-4" /> Upload Module
            </button>
            <button onClick={() => setUploadJson(JSON.stringify(sampleManifest, null, 2))} className="btn-secondary">
              Load Sample
            </button>
          </div>
        </div>

        <div className="card p-6">
          <h2 className="font-semibold mb-4">Upload Pipeline</h2>
          <ol className="space-y-4 text-sm">
            {[
              { step: '1. Upload', desc: 'JSON manifest validated against schema & permission allowlist' },
              { step: '2. Validate', desc: 'Sandbox execution with synthetic data — no production PHI' },
              { step: '3. Activate', desc: 'Register hooks in event bus for org/clinic scope' },
              { step: '4. Monitor', desc: 'Audit log tracks all module actions' },
            ].map((s) => (
              <li key={s.step} className="flex gap-3">
                <span className="w-6 h-6 rounded-full bg-clinic-100 text-clinic-700 flex items-center justify-center text-xs font-bold shrink-0">
                  {s.step[0]}
                </span>
                <div>
                  <p className="font-medium">{s.step}</p>
                  <p className="text-slate-500">{s.desc}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="p-6 border-b">
          <h2 className="font-semibold">Installed Modules ({modules.length})</h2>
        </div>
        <table className="w-full">
          <thead className="bg-slate-50 border-b">
            <tr>
              <th className="text-left px-6 py-3 text-xs font-medium text-slate-500 uppercase">Status</th>
              <th className="text-left px-6 py-3 text-xs font-medium text-slate-500 uppercase">Module</th>
              <th className="text-left px-6 py-3 text-xs font-medium text-slate-500 uppercase">Version</th>
              <th className="text-left px-6 py-3 text-xs font-medium text-slate-500 uppercase">Runtime</th>
              <th className="text-left px-6 py-3 text-xs font-medium text-slate-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {modules.map((mod) => {
              const manifest = mod.manifest as Record<string, unknown>;
              return (
                <tr key={mod.id as string}>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      {statusIcon(mod.status as string)}
                      <span className="badge bg-slate-100">{mod.status as string}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <p className="font-medium">{mod.name as string}</p>
                    <p className="text-xs text-slate-500 font-mono">{mod.moduleId as string}</p>
                  </td>
                  <td className="px-6 py-4 text-sm">{mod.version as string}</td>
                  <td className="px-6 py-4 text-sm">{manifest?.runtime as string || 'builtin'}</td>
                  <td className="px-6 py-4 space-x-2">
                    {mod.status === 'UPLOADED' && (
                      <button onClick={() => handleValidate(mod.id as string)} className="btn-secondary text-xs py-1 px-2">Validate</button>
                    )}
                    {(mod.status === 'VALIDATED' || mod.status === 'INACTIVE') && (
                      <button onClick={() => handleActivate(mod.id as string)} className="btn-primary text-xs py-1 px-2 flex items-center gap-1 inline-flex">
                        <Play className="w-3 h-3" /> Activate
                      </button>
                    )}
                    {mod.status === 'ACTIVE' && (
                      <button onClick={() => handleDeactivate(mod.id as string)} className="btn-danger text-xs py-1 px-2 flex items-center gap-1 inline-flex">
                        <Square className="w-3 h-3" /> Deactivate
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
