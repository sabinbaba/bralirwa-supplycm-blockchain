import React, { useEffect, useState } from 'react'
import { getBatches, createBatch } from '../utils/api'
import { useAuth } from '../context/AuthContext'
import { motion, AnimatePresence } from 'framer-motion'
import toast from 'react-hot-toast'

const STATUS_COLOR = {
  PRODUCED:       '#c9942a',
  IN_TRANSIT:     '#3b6fa0',
  PARTIALLY_SOLD: '#7c4a8c',
  SOLD_OUT:       '#3a3a30',
}

const BEER_TYPES = ['Lager', 'Ale', 'Stout', 'Pilsner', 'IPA', 'Wheat', 'Porter', 'Sour']

function Modal({ onClose, onCreated }) {
  const { user } = useAuth()
  const [form, setForm] = useState({
    batchId: `BATCH-${Date.now()}`,
    beerType: 'Lager',
    quantity: '',
    manufacturerId: user?.participantId || 'MFG001',
    productionDate: new Date().toISOString().split('T')[0],
    expirationDate: '',
    ingredients: { hops: '', barley: '', water: '' },
  })
  const [loading, setLoading] = useState(false)

  const f = (k, v) => setForm(p => ({ ...p, [k]: v }))
  const fi = (k, v) => setForm(p => ({ ...p, ingredients: { ...p.ingredients, [k]: v } }))

  const submit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await createBatch(form)
      toast.success('Batch recorded on the blockchain ✓')
      onCreated(); onClose()
    } catch (err) {
      toast.error(err.response?.data?.error || err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)' }}
      onClick={e => e.target === e.currentTarget && onClose()}>
      <motion.div initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 20 }}
        className="w-full max-w-lg rounded-2xl p-8"
        style={{ background: '#0f0f0c', border: '1px solid #2a2a22' }}>
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="font-display font-bold text-xl text-obsidian-50">New Beer Batch</h2>
            <p className="text-obsidian-500 text-xs font-mono mt-0.5">Will be recorded on Hyperledger Fabric</p>
          </div>
          <button onClick={onClose} className="text-obsidian-600 hover:text-obsidian-300 text-xl transition">✕</button>
        </div>

        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-obsidian-500 text-xs font-mono uppercase tracking-wider block mb-1.5">Batch ID</label>
              <input value={form.batchId} onChange={e => f('batchId', e.target.value)} className="input-base" required />
            </div>
            <div>
              <label className="text-obsidian-500 text-xs font-mono uppercase tracking-wider block mb-1.5">Beer Type</label>
              <select value={form.beerType} onChange={e => f('beerType', e.target.value)} className="input-base">
                {BEER_TYPES.map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-obsidian-500 text-xs font-mono uppercase tracking-wider block mb-1.5">Quantity (units)</label>
              <input type="number" value={form.quantity} onChange={e => f('quantity', e.target.value)} placeholder="1000" className="input-base" required />
            </div>
            <div>
              <label className="text-obsidian-500 text-xs font-mono uppercase tracking-wider block mb-1.5">Manufacturer ID</label>
              <input value={form.manufacturerId} onChange={e => f('manufacturerId', e.target.value)} className="input-base" required />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-obsidian-500 text-xs font-mono uppercase tracking-wider block mb-1.5">Production Date</label>
              <input type="date" value={form.productionDate} onChange={e => f('productionDate', e.target.value)} className="input-base" required />
            </div>
            <div>
              <label className="text-obsidian-500 text-xs font-mono uppercase tracking-wider block mb-1.5">Expiration Date</label>
              <input type="date" value={form.expirationDate} onChange={e => f('expirationDate', e.target.value)} className="input-base" required />
            </div>
          </div>

          {/* Ingredients */}
          <div>
            <label className="text-obsidian-500 text-xs font-mono uppercase tracking-wider block mb-2">Ingredients</label>
            <div className="grid grid-cols-3 gap-2">
              {['hops', 'barley', 'water'].map(ing => (
                <div key={ing}>
                  <label className="text-obsidian-600 text-xs capitalize block mb-1">{ing}</label>
                  <input value={form.ingredients[ing]} onChange={e => fi(ing, e.target.value)}
                    placeholder="e.g. 100kg" className="input-base text-xs py-2" />
                </div>
              ))}
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-ghost flex-1 justify-center">Cancel</button>
            <button type="submit" disabled={loading} className="btn-gold flex-1 justify-center">
              {loading ? 'Writing to chain...' : '⬡ Create Batch'}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  )
}

