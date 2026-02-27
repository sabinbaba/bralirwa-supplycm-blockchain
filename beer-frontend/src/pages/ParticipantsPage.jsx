import React, { useEffect, useState } from 'react'
import { getParticipants, registerParticipant } from '../utils/api'
import { motion, AnimatePresence } from 'framer-motion'
import toast from 'react-hot-toast'

const ROLE_CONFIG = {
  supplier:     { icon: '🌾', color: '#4a7c59',  label: 'Supplier'     },
  manufacturer: { icon: '🏭', color: '#c9942a',  label: 'Manufacturer' },
  distributor:  { icon: '🚚', color: '#3b6fa0',  label: 'Distributor'  },
  retailer:     { icon: '🏪', color: '#7c4a8c',  label: 'Retailer'     },
}

export default function ParticipantsPage() {
  const [participants, setParticipants] = useState([])
  const [loading, setLoading]           = useState(true)
  const [showForm, setShowForm]         = useState(false)
  const [form, setForm]                 = useState({ participantId: '', name: '', role: 'supplier', contactInfo: '' })
  const [submitting, setSubmitting]     = useState(false)

  const load = () => getParticipants().then(setParticipants).catch(console.error).finally(() => setLoading(false))
  useEffect(() => { load() }, [])

  const f = (k, v) => setForm(p => ({ ...p, [k]: v }))

  const submit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      await registerParticipant(form)
      toast.success('Participant registered on-chain ✓')
      setShowForm(false)
      setForm({ participantId: '', name: '', role: 'supplier', contactInfo: '' })
      load()
    } catch (err) {
      toast.error(err.response?.data?.error || err.message)
    } finally {
      setSubmitting(false)
    }
  }

  const grouped = Object.entries(ROLE_CONFIG).map(([role, cfg]) => ({
    ...cfg, role,
    members: participants.filter(p => p.role === role)
  }))

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-obsidian-500 text-xs font-mono uppercase tracking-wider">{participants.length} on-chain</p>
          <h2 className="font-display font-bold text-xl text-obsidian-50 mt-0.5">Network Participants</h2>
        </div>
        <button onClick={() => setShowForm(!showForm)} className={showForm ? 'btn-ghost' : 'btn-gold'}>
          {showForm ? 'Cancel' : '+ Register Participant'}
        </button>
      </div>

      {/* Register form */}
      <AnimatePresence>
        {showForm && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
            <div className="rounded-2xl p-6" style={{ background: '#0f0f0c', border: '1px solid #2a2a22' }}>
              <h3 className="font-display font-semibold text-obsidian-100 mb-4">Register New Participant</h3>
              <form onSubmit={submit} className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-obsidian-500 text-xs font-mono uppercase tracking-wider block mb-1.5">ID</label>
                  <input value={form.participantId} onChange={e => f('participantId', e.target.value)}
                    placeholder="e.g. SUP002" className="input-base" required />
                </div>
                <div>
                  <label className="text-obsidian-500 text-xs font-mono uppercase tracking-wider block mb-1.5">Name</label>
                  <input value={form.name} onChange={e => f('name', e.target.value)}
                    placeholder="Organization name" className="input-base" required />
                </div>
                <div>
                  <label className="text-obsidian-500 text-xs font-mono uppercase tracking-wider block mb-1.5">Role</label>
                  <select value={form.role} onChange={e => f('role', e.target.value)} className="input-base">
                    {Object.entries(ROLE_CONFIG).map(([r, cfg]) => (
                      <option key={r} value={r}>{cfg.icon} {cfg.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-obsidian-500 text-xs font-mono uppercase tracking-wider block mb-1.5">Contact</label>
                  <input value={form.contactInfo} onChange={e => f('contactInfo', e.target.value)}
                    placeholder="email@example.com" className="input-base" required />
                </div>
                <div className="col-span-2">
                  <button type="submit" disabled={submitting} className="btn-gold">
                    {submitting ? 'Writing to chain...' : '✓ Register on Blockchain'}
                  </button>
                </div>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Participants by role */}
      {loading ? (
        <div className="text-center py-16 text-obsidian-600 font-mono text-sm animate-pulse">Loading participants...</div>
      ) : (
        <div className="space-y-6">
          {grouped.map(group => (
            <div key={group.role}>
              <div className="flex items-center gap-3 mb-3">
                <span className="text-xl">{group.icon}</span>
                <span className="font-mono text-xs uppercase tracking-wider" style={{ color: group.color }}>{group.label}s</span>
                <div className="flex-1 h-px" style={{ background: `${group.color}22` }} />
                <span className="text-obsidian-600 text-xs font-mono">{group.members.length}</span>
              </div>
              {group.members.length === 0 ? (
                <p className="text-obsidian-700 text-xs font-mono pl-8">No {group.label.toLowerCase()}s registered</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                  {group.members.map((p, i) => (
                    <motion.div key={p.participantId}
                      initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
                      className="rounded-xl p-5 relative overflow-hidden"
                      style={{ background: '#0f0f0c', border: `1px solid ${group.color}22` }}>
                      <div className="absolute top-0 right-0 w-16 h-16 rounded-full opacity-5 -translate-y-4 translate-x-4"
                        style={{ background: group.color }} />
                      <div className="flex items-start justify-between mb-3">
                        <span className="text-2xl">{group.icon}</span>
                        <span className="text-xs font-mono px-2 py-0.5 rounded"
                          style={{ background: `${group.color}18`, color: group.color }}>
                          {p.participantId}
                        </span>
                      </div>
                      <div className="font-semibold text-obsidian-100 text-sm">{p.name}</div>
                      <div className="mt-3 pt-3 space-y-1.5" style={{ borderTop: '1px solid #1a1a16' }}>
                        {[
                          ['MSP',     p.mspId],
                          ['Contact', p.contactInfo],
                          ['Since',   new Date(p.registeredAt).toLocaleDateString()],
                        ].map(([k, v]) => (
                          <div key={k} className="flex justify-between text-xs">
                            <span className="text-obsidian-600 font-mono">{k}</span>
                            <span className="text-obsidian-400">{v}</span>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
