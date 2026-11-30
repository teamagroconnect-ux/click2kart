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
  const [pageSection, setPageSection] = useState('directory'); // directory | payouts | ledger

  // Payouts & Easy Split state
  const [payoutDistributors, setPayoutDistributors] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [syncingId, setSyncingId] = useState('');
  const [payoutModal, setPayoutModal] = useState(null);
  const [payoutAmount, setPayoutAmount] = useState('');
  const [payoutRef, setPayoutRef] = useState('');
  const [payoutNote, setPayoutNote] = useState('');
  const [paying, setPaying] = useState(false);

  const [deductModal, setDeductModal] = useState(null);
  const [deductAmount, setDeductAmount] = useState('');
  const [deductNote, setDeductNote] = useState('');
  const [deducting, setDeducting] = useState(false);

  // Review Pickup Approval modal
  const [reviewingPickupDist, setReviewingPickupDist] = useState(null);
  const [pickupActionLoading, setPickupActionLoading] = useState(false);

  // Create / Edit modal
  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    name: '', businessName: '', legalBusinessName: '', email: '', phone: '', password: '',
    gstNumber: '', panNumber: '', upiId: '', address: '', city: '', district: '', state: '', pincode: '',
    isActive: true, splitPayoutEnabled: true
  });

  // Delete modal
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [toDelete, setToDelete] = useState(null);

  // View Details modal
  const [viewing, setViewing] = useState(null);
  const [viewLoading, setViewLoading] = useState(false);
  const [viewTab, setViewTab] = useState('inventory'); // inventory | purchaseOrders | routedOrders | retailers | wallet

  useEffect(() => {
    loadAll();
  }, []);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [distRes, payoutRes, txRes] = await Promise.all([
        api.get('/api/distributor-accounts'),
        api.get('/api/distributor-accounts/payouts/list'),
        api.get('/api/distributor-accounts/payouts/transactions')
      ]);
      setDistributors(Array.isArray(distRes.data) ? distRes.data : []);
      setPayoutDistributors(Array.isArray(payoutRes.data) ? payoutRes.data : []);
      setTransactions(Array.isArray(txRes.data) ? txRes.data : []);
    } catch {
      notify('Failed to load distributors', 'error');
    } finally {
      setLoading(false);
    }
  };

  const loadDistributors = loadAll;

  const handleSyncRazorpay = async (id) => {
    setSyncingId(id);
    try {
      const { data } = await api.post(`/api/distributor-accounts/${id}/razorpay-sync`);
      if (data.razorpay?.success) {
        notify(`Razorpay Linked Account synced (${data.distributor?.razorpayAccountStatus || 'PENDING'})`, 'success');
      } else {
        notify(data.razorpay?.error || 'Could not sync Razorpay Linked Account', 'error');
      }
      await loadAll();
      if (viewing?._id === id && data.distributor) {
        setViewing((prev) => ({ ...prev, ...data.distributor }));
      }
    } catch (err) {
      notify(err?.response?.data?.error || 'Razorpay sync failed', 'error');
    } finally {
      setSyncingId('');
    }
  };

  const handleProcessPayout = async (e) => {
    e.preventDefault();
    if (!payoutModal) return;
    const amt = Number(payoutAmount);
    if (!amt || amt <= 0) return notify('Enter a valid payout amount', 'error');
    setPaying(true);
    try {
      await api.post('/api/distributor-accounts/payouts/pay', {
        distributorId: payoutModal._id,
        amount: amt,
        referenceId: payoutRef,
        note: payoutNote || 'Manual Admin Payout'
      });
      notify('Payout recorded & settled!', 'success');
      setPayoutModal(null);
      await loadAll();
    } catch (err) {
      notify(err?.response?.data?.message || 'Payout failed', 'error');
    } finally {
      setPaying(false);
    }
  };

  const handleProcessDeduct = async (e) => {
    e.preventDefault();
    if (!deductModal) return;
    const amt = Number(deductAmount);
    if (!amt || amt <= 0) return notify('Enter a valid deduction amount', 'error');
    setDeducting(true);
    try {
      await api.post('/api/distributor-accounts/payouts/deduct', {
        distributorId: deductModal._id,
        amount: amt,
        note: deductNote || 'Wallet deduction by Admin'
      });
      notify('Wallet deduction recorded!', 'success');
      setDeductModal(null);
      await loadAll();
    } catch (err) {
      notify(err?.response?.data?.message || 'Deduction failed', 'error');
    } finally {
      setDeducting(false);
    }
  };

  const handleApprovePickup = async (distId) => {
    setPickupActionLoading(true);
    try {
      const { data } = await api.put(`/api/distributor-accounts/${distId}/approve-pickup`);
      notify(data?.message || 'Pickup location approved & activated!', 'success');
      setReviewingPickupDist(null);
      await loadAll();
    } catch (err) {
      notify(err?.response?.data?.message || err?.response?.data?.error || 'Failed to approve pickup location', 'error');
    } finally {
      setPickupActionLoading(false);
    }
  };

  const handleRejectPickup = async (distId) => {
    setPickupActionLoading(true);
    try {
      const { data } = await api.put(`/api/distributor-accounts/${distId}/reject-pickup`);
      notify(data?.message || 'Pickup address change rejected', 'info');
      setReviewingPickupDist(null);
      await loadAll();
    } catch (err) {
      notify(err?.response?.data?.message || err?.response?.data?.error || 'Failed to reject pickup request', 'error');
    } finally {
      setPickupActionLoading(false);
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
          <h1 className="text-3xl font-black text-gray-900">Distributor Network & Easy Split</h1>
          <p className="text-sm text-gray-500">
            Manage distributors, approvals, Razorpay Route Linked Accounts, payouts, read-only stock, and routed orders.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'directory', label: 'Distributors' },
            { id: 'payouts', label: `Payouts & Easy Split (${payoutDistributors.filter((x) => x.walletPending > 0 || x.onHoldAmount > 0).length})` },
            { id: 'ledger', label: `Wallet Ledger (${transactions.length})` }
          ].map((sec) => (
            <button
              key={sec.id}
              onClick={() => setPageSection(sec.id)}
              className={`px-4 py-2.5 rounded-2xl text-xs font-black uppercase tracking-wider transition ${
                pageSection === sec.id
                  ? 'bg-gray-900 text-white shadow'
                  : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
              }`}
            >
              {sec.label}
            </button>
          ))}
          <button
            onClick={() => {
              setEditing(null);
              setForm({
                name: '', businessName: '', legalBusinessName: '', email: '', phone: '', password: '',
                gstNumber: '', panNumber: '', upiId: '', address: '', city: '', district: '', state: '', pincode: '',
                isActive: true, splitPayoutEnabled: true
              });
              setShowAdd(true);
            }}
            className="px-5 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black uppercase tracking-wider shadow-lg"
          >
            + Add Distributor
          </button>
        </div>
      </div>

      {/* Filters */}
      {pageSection === 'directory' && (
        <>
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
                  <th className="py-4 px-4">Status & Easy Split</th>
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
                    <td className="py-4 px-4 space-y-1">
                      <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                        d.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                      }`}>
                        {d.isActive ? 'Active' : 'Pending'}
                      </span>
                      <div>
                        <span className={`inline-block px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${
                          d.razorpayAccountStatus === 'ACTIVATED'
                            ? 'bg-indigo-50 text-indigo-700'
                            : d.razorpayAccountStatus === 'PENDING'
                            ? 'bg-amber-50 text-amber-700'
                            : d.razorpayAccountStatus === 'FAILED' || d.razorpayAccountStatus === 'NEEDS_CLARIFICATION'
                            ? 'bg-rose-50 text-rose-700'
                            : 'bg-gray-100 text-gray-500'
                        }`}>
                          RZP: {d.razorpayAccountStatus || 'NOT_CREATED'}
                        </span>
                      </div>
                      {d.pickupAddressStatus === 'PENDING_APPROVAL' && (
                        <div>
                          <span className="inline-block px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-amber-100 text-amber-800">
                            ⏳ Pickup Change Pending
                          </span>
                        </div>
                      )}
                      {d.pickupAddressStatus === 'ACTIVE' && d.pickupAddress?.city && (
                        <div className="text-[10px] text-gray-400">
                          Pickup: {d.pickupAddress.city} ({d.pickupAddress.pincode})
                        </div>
                      )}
                    </td>
                    <td className="py-4 px-5 text-right space-x-2 whitespace-nowrap">
                      {d.pickupAddressStatus === 'PENDING_APPROVAL' && (
                        <button
                          onClick={() => setReviewingPickupDist(d)}
                          className="px-3 py-1.5 rounded-xl bg-amber-500 text-white text-xs font-black hover:bg-amber-600"
                        >
                          Review Pickup
                        </button>
                      )}
                      <button
                        onClick={() => openView(d)}
                        className="px-3 py-1.5 rounded-xl bg-indigo-50 text-indigo-700 text-xs font-black hover:bg-indigo-100"
                      >
                        Inspect
                      </button>
                      <button
                        onClick={() => handleSyncRazorpay(d._id)}
                        disabled={syncingId === d._id}
                        className="px-3 py-1.5 rounded-xl bg-purple-50 text-purple-700 text-xs font-black hover:bg-purple-100 disabled:opacity-50"
                      >
                        {syncingId === d._id ? 'Syncing…' : 'Sync RZP'}
                      </button>
                      <button
                        onClick={() => {
                          setEditing(d);
                          setForm({
                            name: d.name || '', businessName: d.businessName || '', legalBusinessName: d.legalBusinessName || '',
                            email: d.email || '', phone: d.phone || '', password: '', gstNumber: d.gstNumber || '',
                            panNumber: d.panNumber || '', upiId: d.upiId || '', address: d.address || '', city: d.city || '',
                            district: d.district || '', state: d.state || '', pincode: d.pincode || '',
                            isActive: !!d.isActive, splitPayoutEnabled: d.splitPayoutEnabled !== false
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
        </>
      )}

      {pageSection === 'payouts' && (
        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-x-auto">
          <div className="p-5 border-b border-gray-100 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-black text-gray-900">Distributor Settlements & Easy Split Status</h2>
              <p className="text-xs text-gray-500">Sync Razorpay Route linked accounts, inspect on-hold escrow splits, or process manual Bank/UPI payouts.</p>
            </div>
          </div>
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 text-[10px] font-black uppercase tracking-wider text-gray-500 border-b border-gray-100">
                <th className="py-3.5 px-5">Distributor</th>
                <th className="py-3.5 px-4">Bank / PAN</th>
                <th className="py-3.5 px-4">Razorpay Route</th>
                <th className="py-3.5 px-4 text-right">Escrow On-Hold</th>
                <th className="py-3.5 px-4 text-right">Pending Payout</th>
                <th className="py-3.5 px-4 text-right">Total Settled</th>
                <th className="py-3.5 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-xs">
              {payoutDistributors.map((d) => (
                <tr key={d._id} className="hover:bg-gray-50/70">
                  <td className="py-4 px-5">
                    <div className="font-black text-gray-900 text-sm">{d.businessName || d.name}</div>
                    <div className="text-gray-500">{d.name} • ID: <span className="font-mono font-bold text-indigo-700">{d.inviteCode || '----'}</span></div>
                  </td>
                  <td className="py-4 px-4">
                    {d.bankAccount?.accountNumber ? (
                      <div className="font-semibold text-gray-800">
                        {d.bankAccount.bankName || 'Bank'} • ****{String(d.bankAccount.accountNumber).slice(-4)} ({d.bankAccount.ifscCode})
                      </div>
                    ) : (
                      <span className="text-amber-600 font-bold">No Bank Account</span>
                    )}
                    <div className="text-[11px] text-gray-400">
                      PAN: {d.panNumber || 'Missing'} {d.upiId ? `• UPI: ${d.upiId}` : ''}
                    </div>
                  </td>
                  <td className="py-4 px-4">
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                      d.razorpayAccountStatus === 'ACTIVATED'
                        ? 'bg-emerald-100 text-emerald-700'
                        : d.razorpayAccountStatus === 'PENDING'
                        ? 'bg-amber-100 text-amber-700'
                        : d.razorpayAccountStatus === 'FAILED' || d.razorpayAccountStatus === 'NEEDS_CLARIFICATION'
                        ? 'bg-rose-100 text-rose-700'
                        : 'bg-gray-100 text-gray-600'
                    }`}>
                      {d.razorpayAccountStatus || 'NOT_CREATED'}
                    </span>
                    {d.razorpayAccountId && <div className="text-[10px] font-mono text-gray-500 mt-1">{d.razorpayAccountId}</div>}
                    {d.razorpayLastError && <div className="text-[10px] text-rose-600 mt-0.5 max-w-[200px] truncate" title={d.razorpayLastError}>{d.razorpayLastError}</div>}
                  </td>
                  <td className="py-4 px-4 text-right font-black text-indigo-700">
                    ₹{Number(d.onHoldAmount || 0).toLocaleString()}
                    {d.onHoldCount > 0 && <div className="text-[10px] font-semibold text-gray-400">{d.onHoldCount} orders</div>}
                  </td>
                  <td className="py-4 px-4 text-right font-black text-amber-700">₹{Number(d.walletPending || 0).toLocaleString()}</td>
                  <td className="py-4 px-4 text-right font-black text-emerald-700">₹{Number(d.walletPaid || 0).toLocaleString()}</td>
                  <td className="py-4 px-5 text-right space-x-1.5 whitespace-nowrap">
                    <button
                      onClick={() => handleSyncRazorpay(d._id)}
                      disabled={syncingId === d._id}
                      className="px-3 py-1.5 rounded-xl bg-indigo-50 text-indigo-700 font-black hover:bg-indigo-100 disabled:opacity-50"
                    >
                      {syncingId === d._id ? 'Syncing…' : 'Sync RZP'}
                    </button>
                    <button
                      onClick={() => {
                        setPayoutModal(d);
                        setPayoutAmount(d.walletPending > 0 ? String(d.walletPending) : '');
                        setPayoutRef('');
                        setPayoutNote('');
                      }}
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-black hover:bg-emerald-700"
                    >
                      Pay Out
                    </button>
                    <button
                      onClick={() => {
                        setDeductModal(d);
                        setDeductAmount('');
                        setDeductNote('');
                      }}
                      className="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 font-bold hover:bg-rose-100"
                    >
                      Deduct
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pageSection === 'ledger' && (
        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-x-auto">
          <div className="p-5 border-b border-gray-100">
            <h2 className="text-lg font-black text-gray-900">Global Distributor Wallet & Easy Split Transactions</h2>
            <p className="text-xs text-gray-500">Complete audit ledger of automated Easy Split settlements, delivery earnings, admin payouts, and deductions.</p>
          </div>
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 text-[10px] font-black uppercase tracking-wider text-gray-500 border-b border-gray-100">
                <th className="py-3.5 px-5">Date</th>
                <th className="py-3.5 px-4">Distributor</th>
                <th className="py-3.5 px-4">Type</th>
                <th className="py-3.5 px-4">Note / Order</th>
                <th className="py-3.5 px-4">Reference</th>
                <th className="py-3.5 px-5 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-xs">
              {transactions.length === 0 ? (
                <tr><td colSpan={6} className="py-12 text-center text-gray-400">No wallet transactions recorded yet.</td></tr>
              ) : transactions.map((tx) => (
                <tr key={tx._id} className="hover:bg-gray-50/70">
                  <td className="py-3.5 px-5 whitespace-nowrap text-gray-600">{new Date(tx.createdAt).toLocaleString()}</td>
                  <td className="py-3.5 px-4 font-bold text-gray-900">
                    {tx.distributor?.businessName || tx.distributor?.name || 'Distributor'}
                  </td>
                  <td className="py-3.5 px-4">
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                      tx.type === 'SPLIT_SETTLEMENT'
                        ? 'bg-indigo-50 text-indigo-700'
                        : tx.type === 'EARNING'
                        ? 'bg-emerald-50 text-emerald-700'
                        : tx.type === 'PAYOUT'
                        ? 'bg-violet-50 text-violet-700'
                        : 'bg-rose-50 text-rose-700'
                    }`}>
                      {tx.type}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-gray-700">{tx.note || '-'}</td>
                  <td className="py-3.5 px-4 font-mono text-gray-500">{tx.referenceId || '—'}</td>
                  <td className={`py-3.5 px-5 text-right font-black ${
                    tx.type === 'DEDUCTION' ? 'text-rose-600' : 'text-emerald-700'
                  }`}>
                    {tx.type === 'DEDUCTION' ? '-' : '+'}₹{Number(tx.amount || 0).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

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
                <label className="font-bold text-gray-500 uppercase">PAN Number (Easy Split)</label>
                <input maxLength={10} value={form.panNumber} onChange={(e) => setForm({ ...form, panNumber: e.target.value.toUpperCase() })} className="mt-1 w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 font-bold uppercase" />
              </div>
              <div>
                <label className="font-bold text-gray-500 uppercase">UPI ID</label>
                <input value={form.upiId} onChange={(e) => setForm({ ...form, upiId: e.target.value })} className="mt-1 w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 font-bold" />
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
            <div className="flex flex-wrap gap-4">
              <label className="inline-flex items-center gap-2 text-xs font-bold text-gray-700">
                <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
                Active (Generates 4-digit Distributor ID immediately)
              </label>
              <label className="inline-flex items-center gap-2 text-xs font-bold text-indigo-700">
                <input type="checkbox" checked={form.splitPayoutEnabled} onChange={(e) => setForm({ ...form, splitPayoutEnabled: e.target.checked })} />
                Allow Razorpay Easy Split Payouts
              </label>
            </div>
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
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-2xl font-black text-gray-900">{viewing.name}</h3>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                    viewing.razorpayAccountStatus === 'ACTIVATED'
                      ? 'bg-emerald-100 text-emerald-700'
                      : viewing.razorpayAccountStatus === 'PENDING'
                      ? 'bg-amber-100 text-amber-700'
                      : viewing.razorpayAccountStatus === 'FAILED' || viewing.razorpayAccountStatus === 'NEEDS_CLARIFICATION'
                      ? 'bg-rose-100 text-rose-700'
                      : 'bg-gray-100 text-gray-600'
                  }`}>
                    Razorpay: {viewing.razorpayAccountStatus || 'NOT_CREATED'}
                  </span>
                </div>
                <div className="text-xs text-gray-500 mt-0.5">
                  {viewing.businessName ? `${viewing.businessName} • ` : ''}
                  Distributor ID: <span className="font-mono font-black text-indigo-700">{viewing.inviteCode || 'Pending'}</span> • {viewing.email}
                  {viewing.razorpayAccountId ? ` • RZP ID: ${viewing.razorpayAccountId}` : ''}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleSyncRazorpay(viewing._id)}
                  disabled={syncingId === viewing._id}
                  className="px-3.5 py-2 rounded-xl bg-indigo-50 text-indigo-700 text-xs font-black hover:bg-indigo-100 disabled:opacity-50"
                >
                  {syncingId === viewing._id ? 'Syncing…' : 'Sync RZP Account'}
                </button>
                <button onClick={() => setViewing(null)} className="p-2 hover:bg-gray-100 rounded-xl text-gray-400">✕</button>
              </div>
            </div>

            {viewLoading ? (
              <LoadingSpinner text="Loading distributor records…" />
            ) : (
              <>
                <div className="grid sm:grid-cols-3 lg:grid-cols-6 gap-3">
                  <div className="bg-gray-50 rounded-2xl p-4">
                    <div className="text-[10px] font-black uppercase text-gray-400">Stock In Hand</div>
                    <div className="text-lg font-black text-gray-900">
                      {(viewing.inventory || []).reduce((s, x) => s + Number(x.stock || 0), 0)} units
                    </div>
                  </div>
                  <div className="bg-gray-50 rounded-2xl p-4">
                    <div className="text-[10px] font-black uppercase text-gray-400">Wholesale POs</div>
                    <div className="text-lg font-black text-purple-600">₹{Number(viewing.totalPurchased || 0).toLocaleString()}</div>
                  </div>
                  <div className="bg-gray-50 rounded-2xl p-4">
                    <div className="text-[10px] font-black uppercase text-gray-400">Routed Sales</div>
                    <div className="text-lg font-black text-indigo-600">₹{Number(viewing.totalSales || 0).toLocaleString()}</div>
                  </div>
                  <div className="bg-gray-50 rounded-2xl p-4">
                    <div className="text-[10px] font-black uppercase text-gray-400">Escrow On Hold</div>
                    <div className="text-lg font-black text-indigo-700">₹{Number(viewing.onHoldAmount || 0).toLocaleString()}</div>
                  </div>
                  <div className="bg-gray-50 rounded-2xl p-4">
                    <div className="text-[10px] font-black uppercase text-gray-400">Wallet Pending</div>
                    <div className="text-lg font-black text-amber-600">₹{Number(viewing.walletPending || 0).toLocaleString()}</div>
                  </div>
                  <div className="bg-gray-50 rounded-2xl p-4">
                    <div className="text-[10px] font-black uppercase text-gray-400">Total Settled</div>
                    <div className="text-lg font-black text-emerald-600">₹{Number(viewing.walletPaid || 0).toLocaleString()}</div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {[
                    { id: 'inventory', label: `Read-Only Inventory (${(viewing.inventory || []).length})` },
                    { id: 'purchaseOrders', label: `Purchase Orders (${(viewing.purchaseOrders || []).length})` },
                    { id: 'routedOrders', label: `Routed Orders (${(viewing.routedOrders || []).length})` },
                    { id: 'wallet', label: `Wallet & Split Ledger (${(viewing.walletTransactions || []).length})` },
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
                            <td className="p-3 font-bold">{inv.productName || inv.product?.name || 'Product'}</td>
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
                          <div className="font-black">
                            Order #{String(ro._id).slice(-6).toUpperCase()} • {ro.status}
                            {ro.splitDetails?.enabled && (
                              <span className="ml-2 px-2 py-0.5 rounded-full text-[10px] bg-indigo-50 text-indigo-700">
                                Split: {ro.splitDetails.status}
                              </span>
                            )}
                          </div>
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

                {viewTab === 'wallet' && (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 bg-gray-50 p-3.5 rounded-xl">
                      <div className="text-xs text-gray-600">
                        PAN: <span className="font-bold text-gray-900">{viewing.panNumber || 'Not set'}</span>
                        {' • '}Bank: <span className="font-bold text-gray-900">{viewing.bankAccount?.accountNumber ? `****${String(viewing.bankAccount.accountNumber).slice(-4)} (${viewing.bankAccount.ifscCode})` : 'Not set'}</span>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => {
                            setPayoutModal(viewing);
                            setPayoutAmount(viewing.walletPending > 0 ? String(viewing.walletPending) : '');
                            setPayoutRef('');
                            setPayoutNote('');
                          }}
                          className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-black"
                        >
                          Pay Out Wallet
                        </button>
                        <button
                          onClick={() => { setDeductModal(viewing); setDeductAmount(''); setDeductNote(''); }}
                          className="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 text-xs font-bold"
                        >
                          Deduct Wallet
                        </button>
                      </div>
                    </div>
                    {(viewing.walletTransactions || []).length === 0 ? (
                      <div className="text-xs text-gray-400 text-center py-6">No wallet transactions yet.</div>
                    ) : (
                      <div className="space-y-2">
                        {viewing.walletTransactions.map((tx) => (
                          <div key={tx._id} className="border rounded-xl p-3 flex justify-between text-xs">
                            <div>
                              <div className="font-black">{tx.type} {tx.referenceId ? `• Ref: ${tx.referenceId}` : ''}</div>
                              <div className="text-gray-500">{tx.note} • {new Date(tx.createdAt).toLocaleString()}</div>
                            </div>
                            <div className={`font-black ${tx.type === 'DEDUCTION' ? 'text-rose-600' : 'text-emerald-700'}`}>
                              {tx.type === 'DEDUCTION' ? '-' : '+'}₹{Number(tx.amount || 0).toLocaleString()}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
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

      {/* Pay Out Modal */}
      {payoutModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <form onSubmit={handleProcessPayout} className="bg-white rounded-3xl p-6 max-w-md w-full space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="text-lg font-black text-gray-900">Pay Out Distributor Wallet</h3>
              <button type="button" onClick={() => setPayoutModal(null)} className="text-gray-400 hover:text-gray-700">✕</button>
            </div>
            <div className="text-xs bg-indigo-50 p-3 rounded-xl text-indigo-900">
              Distributor: <span className="font-black">{payoutModal.businessName || payoutModal.name}</span>
              <br />
              Pending Balance: <span className="font-black">₹{Number(payoutModal.walletPending || 0).toLocaleString()}</span>
            </div>
            <div>
              <label className="text-xs font-bold text-gray-500 uppercase">Payout Amount (₹) *</label>
              <input
                type="number"
                step="0.01"
                required
                value={payoutAmount}
                onChange={(e) => setPayoutAmount(e.target.value)}
                className="mt-1 w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm font-black"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-500 uppercase">UTR / Bank Reference ID</label>
              <input
                value={payoutRef}
                onChange={(e) => setPayoutRef(e.target.value)}
                placeholder="e.g., UTR123456789"
                className="mt-1 w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-xs font-bold"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-500 uppercase">Note</label>
              <input
                value={payoutNote}
                onChange={(e) => setPayoutNote(e.target.value)}
                placeholder="Settlement note"
                className="mt-1 w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-xs font-bold"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setPayoutModal(null)} className="px-4 py-2 rounded-xl bg-gray-100 text-xs font-bold">Cancel</button>
              <button type="submit" disabled={paying} className="px-5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-black uppercase disabled:opacity-50">
                {paying ? 'Processing…' : 'Confirm Payout'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Deduct Modal */}
      {deductModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <form onSubmit={handleProcessDeduct} className="bg-white rounded-3xl p-6 max-w-md w-full space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="text-lg font-black text-gray-900">Deduct Distributor Wallet</h3>
              <button type="button" onClick={() => setDeductModal(null)} className="text-gray-400 hover:text-gray-700">✕</button>
            </div>
            <div className="text-xs bg-rose-50 p-3 rounded-xl text-rose-900">
              Distributor: <span className="font-black">{deductModal.businessName || deductModal.name}</span>
              <br />
              Current Pending: <span className="font-black">₹{Number(deductModal.walletPending || 0).toLocaleString()}</span>
            </div>
            <div>
              <label className="text-xs font-bold text-gray-500 uppercase">Deduction Amount (₹) *</label>
              <input
                type="number"
                step="0.01"
                required
                value={deductAmount}
                onChange={(e) => setDeductAmount(e.target.value)}
                className="mt-1 w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-sm font-black"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-gray-500 uppercase">Reason / Note *</label>
              <input
                required
                value={deductNote}
                onChange={(e) => setDeductNote(e.target.value)}
                placeholder="Reason for deduction"
                className="mt-1 w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-xs font-bold"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setDeductModal(null)} className="px-4 py-2 rounded-xl bg-gray-100 text-xs font-bold">Cancel</button>
              <button type="submit" disabled={deducting} className="px-5 py-2 rounded-xl bg-rose-600 text-white text-xs font-black uppercase disabled:opacity-50">
                {deducting ? 'Processing…' : 'Confirm Deduction'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Review Pickup Location Modal */}
      {reviewingPickupDist && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-lg w-full space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div>
                <h3 className="text-lg font-black text-gray-900">Review Pickup Location Request</h3>
                <div className="text-xs text-gray-500">{reviewingPickupDist.businessName || reviewingPickupDist.name}</div>
              </div>
              <button onClick={() => setReviewingPickupDist(null)} className="text-gray-400 hover:text-gray-700">✕</button>
            </div>

            <div className="grid sm:grid-cols-2 gap-3 text-xs">
              <div className="bg-gray-50 p-3.5 rounded-2xl border border-gray-200 space-y-1">
                <div className="text-[10px] font-black uppercase tracking-wider text-gray-400">Current Active Pickup</div>
                <div className="font-bold text-gray-900">{reviewingPickupDist.pickupName || reviewingPickupDist.businessName || reviewingPickupDist.name}</div>
                <div className="text-gray-600">{reviewingPickupDist.pickupAddress?.line1 || '—'}</div>
                {reviewingPickupDist.pickupAddress?.line2 && <div className="text-gray-600">{reviewingPickupDist.pickupAddress.line2}</div>}
                <div className="text-gray-600">
                  {reviewingPickupDist.pickupAddress?.city}, {reviewingPickupDist.pickupAddress?.state} - {reviewingPickupDist.pickupAddress?.pincode}
                </div>
                {reviewingPickupDist.delhiveryPickupLocation && (
                  <div className="text-[11px] font-mono text-gray-500 pt-1">WH: {reviewingPickupDist.delhiveryPickupLocation}</div>
                )}
              </div>

              <div className="bg-amber-50 p-3.5 rounded-2xl border border-amber-200 space-y-1">
                <div className="text-[10px] font-black uppercase tracking-wider text-amber-700">Requested New Pickup</div>
                <div className="font-bold text-amber-950">{reviewingPickupDist.pendingPickupAddress?.pickupName || reviewingPickupDist.pickupName || '—'}</div>
                <div className="text-amber-900">{reviewingPickupDist.pendingPickupAddress?.line1 || '—'}</div>
                {reviewingPickupDist.pendingPickupAddress?.line2 && <div className="text-amber-900">{reviewingPickupDist.pendingPickupAddress.line2}</div>}
                <div className="text-amber-900">
                  {reviewingPickupDist.pendingPickupAddress?.city}, {reviewingPickupDist.pendingPickupAddress?.state} - {reviewingPickupDist.pendingPickupAddress?.pincode}
                </div>
                {reviewingPickupDist.pendingPickupAddress?.delhiveryPickupLocation && (
                  <div className="text-[11px] font-mono text-amber-800 pt-1">WH: {reviewingPickupDist.pendingPickupAddress.delhiveryPickupLocation}</div>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={pickupActionLoading}
                onClick={() => handleRejectPickup(reviewingPickupDist._id)}
                className="px-4 py-2 rounded-xl bg-rose-50 text-rose-700 text-xs font-black hover:bg-rose-100 disabled:opacity-50"
              >
                Reject
              </button>
              <button
                type="button"
                disabled={pickupActionLoading}
                onClick={() => handleApprovePickup(reviewingPickupDist._id)}
                className="px-5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-black uppercase hover:bg-emerald-700 disabled:opacity-50"
              >
                {pickupActionLoading ? 'Approving…' : 'Approve & Sync Delhivery'}
              </button>
            </div>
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
