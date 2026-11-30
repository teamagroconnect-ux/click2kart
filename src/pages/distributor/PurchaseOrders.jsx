import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../lib/api';
import { useToast } from '../../components/Toast';
import LoadingSpinner from '../../components/LoadingSpinner';

export default function DistributorPurchaseOrders() {
  const { notify } = useToast();
  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    loadOrders();
  }, []);

  const loadOrders = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/api/distributor/purchase-orders');
      setOrders(data.items || []);
    } catch {
      notify('Failed to load purchase orders', 'error');
    } finally {
      setLoading(false);
    }
  };

  const downloadInvoice = async (billId, format = 'pdf') => {
    try {
      const token = localStorage.getItem('distributorToken');
      const base = api.defaults.baseURL || '';
      const res = await fetch(`${base}/api/bills/${billId}/${format}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Download failed');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      if (format === 'html') {
        window.open(url, '_blank');
      } else {
        const a = document.createElement('a');
        a.href = url;
        a.download = `purchase-invoice-${billId}.pdf`;
        a.click();
      }
    } catch {
      notify('Failed to open invoice', 'error');
    }
  };

  if (loading) {
    return (
      <div className="py-16 flex justify-center">
        <LoadingSpinner text="Loading wholesale purchase orders…" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-gray-900 mb-1">My Purchase Orders (From Admin)</h1>
          <p className="text-sm text-gray-500">
            Track wholesale orders placed with Admin. Your inventory updates automatically as soon as status is Delivered or Fulfilled.
          </p>
        </div>
        <Link
          to="/distributor/dashboard/shop"
          className="px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-black uppercase tracking-wider"
        >
          + New Purchase Order
        </Link>
      </div>

      {orders.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-12 text-center space-y-3">
          <div className="text-4xl">🚚</div>
          <div className="text-gray-500 text-sm">You haven't placed any wholesale purchase orders yet.</div>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((po) => (
            <div key={po._id} className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-gray-100 pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-base font-black text-gray-900 font-mono">PO #{String(po._id).slice(-6).toUpperCase()}</span>
                    <span className={`text-[11px] font-black px-2.5 py-0.5 rounded-full uppercase ${
                      ['DELIVERED', 'FULFILLED'].includes(po.status)
                        ? 'bg-emerald-50 text-emerald-700'
                        : ['PENDING_CASH_APPROVAL', 'PENDING_ADMIN_APPROVAL'].includes(po.status)
                        ? 'bg-purple-50 text-purple-700'
                        : 'bg-indigo-50 text-indigo-700'
                    }`}>
                      {po.status}
                    </span>
                    <span className={`text-[11px] font-black px-2.5 py-0.5 rounded-full uppercase ${
                      po.distributorStockAdded
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}>
                      {po.distributorStockAdded ? '✓ Added to Inventory' : 'Pending Delivery'}
                    </span>
                  </div>
                  <div className="text-xs text-gray-500 mt-1">
                    {new Date(po.createdAt).toLocaleString()} • Payment: <span className="font-bold">{po.paymentMethod} ({po.paymentStatus})</span>
                    {po.manualPayment?.utr ? ` • UTR: ${po.manualPayment.utr}` : ''}
                  </div>
                  {po.shipping?.waybill && (
                    <div className="mt-1 flex items-center gap-2 text-xs">
                      <span className="font-mono font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                        AWB: {po.shipping.waybill}
                      </span>
                      {po.shipping.trackingUrl && (
                        <a
                          href={po.shipping.trackingUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="font-bold text-indigo-600 hover:underline"
                        >
                          Track ↗
                        </a>
                      )}
                    </div>
                  )}
                </div>

                <div className="text-right">
                  <div className="text-xl font-black text-gray-900">₹{Number(po.totalEstimate || 0).toLocaleString()}</div>
                  {(po.billId || po.bill) && (
                    <div className="flex gap-2 justify-end mt-2">
                      <button
                        onClick={() => downloadInvoice(po.billId || po.bill, 'pdf')}
                        className="text-xs font-bold px-3 py-1 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700"
                      >
                        Download PDF
                      </button>
                      <button
                        onClick={() => downloadInvoice(po.billId || po.bill, 'html')}
                        className="text-xs font-bold px-3 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700"
                      >
                        View Invoice
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {(po.items || []).map((item, idx) => (
                  <div key={idx} className="bg-gray-50 rounded-xl p-3 text-xs flex justify-between gap-2">
                    <div>
                      <div className="font-bold text-gray-900">{item.name}</div>
                      {item.variantSku && <div className="text-gray-400 font-mono">{item.variantSku}</div>}
                      <div className="text-gray-500 mt-0.5">Qty: {item.quantity} × ₹{Number(item.price || 0).toLocaleString()}</div>
                    </div>
                    <div className="font-black text-gray-900">₹{Number(item.lineTotal || 0).toLocaleString()}</div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
