import { Navigate } from 'react-router-dom'
import { useAuth } from './AuthContext'
import ProtectedRoute from './ProtectedRoute'

export default function RoleRoute({ allowedRoles, children }) {
  return (
    <ProtectedRoute>
      <RoleGate allowedRoles={allowedRoles}>{children}</RoleGate>
    </ProtectedRoute>
  )
}

function RoleGate({ allowedRoles, children }) {
  const { user } = useAuth()
  if (!user) return null
  if (!allowedRoles?.includes(user.role)) {
    return <Navigate to="/" replace />
  }
  return children
}
