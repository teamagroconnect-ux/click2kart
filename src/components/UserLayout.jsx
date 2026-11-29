import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import React, { useEffect, useState } from 'react'
import { useCart } from '../lib/CartContext'
import { useAuth } from '../lib/AuthContext'
import { CONFIG } from '../shared/lib/config.js'
import ConfirmModal from './ConfirmModal'
import { getImageUrl } from '../lib/cloudinary'
import api from '../lib/api'

function BlueVerifiedIcon({ cls = "w-3.5 h-3.5" }) {
  return (
    <svg className={`${cls} text-blue-500 fill-current inline-block flex-shrink-0 drop-shadow-xs`} viewBox="0 0 24 24" aria-label="Verified Retailer">
      <path fillRule="evenodd" d="M8.603 3.799A4.49 4.49 0 0112 2.25c1.357 0 2.573.6 3.397 1.549a4.49 4.49 0 013.498 1.307 4.491 4.491 0 011.307 3.497A4.49 4.49 0 0121.75 12a4.49 4.49 0 01-1.549 3.397 4.491 4.491 0 01-1.307 3.497 4.491 4.491 0 01-3.497 1.307A4.49 4.49 0 0112 21.75a4.49 4.49 0 01-3.397-1.549 4.49 4.49 0 01-3.498-1.306 4.491 4.491 0 01-1.307-3.498A4.49 4.49 0 012.25 12c0-1.357.6-2.573 1.549-3.397a4.49 4.49 0 011.307-3.497 4.49 4.49 0 013.497-1.307zm7.007 6.387a.75.75 0 10-1.22-.872l-3.236 4.53L9.53 12.22a.75.75 0 00-1.06 1.06l2.25 2.25a.75.75 0 001.14-.094l3.75-5.25z" clipRule="evenodd" />
    </svg>
  );
}

function Avatar({ user, size = 'md' }) {
  const sz = { sm: 'h-8 w-8', md: 'h-10 w-10', lg: 'h-14 w-14' }[size]
  const avatarUrl = user?.kyc?.profilePicture || user?.avatar
  const isVerified = user?.kyc?.status === 'VERIFIED' || user?.isKycComplete
  
  const getInitials = (name = '') => {
    const names = name.trim().split(/\s+/)
    if (names.length === 0) return 'U'
    if (names.length === 1) return names[0].charAt(0).toUpperCase()
    return (names[0].charAt(0) + names[names.length - 1].charAt(0)).toUpperCase()
  }
  
  return (
    <div className="relative inline-block flex-shrink-0">
      <div className={`${sz} rounded-xl overflow-hidden ring-2 ring-white shadow-md bg-gradient-to-br from-indigo-50 to-white flex-shrink-0`}>
        {avatarUrl ? (
          <img 
            src={getImageUrl(avatarUrl)} 
            alt={user?.name} 
            className="w-full h-full object-cover"
            onError={(e) => {
              e.target.onerror = null;
              e.target.style.display = 'none';
              e.target.nextSibling.style.display = 'flex';
            }}
          />
        ) : null}
        <div 
          className="w-full h-full items-center justify-center font-black text-indigo-600 text-xs tracking-tighter"
          style={{ display: avatarUrl ? 'none' : 'flex' }}
        >
          {getInitials(user?.name)}
        </div>
      </div>
      {isVerified && (
        <div className="absolute -bottom-1 -right-1 bg-white rounded-full ring-1 ring-white flex items-center justify-center shadow-xs">
          <BlueVerifiedIcon cls="w-3.5 h-3.5 text-blue-500" />
        </div>
      )}
    </div>
  )
}

function classNames(...classes) {
  return classes.filter(Boolean).join(' ')
}

