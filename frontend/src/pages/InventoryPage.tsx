import { useEffect, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { api } from '../lib/api';

export default function InventoryPage() {
  const [items, setItems] = useState<Record<string, unknown>[]>([]);

  useEffect(() => {
    api.getInventory().then(setItems).catch(console.error);
  }, []);

  const alertColor = (alert?: string) => {
    if (alert === 'out') return 'bg-red-100 text-red-700';
    if (alert === 'critical') return 'bg-red-50 text-red-600';
    if (alert === 'low') return 'bg-amber-100 text-amber-700';
    return 'bg-green-100 text-green-700';
  };

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Inventory Management</h1>
        <p className="text-slate-500">Real-time stock levels with smart reorder alerts</p>
      </div>

      <div className="card overflow-hidden">
        <table className="w-full">
          <thead className="bg-slate-50 border-b">
            <tr>
              <th className="text-left px-6 py-3 text-xs font-medium text-slate-500 uppercase">SKU</th>
              <th className="text-left px-6 py-3 text-xs font-medium text-slate-500 uppercase">Item</th>
              <th className="text-left px-6 py-3 text-xs font-medium text-slate-500 uppercase">Category</th>
              <th className="text-left px-6 py-3 text-xs font-medium text-slate-500 uppercase">Quantity</th>
              <th className="text-left px-6 py-3 text-xs font-medium text-slate-500 uppercase">Reorder Level</th>
              <th className="text-left px-6 py-3 text-xs font-medium text-slate-500 uppercase">Status</th>
              <th className="text-left px-6 py-3 text-xs font-medium text-slate-500 uppercase">Expiry</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((item) => (
              <tr key={item.id as string} className="hover:bg-slate-50">
                <td className="px-6 py-4 font-mono text-sm">{item.sku as string}</td>
                <td className="px-6 py-4 font-medium">{item.name as string}</td>
                <td className="px-6 py-4 text-sm capitalize">{item.category as string}</td>
                <td className="px-6 py-4">{item.quantity as number} {item.unit as string}</td>
                <td className="px-6 py-4">{item.reorderLevel as number}</td>
                <td className="px-6 py-4">
                  <span className={`badge ${alertColor(item.alert as string)}`}>
                    {(item.alert as string) === 'ok' || !item.alert ? 'In Stock' : (item.alert as string)}
                  </span>
                </td>
                <td className="px-6 py-4 text-sm">
                  {item.expiryDate ? new Date(item.expiryDate as string).toLocaleDateString() : '—'}
                  {item.daysToExpiry != null && (item.daysToExpiry as number) < 90 && (
                    <AlertTriangle className="w-4 h-4 text-amber-500 inline ml-1" />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
