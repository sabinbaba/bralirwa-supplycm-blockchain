import React, { useEffect, useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, AreaChart, Area, PieChart, Pie, Cell } from 'recharts'
import { getBatches, getParticipants } from '../utils/api'
import { useAuth } from '../context/AuthContext'
import { motion } from 'framer-motion'

const STATUS_COLOR = {
  PRODUCED:       '#c9942a',
  IN_TRANSIT:     '#3b6fa0',
  PARTIALLY_SOLD: '#7c4a8c',
  SOLD_OUT:       '#3a3a30',
}

const card = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0 } }
const container = { hidden: {}, show: { transition: { staggerChildren: 0.07 } } }

function StatCard({ label, value, sub, accent, icon }) {
  return (
    <motion.div variants={card}
      className="rounded-2xl p-6 relative overflow-hidden"
      style={{ background: '#0f0f0c', border: '1px solid #1e1e18' }}>
      <div className="absolute top-0 right-0 w-24 h-24 rounded-full opacity-10 -translate-y-6 translate-x-6"
        style={{ background: accent }} />
      <div className="text-2xl mb-3">{icon}</div>
      <div className="font-display font-black text-3xl" style={{ color: accent }}>{value}</div>
      <div className="text-obsidian-200 text-sm font-medium mt-0.5">{label}</div>
      {sub && <div className="text-obsidian-500 text-xs mt-1">{sub}</div>}
    </motion.div>
  )
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="px-3 py-2 rounded-lg text-xs" style={{ background: '#151512', border: '1px solid #2a2a22' }}>
      <div className="text-obsidian-400 mb-1">{label}</div>
      <div className="text-amber-400 font-mono font-semibold">{payload[0].value}</div>
    </div>
  )
}