export default function BatchesPage() {
  const { user }                    = useAuth()
  const [batches, setBatches]       = useState([])
  const [loading, setLoading]       = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [search, setSearch]         = useState('')
  const [filter, setFilter]         = useState('ALL')

  const load = () => {
    setLoading(true)
    getBatches().then(setBatches).catch(e => toast.error(e.message)).finally(() => setLoading(false))
  }
  useEffect(() => { load() }, [])

  const statuses = ['ALL', ...new Set(batches.map(b => b.status))]
  const filtered = batches.filter(b =>
    (filter === 'ALL' || b.status === filter) &&
    (b.batchId.toLowerCase().includes(search.toLowerCase()) || b.beerType.toLowerCase().includes(search.toLowerCase()))
  )

  return (
    <div className="space-y-6">
      <AnimatePresence>{showCreate && <Modal onClose={() => setShowCreate(false)} onCreated={load} />}</AnimatePresence>

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-obsidian-500 text-xs font-mono uppercase tracking-wider">{batches.length} batches</p>
          <h2 className="font-display font-bold text-xl text-obsidian-50 mt-0.5">Beer Batches</h2>
        </div>
        {user?.role === 'manufacturer' && (
          <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
            onClick={() => setShowCreate(true)} className="btn-gold">
            + New Batch
          </motion.button>
        )}
      </div>

      {/* Filters */}
      <div className="flex items-center gap-4">
        <input value={search} onChange={e => setSearch(e.target.value)}
          placeholder="Search batch ID or type..."
          className="input-base max-w-xs" style={{ padding: '10px 16px' }} />
        <div className="flex gap-2">
          {statuses.map(s => (
            <button key={s} onClick={() => setFilter(s)}
              className="text-xs font-mono px-3 py-1.5 rounded-lg transition"
              style={{
                background: filter === s ? (STATUS_COLOR[s] || '#c9942a') + '22' : '#0f0f0c',
                border: `1px solid ${filter === s ? (STATUS_COLOR[s] || '#c9942a') + '66' : '#1e1e18'}`,
                color: filter === s ? (STATUS_COLOR[s] || '#c9942a') : '#635e52',
              }}>
              {s.replace(/_/g, ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="text-center py-20 text-obsidian-600 animate-pulse font-mono text-sm">Loading from ledger...</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20">
          <div className="text-4xl mb-3">⬡</div>
          <p className="text-obsidian-500 font-mono text-sm">No batches found</p>
        </div>
      ) : (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          className="rounded-2xl overflow-hidden" style={{ border: '1px solid #1e1e18' }}>
          <table className="w-full text-sm">
            <thead style={{ background: '#0c0c09' }}>
              <tr className="text-obsidian-600 font-mono text-xs uppercase tracking-wider">
                {['Batch ID', 'Type', 'Quantity', 'Location', 'Owner', 'Status', 'Expires'].map(h => (
                  <th key={h} className="text-left px-5 py-3">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((b, i) => (
                <tr key={b.batchId}
                  className="border-t transition-colors duration-100 hover:bg-obsidian-900/30"
                  style={{ borderColor: '#141410', background: i % 2 === 0 ? '#0a0a08' : '#0c0c0a' }}>
                  <td className="px-5 py-3.5 font-mono text-xs" style={{ color: '#c9942a' }}>{b.batchId}</td>
                  <td className="px-5 py-3.5 text-obsidian-200 capitalize">{b.beerType}</td>
                  <td className="px-5 py-3.5 font-mono text-obsidian-300">{b.quantity.toLocaleString()}</td>
                  <td className="px-5 py-3.5 text-obsidian-400 capitalize text-xs">{b.currentLocation}</td>
                  <td className="px-5 py-3.5 font-mono text-obsidian-500 text-xs">{b.currentOwnerId}</td>
                  <td className="px-5 py-3.5">
                    <span className="text-xs font-mono px-2.5 py-1 rounded-lg"
                      style={{ background: `${STATUS_COLOR[b.status] || '#666'}15`, color: STATUS_COLOR[b.status] || '#666' }}>
                      {b.status?.replace(/_/g, ' ')}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-obsidian-500 text-xs font-mono">{b.expirationDate}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </motion.div>
      )}
    </div>
  )
}
