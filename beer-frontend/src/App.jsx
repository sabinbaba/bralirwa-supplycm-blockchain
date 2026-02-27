import React from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AuthProvider, useAuth } from './context/AuthContext'
import Layout from './components/layout/Layout'
import LoginPage        from './pages/LoginPage'
import DashboardPage    from './pages/DashboardPage'
import BatchesPage      from './pages/BatchesPage'
import TransferPage     from './pages/TransferPage'
import AuditPage        from './pages/AuditPage'
import ParticipantsPage from './pages/ParticipantsPage'

function Guard({ children }) {
  const { user, loading } = useAuth()
  if (loading) return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: '#0a0a08' }}>
      <div className="font-display text-2xl text-gold-gradient animate-pulse">🍺 Loading...</div>
    </div>
  )
  if (!user) return <Navigate to="/login" replace />
  return <Layout>{children}</Layout>
}

function AppRoutes() {
  const { user } = useAuth()
  return (
    <Routes>
      <Route path="/login"        element={user ? <Navigate to="/dashboard" /> : <LoginPage />} />
      <Route path="/dashboard"    element={<Guard><DashboardPage /></Guard>} />
      <Route path="/batches"      element={<Guard><BatchesPage /></Guard>} />
      <Route path="/transfer"     element={<Guard><TransferPage /></Guard>} />
      <Route path="/audit"        element={<Guard><AuditPage /></Guard>} />
      <Route path="/participants" element={<Guard><ParticipantsPage /></Guard>} />
      <Route path="*"             element={<Navigate to="/dashboard" />} />
    </Routes>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
        <Toaster position="top-right" toastOptions={{
          style: { background: '#0f0f0c', color: '#f5f0e8', border: '1px solid #2a2a22', fontFamily: 'DM Sans' },
          success: { iconTheme: { primary: '#c9942a', secondary: '#0f0f0c' } },
        }} />
      </BrowserRouter>
    </AuthProvider>
  )
}
