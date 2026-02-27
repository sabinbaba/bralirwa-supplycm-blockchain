import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'
import { motion } from 'framer-motion'

const ORGS = [
  {
    label: 'Supplier',
    sub: 'Raw ingredients & materials',
    email: 'supplier@beer.com',
    password: 'supplier123',
    icon: '🌾',
    accent: '#4a7c59',
    tag: 'SUP',
  },
  {
    label: 'Manufacturer',
    sub: 'Brewing & production',
    email: 'manufacturer@beer.com',
    password: 'manufacturer123',
    icon: '🏭',
    accent: '#c9942a',
    tag: 'MFG',
  },
  {
    label: 'Distributor',
    sub: 'Logistics & shipping',
    email: 'distributor@beer.com',
    password: 'distributor123',
    icon: '🚚',
    accent: '#3b6fa0',
    tag: 'DST',
  },
  {
    label: 'Retailer',
    sub: 'Sales & customer service',
    email: 'retailer@beer.com',
    password: 'retailer123',
    icon: '🏪',
    accent: '#7c4a8c',
    tag: 'RTL',
  },
]

export default function LoginPage() {
  const { login }    = useAuth()
  const navigate     = useNavigate()
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading]   = useState(false)
  const [activeOrg, setActiveOrg] = useState(null)

  const doLogin = async (em, pw) => {
    setLoading(true)
    try {
      await login(em, pw)
      toast.success('Welcome to the chain')
      navigate('/dashboard')
    } catch {
      toast.error('Invalid credentials')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="grain min-h-screen flex overflow-hidden">
      {/* Left panel — branding */}
      <div className="hidden lg:flex w-1/2 relative flex-col justify-between p-14"
        style={{ background: 'linear-gradient(160deg, #0a0a06 0%, #181510 50%, #0f0e09 100%)' }}>

        {/* Decorative circle */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full opacity-10"
          style={{ background: 'radial-gradient(circle, #c9942a 0%, transparent 70%)' }} />

        {/* Top logo */}
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
          <div className="flex items-center gap-3">
            <span className="text-4xl">🍺</span>
            <div>
              <div className="font-display font-bold text-xl text-gold-gradient">Beer Supply Chain</div>
              <div className="text-obsidian-400 text-xs font-mono tracking-widest uppercase">Hyperledger Fabric</div>
            </div>
          </div>
        </motion.div>

        {/* Hero text */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3, duration: 1 }}
          className="relative z-10">
          <p className="text-obsidian-400 text-xs font-mono tracking-widest uppercase mb-4">Traceability from grain to glass</p>
          <h1 className="font-display font-black text-5xl leading-tight text-obsidian-50 mb-6">
            Every batch.<br />
            <span className="text-gold-gradient">Every step.</span><br />
            On-chain.
          </h1>
          <p className="text-obsidian-400 text-base max-w-sm leading-relaxed">
            An immutable, permissioned blockchain network tracking beer from raw ingredients through manufacturing, distribution, and retail.
          </p>
        </motion.div>

        {/* Chain flow diagram */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6, duration: 0.8 }}>
          <div className="flex items-center gap-2">
            {ORGS.map((org, i) => (
              <React.Fragment key={org.label}>
                <div className="flex flex-col items-center gap-1.5">
                  <div className="w-10 h-10 rounded-full flex items-center justify-center text-lg"
                    style={{ background: `${org.accent}22`, border: `1px solid ${org.accent}44` }}>
                    {org.icon}
                  </div>
                  <span className="text-obsidian-500 text-xs font-mono">{org.tag}</span>
                </div>
                {i < ORGS.length - 1 && (
                  <div className="flex-1 h-px mt-[-10px]" style={{ background: `linear-gradient(90deg, ${ORGS[i].accent}44, ${ORGS[i+1].accent}44)` }} />
                )}
              </React.Fragment>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Right panel — login */}
      <div className="flex-1 flex items-center justify-center p-8"
        style={{ background: 'linear-gradient(180deg, #0e0e0b 0%, #0a0a08 100%)' }}>
        <motion.div initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.7 }}
          className="w-full max-w-md">

          {/* Mobile logo */}
          <div className="lg:hidden flex items-center gap-3 mb-10">
            <span className="text-3xl">🍺</span>
            <div className="font-display font-bold text-lg text-gold-gradient">Beer Supply Chain</div>
          </div>

          <h2 className="font-display font-bold text-3xl text-obsidian-50 mb-1">Sign in</h2>
          <p className="text-obsidian-400 text-sm mb-8">Select your organization or enter credentials</p>

          {/* Org quick-select */}
          <div className="grid grid-cols-2 gap-3 mb-8">
            {ORGS.map((org) => (
              <motion.button key={org.label} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                onClick={() => { setEmail(org.email); setPassword(org.password); setActiveOrg(org.label); doLogin(org.email, org.password) }}
                disabled={loading}
                className="relative flex items-center gap-3 p-3.5 rounded-xl text-left transition-all duration-200 disabled:opacity-40"
                style={{
                  background: activeOrg === org.label ? `${org.accent}22` : 'rgba(28,28,20,0.6)',
                  border: `1px solid ${activeOrg === org.label ? org.accent : '#2a2a22'}`,
                }}>
                <span className="text-2xl">{org.icon}</span>
                <div>
                  <div className="text-obsidian-50 text-sm font-medium">{org.label}</div>
                  <div className="text-obsidian-500 text-xs">{org.sub}</div>
                </div>
                {activeOrg === org.label && loading && (
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 border-2 border-t-transparent rounded-full animate-spin"
                    style={{ borderColor: org.accent, borderTopColor: 'transparent' }} />
                )}
              </motion.button>
            ))}
          </div>

          {/* Divider */}
          <div className="flex items-center gap-4 mb-6">
            <div className="flex-1 h-px bg-obsidian-800" />
            <span className="text-obsidian-600 text-xs font-mono">or enter manually</span>
            <div className="flex-1 h-px bg-obsidian-800" />
          </div>

          {/* Manual form */}
          <form onSubmit={e => { e.preventDefault(); doLogin(email, password) }} className="space-y-4">
            <div>
              <label className="text-obsidian-400 text-xs font-mono uppercase tracking-wider block mb-2">Email</label>
              <input value={email} onChange={e => setEmail(e.target.value)}
                type="email" placeholder="role@beer.com"
                className="input-base" required />
            </div>
            <div>
              <label className="text-obsidian-400 text-xs font-mono uppercase tracking-wider block mb-2">Password</label>
              <input value={password} onChange={e => setPassword(e.target.value)}
                type="password" placeholder="••••••••••••"
                className="input-base" required />
            </div>
            <button type="submit" disabled={loading} className="btn-gold w-full justify-center mt-2">
              {loading ? 'Authenticating...' : 'Sign In →'}
            </button>
          </form>

          {/* Hint */}
          <div className="mt-6 p-4 rounded-xl" style={{ background: 'rgba(201,148,42,0.06)', border: '1px solid rgba(201,148,42,0.15)' }}>
            <p className="text-obsidian-400 text-xs font-mono">
              <span className="text-amber-500">NOTE</span> · Each organization has a separate identity on the Hyperledger Fabric network. Permissions are enforced at the chaincode level.
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
