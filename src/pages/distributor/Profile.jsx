import React, { useState, useEffect, useRef } from 'react';
import html2canvas from 'html2canvas';
import QRCode from 'react-qr-code';
import api from '../../lib/api';
import { useToast } from '../../components/Toast';
import LoadingSpinner from '../../components/LoadingSpinner';
import { getImageUrl } from '../../lib/cloudinary';
import { CONFIG } from '../../shared/lib/config';

const appIcon = '/app-icon.png';

const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
  'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka',
  'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram',
  'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana',
  'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  'Andaman and Nicobar Islands', 'Chandigarh', 'Dadra and Nagar Haveli',
  'Daman and Diu', 'Delhi', 'Jammu and Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry'
];

const DigitalSeal = () => (
  <svg width="90" height="90" viewBox="0 0 90 90" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="45" cy="45" r="43" stroke="rgba(255,255,255,0.35)" strokeWidth="1.5" strokeDasharray="4 3" />
    <circle cx="45" cy="45" r="35" stroke="rgba(255,255,255,0.55)" strokeWidth="1" />
    <circle cx="45" cy="45" r="28" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.4)" strokeWidth="1" />
    <path d="M45 20 L58 26 L58 40 Q58 52 45 58 Q32 52 32 40 L32 26 Z" fill="rgba(255,255,255,0.15)" stroke="rgba(255,255,255,0.6)" strokeWidth="1.2" />
    <path d="M38 40 L43 45 L53 35" stroke="rgba(255,255,255,0.9)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <path id="distTopArc" d="M 10,45 A 35,35 0 0,1 80,45" fill="none" />
    <text fontSize="6.5" fontWeight="700" fill="rgba(255,255,255,0.65)" letterSpacing="2.2" fontFamily="Inter,sans-serif">
      <textPath href="#distTopArc" startOffset="10%">AUTHORISED  •  {CONFIG.BRAND_NAME?.toUpperCase() || 'CLICK2KART'}</textPath>
    </text>
    <path id="distBotArc" d="M 10,45 A 35,35 0 0,0 80,45" fill="none" />
    <text fontSize="5.5" fontWeight="600" fill="rgba(255,255,255,0.5)" letterSpacing="1.6" fontFamily="Inter,sans-serif">
      <textPath href="#distBotArc" startOffset="10%">VERIFIED DISTRIBUTOR • {new Date().getFullYear()}</textPath>
    </text>
  </svg>
);

