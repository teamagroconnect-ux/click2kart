import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../lib/api';
import LoadingSpinner from '../../components/LoadingSpinner';
import { useToast } from '../../components/Toast';

export default function DistributorWallet() {
  const { notify } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [filterType, setFilterType] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const loadWallet = async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/distributor/wallet');
      setData(res.data);
    } catch (err) {
      console.error('Failed to fetch distributor wallet:', err);
      notify('Failed to load wallet & settlement details', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWallet();
  }, []);

  const handleSyncRazorpay = async () => {
    setSyncing(true);
    try {
      const { data: res } = await api.post('/api/distributor/razorpay/sync');
      if (res.razorpay?.success) {
        notify(`Razorpay Route synced (${res.distributor?.razorpayAccountStatus || 'PENDING'})`, 'success');
      } else {
        notify(res.razorpay?.error || 'Could not sync Razorpay Linked Account', 'error');
      }
      await loadWallet();
    } catch (err) {
      notify(err?.response?.data?.error || 'Sync failed', 'error');
    } finally {
      setSyncing(false);
    }
  };

  const formatINR = (val) => `₹${Number(val || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <LoadingSpinner text="Loading wallet & Easy Split ledger…" />
      </div>
    );
  }

  const dist = data?.distributor || {};
  const walletPending = Number(data?.walletPending || 0);
  const walletPaid = Number(data?.walletPaid || 0);
  const onHoldAmount = Number(data?.onHoldAmount || 0);
  const transactions = data?.transactions || [];
  const policy = data?.easySplitPolicy || {};
  const bank = dist?.bankAccount || {};

  const rzpStatus = dist?.razorpayAccountStatus || 'NOT_CREATED';
  const rzpStatusColors =
    rzpStatus === 'ACTIVATED'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : rzpStatus === 'PENDING'
      ? 'bg-amber-50 text-amber-700 border-amber-200'
      : rzpStatus === 'FAILED' || rzpStatus === 'NEEDS_CLARIFICATION'
      ? 'bg-rose-50 text-rose-700 border-rose-200'
      : 'bg-slate-50 text-slate-600 border-slate-200';

  const filteredTransactions = transactions.filter((tx) => {
    const matchesType = filterType === 'ALL' || tx.type === filterType;
    const orderStr = tx.order?._id ? String(tx.order._id).slice(-6).toUpperCase() : '';
    const matchesSearch =
      !searchQuery ||
      orderStr.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (tx.note || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (tx.referenceId || '').toLowerCase().includes(searchQuery.toLowerCase());
    return matchesType && matchesSearch;
  });

  const typeBadge = (type) => {
    switch (type) {
      case 'SPLIT_SETTLEMENT':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-indigo-50 text-indigo-700 border border-indigo-100">
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-500"></span>
            Easy Split
          </span>
        );
      case 'EARNING':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-100">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
            Order Earning
          </span>
        );
      case 'PAYOUT':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-violet-50 text-violet-700 border border-violet-100">
            <span className="w-1.5 h-1.5 rounded-full bg-violet-500"></span>
            Admin Payout
          </span>
        );
      case 'DEDUCTION':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-rose-50 text-rose-700 border border-rose-100">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
            Deduction
          </span>
        );
      default:
        return type;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Razorpay Linked Account Pill */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5 mb-1">
            <h1 className="text-3xl font-black text-gray-900">Wallet & Easy Split</h1>
            <span className={`px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider border ${rzpStatusColors}`}>
              Razorpay Route: {rzpStatus}
            </span>
          </div>
          <p className="text-sm text-gray-500">
            Track automated Razorpay Easy Split transfers, delivery-hold escrow, and manual payouts from Click2Kart Admin.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {bank?.accountNumber ? (
            <div className="bg-white border border-gray-200 rounded-xl px-4 py-2.5 text-xs shadow-sm">
              <div className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Settlement Bank</div>
              <div className="font-bold text-gray-900">
                {bank.bankName || 'Bank'} • ****{String(bank.accountNumber).slice(-4)} ({bank.ifscCode})
              </div>
            </div>
          ) : (
            <Link
              to="/distributor/dashboard/profile"
              className="px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-black hover:bg-amber-100 transition"
            >
              + Add Bank & PAN for Easy Split
            </Link>
          )}
          <button
            onClick={handleSyncRazorpay}
            disabled={syncing}
            className="px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-black uppercase tracking-wider shadow hover:bg-indigo-700 disabled:opacity-50 transition"
          >
            {syncing ? 'Syncing…' : 'Sync Razorpay Route'}
          </button>
        </div>
      </div>

      {/* Warning banner if KYC / Bank sync failed */}
      {dist?.razorpayLastError && (
        <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-rose-800">
            <span className="font-black uppercase tracking-wider mr-2">Razorpay Sync Notice:</span>
            {dist.razorpayLastError}
          </div>
          <Link
            to="/distributor/dashboard/profile"
            className="px-3.5 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-700"
          >
            Update KYC / Bank →
          </Link>
        </div>
      )}

      {/* SmartOdisha-Inspired 4 Metric Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm relative overflow-hidden">
          <div className="text-xs font-black uppercase tracking-widest text-amber-600 mb-2">Pending Manual Payout</div>
          <div className="text-3xl font-black text-gray-900">{formatINR(walletPending)}</div>
          <div className="text-xs text-gray-500 mt-1.5">Cash / Credit / Non-split routed orders awaiting Admin payout</div>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-indigo-100 bg-gradient-to-br from-indigo-50/60 to-white shadow-sm">
          <div className="text-xs font-black uppercase tracking-widest text-indigo-600 mb-2">Easy Split On Hold (Escrow)</div>
          <div className="text-3xl font-black text-indigo-700">{formatINR(onHoldAmount)}</div>
          <div className="text-xs text-gray-500 mt-1.5">
            {(data?.onHoldOrders || []).length} online orders releasing on Delivery
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-emerald-100 shadow-sm">
          <div className="text-xs font-black uppercase tracking-widest text-emerald-600 mb-2">Total Settled (Paid)</div>
          <div className="text-3xl font-black text-emerald-700">{formatINR(walletPaid)}</div>
          <div className="text-xs text-gray-500 mt-1.5">Credited via Razorpay Easy Split & Admin Payouts</div>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-purple-100 shadow-sm">
          <div className="text-xs font-black uppercase tracking-widest text-purple-600 mb-2">Lifetime Earnings</div>
          <div className="text-3xl font-black text-purple-700">{formatINR(walletPending + walletPaid + onHoldAmount)}</div>
          <div className="text-xs text-gray-500 mt-1.5">
            Easy Split Policy: {policy.easySplitEnabled ? policy.splitSettlementMode : 'Manual Admin Payout'}
          </div>
        </div>
      </div>

      {/* Info Banner */}
      <div className="rounded-2xl bg-indigo-50 border border-indigo-100 p-4 flex items-start gap-3">
        <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center flex-shrink-0 text-sm font-black">
          ⚡
        </div>
        <div className="text-xs text-indigo-900 space-y-1">
          <div className="font-black">How Click2Kart Easy Split Works</div>
          <p className="text-indigo-800/90 leading-relaxed">
            When a Retailer pays online via Razorpay and orders products stocked in your Distributor Inventory,{' '}
            {policy.easySplitEnabled ? (
              <>
                <strong>Razorpay Route Easy Split</strong> automatically assigns the Distributor sub-order share to your Linked Account
                {dist?.razorpayAccountId ? ` (${dist.razorpayAccountId})` : ''}{' '}
                {policy.splitSettlementMode === 'ON_DELIVERY'
                  ? 'on escrow hold, and releases funds automatically when the order is marked Delivered.'
                  : 'instantly upon payment capture.'}
                {policy.distributorPlatformFeePercent > 0 ? ` Platform fee: ${policy.distributorPlatformFeePercent}%.` : ''}
              </>
            ) : (
              <>earnings are credited to your Pending Wallet upon order delivery for scheduled Bank/UPI settlement by Admin.</>
            )}
          </p>
        </div>
      </div>

      {/* Active On-Hold Escrow Splits (if any) */}
      {(data?.onHoldOrders || []).length > 0 && (
        <div className="bg-white rounded-2xl border border-indigo-100 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
            <h2 className="text-base font-black text-gray-900">Active Easy Split Escrow (Releasing on Delivery)</h2>
            <span className="text-xs font-bold text-indigo-600">{data.onHoldOrders.length} active</span>
          </div>
          <div className="divide-y divide-gray-100">
            {data.onHoldOrders.map((o) => (
              <div key={o._id} className="px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-bold text-gray-900 font-mono">
                    Order #{String(o._id).slice(-6).toUpperCase()} • {o.customer?.name || 'Retailer'}
                  </div>
                  <div className="text-xs text-gray-500">
                    Order Status: <span className="font-bold">{o.status}</span>
                    {o.splitDetails?.transferId ? ` • Transfer: ${o.splitDetails.transferId}` : ''}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-black text-indigo-700">{formatINR(o.splitDetails?.distributorAmount)}</div>
                  <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-black bg-indigo-50 text-indigo-700 uppercase">
                    ON_HOLD
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Transaction History */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-black text-gray-900">Settlement & Transaction Ledger</h2>
            <p className="text-xs text-gray-500">Every Easy Split release, order earning, admin payout, and adjustment.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              placeholder="Search order # / UTR / note…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2 text-xs font-medium outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2 text-xs font-bold outline-none"
            >
              <option value="ALL">All Transactions</option>
              <option value="SPLIT_SETTLEMENT">Easy Split Only</option>
              <option value="EARNING">Order Earnings</option>
              <option value="PAYOUT">Admin Payouts</option>
              <option value="DEDUCTION">Deductions</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          {filteredTransactions.length === 0 ? (
            <div className="p-12 text-center text-sm text-gray-400">
              No wallet transactions match the current filter.
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 text-[11px] font-black uppercase tracking-wider text-gray-500 border-b border-gray-100">
                  <th className="py-3.5 px-6">Date</th>
                  <th className="py-3.5 px-6">Type</th>
                  <th className="py-3.5 px-6">Details / Order</th>
                  <th className="py-3.5 px-6">Transfer / UTR</th>
                  <th className="py-3.5 px-6 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-xs">
                {filteredTransactions.map((tx) => {
                  const isNegative = tx.type === 'DEDUCTION';
                  return (
                    <tr key={tx._id} className="hover:bg-gray-50/70 transition-colors">
                      <td className="py-3.5 px-6 whitespace-nowrap text-gray-600">
                        <div className="font-semibold text-gray-800">{new Date(tx.createdAt).toLocaleDateString('en-IN')}</div>
                        <div className="text-[11px] text-gray-400">{new Date(tx.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                      </td>
                      <td className="py-3.5 px-6 whitespace-nowrap">{typeBadge(tx.type)}</td>
                      <td className="py-3.5 px-6">
                        <div className="font-semibold text-gray-900">{tx.note || '-'}</div>
                        {tx.order?._id && (
                          <div className="text-[11px] text-gray-400 font-mono">
                            Order #{String(tx.order._id).slice(-6).toUpperCase()} • {tx.order.paymentMethod}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-6 font-mono text-gray-600">
                        {tx.referenceId || '—'}
                      </td>
                      <td className={`py-3.5 px-6 text-right font-black whitespace-nowrap ${
                        isNegative
                          ? 'text-rose-600'
                          : tx.type === 'PAYOUT'
                          ? 'text-violet-700'
                          : 'text-emerald-600'
                      }`}>
                        {isNegative ? '-' : '+'}{formatINR(tx.amount)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
