import React, { Fragment, useEffect, useState } from 'react'
import api from '../../lib/api'
import { io } from 'socket.io-client'
import { useToast } from '../../components/Toast'

export default function Orders(){
  const { notify } = useToast()
  const [items, setItems] = useState([])
  const [status, setStatus] = useState('')
  const [orderScope, setOrderScope] = useState('') // '' | 'DISTRIBUTOR_PO' | 'RETAILER_DIST' | 'RETAILER_ADMIN'
  const [billQuery, setBillQuery] = useState('')
  const [billResults, setBillResults] = useState([])
  const [page, setPage] = useState(1)
  const [expandedId, setExpandedId] = useState(null)
  const limit = 20
  const [loading, setLoading] = useState(false)
  const [sendingId, setSendingId] = useState('')
  const [actionLoading, setActionLoading] = useState(null)
  const [syncing, setSyncing] = useState(false)

  const handleSyncDelhivery = async () => {
    setSyncing(true)
    try {
      notify('Syncing active orders with Delhivery...', 'info')
      const { data } = await api.post('/api/orders/sync-delhivery')
      notify(data.message || `Sync completed! Updated ${data.updatedCount || 0} order(s).`, 'success')
      load(page)
    } catch (err) {
      notify(err?.response?.data?.message || err?.response?.data?.error || 'Failed to sync with Delhivery', 'error')
    } finally {
      setSyncing(false)
    }
  }

  // Delivery Channel Switch & Local Fulfillment State
  const [channelModalOpen, setChannelModalOpen] = useState(false)
  const [selectedOrderForChannel, setSelectedOrderForChannel] = useState(null)
  const [targetChannel, setTargetChannel] = useState('DELHIVERY')
  const [channelSwitchReason, setChannelSwitchReason] = useState('')

  const [localModalOpen, setLocalModalOpen] = useState(false)
  const [selectedOrderForLocal, setSelectedOrderForLocal] = useState(null)
  const [localForm, setLocalForm] = useState({
    status: 'PENDING',
    assignedPerson: '',
    contactPhone: '',
    trackingNumber: '',
    notes: ''
  })

  // Customer Detail Modal state
  const [customerModalOpen, setCustomerModalOpen] = useState(false)
  const [customerData, setCustomerData] = useState(null)
  const [loadingCustomer, setLoadingCustomer] = useState(false)

  const openCustomerDetail = async (customer) => {
    setCustomerModalOpen(true)
    setLoadingCustomer(true)
    try {
      const lookupId = customer.id || customer._id || customer.phone
      const { data } = await api.get(`/api/admin/customers/${lookupId}`)
      setCustomerData(data)
    } catch (err) {
      setCustomerData({ user: customer, orders: [] })
    } finally {
      setLoadingCustomer(false)
    }
  }

  const handleSwitchChannel = async (e) => {
    e.preventDefault()
    if (!channelSwitchReason.trim()) return notify('Audit reason is required to change delivery channel', 'error')
    try {
      await api.patch(`/api/orders/${selectedOrderForChannel._id}/delivery-channel`, {
        deliveryChannel: targetChannel,
        reason: channelSwitchReason.trim()
      })
      notify(`Delivery channel switched to ${targetChannel}`, 'success')
      setChannelModalOpen(false)
      setChannelSwitchReason('')
      load(page)
    } catch (err) {
      notify(err?.response?.data?.message || err?.response?.data?.error || 'Failed to switch channel', 'error')
    }
  }

  const handleUpdateLocalDelivery = async (e) => {
    e.preventDefault()
    try {
      await api.patch(`/api/orders/${selectedOrderForLocal._id}/local-delivery`, localForm)
      notify('Local delivery fulfillment updated', 'success')
      setLocalModalOpen(false)
      load(page)
    } catch (err) {
      notify(err?.response?.data?.message || err?.response?.data?.error || 'Failed to update local delivery', 'error')
    }
  }

  const load = async (p = 1) => {
    setLoading(true)
    try {
      const params = { status: status || undefined, page: p, limit }
      if (orderScope === 'DISTRIBUTOR_PO') {
        params.orderSource = 'DISTRIBUTOR'
      } else if (orderScope === 'RETAILER_DIST') {
        params.orderSource = 'RETAILER'
        params.fulfillmentType = 'DISTRIBUTOR'
      } else if (orderScope === 'RETAILER_ADMIN') {
        params.orderSource = 'RETAILER'
        params.fulfillmentType = 'ADMIN'
      }
      const { data } = await api.get('/api/orders', { params })
      setItems(data.items || [])
      setPage(p)
    } catch {
      notify('Failed to load orders', 'error')
    } finally {
      setLoading(false)
    }
  }

  const createStandardShipment = async (id) => {
    try {
      notify('Creating Delhivery Express shipment...', 'info')
      const { data } = await api.post(`/api/orders/${id}/delhivery/standard-shipment`)
      if (data.success) {
        notify('Delhivery shipment created successfully', 'success')
        load(page)
      }
    } catch (err) {
      notify(err.response?.data?.message || err.response?.data?.error || 'Failed to create shipment', 'error')
    }
  }

  const syncSingleOrder = async (id) => {
    setActionLoading(`${id}-SYNC`)
    try {
      const { data } = await api.post(`/api/orders/${id}/delhivery/sync`)
      notify(
        data.hasChanged
          ? `Order synced: ${data.orderStatus} (${data.courierStatus})`
          : `Delhivery status: ${data.courierStatus || 'Up to date'}`,
        data.hasChanged ? 'success' : 'info'
      )
      load(page)
    } catch (err) {
      notify(err?.response?.data?.message || err?.response?.data?.error || 'Sync failed', 'error')
    } finally {
      setActionLoading(null)
    }
  }

  const downloadDelhiveryLabel = (id) => {
    const token = localStorage.getItem('token') || ''
    window.open(`${api.defaults.baseURL}/api/orders/${id}/delhivery/label?token=${encodeURIComponent(token)}`, '_blank')
  }

  const markDelivered = async (id) => {
    setActionLoading(`${id}-DELIVER`)
    try {
      const { data } = await api.patch(`/api/orders/${id}/deliver`)
      const extra = data?.order?.distributorStockAdded
        ? ' & Distributor Inventory Credited!'
        : data?.order?.splitDetails?.status === 'SETTLED'
        ? ' & Easy Split Released!'
        : ''
      notify(`Order marked Delivered${extra}`, 'success')
      load(page)
    } catch (err) {
      notify(err?.response?.data?.message || err?.response?.data?.error || 'Failed to mark delivered', 'error')
    } finally {
      setActionLoading(null)
    }
  }

  const handlePaymentAction = async (id, action) => {
    const map = {
      approveManual: { url: `/api/orders/${id}/approve-manual`, msg: 'Manual payment verified & approved' },
      rejectManual: { url: `/api/orders/${id}/reject-manual`, msg: 'Manual payment rejected' },
      approveCash: { url: `/api/orders/${id}/approve-cash`, msg: 'Cash payment confirmed' },
      rejectCash: { url: `/api/orders/${id}/reject-cash`, msg: 'Cash order rejected' }
    }
    const cfg = map[action]
    if (!cfg) return
    setActionLoading(`${id}-${action}`)
    try {
      await api.patch(cfg.url)
      notify(cfg.msg, action.startsWith('reject') ? 'warning' : 'success')
      load(page)
    } catch (err) {
      notify(err?.response?.data?.message || err?.response?.data?.error || 'Payment action failed', 'error')
    } finally {
      setActionLoading(null)
    }
  }

  useEffect(() => {
    const socket = io(import.meta.env.VITE_API_URL || 'http://localhost:5000');
    
    socket.on('connect', () => {
      socket.emit('join_admin');
    });

    socket.on('new_offline_order', (order) => {
      notify(`New Offline Payment Request from ${order.customer.name}`, 'info');
      load(page); // Reload the current page to show the new order
      
      // Play a notification sound
      try {
        const audio = new Audio('/notification.mp3');
        audio.play();
      } catch (err) {
        console.log('Audio playback blocked');
      }
    });

    socket.on('new_manual_payment', (order) => {
      notify(`New Manual Payment submitted by ${order.customer.name}`, 'info');
      load(page);
      
      try {
        const audio = new Audio('/notification.mp3');
        audio.play();
      } catch (err) {
        console.log('Audio playback blocked');
      }
    });

    return () => socket.disconnect();
  }, [page]);

  useEffect(()=>{ load(1) }, [status, orderScope])
  const update = async(id, s)=>{ 
    setActionLoading(`${id}-${s}`)
    try {
      await api.patch(`/api/orders/${id}/status`, { status: s })
      load(page)
    } finally {
      setActionLoading(null)
    }
  }
  const toggle = (id) => setExpandedId(expandedId === id ? null : id)
  const sendInvoice = async (billId) => {
    try {
      setSendingId(billId)
      await api.post(`/api/bills/${billId}/send-email`)
      notify('Invoice email sent to customer', 'success')
    } catch (err) {
      notify(err?.response?.data?.error || 'Failed to send invoice email', 'error')
    } finally {
      setSendingId('')
    }
  }
  const searchBills = async () => {
    if (!billQuery.trim()) { setBillResults([]); return }
    try {
      const { data } = await api.get('/api/bills/search', { params: { q: billQuery } })
      setBillResults(data || [])
    } catch {
      setBillResults([])
    }
  }
  return (
    <>
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Orders</h1>
          <p className="text-sm text-gray-500">
            Manage your store orders and track customer purchases.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <select
              className="appearance-none bg-white border border-gray-200 text-gray-900 text-sm rounded-xl pl-4 pr-10 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none shadow-sm transition-all"
              value={orderScope}
              onChange={e => setOrderScope(e.target.value)}
            >
              <option value="">All Order Types</option>
              <option value="RETAILER_ADMIN">Retailer → Direct Admin</option>
              <option value="RETAILER_DIST">Retailer → Distributor Routed</option>
              <option value="DISTRIBUTOR_PO">Distributor Restock POs</option>
            </select>
            <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" /></svg>
            </div>
          </div>
          <div className="relative">
            <select
              className="appearance-none bg-white border border-gray-200 text-gray-900 text-sm rounded-xl pl-4 pr-10 py-2.5 focus:ring-2 focus:ring-blue-500 outline-none shadow-sm transition-all"
              value={status}
              onChange={e => setStatus(e.target.value)}
            >
              <option value="">All Statuses</option>
              <option value="PENDING_ADMIN_APPROVAL">Pending Manual Verify</option>
              <option value="PENDING_CASH_APPROVAL">Pending Cash Approval</option>
              <option value="NEW">New</option>
              <option value="CONFIRMED">Confirmed</option>
              <option value="PROCESSING">Processing</option>
              <option value="PACKED">Packed</option>
              <option value="SHIPPED">Shipped</option>
              <option value="OUT_FOR_DELIVERY">Out for Delivery</option>
              <option value="DELIVERED">Delivered</option>
              <option value="FULFILLED">Fulfilled</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
            <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" /></svg>
            </div>
          </div>
          <div className="relative">
            <input
              className="bg-white border border-gray-200 text-gray-900 text-sm rounded-xl pl-10 pr-4 py-2.5 w-64 outline-none focus:ring-2 focus:ring-blue-500 shadow-sm transition-all"
              placeholder="Search invoice no..."
              value={billQuery}
              onChange={e => setBillQuery(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && searchBills()}
            />
            <svg className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
          </div>
          <button
            onClick={searchBills}
            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-black uppercase tracking-widest shadow-sm transition-all active:scale-95"
          >
            Search
          </button>
          <button
            type="button"
            onClick={handleSyncDelhivery}
            disabled={syncing}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white text-[10px] font-black uppercase tracking-widest shadow-sm hover:shadow-md transition-all active:scale-95 disabled:opacity-50 flex items-center gap-1.5"
            title="Sync active order tracking with Delhivery API"
          >
            <svg className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            <span>{syncing ? 'Syncing...' : 'Sync Delhivery'}</span>
          </button>
        </div>
      </div>
      {billResults.length > 0 && (
        <div className="bg-white border border-gray-200 rounded-3xl overflow-hidden shadow-sm p-4">
          <div className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2">Invoice Results</div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {billResults.map(b => (
              <div key={b._id} className="border rounded-2xl p-3 flex items-center justify-between">
                <div>
                  <div className="text-sm font-black text-gray-900">{b.invoiceNumber}</div>
                  <div className="text-[10px] text-gray-500">{b.customer?.name} • ₹{(b.payable || b.total).toLocaleString()}</div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      const token = localStorage.getItem('token');
                      window.open(`${api.defaults.baseURL}/api/bills/${b._id}/pdf?token=${token}`, '_blank');
                    }}
                    className="p-2 text-emerald-600 hover:bg-emerald-50 rounded-xl transition-colors"
                    title="View PDF"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                  </button>
                  <button
                    onClick={() => {
                      const token = localStorage.getItem('token');
                      window.open(`${api.defaults.baseURL}/api/bills/${b._id}/html?token=${token}`, '_blank');
                    }}
                    className="p-2 text-blue-600 hover:bg-blue-50 rounded-xl transition-colors"
                    title="View HTML"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 7h18M3 12h18M3 17h18" /></svg>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white border border-gray-200 rounded-3xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead className="bg-gray-50/50 border-b border-gray-100 text-gray-500 font-bold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="px-6 py-4">Order ID</th>
                <th className="px-6 py-4">Customer</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Amount</th>
                <th className="px-6 py-4">Date</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td colSpan="6" className="px-6 py-8"><div className="h-4 bg-gray-100 rounded w-full"></div></td>
                  </tr>
                ))
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-12 text-center text-gray-400 italic font-medium">No orders found.</td>
                </tr>
              ) : (
                items.map(o => {
                  const isExpanded = expandedId === o._id;
                  const statusColors = {
                    FULFILLED: 'bg-emerald-50 text-emerald-700 border-emerald-100',
                    DELIVERED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
                    SHIPPED: 'bg-sky-50 text-sky-700 border-sky-200',
                    OUT_FOR_DELIVERY: 'bg-cyan-50 text-cyan-700 border-cyan-200',
                    PACKED: 'bg-indigo-50 text-indigo-700 border-indigo-200',
                    PROCESSING: 'bg-blue-50 text-blue-700 border-blue-200',
                    CANCELLED: 'bg-red-50 text-red-700 border-red-100',
                    RETURNED: 'bg-slate-100 text-slate-700 border-slate-200',
                    CONFIRMED: 'bg-blue-50 text-blue-700 border-blue-100',
                    NEW: 'bg-amber-50 text-amber-700 border-amber-100',
                    PENDING_CASH_APPROVAL: 'bg-purple-50 text-purple-700 border-purple-100',
                    PENDING_ADMIN_APPROVAL: 'bg-amber-100 text-amber-800 border-amber-200'
                  };
                  return (
                    <Fragment key={o._id}>
                      <tr 
                        className={`group hover:bg-gray-50/50 transition-all cursor-pointer ${isExpanded ? 'bg-gray-50/80' : ''}`}
                        onClick={() => toggle(o._id)}
                      >
                        <td className="px-6 py-4">
                          <div className="font-mono font-bold text-gray-900 text-sm">#{o._id.slice(-8)}</div>
                        </td>
                        <td
                          className="px-6 py-4 cursor-pointer hover:bg-blue-50/50 rounded-xl transition-colors"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (o.orderSource !== 'DISTRIBUTOR') openCustomerDetail(o.customer);
                          }}
                          title={o.orderSource === 'DISTRIBUTOR' ? 'Distributor Wholesale PO' : 'Click to view retailer account & KYC details'}
                        >
                          <div className="font-bold text-gray-900 group flex items-center gap-1.5">
                            <span>{o.orderSource === 'DISTRIBUTOR' ? (o.distributorBuyer?.businessName || o.distributorBuyer?.name || o.customer?.name) : o.customer?.name}</span>
                            {o.orderSource !== 'DISTRIBUTOR' && (
                              <span className="text-[10px] text-blue-600 opacity-0 group-hover:opacity-100 transition-opacity font-semibold">ℹ️ Details</span>
                            )}
                          </div>
                          <div className="text-[11px] text-gray-400 font-medium tracking-tight">{o.customer?.phone || o.distributorBuyer?.phone}</div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${statusColors[o.status] || 'bg-gray-50 text-gray-600'}`}>
                              {o.status}
                            </span>
                            <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider ${
                              (o.deliveryChannel === 'LOCAL_DELIVERY' && !o.shipping?.waybill) ? 'bg-purple-100 text-purple-800 border border-purple-200' : 'bg-blue-50 text-blue-700 border border-blue-200'
                            }`}>
                              {(o.deliveryChannel === 'LOCAL_DELIVERY' && !o.shipping?.waybill) ? 'Local' : 'Delhivery'}
                            </span>
                            {o.orderSource === 'DISTRIBUTOR' ? (
                              <>
                                <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-indigo-100 text-indigo-800 border border-indigo-200">
                                  Distributor Restock PO
                                </span>
                                {o.distributorStockAdded && (
                                  <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-emerald-100 text-emerald-800 border border-emerald-200">
                                    Inventory Credited
                                  </span>
                                )}
                              </>
                            ) : o.fulfillmentType === 'DISTRIBUTOR' ? (
                              <>
                                <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-amber-100 text-amber-800 border border-amber-200">
                                  Distributor: {o.assignedDistributor?.businessName || o.assignedDistributor?.name || 'Assigned'}
                                </span>
                                {o.splitDetails?.enabled && (
                                  <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase border ${
                                    o.splitDetails.status === 'SETTLED'
                                      ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                                      : o.splitDetails.status === 'ON_HOLD'
                                      ? 'bg-indigo-100 text-indigo-800 border-indigo-200'
                                      : o.splitDetails.status === 'FAILED' || o.splitDetails.status === 'REVERSED'
                                      ? 'bg-rose-100 text-rose-800 border-rose-200'
                                      : 'bg-purple-100 text-purple-800 border-purple-200'
                                  }`}>
                                    Split: {o.splitDetails.status} (₹{Number(o.splitDetails.distributorAmount || 0).toLocaleString()})
                                  </span>
                                )}
                              </>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-gray-100 text-gray-600 border border-gray-200">
                                Direct Admin
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="font-black text-gray-900">₹{o.totalEstimate.toLocaleString()}</div>
                          <div className="text-[10px] text-gray-400 font-bold">{o.items.length} items</div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-gray-600 font-medium">{new Date(o.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}</div>
                          <div className="text-[10px] text-gray-400">{new Date(o.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</div>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            {o.paymentStatus === 'PAID' && o.billId && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  const token = localStorage.getItem('token');
                                  window.open(`${api.defaults.baseURL}/api/bills/${o.billId}/pdf?token=${token}`, '_blank');
                                }}
                                className="p-2 text-emerald-600 hover:bg-emerald-50 rounded-xl transition-colors"
                                title="View Bill"
                              >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                              </button>
                            )}
                            {o.paymentStatus === 'PAID' && o.billId && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  const token = localStorage.getItem('token');
                                  window.open(`${api.defaults.baseURL}/api/bills/${o.billId}/html?token=${token}`, '_blank');
                                }}
                                className="p-2 text-blue-600 hover:bg-blue-50 rounded-xl transition-colors"
                                title="View HTML Invoice"
                              >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 7h18M3 12h18M3 17h18" /></svg>
                              </button>
                            )}
                            {o.paymentStatus === 'PAID' && o.billId && (
                              <button
                                onClick={(e) => { e.stopPropagation(); sendInvoice(o.billId) }}
                                disabled={sendingId === o.billId}
                                className="p-2 text-violet-700 hover:bg-violet-50 rounded-xl transition-colors disabled:opacity-50"
                                title="Send Invoice Email"
                              >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                </svg>
                              </button>
                            )}
                            <div className={`transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`}>
                              <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" /></svg>
                            </div>
                          </div>
                        </td>
                      </tr>
                      {isExpanded && (
                        <tr>
                          <td colSpan="6" className="px-6 py-6 bg-gray-50/30">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 animate-in fade-in slide-in-from-top-2 duration-300">
                              <div className="space-y-4">
                                <h4 className="text-[10px] font-black uppercase tracking-widest text-gray-400">Order Items</h4>
                                <div className="space-y-3">
                                  {o.items.map((it, idx) => (
                                    <div key={idx} className="flex items-center gap-4 bg-white p-3 rounded-2xl border border-gray-100 shadow-sm">
                                      <div className="w-12 h-12 bg-gray-50 rounded-xl border flex-shrink-0 flex items-center justify-center overflow-hidden">
                                        {it.image ? <img src={it.image} className="w-full h-full object-contain p-1" /> : <span className="text-[8px] text-gray-300 font-bold uppercase">No Img</span>}
                                      </div>
                                      <div className="flex-1 min-w-0">
                                        <div className="text-xs font-bold text-gray-900 truncate">{it.name}</div>
                                        {it.attributes && Object.entries(it.attributes instanceof Map ? Object.fromEntries(it.attributes) : it.attributes).length > 0 && (
                                          <div className="text-[9px] text-blue-600 font-bold uppercase tracking-widest mt-0.5">
                                            {Object.entries(it.attributes instanceof Map ? Object.fromEntries(it.attributes) : it.attributes).map(([k,v]) => `${k}: ${v}`).join(' • ')}
                                          </div>
                                        )}
                                        <div className="text-[10px] text-gray-500 font-medium">Qty: {it.quantity} × ₹{it.price}</div>
                                      </div>
                                      <div className="text-xs font-black text-gray-900">₹{it.lineTotal || (it.price * it.quantity)}</div>
                                    </div>
                                  ))}
                                </div>

                                {/* Purchase & Delivery Destination Address Card */}
                                <div className="bg-white p-4 rounded-3xl border border-gray-100 shadow-sm space-y-2">
                                  <div className="flex items-center justify-between">
                                    <h4 className="text-[10px] font-black uppercase tracking-widest text-gray-400 flex items-center gap-1.5">
                                      <svg className="w-3.5 h-3.5 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                                      </svg>
                                      Purchase & Shipping Destination
                                    </h4>
                                    <span className="text-[9px] bg-blue-50 text-blue-700 font-black uppercase px-2 py-0.5 rounded-full border border-blue-100">
                                      Delivery Address
                                    </span>
                                  </div>
                                  {o.shippingAddress && (o.shippingAddress.line1 || o.shippingAddress.city || o.shippingAddress.pincode) ? (
                                    <div className="text-xs text-gray-700 leading-relaxed bg-gray-50/70 p-3.5 rounded-2xl border border-gray-100 space-y-1">
                                      <div className="font-bold text-gray-900 flex items-center gap-2">
                                        <span>👤 {o.customer?.name}</span>
                                        <span className="text-gray-400 font-normal">({o.customer?.phone})</span>
                                      </div>
                                      <div>{o.shippingAddress.line1}</div>
                                      {o.shippingAddress.line2 && <div>{o.shippingAddress.line2}</div>}
                                      <div className="font-semibold text-gray-800">
                                        {[o.shippingAddress.city, o.shippingAddress.state, o.shippingAddress.pincode].filter(Boolean).join(', ')}
                                      </div>
                                    </div>
                                  ) : (
                                    <div className="text-xs text-gray-400 italic bg-gray-50/70 p-3 rounded-2xl">
                                      No explicit shipping destination address recorded on this order.
                                    </div>
                                  )}
                                </div>
                              </div>
                              <div className="space-y-4">
                                <h4 className="text-[10px] font-black uppercase tracking-widest text-gray-400">Payment & Actions</h4>
                                <div className="bg-white p-5 rounded-3xl border border-gray-100 shadow-sm space-y-5">
                                  {/* Distributor Context Banner */}
                                  {o.orderSource === 'DISTRIBUTOR' && (
                                    <div className={`p-3.5 rounded-2xl border text-xs flex items-center justify-between gap-3 ${
                                      o.distributorStockAdded
                                        ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                                        : 'bg-indigo-50 border-indigo-200 text-indigo-900'
                                    }`}>
                                      <div>
                                        <div className="font-black uppercase tracking-wider text-[10px]">
                                          {o.distributorStockAdded ? '✓ Distributor Inventory Credited' : '📦 Distributor Wholesale Restock PO'}
                                        </div>
                                        <div className="text-[11px] opacity-90 mt-0.5">
                                          {o.distributorStockAdded
                                            ? 'Purchased items have been synced to this distributor’s read-only inventory.'
                                            : 'Mark this PO as Delivered or Fulfilled to credit purchased stock to distributor inventory.'}
                                        </div>
                                      </div>
                                    </div>
                                  )}

                                  {o.orderSource === 'RETAILER' && o.fulfillmentType === 'DISTRIBUTOR' && (
                                    <div className="p-3.5 rounded-2xl border border-amber-200 bg-amber-50/70 text-xs space-y-1">
                                      <div className="flex flex-wrap items-center justify-between gap-2">
                                        <span className="font-black text-amber-900 uppercase tracking-wider text-[10px]">
                                          Distributor Routed Order
                                        </span>
                                        {o.splitDetails?.enabled && (
                                          <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-white border border-amber-300 text-indigo-700">
                                            Easy Split: {o.splitDetails.status} (₹{Number(o.splitDetails.distributorAmount || 0).toLocaleString()})
                                          </span>
                                        )}
                                      </div>
                                      <div className="text-[11px] text-amber-900">
                                        Distributor: <span className="font-bold">{o.assignedDistributor?.businessName || o.assignedDistributor?.name || 'Assigned'}</span>
                                        {o.pickupLocationName ? ` • Pickup Hub: ${o.pickupLocationName}` : ''}
                                      </div>
                                      <div className="text-[11px] text-amber-800">
                                        Retailer Total: ₹{Number(o.totalEstimate || 0).toLocaleString()} • Dist Cost: ₹{Number(o.distributorFinancials?.distributorCostTotal || 0).toLocaleString()} • Margin: ₹{Number(o.distributorFinancials?.distributorMargin || 0).toLocaleString()}
                                      </div>
                                      {o.splitDetails?.transferId && (
                                        <div className="text-[10px] font-mono text-indigo-700">Transfer ID: {o.splitDetails.transferId}</div>
                                      )}
                                    </div>
                                  )}

                                  <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-1">
                                      <div className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Method</div>
                                      <div className="flex items-center gap-2">
                                        <span className="text-lg">{o.paymentMethod === 'CREDIT' ? '🏦' : o.paymentMethod === 'CASH' ? '💼' : '💳'}</span>
                                        <span className="text-xs font-black text-gray-900">
                                          {o.paymentMethod === 'CREDIT' ? (
                                            <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md text-[11px]">Retailer Credit</span>
                                          ) : o.paymentMethod === 'CASH' ? 'Cash / Offline' : o.paymentMethod === 'MANUAL' ? 'Manual Bank/UPI' : o.paymentMethod === 'COD_20' ? 'COD (20% Advance)' : 'Online (Razorpay)'}
                                        </span>
                                      </div>
                                    </div>
                                    <div className="space-y-1">
                                      <div className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Payment Status</div>
                                      <div className={`text-xs font-black uppercase tracking-widest ${o.paymentStatus === 'PAID' ? 'text-emerald-600' : o.paymentStatus === 'PARTIAL' ? 'text-blue-600' : 'text-amber-600'}`}>
                                        {o.paymentStatus}
                                      </div>
                                    </div>
                                  </div>

                                  {/* Pending Manual / Cash Verification Actions directly on Order */}
                                  {o.status === 'PENDING_ADMIN_APPROVAL' && (
                                    <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 space-y-3">
                                      <div className="text-xs font-black text-amber-900 uppercase tracking-wider">
                                        Manual Payment Verification Required
                                      </div>
                                      <div className="text-xs text-amber-900">
                                        UTR / Ref: <span className="font-mono font-black">{o.manualPayment?.utr || 'N/A'}</span> • Amount: <span className="font-black">₹{Number(o.manualPayment?.amountPaid ?? o.totalEstimate ?? 0).toLocaleString()}</span>
                                      </div>
                                      <div className="grid grid-cols-2 gap-2">
                                        <button
                                          type="button"
                                          onClick={(e) => { e.stopPropagation(); handlePaymentAction(o._id, 'approveManual') }}
                                          disabled={Boolean(actionLoading)}
                                          className="py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-black uppercase tracking-wider disabled:opacity-50"
                                        >
                                          {actionLoading === `${o._id}-approveManual` ? 'Verifying…' : '✓ Approve Payment'}
                                        </button>
                                        <button
                                          type="button"
                                          onClick={(e) => { e.stopPropagation(); handlePaymentAction(o._id, 'rejectManual') }}
                                          disabled={Boolean(actionLoading)}
                                          className="py-2.5 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-black uppercase tracking-wider disabled:opacity-50"
                                        >
                                          {actionLoading === `${o._id}-rejectManual` ? 'Rejecting…' : '✕ Reject Payment'}
                                        </button>
                                      </div>
                                    </div>
                                  )}

                                  {o.status === 'PENDING_CASH_APPROVAL' && (
                                    <div className="p-4 rounded-2xl bg-purple-50 border border-purple-200 space-y-3">
                                      <div className="text-xs font-black text-purple-900 uppercase tracking-wider">
                                        Cash / Offline Approval Required
                                      </div>
                                      <div className="grid grid-cols-2 gap-2">
                                        <button
                                          type="button"
                                          onClick={(e) => { e.stopPropagation(); handlePaymentAction(o._id, 'approveCash') }}
                                          disabled={Boolean(actionLoading)}
                                          className="py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-black uppercase tracking-wider disabled:opacity-50"
                                        >
                                          {actionLoading === `${o._id}-approveCash` ? 'Confirming…' : '✓ Confirm Cash Payment'}
                                        </button>
                                        <button
                                          type="button"
                                          onClick={(e) => { e.stopPropagation(); handlePaymentAction(o._id, 'rejectCash') }}
                                          disabled={Boolean(actionLoading)}
                                          className="py-2.5 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-black uppercase tracking-wider disabled:opacity-50"
                                        >
                                          {actionLoading === `${o._id}-rejectCash` ? 'Rejecting…' : '✕ Reject Order'}
                                        </button>
                                      </div>
                                    </div>
                                  )}

                                  {o.paymentMethod === 'COD_20' && o.paymentStatus === 'PARTIAL' && (
                                    <button 
                                      onClick={(e) => { 
                                        e.stopPropagation(); 
                                        api.patch(`/api/orders/${o._id}/finalize-cod`).then(()=>{ notify('COD finalized & bill generated','success'); load(page) }).catch(()=>notify('Finalize failed','error'))
                                      }}
                                      className="w-full bg-blue-600 text-white py-3.5 rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-blue-100 hover:bg-blue-500 transition-all"
                                    >
                                      Finalize COD & Generate Bill
                                    </button>
                                  )}

                                  <div className="space-y-2">
                                    <div className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Order Lifecycle</div>
                                    <div className="grid grid-cols-2 gap-2">
                                      {o.status === 'NEW' && (
                                        <button
                                          onClick={(e)=>{ e.stopPropagation(); update(o._id, 'CONFIRMED').then(()=>notify('Order confirmed','success')).catch((err)=>notify(err?.response?.data?.message || 'Failed to confirm','error')) }}
                                          disabled={Boolean(actionLoading)}
                                          className="px-4 py-2 rounded-xl text-[10px] font-bold border bg-white hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-100 transition-all disabled:opacity-50"
                                        >
                                          {actionLoading === `${o._id}-CONFIRMED` ? 'Confirming...' : 'Confirm Order'}
                                        </button>
                                      )}

                                      {o.status === 'CONFIRMED' && (
                                        <button
                                          onClick={(e)=>{ e.stopPropagation(); update(o._id, 'PROCESSING').then(()=>notify('Marked Processing','success')).catch((err)=>notify(err?.response?.data?.message || 'Failed to update','error')) }}
                                          disabled={Boolean(actionLoading)}
                                          className="px-4 py-2 rounded-xl text-[10px] font-bold border bg-white hover:bg-blue-50 hover:text-blue-700 hover:border-blue-100 transition-all disabled:opacity-50"
                                        >
                                          {actionLoading === `${o._id}-PROCESSING` ? 'Updating...' : 'Mark Processing'}
                                        </button>
                                      )}
                                      
                                      {['CONFIRMED', 'PROCESSING', 'PACKED'].includes(o.status) && (
                                        <button
                                          onClick={(e)=>{ 
                                            e.stopPropagation(); 
                                            if (o.status !== 'PACKED') {
                                              update(o._id, 'PACKED').then(()=>notify('Marked as Packed','success')).catch((err)=>notify(err?.response?.data?.message || 'Failed to pack','error'))
                                            }
                                          }}
                                          disabled={o.status === 'PACKED' || Boolean(actionLoading)}
                                          className="px-4 py-2 rounded-xl text-[10px] font-bold border bg-white hover:bg-blue-50 hover:text-blue-700 hover:border-blue-100 transition-all disabled:opacity-40"
                                        >
                                          {actionLoading === `${o._id}-PACKED` ? 'Packing...' : (o.status === 'PACKED' ? '✓ Packed' : 'Mark Packed')}
                                        </button>
                                      )}

                                      {['CONFIRMED', 'PROCESSING', 'PACKED'].includes(o.status) && (
                                        <button
                                          onClick={(e)=>{ e.stopPropagation(); update(o._id, 'SHIPPED').then(()=>notify('Marked Shipped','success')).catch((err)=>notify(err?.response?.data?.message || 'Failed to ship','error')) }}
                                          disabled={Boolean(actionLoading)}
                                          className="px-4 py-2 rounded-xl text-[10px] font-bold border bg-white hover:bg-indigo-50 hover:text-indigo-700 hover:border-indigo-200 transition-all disabled:opacity-50"
                                        >
                                          {actionLoading === `${o._id}-SHIPPED` ? 'Updating...' : 'Mark Shipped'}
                                        </button>
                                      )}

                                      {(['NEW', 'CONFIRMED', 'PROCESSING', 'PACKED', 'SHIPPED', 'OUT_FOR_DELIVERY'].includes(o.status) ||
                                        (o.status === 'FULFILLED' && ((o.orderSource === 'DISTRIBUTOR' && !o.distributorStockAdded) || (o.fulfillmentType === 'DISTRIBUTOR' && o.splitDetails?.status === 'ON_HOLD')))) && (
                                        <button
                                          onClick={(e)=>{ e.stopPropagation(); markDelivered(o._id); }}
                                          disabled={Boolean(actionLoading)}
                                          className="px-4 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-wider bg-emerald-600 text-white hover:bg-emerald-700 transition-all col-span-2 shadow-sm disabled:opacity-50"
                                        >
                                          {actionLoading === `${o._id}-DELIVER`
                                            ? 'Marking Delivered...'
                                            : o.orderSource === 'DISTRIBUTOR' && !o.distributorStockAdded
                                            ? '✓ Mark Delivered & Credit Distributor Stock'
                                            : o.fulfillmentType === 'DISTRIBUTOR' && o.splitDetails?.enabled && o.splitDetails?.status === 'ON_HOLD'
                                            ? '✓ Mark Delivered & Release Easy Split'
                                            : '✓ Mark Delivered'}
                                        </button>
                                      )}

                                      {o.status === 'DELIVERED' && (
                                        <button
                                          onClick={(e)=>{ e.stopPropagation(); update(o._id, 'FULFILLED').then(()=>notify('Order closed as Fulfilled','success')).catch((err)=>notify(err?.response?.data?.message || 'Failed to close order','error')) }}
                                          disabled={Boolean(actionLoading)}
                                          className="px-4 py-2 rounded-xl text-[10px] font-black uppercase bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition-all col-span-2 disabled:opacity-50"
                                        >
                                          {actionLoading === `${o._id}-FULFILLED` ? 'Closing...' : 'Mark Fulfilled (Close Order)'}
                                        </button>
                                      )}

                                      {!['DELIVERED', 'CANCELLED', 'FULFILLED', 'RETURNED', 'PENDING_ADMIN_APPROVAL', 'PENDING_CASH_APPROVAL'].includes(o.status) && (
                                        <button
                                          onClick={(e)=>{ e.stopPropagation(); update(o._id, 'CANCELLED').then(()=>notify('Order cancelled','success')).catch((err)=>notify(err?.response?.data?.message || 'Failed to cancel','error')) }}
                                          disabled={Boolean(actionLoading)}
                                          className="px-4 py-2 rounded-xl text-[10px] font-bold border bg-white hover:bg-red-50 text-red-600 border-red-100 hover:bg-red-100 transition-all col-span-2 disabled:opacity-50"
                                        >
                                          {actionLoading === `${o._id}-CANCELLED` ? 'Cancelling...' : 'Cancel Order'}
                                        </button>
                                      )}
                                    </div>
                                  </div>

                                   {/* Shipping Integrated Actions */}
                                  <div className="space-y-3 pt-4 border-t border-gray-100">
                                    <div className="flex items-center justify-between">
                                      <div className="text-[10px] font-black uppercase tracking-widest flex items-center gap-2">
                                        <span className="w-4 h-px bg-blue-200" />
                                        Delivery Channel: <span className={(o.deliveryChannel === 'LOCAL_DELIVERY' && !o.shipping?.waybill) ? 'text-amber-600' : 'text-blue-600'}>{(o.deliveryChannel === 'LOCAL_DELIVERY' && !o.shipping?.waybill) ? 'Local Delivery' : 'Delhivery Express'}</span>
                                      </div>
                                      <div className="flex items-center gap-2">
                                        {!['DELIVERED', 'CANCELLED', 'RETURNED'].includes(o.status) && (
                                          <button
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              setSelectedOrderForChannel(o);
                                              setTargetChannel(o.deliveryChannel === 'LOCAL_DELIVERY' ? 'DELHIVERY' : 'LOCAL_DELIVERY');
                                              setChannelSwitchReason('');
                                              setChannelModalOpen(true);
                                            }}
                                            className="px-2.5 py-1 text-[9px] font-bold rounded-lg border border-gray-300 hover:bg-gray-100 text-gray-700 transition"
                                          >
                                            Switch to {o.deliveryChannel === 'LOCAL_DELIVERY' ? 'Delhivery' : 'Local Delivery'}
                                          </button>
                                        )}
                                        {(o.deliveryChannel === 'LOCAL_DELIVERY' && !o.shipping?.waybill) ? (
                                          <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-700 text-[8px] font-black uppercase border border-amber-200">
                                            {o.localDelivery?.status || 'PENDING'}
                                          </span>
                                        ) : (
                                          o.shipping?.waybill && (
                                            <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-600 text-[8px] font-black uppercase border border-emerald-100">Delhivery Active</span>
                                          )
                                        )}
                                      </div>
                                    </div>
                                    {o.pickupLocationName && (
                                      <div className="text-[10px] text-gray-500">
                                        Pickup Hub: <span className="font-bold text-gray-800">{o.pickupLocationName}</span>
                                        {o.pickupAddress?.pincode ? ` (${o.pickupAddress.city || ''} - ${o.pickupAddress.pincode})` : ''}
                                      </div>
                                    )}
                                    
                                    {(o.deliveryChannel === 'LOCAL_DELIVERY' && !o.shipping?.waybill) ? (
                                      <div className="p-4 bg-amber-50/60 rounded-2xl border border-amber-100 space-y-2">
                                        <div className="flex items-center justify-between text-xs">
                                          <span className="text-[10px] font-bold text-amber-900 uppercase tracking-wider">Local Fulfillment Details</span>
                                          <button
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              setSelectedOrderForLocal(o);
                                              setLocalForm({
                                                status: o.localDelivery?.status || 'PENDING',
                                                assignedPerson: o.localDelivery?.assignedPerson || '',
                                                contactPhone: o.localDelivery?.contactPhone || '',
                                                trackingNumber: o.localDelivery?.trackingNumber || '',
                                                notes: o.localDelivery?.notes || ''
                                              });
                                              setLocalModalOpen(true);
                                            }}
                                            className="px-3 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-[10px] font-bold shadow-sm transition"
                                          >
                                            Manage Fulfillment
                                          </button>
                                        </div>
                                        <div className="grid grid-cols-2 gap-2 text-[11px] text-gray-700">
                                          <div><span className="text-gray-400">Assigned Person:</span> <span className="font-semibold">{o.localDelivery?.assignedPerson || 'Not assigned'}</span></div>
                                          <div><span className="text-gray-400">Contact:</span> <span className="font-semibold">{o.localDelivery?.contactPhone || '—'}</span></div>
                                          <div><span className="text-gray-400">Tracking/Ref:</span> <span className="font-semibold">{o.localDelivery?.trackingNumber || '—'}</span></div>
                                          <div><span className="text-gray-400">Dispatched:</span> <span className="font-semibold">{o.localDelivery?.dispatchedAt ? new Date(o.localDelivery.dispatchedAt).toLocaleDateString() : '—'}</span></div>
                                        </div>
                                        {o.localDelivery?.notes && (
                                          <div className="text-[10px] text-gray-500 italic border-t border-amber-100 pt-1">
                                            Note: {o.localDelivery.notes}
                                          </div>
                                        )}
                                      </div>
                                    ) : (
                                      <div className="grid grid-cols-1 gap-2">
                                        {!o.shipping?.waybill ? (
                                          <button
                                            onClick={(e)=>{ e.stopPropagation(); setActionLoading(`${o._id}-SHIP`); createStandardShipment(o._id).finally(()=>setActionLoading(null)) }}
                                            disabled={!['CONFIRMED', 'PROCESSING', 'PACKED', 'SHIPPED'].includes(o.status) || Boolean(actionLoading)}
                                            className="w-full bg-blue-600 text-white py-3.5 rounded-2xl text-[11px] font-black uppercase tracking-widest shadow-lg shadow-blue-100 hover:bg-blue-500 transition-all disabled:opacity-40"
                                          >
                                            {actionLoading === `${o._id}-SHIP` ? '🚀 Creating Shipment...' : '🚀 Create Express Shipment'}
                                          </button>
                                        ) : (
                                          <div className="p-4 bg-blue-50 rounded-2xl border border-blue-100 flex flex-wrap items-center justify-between gap-2">
                                            <div>
                                              <div className="text-[8px] font-black text-blue-400 uppercase tracking-widest">Waybill</div>
                                              <div className="text-sm font-black text-blue-700">{o.shipping.waybill}</div>
                                              <div className="text-[10px] font-bold text-blue-600">{o.shipping.status || 'Manifested'}</div>
                                            </div>
                                            <div className="flex flex-wrap items-center gap-2">
                                              <button
                                                type="button"
                                                onClick={(e) => { e.stopPropagation(); downloadDelhiveryLabel(o._id); }}
                                                className="px-3 py-2 bg-gray-900 text-white text-[10px] font-black uppercase rounded-xl hover:bg-gray-800 transition-all"
                                              >
                                                Label PDF
                                              </button>
                                              {!['DELIVERED', 'FULFILLED', 'CANCELLED', 'RETURNED'].includes(o.status) && (
                                                <button
                                                  type="button"
                                                  onClick={(e) => { e.stopPropagation(); syncSingleOrder(o._id); }}
                                                  disabled={Boolean(actionLoading)}
                                                  className="px-3 py-2 bg-white border border-blue-200 text-blue-700 text-[10px] font-black uppercase rounded-xl hover:bg-blue-100 transition-all disabled:opacity-50"
                                                >
                                                  {actionLoading === `${o._id}-SYNC` ? 'Syncing…' : 'Sync'}
                                                </button>
                                              )}
                                              {(o.shipping.waybill || o.shipping.trackingUrl) && (
                                                <a
                                                  href={o.shipping.waybill ? `https://www.delhivery.com/track/package/${encodeURIComponent(o.shipping.waybill)}` : (o.shipping.trackingUrl || '').replace('track.delhivery.com', 'www.delhivery.com')}
                                                  target="_blank"
                                                  rel="noreferrer"
                                                  className="px-4 py-2 bg-blue-600 text-white text-[10px] font-black uppercase rounded-xl shadow-md hover:bg-blue-500 transition-all"
                                                >
                                                  Track
                                                </a>
                                              )}
                                            </div>
                                          </div>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>

    {/* Delivery Channel Switch Modal */}
    {channelModalOpen && selectedOrderForChannel && (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
        <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-gray-900 text-base">Switch Delivery Channel</h3>
            <button onClick={() => setChannelModalOpen(false)} className="text-gray-400 hover:text-gray-600 text-lg font-bold">&times;</button>
          </div>
          <p className="text-xs text-gray-500">
            Order #{selectedOrderForChannel._id.slice(-6).toUpperCase()} is currently set to{' '}
            <span className="font-bold text-gray-800">{selectedOrderForChannel.deliveryChannel || 'DELHIVERY'}</span>.
          </p>
          <form onSubmit={handleSwitchChannel} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Target Channel</label>
              <select
                value={targetChannel}
                onChange={(e) => setTargetChannel(e.target.value)}
                className="w-full px-3 py-2 border rounded-xl text-sm"
              >
                <option value="DELHIVERY">Delhivery Express</option>
                <option value="LOCAL_DELIVERY">Local Delivery</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Audit Reason (Required)</label>
              <textarea
                required
                rows={3}
                value={channelSwitchReason}
                onChange={(e) => setChannelSwitchReason(e.target.value)}
                placeholder="e.g., Retailer requested local truck pickup, or Delhivery serviceable area change"
                className="w-full px-3 py-2 border rounded-xl text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setChannelModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-xl"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 rounded-xl shadow"
              >
                Confirm Switch
              </button>
            </div>
          </form>
        </div>
      </div>
    )}

    {/* Local Delivery Fulfillment Modal */}
    {localModalOpen && selectedOrderForLocal && (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
        <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-gray-900 text-base">Manage Local Delivery Fulfillment</h3>
            <button onClick={() => setLocalModalOpen(false)} className="text-gray-400 hover:text-gray-600 text-lg font-bold">&times;</button>
          </div>
          <p className="text-xs text-gray-500">
            Order #{selectedOrderForLocal._id.slice(-6).toUpperCase()} — Manage assignment, driver, tracking, and delivery status.
          </p>
          <form onSubmit={handleUpdateLocalDelivery} className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Delivery Status</label>
              <select
                value={localForm.status}
                onChange={(e) => setLocalForm({ ...localForm, status: e.target.value })}
                className="w-full px-3 py-2 border rounded-xl text-sm"
              >
                <option value="PENDING">Pending Assignment</option>
                <option value="ASSIGNED">Assigned to Driver/Staff</option>
                <option value="OUT_FOR_DELIVERY">Out for Delivery</option>
                <option value="DELIVERED">Delivered</option>
                <option value="FAILED">Delivery Failed</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Assigned Person / Driver</label>
                <input
                  type="text"
                  value={localForm.assignedPerson}
                  onChange={(e) => setLocalForm({ ...localForm, assignedPerson: e.target.value })}
                  placeholder="e.g., Ramesh Kumar"
                  className="w-full px-3 py-2 border rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Contact Phone</label>
                <input
                  type="text"
                  value={localForm.contactPhone}
                  onChange={(e) => setLocalForm({ ...localForm, contactPhone: e.target.value })}
                  placeholder="e.g., 9876543210"
                  className="w-full px-3 py-2 border rounded-xl text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Internal Tracking / Vehicle / Ref Number</label>
              <input
                type="text"
                value={localForm.trackingNumber}
                onChange={(e) => setLocalForm({ ...localForm, trackingNumber: e.target.value })}
                placeholder="e.g., LOC-TRUCK-42 or DL01AB1234"
                className="w-full px-3 py-2 border rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Delivery Notes</label>
              <textarea
                rows={2}
                value={localForm.notes}
                onChange={(e) => setLocalForm({ ...localForm, notes: e.target.value })}
                placeholder="Any special handling or delivery notes..."
                className="w-full px-3 py-2 border rounded-xl text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setLocalModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 rounded-xl"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold bg-amber-600 text-white hover:bg-amber-700 rounded-xl shadow"
              >
                Save Fulfillment
              </button>
            </div>
          </form>
        </div>
      </div>
    )}

    {/* Retailer / Customer Quick Detail Modal */}
    {customerModalOpen && (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/60 backdrop-blur-sm p-4">
        <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-gray-100 overflow-hidden">
          <div className="px-6 py-5 bg-gradient-to-r from-gray-900 to-gray-800 text-white flex items-center justify-between">
            <div>
              <h3 className="text-lg font-black tracking-tight">Retailer Account Profile</h3>
              <p className="text-xs text-gray-400">KYC Status, Credit Facility & Account Details</p>
            </div>
            <button
              onClick={() => setCustomerModalOpen(false)}
              className="p-2 text-gray-400 hover:text-white rounded-xl transition-colors"
            >
              ✕
            </button>
          </div>

          <div className="p-6 overflow-y-auto space-y-6">
            {loadingCustomer ? (
              <div className="py-12 text-center text-gray-400 text-xs">Loading retailer details...</div>
            ) : customerData ? (
              <>
                {/* Header identity */}
                {(() => {
                  const u = customerData.user || customerData
                  const kyc = u.kyc || {}
                  return (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-gray-50 border border-gray-100">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-lg font-black text-gray-900">{u.name}</span>
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                            u.isCreditEnabled ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-200 text-gray-600'
                          }`}>
                            {u.isCreditEnabled ? 'Credit Enabled' : 'No Credit'}
                          </span>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            u.isKycComplete ? 'bg-blue-100 text-blue-800' : 'bg-amber-100 text-amber-800'
                          }`}>
                            {u.isKycComplete ? 'KYC Verified' : 'KYC Pending'}
                          </span>
                        </div>
                        <div className="text-xs font-semibold text-gray-600 mt-1">
                          {kyc.businessName ? `🏢 ${kyc.businessName}` : 'Individual Trader'}
                        </div>
                        <div className="text-xs text-gray-500 mt-0.5">
                          📞 {u.phone} {u.email ? `• ✉️ ${u.email}` : ''}
                        </div>
                      </div>
                    </div>
                  )
                })()}

                {/* Credit Facility Metrics */}
                {(() => {
                  const u = customerData.user || customerData
                  return (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="bg-blue-50/60 p-3 rounded-2xl border border-blue-100 text-center">
                        <div className="text-[10px] font-bold text-blue-500 uppercase tracking-wider">Credit Limit</div>
                        <div className="text-base font-black text-blue-700 mt-1">₹{(u.creditLimit || 0).toLocaleString('en-IN')}</div>
                      </div>
                      <div className="bg-emerald-50/60 p-3 rounded-2xl border border-emerald-100 text-center">
                        <div className="text-[10px] font-bold text-emerald-500 uppercase tracking-wider">Available</div>
                        <div className="text-base font-black text-emerald-700 mt-1">₹{(u.availableCredit || 0).toLocaleString('en-IN')}</div>
                      </div>
                      <div className="bg-amber-50/60 p-3 rounded-2xl border border-amber-100 text-center">
                        <div className="text-[10px] font-bold text-amber-500 uppercase tracking-wider">Used Credit</div>
                        <div className="text-base font-black text-amber-700 mt-1">₹{(u.usedCredit || 0).toLocaleString('en-IN')}</div>
                      </div>
                      <div className="bg-rose-50/60 p-3 rounded-2xl border border-rose-100 text-center">
                        <div className="text-[10px] font-bold text-rose-500 uppercase tracking-wider">Outstanding</div>
                        <div className="text-base font-black text-rose-700 mt-1">₹{(u.outstandingBalance || 0).toLocaleString('en-IN')}</div>
                      </div>
                    </div>
                  )
                })()}

                {/* Trade & Tax Registration */}
                {(() => {
                  const u = customerData.user || customerData
                  const kyc = u.kyc || {}
                  return (
                    <div className="bg-white border border-gray-100 rounded-2xl p-4 space-y-3">
                      <h4 className="text-xs font-black uppercase tracking-wider text-gray-400">Trade & Tax Registration</h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div>
                          <span className="text-gray-400 font-medium">Business / Trade Name:</span>
                          <div className="font-bold text-gray-900">{kyc.businessName || '—'}</div>
                        </div>
                        <div>
                          <span className="text-gray-400 font-medium">GSTIN:</span>
                          <div className="font-mono font-bold text-gray-900">{kyc.gstin || '—'}</div>
                        </div>
                        <div>
                          <span className="text-gray-400 font-medium">PAN Number:</span>
                          <div className="font-mono font-bold text-gray-900">{kyc.pan || '—'}</div>
                        </div>
                        <div>
                          <span className="text-gray-400 font-medium">Delivery Channel Preference:</span>
                          <div className="font-bold text-gray-900">
                            {u.deliverySettings?.localDeliveryEnabled && !u.deliverySettings?.delhiveryEnabled
                              ? 'Local Delivery Only'
                              : u.deliverySettings?.localDeliveryEnabled && u.deliverySettings?.delhiveryEnabled
                              ? 'Delhivery + Local Delivery'
                              : 'Delhivery Express'}
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                })()}

                {/* Registered KYC Address */}
                {(() => {
                  const u = customerData.user || customerData
                  const kyc = u.kyc || {}
                  return (
                    <div className="bg-white border border-gray-100 rounded-2xl p-4 space-y-2">
                      <h4 className="text-xs font-black uppercase tracking-wider text-gray-400 flex items-center gap-1.5">
                        <span>📍</span> Registered Business / KYC Address
                      </h4>
                      {kyc.addressLine1 || kyc.city || kyc.pincode ? (
                        <div className="text-xs text-gray-700 leading-relaxed bg-gray-50/60 p-3 rounded-xl border border-gray-100">
                          <div>{kyc.addressLine1}</div>
                          {kyc.addressLine2 && <div>{kyc.addressLine2}</div>}
                          <div className="font-semibold text-gray-900">
                            {[kyc.city, kyc.district, kyc.state].filter(Boolean).join(', ')} — {kyc.pincode}
                          </div>
                        </div>
                      ) : (
                        <div className="text-xs text-gray-400 italic">No business address recorded in profile.</div>
                      )}
                    </div>
                  )
                })()}
              </>
            ) : null}
          </div>

          <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex items-center justify-between">
            <a
              href={customerData?.user?._id ? `/admin/retailers/${customerData.user._id}` : '/admin/retailers'}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 hover:underline"
            >
              Open Full Retailer Account ↗
            </a>
            <button
              type="button"
              onClick={() => setCustomerModalOpen(false)}
              className="px-5 py-2 bg-gray-200 hover:bg-gray-300 text-gray-800 text-xs font-bold rounded-xl transition"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    )}
    </>
  )
}

