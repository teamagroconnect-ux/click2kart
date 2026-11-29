import { Navigate } from 'react-router-dom'

export default function DistributorProtectedRoute({ children }) {
  const token = localStorage.getItem('distributorToken')
  if (!token) return <Navigate to="/distributor/login" replace />

  try {
    const part = token.split('.')[1] || ''
    const b64 = part.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(part.length / 4) * 4, '=')
    const payload = JSON.parse(atob(b64))
    if (payload?.role !== 'distributor') {
      localStorage.removeItem('distributorToken')
      return <Navigate to="/distributor/login" replace />
    }
  } catch {
    localStorage.removeItem('distributorToken')
    return <Navigate to="/distributor/login" replace />
  }

  return children
}