const DistributorIDCard = React.forwardRef(({ distributor }, ref) => {
  const addressLine = [distributor?.address, distributor?.city, distributor?.district, distributor?.state, distributor?.pincode]
    .filter(Boolean).join(', ');

  const fmt = (val) => {
    if (!val) return null;
    return new Date(val).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  const joiningDate = fmt(distributor?.createdAt);
  const verifyUrl = `${typeof window !== 'undefined' ? window.location.origin : ''}/distributor/verify/${distributor?._id}`;

  return (
    <div ref={ref} className="relative w-full overflow-hidden rounded-2xl shadow-2xl bg-white">
      <div className="flex flex-col sm:flex-row" style={{ minHeight: '360px' }}>
        <div className="relative flex flex-col overflow-hidden bg-white sm:w-[62%] p-6">
          <div className="flex items-center gap-3 mb-4">
            <img src={appIcon} alt={CONFIG.BRAND_NAME} className="h-12 w-auto" />
            <div>
              <div className="text-sm font-black text-gray-900">{CONFIG.BRAND_NAME}</div>
              <div className="text-[10px] font-bold uppercase tracking-widest text-indigo-600">Authorized Distributor Card</div>
            </div>
          </div>

          <div className="flex items-start gap-4 mb-4">
            <div className="w-24 h-24 rounded-2xl overflow-hidden bg-indigo-50 border-2 border-indigo-200 flex items-center justify-center flex-shrink-0">
              {distributor?.profilePicture ? (
                <img src={getImageUrl(distributor.profilePicture)} alt={distributor.name} className="w-full h-full object-cover" />
              ) : (
                <span className="text-3xl font-black text-indigo-600">{distributor?.name?.charAt(0)?.toUpperCase() || 'D'}</span>
              )}
            </div>
            <div>
              <h3 className="text-xl font-black text-gray-900">{distributor?.name}</h3>
              {distributor?.businessName && (
                <div className="text-xs font-bold text-indigo-600 mt-0.5">{distributor.businessName}</div>
              )}
              <div className="text-xs text-gray-600 mt-2">{distributor?.email}</div>
              <div className="text-xs text-gray-600">{distributor?.phone}</div>
            </div>
          </div>

          <div className="mt-auto space-y-2 text-xs text-gray-600 border-t border-gray-100 pt-3">
            {addressLine && <div><span className="font-bold text-gray-800">Address:</span> {addressLine}</div>}
            <div className="flex flex-wrap gap-4">
              {joiningDate && <div><span className="font-bold text-gray-800">Joined:</span> {joiningDate}</div>}
              {distributor?.gstNumber && <div><span className="font-bold text-gray-800">GSTIN:</span> {distributor.gstNumber}</div>}
            </div>
          </div>
        </div>

        <div className="sm:w-[38%] bg-gradient-to-br from-indigo-800 to-purple-900 text-white p-6 flex flex-col justify-between items-center text-center">
          <div className="w-full">
            <div className="text-[10px] font-bold uppercase tracking-widest text-indigo-200">Distributor ID</div>
            <div className="text-3xl font-black font-mono tracking-widest mt-1">{distributor?.inviteCode || '----'}</div>
          </div>

          <div className="bg-white p-2.5 rounded-xl my-4">
            <QRCode value={verifyUrl} size={96} />
          </div>

          <DigitalSeal />
        </div>
      </div>
    </div>
  );
});

const Field = ({ label, children }) => (
  <div>
    <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">{label}</label>
    {children}
  </div>
);

const inputCls = 'w-full px-4 py-3 rounded-xl border border-slate-200 bg-white text-slate-800 font-semibold text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500';
const disabledCls = 'w-full px-4 py-3 rounded-xl border border-slate-100 bg-slate-50 text-slate-400 font-semibold text-sm cursor-not-allowed';

export default function DistributorProfile() {
  const { notify } = useToast();
  const idCardRef = useRef(null);

  const [tab, setTab] = useState('profile');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [distributor, setDistributor] = useState(null);
  const [syncingRazorpay, setSyncingRazorpay] = useState(false);
  const [formData, setFormData] = useState({
    name: '', businessName: '', legalBusinessName: '', contactName: '', businessType: 'PROPRIETORSHIP',
    gstNumber: '', panNumber: '', cinNumber: '',
    phone: '', whatsappNumber: '', sameAsPhone: false,
    bloodGroup: '', dob: '', address: '', city: '', district: '', state: '', pincode: '',
    profilePicture: '', panCard: '', aadhaarCard: ''
  });
  const [bankForm, setBankForm] = useState({
    accountHolder: '', accountNumber: '', ifscCode: '', bankName: '', branch: '',
    accountType: 'CURRENT', upiId: '', splitPayoutEnabled: true
  });
  const [pickupForm, setPickupForm] = useState({
    delhiveryPickupLocation: '',
    pickupName: '',
    pickupPhone: '',
    pickupAddress: { line1: '', line2: '', city: '', state: '', pincode: '' },
    currentPassword: ''
  });
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [changingPassword, setChangingPassword] = useState(false);
  const [otpMode, setOtpMode] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');

  useEffect(() => {
    loadDistributor();
  }, []);

  const loadDistributor = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/api/distributor/me');
      setDistributor(data);
      setFormData({
        name: data.name || '',
        businessName: data.businessName || '',
        legalBusinessName: data.legalBusinessName || data.businessName || '',
        contactName: data.contactName || data.name || '',
        businessType: data.businessType || 'PROPRIETORSHIP',
        gstNumber: data.gstNumber || '',
        panNumber: data.panNumber || '',
        cinNumber: data.cinNumber || '',
        phone: data.phone || '',
        whatsappNumber: data.whatsappNumber || '',
        sameAsPhone: data.whatsappNumber === data.phone,
        bloodGroup: data.bloodGroup || '',
        dob: data.dob ? data.dob.substring(0, 10) : '',
        address: data.address || '',
        city: data.city || '',
        district: data.district || '',
        state: data.state || '',
        pincode: data.pincode || '',
        profilePicture: data.profilePicture || '',
        panCard: data.panCard || '',
        aadhaarCard: data.aadhaarCard || ''
      });
      setBankForm({
        accountHolder: data.bankAccount?.accountHolder || '',
        accountNumber: data.bankAccount?.accountNumber || '',
        ifscCode: data.bankAccount?.ifscCode || '',
        bankName: data.bankAccount?.bankName || '',
        branch: data.bankAccount?.branch || '',
        accountType: data.bankAccount?.accountType || 'CURRENT',
        upiId: data.upiId || '',
        splitPayoutEnabled: data.splitPayoutEnabled !== false
      });
      setPickupForm({
        delhiveryPickupLocation: data.delhiveryPickupLocation || '',
        pickupName: data.pickupName || data.businessName || data.name || '',
        pickupPhone: data.pickupPhone || data.phone || '',
        pickupAddress: {
          line1: data.pickupAddress?.line1 || data.address || '',
          line2: data.pickupAddress?.line2 || '',
          city: data.pickupAddress?.city || data.city || '',
          state: data.pickupAddress?.state || data.state || '',
          pincode: data.pickupAddress?.pincode || data.pincode || ''
        },
        currentPassword: ''
      });
    } catch {
      notify('Failed to load profile', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (e, fieldName) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setSaving(true);
      const fd = new FormData();
      fd.append('file', file);
      const res = await api.post('/api/upload/image', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setFormData((p) => ({ ...p, [fieldName]: res.data.url }));
      notify('Image uploaded! Save profile to persist changes.', 'success');
    } catch {
      notify('Failed to upload image', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { sameAsPhone, ...rest } = formData;
      const finalWhatsapp = sameAsPhone ? formData.phone : formData.whatsappNumber;
      const { data } = await api.put('/api/distributor/profile', { ...rest, whatsappNumber: finalWhatsapp });
      setDistributor((prev) => ({ ...prev, ...data }));
      notify('Profile updated!', 'success');
    } catch (err) {
      notify(err?.response?.data?.error || 'Failed to update profile', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveBank = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.put('/api/distributor/profile', {
        bankAccount: {
          accountHolder: bankForm.accountHolder,
          accountNumber: bankForm.accountNumber,
          ifscCode: bankForm.ifscCode,
          bankName: bankForm.bankName,
          branch: bankForm.branch,
          accountType: bankForm.accountType
        },
        upiId: bankForm.upiId,
        splitPayoutEnabled: bankForm.splitPayoutEnabled,
        legalBusinessName: formData.legalBusinessName,
        contactName: formData.contactName,
        businessType: formData.businessType,
        panNumber: formData.panNumber,
        gstNumber: formData.gstNumber,
        cinNumber: formData.cinNumber,
        autoSyncRazorpay: true
      });
      setDistributor((prev) => ({ ...prev, ...data }));
      notify('Bank, KYC & Easy Split payout details saved!', 'success');
      if (data?.gatewaySync?.razorpay) {
        if (data.gatewaySync.razorpay.success) {
          notify(`Razorpay Route status: ${data.razorpayAccountStatus || 'PENDING'}`, 'info');
        } else if (data.gatewaySync.razorpay.error) {
          notify(`Razorpay sync note: ${data.gatewaySync.razorpay.error}`, 'error');
        }
      }
    } catch (err) {
      notify(err?.response?.data?.error || 'Failed to update payout details', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSyncRazorpay = async () => {
    setSyncingRazorpay(true);
    try {
      const { data } = await api.post('/api/distributor/razorpay/sync');
      if (data.distributor) {
        setDistributor((prev) => ({ ...prev, ...data.distributor }));
      }
      if (data.razorpay?.success) {
        notify(`Razorpay Route synced (${data.razorpay.status})!`, 'success');
      } else {
        notify(data.razorpay?.error || 'Failed to sync Razorpay Route account', 'error');
      }
    } catch (err) {
      notify(err?.response?.data?.error || 'Sync failed', 'error');
    } finally {
      setSyncingRazorpay(false);
    }
  };

  const handleSavePickup = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.put('/api/distributor/profile', {
        delhiveryPickupLocation: pickupForm.delhiveryPickupLocation,
        pickupName: pickupForm.pickupName,
        pickupPhone: pickupForm.pickupPhone,
        pickupAddress: pickupForm.pickupAddress,
        ...(pickupForm.currentPassword ? { currentPassword: pickupForm.currentPassword } : {})
      });
      setDistributor((prev) => ({ ...prev, ...data }));
      setPickupForm((prev) => ({ ...prev, currentPassword: '' }));
      if (data.pickupPendingApproval) {
        notify(data.pickupMessage || 'Pickup change submitted for admin approval!', 'info');
      } else {
        notify('Pickup warehouse activated & synced with Delhivery!', 'success');
      }
    } catch (err) {
      notify(err?.response?.data?.message || err?.response?.data?.error || 'Failed to save pickup location', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (passwordForm.newPassword !== passwordForm.confirmPassword) return notify('Passwords do not match', 'error');
    if (passwordForm.newPassword.length < 6) return notify('Minimum 6 characters required', 'error');
    setChangingPassword(true);
    try {
      if (otpMode) {
        await api.post('/api/public/distributor/reset-password', {
          email: distributor.email,
          otp,
          newPassword: passwordForm.newPassword
        });
      } else {
        await api.put('/api/distributor/change-password', {
          currentPassword: passwordForm.currentPassword,
          newPassword: passwordForm.newPassword
        });
      }
      notify('Password updated!', 'success');
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setOtp('');
      setOtpSent(false);
    } catch (err) {
      notify(err?.response?.data?.error || 'Failed to update password', 'error');
    } finally {
      setChangingPassword(false);
    }
  };

  const sendOtp = async () => {
    try {
      await api.post('/api/public/distributor/forgot-password', { email: distributor.email });
      setOtpSent(true);
      notify('OTP sent to your email', 'success');
    } catch (err) {
      notify(err?.response?.data?.error || 'Failed to send OTP', 'error');
    }
  };

  const downloadIdCard = async () => {
    if (!idCardRef.current) return;
    try {
      const canvas = await html2canvas(idCardRef.current, { scale: 3, backgroundColor: '#ffffff', useCORS: true });
      const link = document.createElement('a');
      link.download = `distributor-id-${distributor?.inviteCode || distributor?._id?.slice(-6)}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch {
      notify('Failed to download ID card', 'error');
    }
  };

  if (loading) return <LoadingSpinner text="Loading profile…" />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-gray-900 mb-1">Distributor Profile</h1>
          <p className="text-sm text-gray-500">Manage account details, ID card, bank info, and security.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'profile', label: 'Details' },
            { id: 'pickup', label: 'Pickup Location' },
            { id: 'idcard', label: 'ID Card' },
            { id: 'bank', label: 'Bank & Easy Split' },
            { id: 'security', label: 'Password' }
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider ${
                tab === t.id ? 'bg-indigo-600 text-white shadow' : 'bg-white border border-gray-200 text-gray-600'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'idcard' && (
        <div className="space-y-4 max-w-3xl">
          <DistributorIDCard ref={idCardRef} distributor={distributor} />
          <div className="flex justify-end">
            <button
              onClick={downloadIdCard}
              className="px-6 py-3 rounded-xl bg-indigo-600 text-white text-xs font-black uppercase tracking-wider shadow-lg"
            >
              Download ID Card (PNG)
            </button>
          </div>
        </div>
      )}

      {tab === 'profile' && (
        <form onSubmit={handleSaveProfile} className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm space-y-5">
          <div className="grid md:grid-cols-2 gap-4">
            <Field label="Email (Read-Only)">
              <input value={distributor?.email || ''} disabled className={disabledCls} />
            </Field>
            <Field label="Distributor ID">
              <input value={distributor?.inviteCode || 'Pending'} disabled className={disabledCls} />
            </Field>
            <Field label="Full Name">
              <input value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required className={inputCls} />
            </Field>
            <Field label="Business / Firm Name">
              <input value={formData.businessName} onChange={(e) => setFormData({ ...formData, businessName: e.target.value })} className={inputCls} />
            </Field>
            <Field label="GST Number">
              <input value={formData.gstNumber} onChange={(e) => setFormData({ ...formData, gstNumber: e.target.value.toUpperCase() })} className={inputCls} />
            </Field>
            <Field label="PAN Number">
              <input value={formData.panNumber} onChange={(e) => setFormData({ ...formData, panNumber: e.target.value.toUpperCase() })} className={inputCls} />
            </Field>
            <Field label="Phone">
              <input value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} required className={inputCls} />
            </Field>
            <Field label="WhatsApp Number">
              <input
                value={formData.sameAsPhone ? formData.phone : formData.whatsappNumber}
                disabled={formData.sameAsPhone}
                onChange={(e) => setFormData({ ...formData, whatsappNumber: e.target.value })}
                className={formData.sameAsPhone ? disabledCls : inputCls}
              />
              <label className="inline-flex items-center gap-2 mt-1.5 text-xs text-gray-500 font-semibold">
                <input
                  type="checkbox"
                  checked={formData.sameAsPhone}
                  onChange={(e) => setFormData({ ...formData, sameAsPhone: e.target.checked })}
                />
                Same as Phone
              </label>
            </Field>
            <Field label="Address">
              <input value={formData.address} onChange={(e) => setFormData({ ...formData, address: e.target.value })} className={inputCls} />
            </Field>
            <Field label="City">
              <input value={formData.city} onChange={(e) => setFormData({ ...formData, city: e.target.value })} className={inputCls} />
            </Field>
            <Field label="District">
              <input value={formData.district} onChange={(e) => setFormData({ ...formData, district: e.target.value })} className={inputCls} />
            </Field>
            <Field label="State">
              <select value={formData.state} onChange={(e) => setFormData({ ...formData, state: e.target.value })} className={inputCls}>
                <option value="">Select State</option>
                {INDIAN_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </Field>
            <Field label="Pincode">
              <input value={formData.pincode} maxLength={6} onChange={(e) => setFormData({ ...formData, pincode: e.target.value })} className={inputCls} />
            </Field>
            <Field label="Profile Photo">
              <input type="file" accept="image/*" onChange={(e) => handleFileUpload(e, 'profilePicture')} className="text-xs" />
            </Field>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="px-8 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-xs font-black uppercase tracking-wider shadow-lg disabled:opacity-50"
          >
            {saving ? 'Saving…' : 'Save Profile'}
          </button>
        </form>
      )}

      {tab === 'pickup' && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden max-w-3xl">
          <div className="px-6 py-5 border-b border-gray-100 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-black text-gray-900">Warehouse & Delhivery Pickup Location</h2>
              <p className="text-xs text-gray-500 mt-0.5">
                Orders routed to your inventory will be picked up by Delhivery directly from this warehouse address.
              </p>
            </div>
            <span className={`px-3 py-1 rounded-full text-xs font-black uppercase ${
              distributor?.pickupAddressStatus === 'ACTIVE'
                ? 'bg-emerald-100 text-emerald-700'
                : distributor?.pickupAddressStatus === 'PENDING_APPROVAL'
                ? 'bg-amber-100 text-amber-800'
                : 'bg-gray-100 text-gray-600'
            }`}>
              {distributor?.pickupAddressStatus || 'NOT_SET'}
            </span>
          </div>

          {distributor?.pickupAddressStatus === 'PENDING_APPROVAL' && (
            <div className="mx-6 mt-5 p-4 rounded-2xl bg-amber-50 border border-amber-200 space-y-2">
              <div className="font-black text-sm text-amber-900">⏳ Pickup Address Change Pending Admin Approval</div>
              <p className="text-xs text-amber-800 leading-relaxed">
                Your requested pickup update is under review. Your current active warehouse remains operational until Admin approves.
              </p>
              {distributor?.pendingPickupAddress && (
                <div className="p-3 bg-white/90 rounded-xl border border-amber-200 text-xs text-amber-950">
                  <div className="text-[10px] font-black uppercase tracking-wider text-amber-700 mb-1">Requested Location</div>
                  <div className="font-bold">
                    {distributor.pendingPickupAddress.pickupName || pickupForm.pickupName} ({distributor.pendingPickupAddress.pickupPhone || pickupForm.pickupPhone})
                  </div>
                  <div>
                    {distributor.pendingPickupAddress.line1}
                    {distributor.pendingPickupAddress.line2 ? `, ${distributor.pendingPickupAddress.line2}` : ''}, {distributor.pendingPickupAddress.city}, {distributor.pendingPickupAddress.state} - {distributor.pendingPickupAddress.pincode}
                  </div>
                </div>
              )}
            </div>
          )}

          {!(distributor?.pickupAddress?.line1 && distributor?.pickupAddress?.pincode) ? (
            <div className="mx-6 mt-5 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
              <span className="font-black">⚡ Instant Activation:</span> Your first warehouse pickup location activates immediately and registers directly with Delhivery.
            </div>
          ) : (
            <div className="mx-6 mt-5 p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-800">
              <span className="font-black">🛡️ Protected Warehouse:</span> Updating an existing active pickup address requires your account password and Admin approval.
            </div>
          )}

          <form onSubmit={handleSavePickup} className="p-6 space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <Field label="Delhivery Registered Warehouse Name (Optional — Auto-generated if blank)">
                  <input
                    value={pickupForm.delhiveryPickupLocation}
                    onChange={(e) => setPickupForm({ ...pickupForm, delhiveryPickupLocation: e.target.value })}
                    className={inputCls}
                    placeholder="e.g., C2K_CUTTACK_HUB"
                  />
                </Field>
              </div>
              <Field label="Warehouse / Pickup Contact Name">
                <input
                  value={pickupForm.pickupName}
                  onChange={(e) => setPickupForm({ ...pickupForm, pickupName: e.target.value })}
                  className={inputCls}
                  required
                />
              </Field>
              <Field label="Pickup Phone (10 digits)">
                <input
                  value={pickupForm.pickupPhone}
                  onChange={(e) => setPickupForm({ ...pickupForm, pickupPhone: e.target.value })}
                  className={inputCls}
                  required
                />
              </Field>
              <div className="md:col-span-2">
                <Field label="Address Line 1">
                  <input
                    value={pickupForm.pickupAddress.line1}
                    onChange={(e) => setPickupForm({ ...pickupForm, pickupAddress: { ...pickupForm.pickupAddress, line1: e.target.value } })}
                    className={inputCls}
                    required
                  />
                </Field>
              </div>
              <div className="md:col-span-2">
                <Field label="Address Line 2 (Landmark / Area)">
                  <input
                    value={pickupForm.pickupAddress.line2}
                    onChange={(e) => setPickupForm({ ...pickupForm, pickupAddress: { ...pickupForm.pickupAddress, line2: e.target.value } })}
                    className={inputCls}
                  />
                </Field>
              </div>
              <Field label="City">
                <input
                  value={pickupForm.pickupAddress.city}
                  onChange={(e) => setPickupForm({ ...pickupForm, pickupAddress: { ...pickupForm.pickupAddress, city: e.target.value } })}
                  className={inputCls}
                  required
                />
              </Field>
              <Field label="State">
                <select
                  value={pickupForm.pickupAddress.state}
                  onChange={(e) => setPickupForm({ ...pickupForm, pickupAddress: { ...pickupForm.pickupAddress, state: e.target.value } })}
                  className={inputCls}
                  required
                >
                  <option value="">Select State</option>
                  {INDIAN_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </Field>
              <Field label="Pincode">
                <input
                  maxLength={6}
                  value={pickupForm.pickupAddress.pincode}
                  onChange={(e) => setPickupForm({ ...pickupForm, pickupAddress: { ...pickupForm.pickupAddress, pincode: e.target.value } })}
                  className={inputCls}
                  required
                />
              </Field>
              {Boolean(distributor?.pickupAddress?.line1 && distributor?.pickupAddress?.pincode) && (
                <div className="md:col-span-2">
                  <Field label="Confirm Your Password (Required to Modify Active Pickup)">
                    <input
                      type="password"
                      value={pickupForm.currentPassword}
                      onChange={(e) => setPickupForm({ ...pickupForm, currentPassword: e.target.value })}
                      className={inputCls}
                      placeholder="Enter your account password"
                      required
                    />
                  </Field>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-xs font-black uppercase tracking-wider shadow-lg disabled:opacity-50"
            >
              {saving
                ? 'Saving…'
                : distributor?.pickupAddress?.line1 && distributor?.pickupAddress?.pincode
                ? 'Submit Pickup Update for Approval'
                : 'Save & Activate Pickup Location'}
            </button>
          </form>
        </div>
      )}

      {tab === 'bank' && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden max-w-3xl">
          <div className="px-6 py-5 border-b border-gray-100 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-black text-gray-900">Bank, KYC & Razorpay Easy Split</h2>
              <p className="text-xs text-gray-500 mt-0.5">
                Configure your PAN, Business Entity, and Settlement Bank Account to receive automated Razorpay Route Easy Split settlements.
              </p>
            </div>
            <button
              type="button"
              onClick={handleSyncRazorpay}
              disabled={syncingRazorpay}
              className="px-4 py-2 rounded-xl text-xs font-black bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 transition-all disabled:opacity-50"
            >
              {syncingRazorpay ? 'Syncing…' : 'Verify & Sync Razorpay Route'}
            </button>
          </div>

          <div className="px-6 pt-5">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-[10px] font-black uppercase tracking-wider text-slate-500">Razorpay Linked Account Status</div>
                {distributor?.razorpayAccountId && (
                  <div className="text-xs font-mono text-slate-700 mt-1">Linked Account ID: {distributor.razorpayAccountId}</div>
                )}
                {distributor?.razorpayLastError && (
                  <div className="text-xs text-rose-600 font-semibold mt-1">{distributor.razorpayLastError}</div>
                )}
              </div>
              <span className={`px-3 py-1 rounded-full text-xs font-black uppercase ${
                distributor?.razorpayAccountStatus === 'ACTIVATED'
                  ? 'bg-emerald-100 text-emerald-700'
                  : distributor?.razorpayAccountStatus === 'FAILED' || distributor?.razorpayAccountStatus === 'NEEDS_CLARIFICATION'
                  ? 'bg-rose-100 text-rose-700'
                  : distributor?.razorpayAccountStatus === 'PENDING'
                  ? 'bg-amber-100 text-amber-700'
                  : 'bg-slate-200 text-slate-700'
              }`}>
                {distributor?.razorpayAccountStatus || 'NOT_CREATED'}
              </span>
            </div>
          </div>

          <form onSubmit={handleSaveBank} className="p-6 space-y-5">
            <div className="grid md:grid-cols-2 gap-4">
              <Field label="Legal / Registered Business Name">
                <input
                  value={formData.legalBusinessName}
                  onChange={(e) => setFormData({ ...formData, legalBusinessName: e.target.value })}
                  className={inputCls}
                  placeholder="Registered Firm Name"
                />
              </Field>
              <Field label="Authorized Contact Name">
                <input
                  value={formData.contactName}
                  onChange={(e) => setFormData({ ...formData, contactName: e.target.value })}
                  className={inputCls}
                  placeholder="Signatory / Proprietor Name"
                />
              </Field>
              <Field label="PAN Number (Required for Easy Split)">
                <input
                  maxLength={10}
                  value={formData.panNumber}
                  onChange={(e) => setFormData({ ...formData, panNumber: e.target.value.toUpperCase() })}
                  className={inputCls}
                  placeholder="ABCDE1234F"
                  required
                />
              </Field>
              <Field label="Business Type">
                <select
                  value={formData.businessType}
                  onChange={(e) => setFormData({ ...formData, businessType: e.target.value })}
                  className={inputCls}
                >
                  <option value="PROPRIETORSHIP">Proprietorship</option>
                  <option value="INDIVIDUAL">Individual</option>
                  <option value="PARTNERSHIP">Partnership</option>
                  <option value="PRIVATE_LIMITED">Private Limited</option>
                  <option value="LLP">LLP</option>
                </select>
              </Field>
              {['PRIVATE_LIMITED', 'LLP'].includes(formData.businessType) && (
                <div className="md:col-span-2">
                  <Field label="CIN / LLPIN (Optional)">
                    <input
                      value={formData.cinNumber}
                      onChange={(e) => setFormData({ ...formData, cinNumber: e.target.value.toUpperCase() })}
                      className={inputCls}
                      placeholder="Corporate Identification Number"
                    />
                  </Field>
                </div>
              )}
              <Field label="Account Holder Name">
                <input
                  value={bankForm.accountHolder}
                  onChange={(e) => setBankForm({ ...bankForm, accountHolder: e.target.value })}
                  className={inputCls}
                  required
                />
              </Field>
              <Field label="Bank Name">
                <input
                  value={bankForm.bankName}
                  onChange={(e) => setBankForm({ ...bankForm, bankName: e.target.value })}
                  className={inputCls}
                  required
                />
              </Field>
              <Field label="Account Number">
                <input
                  value={bankForm.accountNumber}
                  onChange={(e) => setBankForm({ ...bankForm, accountNumber: e.target.value })}
                  className={inputCls}
                  required
                />
              </Field>
              <Field label="IFSC Code">
                <input
                  value={bankForm.ifscCode}
                  onChange={(e) => setBankForm({ ...bankForm, ifscCode: e.target.value.toUpperCase() })}
                  className={inputCls}
                  required
                />
              </Field>
              <Field label="Account Type">
                <select
                  value={bankForm.accountType}
                  onChange={(e) => setBankForm({ ...bankForm, accountType: e.target.value })}
                  className={inputCls}
                >
                  <option value="CURRENT">Current Account</option>
                  <option value="SAVINGS">Savings Account</option>
                </select>
              </Field>
              <Field label="UPI ID (Optional / Backup)">
                <input
                  value={bankForm.upiId}
                  onChange={(e) => setBankForm({ ...bankForm, upiId: e.target.value })}
                  className={inputCls}
                  placeholder="distributor@upi"
                />
              </Field>
            </div>

            <label className="flex items-center gap-3 p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-100 cursor-pointer">
              <input
                type="checkbox"
                checked={bankForm.splitPayoutEnabled}
                onChange={(e) => setBankForm({ ...bankForm, splitPayoutEnabled: e.target.checked })}
                className="w-4 h-4 accent-indigo-600"
              />
              <div>
                <div className="text-xs font-black text-indigo-900">Enable Automated Easy Split Payouts</div>
                <div className="text-[11px] text-indigo-700">Automatically route online Razorpay Retailer payments for your stock directly to your Linked Bank Account.</div>
              </div>
            </label>

            <button
              type="submit"
              disabled={saving}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-xs font-black uppercase tracking-wider shadow-lg disabled:opacity-50"
            >
              {saving ? 'Saving & Syncing…' : 'Save & Sync Payout Details'}
            </button>
          </form>
        </div>
      )}

      {tab === 'security' && (
        <form onSubmit={handlePasswordChange} className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm space-y-4 max-w-xl">
          <div className="flex gap-2 mb-2">
            <button
              type="button"
              onClick={() => setOtpMode(false)}
              className={`px-4 py-2 rounded-xl text-xs font-black uppercase ${!otpMode ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-600'}`}
            >
              Current Password
            </button>
            <button
              type="button"
              onClick={() => setOtpMode(true)}
              className={`px-4 py-2 rounded-xl text-xs font-black uppercase ${otpMode ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-600'}`}
            >
              Email OTP
            </button>
          </div>

          {!otpMode ? (
            <Field label="Current Password">
              <input
                type="password"
                required
                value={passwordForm.currentPassword}
                onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                className={inputCls}
              />
            </Field>
          ) : (
            <div className="flex gap-2 items-end">
              <div className="flex-1">
                <Field label="4-Digit Email OTP">
                  <input value={otp} maxLength={4} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))} className={inputCls} required />
                </Field>
              </div>
              <button
                type="button"
                onClick={sendOtp}
                className="px-4 py-3 rounded-xl bg-indigo-50 text-indigo-700 text-xs font-black uppercase"
              >
                {otpSent ? 'Resend OTP' : 'Send OTP'}
              </button>
            </div>
          )}

          <Field label="New Password">
            <input
              type="password"
              required
              minLength={6}
              value={passwordForm.newPassword}
              onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
              className={inputCls}
            />
          </Field>
          <Field label="Confirm New Password">
            <input
              type="password"
              required
              minLength={6}
              value={passwordForm.confirmPassword}
              onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
              className={inputCls}
            />
          </Field>
          <button
            type="submit"
            disabled={changingPassword}
            className="px-8 py-3 rounded-xl bg-indigo-600 text-white text-xs font-black uppercase tracking-wider disabled:opacity-50"
          >
            {changingPassword ? 'Updating…' : 'Update Password'}
          </button>
        </form>
      )}
    </div>
  );
}
