import React, { useState } from 'react'
import { NavLink, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import toast from 'react-hot-toast'
import { motion, AnimatePresence } from 'framer-motion'

const NAV_ITEMS = [
  { to: '/dashboard',    icon: '◈', label: 'Dashboard',    desc: 'Overview & stats' },
  { to: '/batches',      icon: '⬡', label: 'Batches',      desc: 'Manage beer batches' },
  { to: '/transfer',     icon: '⇄', label: 'Transfers',    desc: 'Move & sell batches' },
  { to: '/participants', icon: '◉', label: 'Participants',  desc: 'Network members' },
  { to: '/audit',        icon: '⌖', label: 'Audit Trail',  desc: 'Blockchain history' },
]

const ROLE_CONFIG = {
  supplier:     { color: '#4a7c59', icon: '🌾', bg: 'rgba(74,124,89,0.15)'  },
  manufacturer: { color: '#c9942a', icon: '🏭', bg: 'rgba(201,148,42,0.15)' },
  distributor:  { color: '#3b6fa0', icon: '🚚', bg: 'rgba(59,111,160,0.15)' },
  retailer:     { color: '#7c4a8c', icon: '🏪', bg: 'rgba(124,74,140,0.15)' },
}

export default function Layout({ children }) {
  const { user, logout } = useAuth()
  const navigate         = useNavigate()
  const location         = useLocation()
  const [collapsed, setCollapsed] = useState(false)

  const role   = ROLE_CONFIG[user?.role] || ROLE_CONFIG.manufacturer
  const pageName = NAV_ITEMS.find(n => location.pathname.startsWith(n.to))?.label || ''

  const handleLogout = () => {
    logout()
    toast.success('Signed out')
    navigate('/login')
  }

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: '#0a0a08' }}>
      {/* Sidebar */}
      <motion.aside
        animate={{ width: collapsed ? 72 : 240 }}
        transition={{ duration: 0.25, ease: 'easeInOut' }}
        className="flex-shrink-0 flex flex-col relative z-20 overflow-hidden"
        style={{ background: '#0e0e0b', borderRight: '1px solid #1e1e18' }}>

        {/* Logo */}
        <div className="flex items-center gap-3 p-5 border-b" style={{ borderColor: '#1e1e18', minHeight: 72 }}>
          <motion.span className="text-2xl flex-shrink-0">🍺</motion.span>
          <AnimatePresence>
            {!collapsed && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <div className="font-display font-bold text-sm text-gold-gradient leading-tight">Beer Supply</div>
                <div className="text-obsidian-600 text-xs font-mono">Chain · HLF</div>
              </motion.div>
            )}
          </AnimatePresence>
          <button onClick={() => setCollapsed(!collapsed)}
            className="ml-auto text-obsidian-600 hover:text-obsidian-300 transition text-xs flex-shrink-0">
            {collapsed ? '›' : '‹'}
          </button>
        </div>

        {/* User badge */}
        <div className="p-3 border-b" style={{ borderColor: '#1e1e18' }}>
          <div className="flex items-center gap-3 p-2 rounded-xl" style={{ background: role.bg }}>
            <div className="w-8 h-8 rounded-full flex items-center justify-center text-base flex-shrink-0"
              style={{ background: `${role.color}33`, border: `1px solid ${role.color}55` }}>
              {role.icon}
            </div>
            <AnimatePresence>
              {!collapsed && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="min-w-0">
                  <div className="text-obsidian-100 text-xs font-medium truncate">{user?.name}</div>
                  <div className="text-xs capitalize font-mono" style={{ color: role.color }}>{user?.role}</div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map(item => (
            <NavLink key={item.to} to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-150 group relative ${
                  isActive
                    ? 'text-obsidian-50'
                    : 'text-obsidian-500 hover:text-obsidian-200'
                }`
              }
              style={({ isActive }) => isActive ? {
                background: `${role.color}18`,
                boxShadow: `inset 3px 0 0 ${role.color}`,
              } : {}}>
              <span className="text-base flex-shrink-0 font-mono">{item.icon}</span>
              <AnimatePresence>
                {!collapsed && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    <div className="text-sm font-medium leading-none">{item.label}</div>
                    <div className="text-obsidian-600 text-xs mt-0.5">{item.desc}</div>
                  </motion.div>
                )}
              </AnimatePresence>
            </NavLink>
          ))}
        </nav>

        {/* Logout */}
        <div className="p-3 border-t" style={{ borderColor: '#1e1e18' }}>
          <button onClick={handleLogout}
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl w-full text-obsidian-500 hover:text-red-400 hover:bg-red-400/5 transition">
            <span className="text-base font-mono flex-shrink-0">⏻</span>
            <AnimatePresence>
              {!collapsed && (
                <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  className="text-sm">Logout</motion.span>
              )}
            </AnimatePresence>
          </button>
        </div>
      </motion.aside>

      {/* Main */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top bar */}
        <header className="flex items-center justify-between px-8 py-4 border-b flex-shrink-0"
          style={{ background: '#0c0c09', borderColor: '#1e1e18' }}>
          <div>
            <h1 className="font-display font-bold text-lg text-obsidian-50">{pageName}</h1>
            <p className="text-obsidian-500 text-xs font-mono">
              {new Date().toLocaleDateString('en-GB', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-mono text-obsidian-600">
            <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
            Fabric Network · beerchannel
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-auto p-8">
          {children}
        </main>
      </div>
    </div>
  )
}
