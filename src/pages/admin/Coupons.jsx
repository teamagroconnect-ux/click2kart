import { useEffect, useState } from 'react'
import api from '../../lib/api'
import { useToast } from '../../components/Toast'
import PasswordConfirmModal from '../../components/PasswordConfirmModal'

export default function Coupons(){
  const { notify } = useToast()
  const [items, setItems] = useState([])
  const [expandedId, setExpandedId] = useState(null)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState({
    code:'', type:'PERCENT', value:'', minAmount:'', minOrderValue:'', maxDiscount:'', expiryDate:'', usageLimit:'',
    isActive:true
  })
  const [passwordModal, setPasswordModal] = useState({ open: false, coupon: null, action: null })
  const load = async()=>{ const {data}=await api.get('/api/coupons'); setItems(data) }
  useEffect(()=>{ load() }, [])

  const resetForm = () => {
    setForm({
      code:'', type:'PERCENT', value:'', minAmount:'', minOrderValue:'', maxDiscount:'', expiryDate:'', usageLimit:'',
      isActive:true
    });
    setEditingId(null);
  }

  const startEdit = (c) => {
    setEditingId(c._id);
    setForm({
      code: c.code,
      type: c.type,
      value: c.value,
      minAmount: c.minOrderValue || c.minAmount || '',
      minOrderValue: c.minOrderValue || c.minAmount || '',
      maxDiscount: c.maxDiscount || '',
      expiryDate: c.expiryDate ? new Date(c.expiryDate).toISOString().split('T')[0] : '',
      usageLimit: c.usageLimit || '',
      isActive: c.isActive
    });
    setExpandedId(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const save = async (e)=>{ 
    e.preventDefault(); 
    const payload = {
      ...form,
      value: Number(form.value),
      minOrderValue: form.minOrderValue? Number(form.minOrderValue): Number(form.minAmount || 0),
      maxDiscount: form.maxDiscount? Number(form.maxDiscount): 0,
      usageLimit: form.usageLimit? Number(form.usageLimit): undefined
    };

    if (editingId) {
      await api.put(`/api/coupons/${editingId}`, payload);
    } else {
      await api.post('/api/coupons', payload);
    }
    resetForm(); 
    load(); 
  }

  const handleRemove = async (password) => {
    try {
      const { coupon } = passwordModal;
      // Send password directly in delete request body now
      await api.delete(`/api/coupons/${coupon._id}`, { data: { password } });
      load();
      setPasswordModal({ open: false, coupon: null, action: null });
    } catch (err) {
      notify(err.response?.data?.error || 'Invalid password', 'error');
    }
  }

  const remove = (c) => {
    if (c.isActive) {
      setPasswordModal({ open: true, coupon: c, action: 'disable' });
    } else {
      setPasswordModal({ open: true, coupon: c, action: 'delete' });
    }
  }

  const toggleStatus = async (c) => {
    await api.put(`/api/coupons/${c._id}`, { isActive: !c.isActive });
    load();
  }

  return (
    <>
    <PasswordConfirmModal
      open={passwordModal.open}
      title={passwordModal.action === 'disable' ? 'Disable Coupon' : 'Delete Coupon'}
      message={passwordModal.action === 'disable' ? `Enter deletion password to disable coupon "${passwordModal.coupon?.code}"` : `Enter deletion password to permanently delete coupon "${passwordModal.coupon?.code}"`}
      onConfirm={handleRemove}
      onCancel={() => setPasswordModal({ open: false, coupon: null, action: null })}
    />
    <div className="space-y-8 max-w-6xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Promotions & Coupons</h1>
          <p className="text-sm text-gray-500 font-medium">Create and manage retailer discount codes.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black uppercase tracking-widest text-gray-400">
                {editingId ? 'Edit Coupon' : 'Create New Coupon'}
              </h3>
              {editingId && (
                <button onClick={resetForm} className="text-[10px] font-black text-red-500 uppercase tracking-widest hover:underline">Cancel</button>
              )}
            </div>
            <form onSubmit={save} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-500 uppercase ml-1">Coupon Code</label>
                <input className="w-full bg-gray-50 border-none rounded-2xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-blue-500 outline-none" placeholder="e.g. WELCOME10" value={form.code} onChange={e=>setForm({...form, code:e.target.value})} required />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-gray-500 uppercase ml-1">Type</label>
                  <select className="w-full bg-gray-50 border-none rounded-2xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-blue-500 outline-none appearance-none" value={form.type} onChange={e=>setForm({...form, type:e.target.value})}>
                    <option value="PERCENT">Percentage</option>
                    <option value="FLAT">Flat Amount</option>
                    <option value="PRODUCT">Product-based</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-gray-500 uppercase ml-1">Value</label>
                  <input className="w-full bg-gray-50 border-none rounded-2xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-blue-500 outline-none" placeholder="10" value={form.value} onChange={e=>setForm({...form, value:e.target.value})} required />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-gray-500 uppercase ml-1">Min Order</label>
                  <input className="w-full bg-gray-50 border-none rounded-2xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-blue-500 outline-none" placeholder="500" value={form.minOrderValue} onChange={e=>setForm({...form, minOrderValue:e.target.value})} />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-gray-500 uppercase ml-1">Max Discount</label>
                  <input className="w-full bg-gray-50 border-none rounded-2xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-blue-500 outline-none" placeholder="0 = no max" value={form.maxDiscount} onChange={e=>setForm({...form, maxDiscount:e.target.value})} />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-500 uppercase ml-1">Usage Limit</label>
                <input className="w-full bg-gray-50 border-none rounded-2xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-blue-500 outline-none" placeholder="100" value={form.usageLimit} onChange={e=>setForm({...form, usageLimit:e.target.value})} />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-500 uppercase ml-1">Expiry Date</label>
                <input className="w-full bg-gray-50 border-none rounded-2xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-blue-500 outline-none" type="date" value={form.expiryDate} onChange={e=>setForm({...form, expiryDate:e.target.value})} />
              </div>

              <button className={`w-full py-4 rounded-2xl text-sm font-black shadow-lg transition-all transform hover:-translate-y-0.5 active:scale-95 ${editingId ? 'bg-blue-600 text-white' : 'bg-gray-900 text-white'}`}>
                {editingId ? 'UPDATE COUPON' : 'CREATE COUPON'}
              </button>
            </form>
          </div>

          
        </div>

        <div className="lg:col-span-2 space-y-4">
          <h3 className="text-sm font-black uppercase tracking-widest text-gray-400 ml-2">Active Coupons</h3>
          <div className="grid grid-cols-1 gap-4">
            {items.map(c => {
              const isExpanded = expandedId === c._id;
              return (
                <div 
                  key={c._id} 
                  className={`group bg-white border border-gray-100 rounded-3xl p-5 shadow-sm transition-all cursor-pointer hover:shadow-md ${!c.isActive ? 'opacity-60 grayscale' : ''} ${isExpanded ? 'ring-2 ring-gray-900' : ''}`}
                  onClick={() => setExpandedId(isExpanded ? null : c._id)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-black text-xs tracking-tighter shadow-inner ${c.type === 'PERCENT' ? 'bg-emerald-50 text-emerald-600' : 'bg-blue-50 text-blue-600'}`}>
                        {c.type === 'PERCENT' ? `${c.value}%` : `₹${c.value}`}
                      </div>
                      <div>
                        <div className="text-lg font-black text-gray-900 tracking-tight">{c.code}</div>
                        <div className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">
                          {c.type === 'PERCENT' ? 'Percentage Discount' : 'Flat Discount'} • {c.usageCount || 0} uses
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className={`px-3 py-1 rounded-full text-[10px] font-black tracking-widest border ${c.isActive ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 'bg-red-50 text-red-700 border-red-100'}`}>
                        {c.isActive ? 'ACTIVE' : 'DISABLED'}
                      </div>
                      <svg className={`w-5 h-5 text-gray-300 transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" /></svg>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="mt-6 pt-6 border-t border-gray-50 grid grid-cols-2 gap-6 animate-in fade-in slide-in-from-top-2">
                      <div className="space-y-3">
                        <h4 className="text-[9px] font-black uppercase tracking-widest text-gray-400">Coupon Details</h4>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <div className="text-[10px] text-gray-400 font-bold">MIN ORDER</div>
                            <div className="text-sm font-black text-gray-900">₹{c.minAmount || 0}</div>
                          </div>
                          <div>
                            <div className="text-[10px] text-gray-400 font-bold">EXPIRY</div>
                            <div className="text-sm font-black text-gray-900">{new Date(c.expiryDate).toLocaleDateString()}</div>
                          </div>
                          <div>
                            <div className="text-[10px] text-gray-400 font-bold">LIMIT</div>
                            <div className="text-sm font-black text-gray-900">{c.usageLimit || '∞'}</div>
                          </div>
                        </div>
                      </div>
                      <div className="col-span-2 pt-4 flex gap-3">
                        <button 
                          onClick={(e)=>{ e.stopPropagation(); navigator.clipboard.writeText(c.code); notify('Coupon code copied!', 'success'); }} 
                          className="flex-1 bg-gradient-to-r from-indigo-600 to-purple-600 text-white py-3 rounded-2xl text-[10px] font-black hover:from-indigo-700 hover:to-purple-700 transition-all uppercase tracking-widest shadow-lg"
                        >
                          Copy Code
                        </button>
                        <button 
                          onClick={(e)=>{ e.stopPropagation(); startEdit(c); }} 
                          className="flex-1 bg-gray-50 text-gray-900 py-3 rounded-2xl text-[10px] font-black hover:bg-gray-100 transition-all uppercase tracking-widest border border-gray-100"
                        >
                          Edit Details
                        </button>
                        {!c.isActive && (
                          <button 
                            onClick={(e)=>{ e.stopPropagation(); toggleStatus(c); }} 
                            className="flex-1 bg-emerald-50 text-emerald-600 py-3 rounded-2xl text-[10px] font-black hover:bg-emerald-100 transition-all uppercase tracking-widest"
                          >
                            Enable Coupon
                          </button>
                        )}
                        <button 
                          onClick={(e)=>{ e.stopPropagation(); remove(c); }} 
                          className={`flex-1 py-3 rounded-2xl text-[10px] font-black transition-all uppercase tracking-widest ${c.isActive ? 'bg-orange-50 text-orange-600 hover:bg-orange-100' : 'bg-red-50 text-red-600 hover:bg-red-100'}`}
                        >
                          {c.isActive ? 'Disable Coupon' : 'Delete Permanent'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
            {items.length===0 && (
              <div className="py-20 text-center space-y-4">
                <div className="text-4xl">🎟️</div>
                <div className="text-gray-400 font-bold italic">No active promotions found.</div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
    </>
  )
}
