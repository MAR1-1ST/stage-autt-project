import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './auth/AuthContext'
import ProtectedRoute from './auth/ProtectedRoute'
import RoleRoute from './auth/RoleRoute'
import AppLayout from './layout/AppLayout'
import LoginPage from './pages/LoginPage'
import ChangePasswordPage from './pages/ChangePasswordPage'
import Dashboard from './pages/Dashboard'
import Structure from './pages/Structure'
import Conges from './pages/Conges'
import Pointage from './pages/Pointage'
import Absences from './pages/Absences'
import Notifications from './pages/Notifications'
import Rapports from './pages/Rapports'
import Logs from './pages/Logs'
import Employes from './pages/Employes'
import Parametres from './pages/Parametres'
import Calendrier from './pages/Calendrier'
import useDirection from './hooks/useDirection'

export default function App() {
  useDirection()
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/change-password"
            element={
              <ProtectedRoute>
                <ChangePasswordPage />
              </ProtectedRoute>
            }
          />

          <Route
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/" element={<Dashboard />} />
            <Route path="/notifications" element={<Notifications />} />
            <Route path="/calendrier" element={<Calendrier />} />
            <Route path="/conges" element={<Conges />} />
            <Route path="/pointage" element={<Pointage />} />
            <Route
              path="/absences"
              element={
                <RoleRoute allowedRoles={['Responsable', 'RH', 'Admin']}>
                  <Absences />
                </RoleRoute>
              }
            />
            <Route
              path="/employes"
              element={
                <RoleRoute allowedRoles={['RH', 'Admin']}>
                  <Employes />
                </RoleRoute>
              }
            />
            <Route
              path="/structure"
              element={
                <RoleRoute allowedRoles={['RH', 'Admin']}>
                  <Structure />
                </RoleRoute>
              }
            />
            <Route
              path="/rapports"
              element={
                <RoleRoute allowedRoles={['RH', 'Admin']}>
                  <Rapports />
                </RoleRoute>
              }
            />
            <Route
              path="/logs"
              element={
                <RoleRoute allowedRoles={['RH', 'Admin']}>
                  <Logs />
                </RoleRoute>
              }
            />
            <Route
              path="/parametres"
              element={
                <RoleRoute allowedRoles={['RH', 'Admin']}>
                  <Parametres />
                </RoleRoute>
              }
            />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
