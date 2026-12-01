import React, { useState, useEffect } from 'react'
import api from '../../lib/api'
import { useToast } from '../../components/Toast'

const formatDate = (d) => {
  if (!d) return '—'
  try {
    return new Date(d).toLocaleString('en-IN', {
      day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
    })
  } catch {
    return '—'
  }
}

export default function DeletionRequests() {
  const { notify } = useToast()

  const [loading, setLoading] = useState(true)
  const [requests, setRequests] = useState([])
  const [actionLoading, setActionLoading] = useState(null)

  const [rejectModalOpen, setRejectModalOpen] = useState(false)
  const [selected, setSelected] = useState(null)
  const [rejectReason, setRejectReason] = useState('')

  const loadData = async () => {
    try {
      setLoading(true)
      const { data } = await api.get('/api/admin/deletion-requests')
      setRequests(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error('Failed to load deletion requests:', err)
      notify('Failed to load deletion requests', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadData() }, [])

  const handleApprove = async (req) => {
    if (!window.confirm(`Approve deletion for "${req.name}" (${req.phone})?\n\nThis deactivates their login and anonymizes personal data. This cannot be undone.`)) {
      return
    }
    setActionLoading(req._id)
    try {
      await api.post(`/api/admin/deletion-requests/${req._id}/approve`)
      notify(`Account deletion approved for ${req.name}.`, 'success')
      await loadData()
    } catch (err) {
      notify(err?.response?.data?.error || 'Approval failed', 'error')
    } finally {
      setActionLoading(null)
    }
  }

  const handleOpenReject = (req) => {
    setSelected(req)
    setRejectReason('')
    setRejectModalOpen(true)
  }

  const handleConfirmReject = async (e) => {
    e.preventDefault()
    if (!selected) return
    if (!rejectReason.trim()) {
      notify('Please provide a reason for declining', 'error')
      return
    }
    setActionLoading(selected._id)
    try {
      await api.post(`/api/admin/deletion-requests/${selected._id}/reject`, { reason: rejectReason.trim() })
      notify(`Deletion request declined for ${selected.name}.`, 'success')
      setRejectModalOpen(false)
      setSelected(null)
      await loadData()
    } catch (err) {
      notify(err?.response?.data?.error || 'Could not decline request', 'error')
    } finally {
      setActionLoading(null)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-gray-900">Account Deletion Requests</h1>
          <p className="text-sm text-gray-500 font-medium mt-1">
            Review retailer requests. The account stays active until you approve.
          </p>
        </div>
        <button
          onClick={loadData}
          className="px-4 py-2.5 rounded-2xl border border-gray-200 text-sm font-bold text-gray-600 hover:bg-gray-50"
        >
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="bg-white rounded-3xl border border-gray-100 p-10 text-center text-sm font-bold text-gray-400">
          Loading requests…
        </div>
      ) : requests.length === 0 ? (
        <div className="bg-white rounded-3xl border border-gray-100 p-10 text-center">
          <p className="text-sm font-bold text-gray-400">No pending deletion requests.</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {requests.map((req) => {
            const ad = req.accountDeletion || {}
            const displayName = req.kyc?.businessName || req.name || 'Unknown'
            return (
            <div key={req._id} className="bg-white rounded-3xl border border-gray-100 p-5 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-base font-extrabold text-gray-900">{displayName}</span>
                    <span className="px-2 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-wide bg-amber-50 text-amber-700">
                      {ad.status || 'PENDING'}
                    </span>
                  </div>
                  <div className="text-xs text-gray-500 font-medium mt-1">
                    {req.phone || '—'} • {req.email || '—'}
                  </div>
                  <div className="text-xs text-gray-500 font-medium mt-1">
                    Requested: {formatDate(ad.requestedAt || req.createdAt)}
                  </div>
                  {ad.reason && (
                    <div className="mt-3 text-xs text-gray-700 bg-gray-50 rounded-xl px-3 py-2 border border-gray-100">
                      <span className="font-bold">Reason: </span>{ad.reason}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    onClick={() => handleOpenReject(req)}
                    disabled={actionLoading === req._id}
                    className="px-4 py-2.5 rounded-2xl border border-gray-200 text-sm font-bold text-gray-700 hover:bg-gray-50 disabled:opacity-60"
                  >
                    Decline
                  </button>
                  <button
                    onClick={() => handleApprove(req)}
                    disabled={actionLoading === req._id}
                    className="px-4 py-2.5 rounded-2xl bg-red-600 text-white text-sm font-extrabold hover:bg-red-700 disabled:opacity-60"
                  >
                    {actionLoading === req._id ? 'Processing…' : 'Approve Deletion'}
                  </button>
                </div>
              </div>
            </div>
            )
          })}
        </div>
      )}

      {rejectModalOpen && (
        <div className="fixed inset-0 z-50 bg-gray-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleConfirmReject} className="w-full max-w-md bg-white rounded-3xl p-6 space-y-4">
            <h3 className="text-lg font-extrabold text-gray-900">Decline Deletion Request?</h3>
            <p className="text-xs text-gray-500 font-medium">
              The account will remain active. Provide a reason so the retailer understands why.
            </p>
            <textarea
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Reason for declining…"
              className="w-full p-3 rounded-2xl border border-gray-200 text-sm"
            />
            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => { setRejectModalOpen(false); setSelected(null) }}
                className="px-4 py-2.5 rounded-2xl bg-gray-100 text-gray-700 text-sm font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={actionLoading === selected?._id}
                className="px-4 py-2.5 rounded-2xl bg-gray-900 text-white text-sm font-extrabold disabled:opacity-60"
              >
                {actionLoading === selected?._id ? 'Submitting…' : 'Decline Request'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
