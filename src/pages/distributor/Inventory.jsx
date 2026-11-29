import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../lib/api';
import { getImageUrl } from '../../lib/cloudinary';
import { useToast } from '../../components/Toast';
import LoadingSpinner from '../../components/LoadingSpinner';

export default function DistributorInventory() {
  const { notify } = useToast();
  const [loading, setLoading] = useState(true);
  const [inventory, setInventory] = useState([]);
  const [history, setHistory] = useState([]);
  const [txnFilter, setTxnFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState('stock');

  useEffect(() => {
    loadInventory();
  }, []);

  useEffect(() => {
    if (tab === 'ledger') loadHistory(txnFilter);
  }, [tab, txnFilter]);

  const loadInventory = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/api/distributor/inventory');
      setInventory(data.items || []);
    } catch {
      notify('Failed to load inventory', 'error');
    } finally {
      setLoading(false);
    }
  };

  const loadHistory = async (type = 'ALL') => {
    try {
      const { data } = await api.get('/api/distributor/inventory/history', { params: { type, limit: 50 } });
      setHistory(data.items || []);
    } catch {
      notify('Failed to load stock ledger history', 'error');
    }
  };

  const filtered = inventory.filter((item) => {
    if (!search.trim()) return true;
    const s = search.toLowerCase();
    return (
      (item.productName || '').toLowerCase().includes(s) ||
      (item.variantSku || '').toLowerCase().includes(s)
    );
  });

  const totalUnits = inventory.reduce((s, x) => s + Number(x.stock || 0), 0);

  if (loading) {
    return (
      <div className="py-16 flex justify-center">
        <LoadingSpinner text="Loading distributor inventory…" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-gray-900 mb-1">My Inventory (Read-Only)</h1>
          <p className="text-sm text-gray-500">
            System-managed stock ledger. Inventory cannot be edited manually — stock enters automatically when your wholesale purchase orders are marked Delivered.
          </p>
        </div>
        <Link
          to="/distributor/dashboard/shop"
          className="px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-black uppercase tracking-wider"
        >
          + Buy Wholesale Stock
        </Link>
      </div>

      {/* Info Banner */}
      <div className="bg-indigo-50 border border-indigo-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs font-bold text-indigo-800">
          🔒 Read-Only Ledger • Total Stock In Hand: <span className="font-black text-base ml-1">{totalUnits.toLocaleString()} units</span> across {inventory.filter((x) => x.stock > 0).length} active SKUs
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setTab('stock')}
            className={`px-4 py-2 rounded-xl text-xs font-black uppercase ${
              tab === 'stock' ? 'bg-indigo-600 text-white' : 'bg-white text-gray-700 border border-indigo-200'
            }`}
          >
            Current Stock
          </button>
          <button
            onClick={() => setTab('ledger')}
            className={`px-4 py-2 rounded-xl text-xs font-black uppercase ${
              tab === 'ledger' ? 'bg-indigo-600 text-white' : 'bg-white text-gray-700 border border-indigo-200'
            }`}
          >
            Stock Ledger
          </button>
        </div>
      </div>

      {tab === 'stock' ? (
        <>
          <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter inventory by product name or SKU..."
              className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-medium outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {filtered.length === 0 ? (
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-12 text-center text-gray-500">
              No inventory items found yet. Purchase wholesale stock from Admin to populate your inventory upon delivery.
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50 text-[11px] font-black uppercase tracking-wider text-gray-500 border-b border-gray-100">
                    <th className="py-3.5 px-4">Product</th>
                    <th className="py-3.5 px-4">Variant / SKU</th>
                    <th className="py-3.5 px-4 text-right">Dist. Cost</th>
                    <th className="py-3.5 px-4 text-right">Retailer Rate</th>
                    <th className="py-3.5 px-4 text-right">Purchased</th>
                    <th className="py-3.5 px-4 text-right">Sold</th>
                    <th className="py-3.5 px-4 text-right">In Stock</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-sm">
                  {filtered.map((item) => (
                    <tr key={item._id} className="hover:bg-gray-50/70">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 rounded-lg bg-gray-50 flex items-center justify-center overflow-hidden flex-shrink-0">
                            {item.image ? <img src={getImageUrl(item.image)} alt="" className="h-full w-full object-contain" /> : '📦'}
                          </div>
                          <span className="font-bold text-gray-900">{item.productName}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs font-mono text-gray-600">
                        {item.variantSku || 'Base'}
                        {item.attributes && Object.keys(item.attributes).length > 0 && (
                          <div className="text-[11px] text-gray-400 font-sans">
                            {Object.entries(item.attributes).map(([k, v]) => `${k}: ${v}`).join(', ')}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right font-bold text-gray-700">₹{Number(item.distributorPrice || 0).toLocaleString()}</td>
                      <td className="py-3.5 px-4 text-right font-bold text-indigo-600">₹{Number(item.retailerPrice || 0).toLocaleString()}</td>
                      <td className="py-3.5 px-4 text-right text-gray-600">{item.totalPurchased}</td>
                      <td className="py-3.5 px-4 text-right text-gray-600">{item.totalSold}</td>
                      <td className="py-3.5 px-4 text-right">
                        <span className={`inline-block px-3 py-1 rounded-full text-xs font-black ${
                          item.stock > 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                        }`}>
                          {item.stock}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {['ALL', 'PURCHASED', 'SOLD', 'RESTOCKED'].map((t) => (
              <button
                key={t}
                onClick={() => setTxnFilter(t)}
                className={`px-4 py-2 rounded-xl text-xs font-black uppercase ${
                  txnFilter === t ? 'bg-indigo-600 text-white' : 'bg-white border border-gray-200 text-gray-600'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 text-[11px] font-black uppercase tracking-wider text-gray-500 border-b border-gray-100">
                  <th className="py-3.5 px-4">Date</th>
                  <th className="py-3.5 px-4">Product</th>
                  <th className="py-3.5 px-4">Type</th>
                  <th className="py-3.5 px-4 text-right">Qty</th>
                  <th className="py-3.5 px-4 text-right">Before → After</th>
                  <th className="py-3.5 px-4">Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm">
                {history.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-gray-400">No ledger transactions found.</td>
                  </tr>
                ) : history.map((tx) => (
                  <tr key={tx._id}>
                    <td className="py-3 px-4 text-xs text-gray-500">{new Date(tx.createdAt).toLocaleString()}</td>
                    <td className="py-3 px-4 font-bold text-gray-900">
                      {tx.productName} {tx.variantSku ? <span className="text-xs font-mono text-gray-400">({tx.variantSku})</span> : ''}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`text-[10px] font-black px-2.5 py-1 rounded-full uppercase ${
                        tx.type === 'SOLD' ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'
                      }`}>
                        {tx.type}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-black">{tx.type === 'SOLD' ? `-${tx.quantity}` : `+${tx.quantity}`}</td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-gray-600">{tx.before} → {tx.after}</td>
                    <td className="py-3 px-4 text-xs text-gray-500">{tx.note || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