export default function DashboardPage() {
  const { user }              = useAuth()
  const [batches, setBatches] = useState([])
  const [parts, setParts]     = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([getBatches(), getParticipants()])
      .then(([b, p]) => { setBatches(b); setParts(p) })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  const totalQty  = batches.reduce((s, b) => s + b.quantity, 0)
  const inTransit = batches.filter(b => b.status === 'IN_TRANSIT').length

  const typeData = Object.entries(
    batches.reduce((acc, b) => { acc[b.beerType] = (acc[b.beerType] || 0) + 1; return acc }, {})
  ).map(([name, value]) => ({ name, value }))

  const statusData = Object.entries(STATUS_COLOR)
    .map(name => ({ name: name[0], value: batches.filter(b => b.status === name[0]).length }))
    .filter(d => d.value > 0)

  // Fake timeline data for area chart
  const timelineData = batches.slice(-10).map((b, i) => ({
    t: `T${i + 1}`,
    qty: b.quantity,
  }))

  if (loading) return (
    <div className="flex items-center justify-center h-full">
      <div className="font-display text-2xl text-obsidian-600 animate-pulse">Loading ledger data...</div>
    </div>
  )

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      {/* Welcome */}
      <motion.div variants={card}>
        <p className="text-obsidian-400 text-xs font-mono uppercase tracking-widest mb-1">Welcome back</p>
        <h2 className="font-display font-bold text-2xl text-obsidian-50">
          {user?.name} <span className="text-obsidian-500 font-normal text-lg">·</span>{' '}
          <span className="text-gold-gradient capitalize">{user?.role}</span>
        </h2>
      </motion.div>

      {/* Stats */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard icon="⬡" label="Total Batches"  value={batches.length}          accent="#c9942a" sub="on the ledger" />
        <StatCard icon="📦" label="Total Units"    value={totalQty.toLocaleString()} accent="#4a7c59" sub="across all batches" />
        <StatCard icon="⇄"  label="In Transit"    value={inTransit}               accent="#3b6fa0" sub="being shipped" />
        <StatCard icon="◉"  label="Participants"  value={parts.length}            accent="#7c4a8c" sub="registered on-chain" />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        {/* Area chart */}
        <motion.div variants={card} className="xl:col-span-2 rounded-2xl p-6"
          style={{ background: '#0f0f0c', border: '1px solid #1e1e18' }}>
          <p className="text-obsidian-500 text-xs font-mono uppercase tracking-wider mb-1">Batch Quantities</p>
          <p className="text-obsidian-100 font-display font-semibold text-base mb-5">Recent ledger entries</p>
          <ResponsiveContainer width="100%" height={180}>
            <AreaChart data={timelineData}>
              <defs>
                <linearGradient id="qtyGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#c9942a" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#c9942a" stopOpacity={0}   />
                </linearGradient>
              </defs>
              <XAxis dataKey="t" stroke="#2a2a22" tick={{ fill: '#3a3a30', fontSize: 11, fontFamily: 'JetBrains Mono' }} />
              <YAxis stroke="#2a2a22" tick={{ fill: '#3a3a30', fontSize: 11, fontFamily: 'JetBrains Mono' }} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="qty" stroke="#c9942a" strokeWidth={2} fill="url(#qtyGrad)" />
            </AreaChart>
          </ResponsiveContainer>
        </motion.div>

        {/* Status pie */}
        <motion.div variants={card} className="rounded-2xl p-6"
          style={{ background: '#0f0f0c', border: '1px solid #1e1e18' }}>
          <p className="text-obsidian-500 text-xs font-mono uppercase tracking-wider mb-1">Batch Status</p>
          <p className="text-obsidian-100 font-display font-semibold text-base mb-4">Distribution</p>
          {statusData.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={140}>
                <PieChart>
                  <Pie data={statusData} dataKey="value" cx="50%" cy="50%" outerRadius={60} innerRadius={35}>
                    {statusData.map(e => <Cell key={e.name} fill={STATUS_COLOR[e.name]} />)}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-1.5 mt-3">
                {statusData.map(d => (
                  <div key={d.name} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-sm" style={{ background: STATUS_COLOR[d.name] }} />
                      <span className="text-obsidian-400 font-mono">{d.name.replace(/_/g, ' ')}</span>
                    </div>
                    <span className="text-obsidian-200 font-mono font-semibold">{d.value}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="h-40 flex items-center justify-center text-obsidian-600 text-sm">No data yet</div>
          )}
        </motion.div>
      </div>

      {/* Beer type bar + recent table */}
      <div className="grid grid-cols-1 xl:grid-cols-5 gap-4">
        <motion.div variants={card} className="xl:col-span-2 rounded-2xl p-6"
          style={{ background: '#0f0f0c', border: '1px solid #1e1e18' }}>
          <p className="text-obsidian-500 text-xs font-mono uppercase tracking-wider mb-1">By Type</p>
          <p className="text-obsidian-100 font-display font-semibold text-base mb-5">Beer varieties</p>
          {typeData.length > 0 ? (
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={typeData} layout="vertical">
                <XAxis type="number" stroke="#2a2a22" tick={{ fill: '#3a3a30', fontSize: 11 }} />
                <YAxis type="category" dataKey="name" stroke="#2a2a22" tick={{ fill: '#a89f8c', fontSize: 12 }} width={60} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="value" fill="#c9942a" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-40 flex items-center justify-center text-obsidian-600 text-sm">No batches yet</div>
          )}
        </motion.div>

        {/* Recent batches */}
        <motion.div variants={card} className="xl:col-span-3 rounded-2xl p-6"
          style={{ background: '#0f0f0c', border: '1px solid #1e1e18' }}>
          <p className="text-obsidian-500 text-xs font-mono uppercase tracking-wider mb-1">Ledger</p>
          <p className="text-obsidian-100 font-display font-semibold text-base mb-4">Recent batches</p>
          {batches.length > 0 ? (
            <div className="space-y-2">
              {batches.slice(0, 6).map(b => (
                <div key={b.batchId} className="flex items-center justify-between py-2.5 border-b last:border-0"
                  style={{ borderColor: '#1a1a16' }}>
                  <div>
                    <span className="font-mono text-xs" style={{ color: '#c9942a' }}>{b.batchId}</span>
                    <span className="text-obsidian-400 text-xs ml-2">· {b.beerType}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-obsidian-300 text-xs font-mono">{b.quantity.toLocaleString()} units</span>
                    <span className="text-xs px-2 py-0.5 rounded font-mono"
                      style={{ background: `${STATUS_COLOR[b.status]}18`, color: STATUS_COLOR[b.status] }}>
                      {b.status?.replace(/_/g, ' ')}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="h-40 flex items-center justify-center text-obsidian-600 text-sm">No batches on the ledger</div>
          )}
        </motion.div>
      </div>
    </motion.div>
  )
}
