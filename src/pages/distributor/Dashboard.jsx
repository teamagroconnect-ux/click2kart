import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../lib/api';
import LoadingSpinner from '../../components/LoadingSpinner';
import { useToast } from '../../components/Toast';

export default function DistributorDashboard() {
  const { notify } = useToast();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      const res = await api.get('/api/distributor/me');
      setData(res.data);
    } catch (e) {
      console.error(e);
      notify('Failed to load distributor dashboard', 'error');
    } finally {
      setLoading(false);
    }
  };

  const copyDistributorId = () => {
    if (data?.inviteCode) {
      navigator.clipboard.writeText(data.inviteCode);
      notify('Distributor ID copied!', 'success');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <LoadingSpinner text="Loading distributor dashboard…" />
      </div>
    );
  }

  const recentRouted = data?.recentRoutedOrders || [];
  const recentPOs = data?.recentPurchaseOrders || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-gray-900 mb-1">
            Welcome back, {data?.name?.split(' ')[0] || 'Distributor'}
          </h1>
          <p className="text-gray-500 text-sm">
            {data?.businessName ? `${data.businessName} • ` : ''}Manage wholesale purchases, view your read-only stock, and pack routed retailer orders.
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            to="/distributor/dashboard/shop"
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-xs font-black uppercase tracking-wider shadow-lg shadow-indigo-200 hover:shadow-indigo-300 transition-all"
          >
            Buy Wholesale Stock
          </Link>
          <Link
            to="/distributor/dashboard/orders"
            className="px-4 py-2.5 rounded-xl bg-white border border-gray-200 text-gray-700 text-xs font-black uppercase tracking-wider hover:bg-gray-50 transition-all"
          >
            Pack Orders ({data?.pendingPackCount || 0})
          </Link>
        </div>
      </div>

      {/* Distributor ID Card */}
      <div className="bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-700 rounded-2xl p-6 text-white shadow-lg relative overflow-hidden">
        <div className="absolute right-0 top-0 w-32 h-32 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2" />
        <div className="absolute right-20 bottom-0 w-24 h-24 bg-white/10 rounded-full translate-y-1/2" />
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-widest text-indigo-100 mb-2">
              Your Distributor ID (Share with Retailers on Signup)
            </div>
            <div className="flex items-center gap-4">
              <div className="text-4xl font-black tracking-widest font-mono">
                {data?.inviteCode || '----'}
              </div>
              <button
                onClick={copyDistributorId}
                className="bg-white/20 hover:bg-white/30 backdrop-blur-sm px-5 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all active:scale-[0.97] border border-white/30"
              >
                Copy ID
              </button>
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs uppercase tracking-widest text-indigo-100 font-bold">Linked Retailers</div>
            <div className="text-3xl font-black">{(data?.referredRetailers || []).length}</div>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
          <div className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-2">Stock In Hand</div>
          <div className="text-3xl font-black text-gray-900">{(data?.totalInventoryUnits || 0).toLocaleString()}</div>
          <div className="text-xs text-gray-500 mt-1 font-semibold">{data?.totalInventorySkus || 0} active SKUs</div>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
          <div className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-2">Routed Sales Value</div>
          <div className="text-3xl font-black text-indigo-600">₹{(data?.totalSales || 0).toLocaleString()}</div>
          <div className="text-xs text-gray-500 mt-1 font-semibold">{data?.routedOrdersCount || 0} routed orders</div>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
          <div className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-2">Margin Earned</div>
          <div className="text-3xl font-black text-emerald-600">₹{(data?.totalMargin || 0).toLocaleString()}</div>
          <div className="text-xs text-gray-500 mt-1 font-semibold">Retailer Price − Distributor Cost</div>
        </div>

        <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
          <div className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-2">Wholesale Purchased</div>
          <div className="text-3xl font-black text-purple-600">₹{(data?.totalPurchasedAmount || 0).toLocaleString()}</div>
          <div className="text-xs text-gray-500 mt-1 font-semibold">{data?.purchaseOrdersCount || 0} purchase orders</div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-black text-gray-900">Recent Routed Retailer Orders</h2>
            <Link to="/distributor/dashboard/orders" className="text-xs font-bold text-indigo-600 hover:underline">
              View All →
            </Link>
          </div>
          {recentRouted.length === 0 ? (
            <div className="text-sm text-gray-500 py-8 text-center">No routed retailer orders yet.</div>
          ) : (
            <div className="divide-y divide-gray-100">
              {recentRouted.slice(0, 5).map((o) => (
                <div key={o._id} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-gray-900">{o.customer?.name || 'Retailer'}</div>
                    <div className="text-xs text-gray-500">
                      {new Date(o.createdAt).toLocaleDateString()} • {(o.items || []).length} items
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-black text-gray-900">₹{Number(o.totalEstimate || 0).toLocaleString()}</div>
                    <div className="text-[11px] font-bold text-emerald-600">
                      +₹{Number(o.distributorFinancials?.distributorMargin || 0).toLocaleString()} margin
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-black text-gray-900">Recent Purchase Orders</h2>
            <Link to="/distributor/dashboard/purchase-orders" className="text-xs font-bold text-indigo-600 hover:underline">
              View All →
            </Link>
          </div>
          {recentPOs.length === 0 ? (
            <div className="text-sm text-gray-500 py-8 text-center">No stock purchase orders yet.</div>
          ) : (
            <div className="divide-y divide-gray-100">
              {recentPOs.slice(0, 5).map((po) => (
                <div key={po._id} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-gray-900 font-mono">PO #{String(po._id).slice(-6).toUpperCase()}</div>
                    <div className="text-xs text-gray-500">
                      {new Date(po.createdAt).toLocaleDateString()} • {(po.items || []).length} items
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-black text-gray-900">₹{Number(po.totalEstimate || 0).toLocaleString()}</div>
                    <span className={`inline-block text-[10px] font-black px-2 py-0.5 rounded-full uppercase ${
                      po.distributorStockAdded
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}>
                      {po.distributorStockAdded ? 'Stock Added' : po.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
