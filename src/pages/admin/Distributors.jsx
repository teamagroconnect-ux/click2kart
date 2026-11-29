import React, { useState, useEffect } from 'react';
import api from '../../lib/api';
import { useToast } from '../../components/Toast';
import LoadingSpinner from '../../components/LoadingSpinner';
import PasswordConfirmModal from '../../components/PasswordConfirmModal';

export default function Distributors() {
  const { notify } = useToast();
  const [distributors, setDistributors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterTab, setFilterTab] = useState('all'); // all | active | pending

  // Create / Edit modal
  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    name: '', businessName: '', email: '', phone: '', password: '',
    gstNumber: '', panNumber: '', address: '', city: '', district: '', state: '', pincode: '',
    isActive: true
  });

  // Delete modal
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [toDelete, setToDelete] = useState(null);

  // View Details modal
  const [viewing, setViewing] = useState(null);
  const [viewLoading, setViewLoading] = useState(false);
  const [viewTab, setViewTab] = useState('inventory'); // inventory | purchaseOrders | routedOrders | retailers

  useEffect(() => {
    loadDistributors();
  }, []);

  const loadDistributors = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/api/distributor-accounts');
      setDistributors(Array.isArray(data) ? data : []);
    } catch {
      notify('Failed to load distributors', 'error');
    } finally {
      setLoading(false);
    }
  };

  const openView = async (dist) => {
    setViewing(dist);
    setViewTab('inventory');
    setViewLoading(true);
    try {
      const { data } = await api.get(`/api/distributor-accounts/${dist._id}`);
      setViewing(data);
    } catch {
      notify('Failed to load distributor details', 'error');
    } finally {
      setViewLoading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        const payload = { ...form };
        if (!payload.password) delete payload.password;
        await api.put(`/api/distributor-accounts/${editing._id}`, payload);
        notify('Distributor updated!', 'success');
      } else {
        await api.post('/api/distributor-accounts', form);
        notify('Distributor created!', 'success');
      }
      setShowAdd(false);
      setEditing(null);
      setForm({
        name: '', businessName: '', email: '', phone: '', password: '',
        gstNumber: '', panNumber: '', address: '', city: '', district: '', state: '', pincode: '',
        isActive: true
      });
      loadDistributors();
    } catch (err) {
      notify(err?.response?.data?.error || 'Failed to save distributor', 'error');
    }
  };

  const handleApprove = async (id, nextActive) => {
    try {
      await api.put(`/api/distributor-accounts/${id}/approve`, { isActive: nextActive, isVerified: nextActive });
      notify(nextActive ? 'Distributor approved & Distributor ID generated!' : 'Distributor deactivated', 'success');
      loadDistributors();
    } catch {
      notify('Approval action failed', 'error');
    }
  };

  const handleDeleteConfirm = async (password) => {
    if (!toDelete) return;
    try {
      await api.delete(`/api/distributor-accounts/${toDelete._id}`, { data: { password } });
      notify('Distributor deleted', 'success');
      setDeleteOpen(false);
      setToDelete(null);
      loadDistributors();
    } catch (err) {
      notify(err?.response?.data?.error || 'Failed to delete distributor', 'error');
    }
  };

  const filtered = distributors.filter((d) => {
    if (filterTab === 'active' && !d.isActive) return false;
    if (filterTab === 'pending' && d.isActive) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      (d.name || '').toLowerCase().includes(q) ||
      (d.businessName || '').toLowerCase().includes(q) ||
      (d.email || '').toLowerCase().includes(q) ||
      (d.phone || '').toLowerCase().includes(q) ||
      (d.inviteCode || '').toLowerCase().includes(q)
    );
  });

  if (loading) return <LoadingSpinner text="Loading distributors…" />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-gray-900">Distributor Network</h1>
          <p className="text-sm text-gray-500">
            Manage distributors, approvals, read-only inventory ledgers, wholesale POs, and routed retailer margins.
          </p>
        </div>
        <button
          onClick={() => {
            setEditing(null);
            setForm({
              name: '', businessName: '', email: '', phone: '', password: '',
              gstNumber: '', panNumber: '', address: '', city: '', district: '', state: '', pincode: '',
              isActive: true
            });
            setShowAdd(true);
          }}
          className="px-5 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black uppercase tracking-wider shadow-lg"
        >
          + Add Distributor
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          {[
            { id: 'all', label: `All (${distributors.length})` },
            { id: 'active', label: `Active (${distributors.filter((d) => d.isActive).length})` },
            { id: 'pending', label: `Pending (${distributors.filter((d) => !d.isActive).length})` }
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setFilterTab(t.id)}
              className={`px-4 py-2 rounded-xl text-xs font-black uppercase ${
                filterTab === t.id ? 'bg-indigo-600 text-white' : 'bg-gray-50 text-gray-600'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, business, Distributor ID..."
          className="w-full sm:w-72 bg-gray-50 border border-gray-200 rounded-xl px-4 py-2 text-xs font-bold outline-none"
        />
      </div>

      {/* Table */}
      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50 text-[10px] font-black uppercase tracking-wider text-gray-500 border-b border-gray-100">
              <th className="py-4 px-5">Distributor</th>
              <th className="py-4 px-4">Distributor ID</th>
              <th className="py-4 px-4 text-right">Stock Units</th>
              <th className="py-4 px-4 text-right">Linked Retailers</th>
              <th className="py-4 px-4 text-right">Routed Sales / Margin</th>
              <th className="py-4 px-4">Status</th>
              <th className="py-4 px-5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 text-sm">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-gray-400">No distributors found.</td>
              </tr>
            ) : filtered.map((d) => (
              <tr key={d._id} className="hover:bg-gray-50/70">
                <td className="py-4 px-5">
                  <div className="font-black text-gray-900">{d.name}</div>
                  {d.businessName && <div className="text-xs font-bold text-indigo-600">{d.businessName}</div>}
                  <div className="text-xs text-gray-500">{d.email} • {d.phone}</div>
                </td>
                <td className="py-4 px-4">
                  <span className="font-mono font-black text-sm px-3 py-1 rounded-lg bg-indigo-50 text-indigo-700">
                    {d.inviteCode || 'Pending'}
                  </span>
                </td>
                <td className="py-4 px-4 text-right">
                  <div className="font-black text-gray-900">{(d.inventoryUnits || 0).toLocaleString()}</div>
                  <div className="text-[11px] text-gray-400">{d.inventorySkus || 0} SKUs</div>
                </td>
                <td className="py-4 px-4 text-right font-black text-gray-800">{d.linkedRetailersCount || 0}</td>
                <td className="py-4 px-4 text-right">
                  <div className="font-black text-gray-900">₹{(d.routedSalesTotal || 0).toLocaleString()}</div>
                  <div className="text-[11px] font-bold text-emerald-600">
                    Margin: ₹{(d.marginEarned || 0).toLocaleString()} ({d.routedOrdersCount || 0} orders)
                  </div>
                </td>
                <td className="py-4 px-4">
                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase ${
                    d.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                  }`}>
                    {d.isActive ? 'Active' : 'Pending'}
                  </span>
                </td>
                <td className="py-4 px-5 text-right space-x-2 whitespace-nowrap">
                  <button
                    onClick={() => openView(d)}
                    className="px-3 py-1.5 rounded-xl bg-indigo-50 text-indigo-700 text-xs font-black hover:bg-indigo-100"
                  >
                    Inspect
                  </button>
                  <button
                    onClick={() => {
                      setEditing(d);
                      setForm({
                        name: d.name || '', businessName: d.businessName || '', email: d.email || '',
                        phone: d.phone || '', password: '', gstNumber: d.gstNumber || '',
                        panNumber: d.panNumber || '', address: d.address || '', city: d.city || '',
                        district: d.district || '', state: d.state || '', pincode: d.pincode || '',
                        isActive: !!d.isActive
                      });
                      setShowAdd(true);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-gray-100 text-gray-700 text-xs font-bold hover:bg-gray-200"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleApprove(d._id, !d.isActive)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                      d.isActive ? 'bg-amber-50 text-amber-700 hover:bg-amber-100' : 'bg-emerald-600 text-white hover:bg-emerald-700'
                    }`}
                  >
                    {d.isActive ? 'Deactivate' : 'Approve'}
                  </button>
                  <button
                    onClick={() => { setToDelete(d); setDeleteOpen(true); }}
                    className="px-3 py-1.5 rounded-xl bg-red-50 text-red-600 text-xs font-bold hover:bg-red-100"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add / Edit Modal */}
      {showAdd && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
          <form onSubmit={handleSave} className="bg-white rounded-3xl p-6 max-w-2xl w-full space-y-4 shadow-2xl my-auto">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="text-xl font-black text-gray-900">{editing ? 'Edit Distributor' : 'Create Distributor'}</h3>
              <button type="button" onClick={() => setShowAdd(false)} className="text-gray-400 hover:text-gray-700">✕</button>
            </div>
            <div className="grid sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="font-bold text-gray-500 uppercase">Full Name *</label>
                <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-1 w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 font-bold" />
              </div>
              <div>
                <label className="font-bold text-gray-500 uppercase">Business Name</label>
                <input value={form.businessName} onChange={(e) => setForm({ ...form, businessName: e.target.value })} className="mt-1 w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 font-bold" />
              </div>
              <div>
                <label className="font-bold text-gray-500 uppercase">Email *</label>
                <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="mt-1 w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 font-bold" />
              </div>
              <div>
                <label className="font-bold text-gray-500 uppercase">Phone *</label>
                <input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="mt-1 w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 font-bold" />
              </div>
              <div>
                <label className="font-bold text-gray-500 uppercase">{editing ? 'New Password (optional)' : 'Password *'}</label>
                <input type="password" required={!editing} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="mt-1 w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 font-bold" />
              </div>
              <div>
                <label className="font-bold text-gray-500 uppercase">GSTIN</label>
                <input value={form.gstNumber} onChange={(e) => setForm({ ...form, gstNumber: e.target.value.toUpperCase() })} className="mt-1 w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 font-bold" />
              </div>
              <div>
                <label className="font-bold text-gray-500 uppercase">City</label>
                <input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="mt-1 w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 font-bold" />
              </div>
              <div>
                <label className="font-bold text-gray-500 uppercase">State</label>
                <input value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className="mt-1 w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 font-bold" />
              </div>
              <div>
                <label className="font-bold text-gray-500 uppercase">District</label>
                <input value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} className="mt-1 w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 font-bold" />
              </div>
              <div>
                <label className="font-bold text-gray-500 uppercase">Pincode</label>
                <input value={form.pincode} maxLength={6} onChange={(e) => setForm({ ...form, pincode: e.target.value })} className="mt-1 w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 font-bold" />
              </div>
              <div className="sm:col-span-2">
                <label className="font-bold text-gray-500 uppercase">Address</label>
                <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="mt-1 w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 font-bold" />
              </div>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-bold text-gray-700">
              <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
              Active (Generates 4-digit Distributor ID immediately)
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowAdd(false)} className="px-4 py-2 rounded-xl bg-gray-100 text-xs font-bold">Cancel</button>
              <button type="submit" className="px-6 py-2 rounded-xl bg-indigo-600 text-white text-xs font-black uppercase">Save</button>
            </div>
          </form>
        </div>
      )}

      {/* Inspect Distributor Modal */}
      {viewing && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl p-6 max-w-5xl w-full space-y-5 shadow-2xl my-auto max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between border-b border-gray-100 pb-4">
              <div>
                <h3 className="text-2xl font-black text-gray-900">{viewing.name}</h3>
                <div className="text-xs text-gray-500">
                  {viewing.businessName ? `${viewing.businessName} • ` : ''}
                  Distributor ID: <span className="font-mono font-black text-indigo-700">{viewing.inviteCode || 'Pending'}</span> • {viewing.email}
                </div>
              </div>
              <button onClick={() => setViewing(null)} className="p-2 hover:bg-gray-100 rounded-xl text-gray-400">✕</button>
            </div>

            {viewLoading ? (
              <LoadingSpinner text="Loading distributor records…" />
            ) : (
              <>
                <div className="grid sm:grid-cols-4 gap-3">
                  <div className="bg-gray-50 rounded-2xl p-4">
                    <div className="text-[10px] font-black uppercase text-gray-400">Stock In Hand</div>
                    <div className="text-xl font-black text-gray-900">
                      {(viewing.inventory || []).reduce((s, x) => s + Number(x.stock || 0), 0)} units
                    </div>
                  </div>
                  <div className="bg-gray-50 rounded-2xl p-4">
                    <div className="text-[10px] font-black uppercase text-gray-400">Wholesale Purchased</div>
                    <div className="text-xl font-black text-purple-600">₹{Number(viewing.totalPurchased || 0).toLocaleString()}</div>
                  </div>
                  <div className="bg-gray-50 rounded-2xl p-4">
                    <div className="text-[10px] font-black uppercase text-gray-400">Routed Sales</div>
                    <div className="text-xl font-black text-indigo-600">₹{Number(viewing.totalSales || 0).toLocaleString()}</div>
                  </div>
                  <div className="bg-gray-50 rounded-2xl p-4">
                    <div className="text-[10px] font-black uppercase text-gray-400">Distributor Margin</div>
                    <div className="text-xl font-black text-emerald-600">₹{Number(viewing.totalMargin || 0).toLocaleString()}</div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {[
                    { id: 'inventory', label: `Read-Only Inventory (${(viewing.inventory || []).length})` },
                    { id: 'purchaseOrders', label: `Purchase Orders (${(viewing.purchaseOrders || []).length})` },
                    { id: 'routedOrders', label: `Routed Orders (${(viewing.routedOrders || []).length})` },
                    { id: 'retailers', label: `Linked Retailers (${(viewing.referredBusinesses || []).length})` }
                  ].map((t) => (
                    <button
                      key={t.id}
                      onClick={() => setViewTab(t.id)}
                      className={`px-4 py-2 rounded-xl text-xs font-black uppercase ${
                        viewTab === t.id ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                {viewTab === 'inventory' && (
                  <div className="space-y-2">
                    <div className="text-xs text-indigo-700 font-bold bg-indigo-50 p-3 rounded-xl">
                      Read-Only Ledger: Distributor inventory updates automatically when wholesale Purchase Orders reach Delivered/Fulfilled status.
                    </div>
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-gray-50 uppercase text-gray-500">
                          <th className="p-3">Product</th>
                          <th className="p-3">SKU</th>
                          <th className="p-3 text-right">Purchased</th>
                          <th className="p-3 text-right">Sold</th>
                          <th className="p-3 text-right">Current Stock</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {(viewing.inventory || []).map((inv) => (
                          <tr key={inv._id}>
                            <td className="p-3 font-bold">{inv.product?.name || 'Product'}</td>
                            <td className="p-3 font-mono">{inv.variantSku || 'Base'}</td>
                            <td className="p-3 text-right">{inv.totalPurchased}</td>
                            <td className="p-3 text-right">{inv.totalSold}</td>
                            <td className="p-3 text-right font-black text-emerald-700">{inv.stock}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {viewTab === 'purchaseOrders' && (
                  <div className="space-y-2">
                    {(viewing.purchaseOrders || []).map((po) => (
                      <div key={po._id} className="border rounded-xl p-3 flex justify-between text-xs">
                        <div>
                          <div className="font-black">PO #{String(po._id).slice(-6).toUpperCase()} • {po.status}</div>
                          <div className="text-gray-500">{new Date(po.createdAt).toLocaleString()} • {(po.items || []).length} items</div>
                        </div>
                        <div className="text-right">
                          <div className="font-black">₹{Number(po.totalEstimate || 0).toLocaleString()}</div>
                          <div className="text-[11px] font-bold text-emerald-600">{po.distributorStockAdded ? 'Stock Synced' : 'Pending Delivery'}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {viewTab === 'routedOrders' && (
                  <div className="space-y-2">
                    {(viewing.routedOrders || []).map((ro) => (
                      <div key={ro._id} className="border rounded-xl p-3 flex justify-between text-xs">
                        <div>
                          <div className="font-black">Order #{String(ro._id).slice(-6).toUpperCase()} • {ro.status}</div>
                          <div className="text-gray-500">Retailer: {ro.customer?.name} • {new Date(ro.createdAt).toLocaleString()}</div>
                        </div>
                        <div className="text-right">
                          <div className="font-black">₹{Number(ro.totalEstimate || 0).toLocaleString()}</div>
                          <div className="text-[11px] font-bold text-emerald-600">
                            Margin: ₹{Number(ro.distributorFinancials?.distributorMargin || 0).toLocaleString()}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {viewTab === 'retailers' && (
                  <div className="space-y-2">
                    {(viewing.referredBusinesses || []).map((r) => (
                      <div key={r._id} className="border rounded-xl p-3 flex justify-between text-xs">
                        <div>
                          <div className="font-black">{r.name}</div>
                          <div className="text-gray-500">{r.email} • {r.phone}</div>
                        </div>
                        <div className="font-bold text-gray-700">{r.kyc?.businessName || '-'}</div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      <PasswordConfirmModal
        open={deleteOpen}
        title="Delete Distributor"
        message={`Enter deletion password to remove distributor ${toDelete?.name || ''}:`}
        onConfirm={handleDeleteConfirm}
        onCancel={() => { setDeleteOpen(false); setToDelete(null); }}
      />
    </div>
  );
}
