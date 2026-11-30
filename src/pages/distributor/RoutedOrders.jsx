import React, { useState, useEffect } from 'react';
import api from '../../lib/api';
import { useToast } from '../../components/Toast';
import LoadingSpinner from '../../components/LoadingSpinner';

export default function DistributorRoutedOrders() {
  const { notify } = useToast();
  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [updatingId, setUpdatingId] = useState('');
  const [syncingAll, setSyncingAll] = useState(false);

  useEffect(() => {
    loadOrders();
  }, [statusFilter]);

  const loadOrders = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/api/distributor/routed-orders', {
        params: statusFilter ? { status: statusFilter } : {}
      });
      setOrders(data.items || []);
    } catch {
      notify('Failed to load routed retailer orders', 'error');
    } finally {
      setLoading(false);
    }
  };

  const updatePackStatus = async (orderId, nextStatus) => {
    setUpdatingId(`${orderId}-pack`);
    try {
      const { data } = await api.patch(`/api/distributor/routed-orders/${orderId}/pack-status`, { status: nextStatus });
      setOrders((prev) => prev.map((o) => (o._id === orderId ? data : o)));
      notify(`Order marked as ${nextStatus}`, 'success');
    } catch (err) {
      notify(err?.response?.data?.message || err?.response?.data?.error || 'Failed to update pack status', 'error');
    } finally {
      setUpdatingId('');
    }
  };

  const createShipment = async (orderId) => {
    setUpdatingId(`${orderId}-ship`);
    try {
      const { data } = await api.post(`/api/distributor/routed-orders/${orderId}/shipment/create`);
      if (data.order) {
        setOrders((prev) => prev.map((o) => (o._id === orderId ? data.order : o)));
      } else {
        await loadOrders();
      }
      notify(`Delhivery shipment created! Waybill: ${data.waybill}`, 'success');
    } catch (err) {
      notify(err?.response?.data?.message || err?.response?.data?.error || 'Failed to create Delhivery shipment', 'error');
    } finally {
      setUpdatingId('');
    }
  };

  const downloadLabel = (orderId) => {
    const token = localStorage.getItem('distributorToken') || '';
    window.open(`${api.defaults.baseURL}/api/distributor/routed-orders/${orderId}/shipment/label?token=${encodeURIComponent(token)}`, '_blank');
  };

  const syncTracking = async (orderId) => {
    setUpdatingId(`${orderId}-sync`);
    try {
      const { data } = await api.post(`/api/distributor/routed-orders/${orderId}/shipment/sync`);
      if (data.order) {
        setOrders((prev) => prev.map((o) => (o._id === orderId ? data.order : o)));
      }
      if (data.hasChanged) {
        notify(`Updated to ${data.orderStatus} (${data.courierStatus})`, 'success');
      } else {
        notify(`Delhivery status: ${data.courierStatus || 'Up to date'}`, 'info');
      }
    } catch (err) {
      notify(err?.response?.data?.message || 'Failed to sync tracking', 'error');
    } finally {
      setUpdatingId('');
    }
  };

  const syncAllTracking = async () => {
    setSyncingAll(true);
    try {
      const { data } = await api.post('/api/distributor/routed-orders/sync-all');
      await loadOrders();
      notify(`Synced ${data.totalOrders} shipped orders (${data.updatedCount} updated).`, 'success');
    } catch (err) {
      notify(err?.response?.data?.message || 'Bulk tracking sync failed', 'error');
    } finally {
      setSyncingAll(false);
    }
  };

  if (loading) {
    return (
      <div className="py-16 flex justify-center">
        <LoadingSpinner text="Loading routed retailer orders…" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-gray-900 mb-1">Routed Retailer Orders</h1>
          <p className="text-sm text-gray-500">
            Pack orders, dispatch via Delhivery from your Pickup Warehouse, print shipping labels, and sync live delivery tracking.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={syncAllTracking}
            disabled={syncingAll}
            className="px-4 py-2.5 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-black uppercase tracking-wider hover:bg-indigo-100 disabled:opacity-50"
          >
            {syncingAll ? 'Syncing…' : 'Sync All Tracking'}
          </button>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-white border border-gray-200 rounded-xl px-4 py-2.5 text-xs font-bold outline-none"
          >
            <option value="">All Statuses</option>
            <option value="CONFIRMED">Confirmed (Ready to Pack)</option>
            <option value="PROCESSING">Processing</option>
            <option value="PACKED">Packed</option>
            <option value="SHIPPED">Shipped</option>
            <option value="OUT_FOR_DELIVERY">Out for Delivery</option>
            <option value="DELIVERED">Delivered</option>
          </select>
        </div>
      </div>

      {orders.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-12 text-center space-y-2">
          <div className="text-4xl">📋</div>
          <div className="text-sm text-gray-500">No routed retailer orders found for this filter.</div>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const margin = Number(order.distributorFinancials?.distributorMargin || 0);
            const retailerVal = Number(order.distributorFinancials?.retailerTotal || order.totalEstimate || 0);
            const distCost = Number(order.distributorFinancials?.distributorCostTotal || 0);
            const canProcess = order.status === 'CONFIRMED';
            const canPack = ['CONFIRMED', 'PROCESSING'].includes(order.status);
            const hasWaybill = Boolean(order.shipping?.waybill);
            const canCreateShipment =
              !hasWaybill &&
              order.deliveryChannel !== 'LOCAL_DELIVERY' &&
              ['CONFIRMED', 'PROCESSING', 'PACKED'].includes(order.status);

            return (
              <div key={order._id} className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-gray-100 pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-base font-black text-gray-900 font-mono">
                        Order #{String(order._id).slice(-6).toUpperCase()}
                      </span>
                      <span className={`text-[11px] font-black px-2.5 py-0.5 rounded-full uppercase ${
                        order.status === 'DELIVERED' || order.status === 'FULFILLED'
                          ? 'bg-emerald-50 text-emerald-700'
                          : order.status === 'PACKED' || order.status === 'SHIPPED'
                          ? 'bg-indigo-50 text-indigo-700'
                          : order.status === 'PROCESSING'
                          ? 'bg-blue-50 text-blue-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}>
                        {order.status}
                      </span>
                      {order.splitGroupId && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-50 text-purple-700">
                          Auto-Split Part
                        </span>
                      )}
                      {order.splitDetails?.enabled && (
                        <span className={`text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase ${
                          order.splitDetails.status === 'SETTLED'
                            ? 'bg-emerald-50 text-emerald-700'
                            : order.splitDetails.status === 'ON_HOLD'
                            ? 'bg-indigo-50 text-indigo-700'
                            : order.splitDetails.status === 'FAILED' || order.splitDetails.status === 'REVERSED'
                            ? 'bg-rose-50 text-rose-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}>
                          Easy Split: {order.splitDetails.status} (₹{Number(order.splitDetails.distributorAmount || 0).toLocaleString()})
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-gray-600 mt-1">
                      Retailer: <span className="font-bold text-gray-900">{order.customer?.name || 'Retailer'}</span>
                      {order.shippingAddress?.city ? ` • ${order.shippingAddress.city}, ${order.shippingAddress.state} - ${order.shippingAddress.pincode || ''}` : ''}
                    </div>
                    <div className="text-[11px] text-gray-400 mt-0.5">
                      {new Date(order.createdAt).toLocaleString()} • Payment: {order.paymentMethod} ({order.paymentStatus})
                      {order.pickupLocationName ? ` • Pickup: ${order.pickupLocationName}` : ''}
                    </div>
                    {hasWaybill && (
                      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
                        <span className="px-2.5 py-0.5 rounded-lg bg-slate-100 font-mono font-bold text-slate-800">
                          Delhivery AWB: {order.shipping.waybill}
                        </span>
                        <span className="text-[11px] font-bold text-indigo-600">
                          {order.shipping.status || 'In Transit'}
                        </span>
                        {order.shipping.trackingUrl && (
                          <a
                            href={order.shipping.trackingUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[11px] font-bold text-indigo-600 hover:underline"
                          >
                            Track Parcel ↗
                          </a>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="text-right space-y-1">
                    <div className="text-sm font-bold text-gray-500">
                      Retailer Total: <span className="text-gray-900 font-black">₹{retailerVal.toLocaleString()}</span>
                    </div>
                    <div className="text-xs text-gray-500">
                      Dist. Cost: ₹{distCost.toLocaleString()} •{' '}
                      <span className="font-black text-emerald-600">Margin: +₹{margin.toLocaleString()}</span>
                    </div>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {(order.items || []).map((item, idx) => (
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

                <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                  {canPack && canProcess && (
                    <button
                      disabled={Boolean(updatingId)}
                      onClick={() => updatePackStatus(order._id, 'PROCESSING')}
                      className="px-4 py-2 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 text-xs font-black uppercase transition-all disabled:opacity-50"
                    >
                      {updatingId === `${order._id}-pack` ? 'Updating…' : 'Mark Processing'}
                    </button>
                  )}
                  {canPack && (
                    <button
                      disabled={Boolean(updatingId)}
                      onClick={() => updatePackStatus(order._id, 'PACKED')}
                      className="px-4 py-2 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 text-xs font-black uppercase transition-all disabled:opacity-50"
                    >
                      Mark Packed ✓
                    </button>
                  )}
                  {canCreateShipment && (
                    <button
                      disabled={Boolean(updatingId)}
                      onClick={() => createShipment(order._id)}
                      className="px-5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-xs font-black uppercase shadow-md hover:shadow-lg transition-all disabled:opacity-50"
                    >
                      {updatingId === `${order._id}-ship` ? 'Creating AWB…' : 'Dispatch via Delhivery'}
                    </button>
                  )}
                  {hasWaybill && (
                    <>
                      <button
                        onClick={() => downloadLabel(order._id)}
                        className="px-4 py-2 rounded-xl bg-gray-900 text-white hover:bg-gray-800 text-xs font-black uppercase transition-all"
                      >
                        Download Label (PDF)
                      </button>
                      {!['DELIVERED', 'FULFILLED', 'CANCELLED', 'RETURNED'].includes(order.status) && (
                        <button
                          disabled={Boolean(updatingId)}
                          onClick={() => syncTracking(order._id)}
                          className="px-4 py-2 rounded-xl bg-indigo-50 text-indigo-700 hover:bg-indigo-100 text-xs font-black uppercase transition-all disabled:opacity-50"
                        >
                          {updatingId === `${order._id}-sync` ? 'Syncing…' : 'Sync Tracking'}
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