export default function UserLayout() {
  const location = useLocation()
  const { cartCount } = useCart()
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [deferredPrompt, setDeferredPrompt] = useState(null)
  const [isPwaInstalled, setIsPwaInstalled] = useState(false)
  const [showUpgradeModal, setShowUpgradeModal] = useState(false)
  const [getAppDismissed, setGetAppDismissed] = useState(() => localStorage.getItem('get_app_dismissed') === '1')
  const [showInstallHelp, setShowInstallHelp] = useState(false)
  const [systemStatus, setSystemStatus] = useState('checking')

  useEffect(() => {
    let active = true
    const checkHealth = () => {
      api.get('/api/health', { timeout: 6000 })
        .then((res) => {
          if (active) setSystemStatus(res.data?.status === 'ok' ? 'online' : 'offline')
        })
        .catch(() => {
          if (active) setSystemStatus('offline')
        })
    }
    checkHealth()
    const timer = setInterval(checkHealth, 60000)
    return () => { active = false; clearInterval(timer) }
  }, [])
  const isCreditUser = Boolean(user?.isCreditEnabled);
  const bottomNavItems = [
    { to: '/', l: 'Home', i: (<path d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />) },
    { to: '/products', l: 'Browse', i: (<path d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />) },
    { to: '/orders', l: 'Orders', i: (<path d="M5 3h14a2 2 0 012 2v2H3V5a2 2 0 012-2zm16 6H3v8a2 2 0 002 2h14a2 2 0 002-2V9z" />) },
    ...(isCreditUser ? [{ to: '/profile?tab=credit', l: 'Credit', i: (<path d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />) }] : []),
    { to: user ? '/profile' : '/login', state: user ? undefined : { from: location.pathname + location.search }, l: 'Account', i: (<path d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />) }
  ]

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  useEffect(() => {}, [location.pathname])

  useEffect(() => {
    // detect PWA install prompt availability
    const onBeforeInstallPrompt = (e) => {
      e.preventDefault()
      setDeferredPrompt(e)
    }
    const onAppInstalled = () => setIsPwaInstalled(true)
    // check if already installed
    const checkInstalled = () => {
      const standalone = window.matchMedia && window.matchMedia('(display-mode: standalone)').matches
      if (navigator.standalone || standalone) setIsPwaInstalled(true)
    }
    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt)
    window.addEventListener('appinstalled', onAppInstalled)
    checkInstalled()
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt)
      window.removeEventListener('appinstalled', onAppInstalled)
    }
  }, [])

  const handleGetAppClick = async () => {
    // Trigger direct APK download
    const link = document.createElement('a')
    link.href = CONFIG.APK_DOWNLOAD_URL
    link.download = 'click2kart-app.apk'
    link.target = '_blank'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const dismissGetApp = () => {
    setGetAppDismissed(true)
    try { localStorage.setItem('get_app_dismissed', '1') } catch {}
  }

  const installMessage = (() => {
    try {
      const ua = navigator.userAgent || ''
      if (/iPhone|iPad|iPod/i.test(ua)) {
        return 'iOS: Tap the Share icon (bottom) → Add to Home Screen → Add.'
      }
      return 'Android / Desktop: Open your browser menu and choose "Add to Home screen". On Chrome for Android you may also see an install prompt.'
    } catch (e) { return 'Open browser menu and choose "Add to Home screen".' }
  })()

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <header className="sticky top-0 z-40 border-b border-gray-100 bg-white/95 backdrop-blur-xl shadow-sm transition-all duration-300">
        <div className="px-4 md:px-8">
          <div className="flex items-center justify-between h-14 sm:h-16 gap-3">
            <Link to="/" className="flex items-center group gap-3 flex-1">
              <img
                src="/layoutlogo.png"
                alt="Click2Kart"
                className="h-8 sm:h-10 w-auto object-contain transition-all duration-300 group-hover:scale-105"
              />
            </Link>

            <nav className="hidden lg:flex items-center gap-2">
              {[
                { to: '/', label: 'Dashboard' },
                { to: '/products', label: 'Catalogue' },
                { to: '/orders', label: 'Orders' },
                { to: '/distributor', label: 'Distributors' }
              ].map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  className={({ isActive }) =>
                    classNames(
                      'px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-[0.15em] transition-all duration-300',
                      isActive
                        ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-lg shadow-indigo-100 scale-105'
                        : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'
                    )
                  }
                >
                  {link.label}
                </NavLink>
              ))}
            </nav>

            <div className="flex items-center gap-2 md:gap-3">
              <Link
                to="/cart"
                className="group relative h-9 w-9 md:h-10 md:w-10 flex items-center justify-center rounded-xl bg-white border border-gray-100 shadow-sm hover:shadow-indigo-100 hover:shadow-lg hover:border-indigo-100 transition-all duration-300 active:scale-95"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-indigo-50/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity rounded-xl" />
                <svg className="w-4 h-4 md:w-5 md:h-5 text-gray-700 group-hover:text-indigo-600 transition-colors relative z-10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M1 1h4l2.68 13.39a2 2 0 002 1.61h9.72a2 2 0 002-1.61L23 6H6" strokeLinecap="round" strokeLinejoin="round" />
                  <circle cx="9" cy="21" r="1" fill="currentColor" />
                  <circle cx="20" cy="21" r="1" fill="currentColor" />
                </svg>
                {cartCount > 0 && (
                  <span className="absolute -top-1 -right-1 h-4 w-4 flex items-center justify-center text-[9px] font-black text-white bg-indigo-600 rounded-lg shadow-lg shadow-indigo-200 border-2 border-white z-20 animate-in zoom-in duration-300">
                    {cartCount}
                  </span>
                )}
              </Link>
              <div className="hidden sm:flex items-center gap-2">
                {user ? (
                  <div className="flex items-center gap-3">
                    <Link to="/profile" className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-gray-200 bg-white shadow-lg shadow-gray-100 hover:border-indigo-200 hover:shadow-xl hover:shadow-indigo-100 transition-all cursor-pointer">
                      <Avatar user={user} size="sm" />
                      <div className="flex flex-col items-start gap-0">
                        <div className="inline-flex items-center gap-1.5">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 shadow-lg shadow-emerald-200"></span>
                          <span className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-900 truncate max-w-[130px]">{user.name}</span>
                          {(user?.kyc?.status === 'VERIFIED' || user?.isKycComplete) && (
                            <BlueVerifiedIcon cls="w-3.5 h-3.5 text-blue-500" />
                          )}
                        </div>
                      </div>
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      title="Sign out"
                      aria-label="Sign out"
                      className="h-10 w-10 inline-flex items-center justify-center rounded-2xl border border-gray-100 bg-white text-gray-400 shadow-lg shadow-gray-100 transition-all hover:border-red-200 hover:bg-red-50 hover:text-red-600 hover:shadow-xl hover:shadow-red-100 active:scale-95"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                      </svg>
                    </button>
                  </div>
                ) : (
                  <>
                    <Link
                      to="/login"
                      state={{ from: location.pathname + location.search }}
                      className="px-5 py-2 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] text-gray-500 hover:text-gray-900 hover:bg-gray-50 transition-colors"
                    >
                      Login
                    </Link>
                    <Link
                      to="/signup"
                      state={{ from: location.pathname + location.search }}
                      className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-[10px] font-black uppercase tracking-[0.2em] shadow-xl shadow-indigo-200 hover:from-indigo-700 hover:to-purple-700 transition-all active:scale-95"
                    >
                      Get Started
                    </Link>
                  </>
                )}
                {/* Get App button for non-installed users (visible to both logged-in and logged-out) */}
                {!isPwaInstalled && !getAppDismissed && (
                  <button
                    onClick={handleGetAppClick}
                    className="ml-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-black text-[10px] uppercase tracking-[0.2em] shadow-xl shadow-indigo-200 hover:from-indigo-700 hover:to-purple-700 transition-all active:scale-95 lg:hidden"
                    title="Install App"
                  >
                    Install App
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className={`flex-1 min-h-0 ${location.pathname.startsWith('/profile') ? 'pb-6' : 'pb-32 lg:pb-0'} animate-in fade-in duration-700`}>
        {user && user.isKycComplete === false && !location.pathname.startsWith('/verify-kyc') && !location.pathname.startsWith('/kyc') && (
          <div className="max-w-7xl mx-auto px-6 md:px-10 mt-4">
            <div className="rounded-2xl border border-amber-200 bg-amber-50 text-amber-900 px-4 py-3 text-[12px] font-bold flex items-center justify-between gap-3 shadow-xs">
              <div className="flex items-center gap-2">
                <span>{user.kyc?.status === 'PENDING_VERIFICATION' ? '⏳' : '⚠️'}</span>
                <span>
                  {user.kyc?.status === 'PENDING_VERIFICATION'
                    ? 'Wait for some time, your KYC details are in review. It will be verified soon.'
                    : 'Complete your structured KYC verification to unlock order placement and wholesale rates.'}
                </span>
              </div>
              <Link to="/verify-kyc" className="px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-black uppercase tracking-wider whitespace-nowrap shadow-xs transition-all">
                {user.kyc?.status === 'PENDING_VERIFICATION' ? 'View KYC Status →' : 'Verify KYC →'}
              </Link>
            </div>
          </div>
        )}
        <Outlet />
      </main>

      {/* Mobile bottom nav - hidden on /profile as requested */}
      {!location.pathname.startsWith('/profile') && (
        <nav className="lg:hidden fixed bottom-6 inset-x-6 z-40">
          <div className="max-w-md mx-auto h-16 bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl border border-violet-100 flex items-center justify-around px-4">
            {bottomNavItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                state={item.state}
                className={({ isActive }) => {
                  const isItemActive = item.to.includes('tab=credit')
                    ? location.pathname === '/profile' && location.search.includes('tab=credit')
                    : item.to === '/profile'
                    ? location.pathname === '/profile' && !location.search.includes('tab=credit')
                    : isActive;
                  return classNames(
                    'flex flex-col items-center justify-center gap-1 transition-all',
                    isItemActive ? 'text-violet-600 scale-110' : 'text-gray-600 hover:text-violet-600'
                  );
                }}
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
                  {item.i}
                </svg>
                <span className="text-[9px] font-black uppercase tracking-widest">{item.l}</span>
              </NavLink>
            ))}
          </div>
        </nav>
      )}

      {location.pathname === '/' && (
        <footer className="border-t border-gray-100 bg-gradient-to-b from-white to-gray-50 py-12 pb-32 lg:pb-12 relative overflow-hidden">
          {/* Background blobs */}
          <div className="absolute -top-20 -left-20 w-64 h-64 rounded-full bg-gradient-to-br from-indigo-500/10 to-purple-500/10 blur-3xl" />
          <div className="absolute -bottom-20 -right-20 w-64 h-64 rounded-full bg-gradient-to-br from-blue-500/10 to-cyan-500/10 blur-3xl" />

          <div className="max-w-7xl mx-auto px-6 md:px-10 relative z-10">
            <div className="flex flex-col md:flex-row items-center justify-between gap-8 mb-10">
              <div className="flex flex-col md:flex-row items-center gap-6">
                <img src="/layoutlogo.png" alt="Click2Kart" className="h-12 w-auto rounded-2xl border border-gray-100 shadow-lg" />
                <div className="flex flex-col items-center md:items-start gap-2">
                  <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">© {new Date().getFullYear()} Click2Kart. All rights reserved.</span>
                  <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border text-[10px] font-black uppercase tracking-widest ${
                    systemStatus === 'online'
                      ? 'bg-emerald-50 border-emerald-200/80 text-emerald-700'
                      : systemStatus === 'offline'
                        ? 'bg-rose-50 border-rose-200/80 text-rose-700'
                        : 'bg-amber-50 border-amber-200/80 text-amber-700'
                  }`}>
                    <span className={`h-2 w-2 rounded-full ${
                      systemStatus === 'online'
                        ? 'bg-emerald-500 animate-pulse'
                        : systemStatus === 'offline'
                          ? 'bg-rose-500'
                          : 'bg-amber-500 animate-pulse'
                    }`} />
                    <span>
                      {systemStatus === 'online'
                        ? 'System Status: Online'
                        : systemStatus === 'offline'
                          ? 'System Status: Reconnecting'
                          : 'System Status: Checking…'}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <Link
                  to="/distributor/login"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white border-2 border-indigo-200 text-indigo-700 font-black text-xs uppercase tracking-[0.2em] shadow-lg shadow-indigo-100 hover:bg-indigo-50 hover:border-indigo-400 hover:scale-105 transition-all active:scale-95"
                >
                  <span>Distributor Login</span>
                  <span>→</span>
                </Link>
                <Link
                  to="/distributor"
                  className="inline-flex items-center gap-3 px-6 py-3.5 rounded-full bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-white font-black text-xs uppercase tracking-[0.22em] shadow-xl shadow-indigo-300 hover:shadow-2xl hover:shadow-indigo-400 hover:scale-105 transition-all active:scale-95 relative overflow-hidden"
                >
                  <span className="relative z-10">Distributor Program</span>
                  <span className="relative z-10">→</span>
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -skew-x-12 translate-x-[-150%] transition-transform duration-700 hover:translate-x-[150%]" />
                </Link>
              </div>
            </div>

            <div className="flex flex-col md:flex-row items-center justify-between gap-8 pt-8 border-t border-gray-100">
              <div className="flex items-center gap-4">
                <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" className="w-11 h-11 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white shadow-lg hover:scale-110 transition-all">
                  <svg width="20" height="20" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
                  </svg>
                </a>
                <a href="https://facebook.com" target="_blank" rel="noopener noreferrer" className="w-11 h-11 rounded-full bg-blue-600 flex items-center justify-center text-white shadow-lg hover:scale-110 transition-all">
                  <svg width="20" height="20" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M9 8h-3v4h3v12h5v-12h3.642l.358-4h-4v-1.667c0-.955.192-1.333 1.115-1.333h2.885v-5h-3.808c-3.596 0-5.192 1.583-5.192 4.615v3.385z"/>
                  </svg>
                </a>
                <a href="https://x.com" target="_blank" rel="noopener noreferrer" className="w-11 h-11 rounded-full bg-black flex items-center justify-center text-white shadow-lg hover:scale-110 transition-all">
                  <svg width="20" height="20" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                  </svg>
                </a>
              </div>
              <div className="flex flex-col md:flex-row items-center gap-8">
                <a
                  href={`mailto:${CONFIG.SUPPORT_EMAIL}`}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-gray-50 border border-gray-100 text-[10px] font-black uppercase tracking-widest text-gray-700 hover:bg-white hover:border-indigo-200 transition-all shadow-sm hover:shadow-md"
                >
                  <span>Support</span>
                  <span className="text-indigo-600">{CONFIG.SUPPORT_EMAIL}</span>
                </a>
                <div className="h-8 w-[1px] bg-gray-200 hidden md:block"></div>
                <div className="flex gap-6 md:gap-8">
                  <Link to="/privacy-policy" className="text-[10px] font-black text-gray-500 uppercase tracking-widest hover:text-gray-900 transition-colors">Privacy Policy</Link>
                  <Link to="/terms-of-service" className="text-[10px] font-black text-gray-500 uppercase tracking-widest hover:text-gray-900 transition-colors">Terms of Service</Link>
                </div>
              </div>
            </div>
          </div>
        </footer>
      )}
      {/* Floating Install App button visible on all screens when appropriate */}
      {!isPwaInstalled && !getAppDismissed && (
        <div className="fixed bottom-6 right-4 z-50 flex items-center gap-3 lg:hidden">
          <button
            onClick={handleGetAppClick}
            className="px-6 py-3 rounded-full bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-black text-sm shadow-xl shadow-indigo-300 hover:from-indigo-700 hover:to-purple-700 transition-all active:scale-95"
            title="Install App"
          >
            Install App
          </button>
          <button
            onClick={dismissGetApp}
            className="inline-flex items-center justify-center h-10 w-10 rounded-full bg-white border border-gray-100 shadow-lg text-gray-600 hover:bg-gray-50 hover:text-gray-900 transition-all"
            title="Dismiss"
          >
            ×
          </button>
        </div>
      )}
      <ConfirmModal
        open={showInstallHelp}
        title="Install Instructions"
        message={installMessage}
        onCancel={() => setShowInstallHelp(false)}
        onConfirm={() => { try { navigator.clipboard.writeText(installMessage) } catch {} ; setShowInstallHelp(false); alert('Instructions copied to clipboard') }}
      />
      <ConfirmModal
        open={showUpgradeModal}
        title="Feature Available"
        message="Get App is available for verified retailers. Complete your KYC to enable app installation. Proceed to profile?"
        onCancel={() => setShowUpgradeModal(false)}
        onConfirm={() => { setShowUpgradeModal(false); navigate('/profile') }}
      />
    </div>
  )
}
