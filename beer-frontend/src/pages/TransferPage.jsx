import React, { useEffect, useState } from 'react'
import { getBatches, getParticipants, transferBatch, recordSale } from '../utils/api'
import { useAuth } from '../context/AuthContext'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'

const FLOW = [
  { role: 'supplier',     icon: '🌾', label: 'Supplier',     color: '#4a7c59' },
  { icon: '→', label: '', color: '#2a2a22' },
  { role: 'manufacturer', icon: '🏭', label: 'Manufacturer',  color: '#c9942a' },
  { icon: '→', label: '', color: '#2a2a22' },
  { role: 'distributor',  icon: '🚚', label: 'Distributor',   color: '#3b6fa0' },
  { icon: '→', label: '', color: '#2a2a22' },
  { role: 'retailer',     icon: '🏪', label: 'Retailer',      color: '#7c4a8c' },
]

export default function TransferPage() {
  const { user }                      = useAuth()
  const [batches, setBatches]         = useState([])
  const [participants, setParticipants] = useState([])
  const [loading, setLoading]         = useState(true)
  const [selBatch, setSelBatch]       = useState('')
  const [selTo, setSelTo]             = useState('')
  const [transferring, setTransferring] = useState(false)
  const [saleBatch, setSaleBatch]     = useState('')
  const [saleQty, setSaleQty]         = useState('')
  const [selling, setSelling]         = useState(false)

  const reload = () => Promise.all([getBatches(), getParticipants()])
    .then(([b, p]) => { setBatches(b); setParticipants(p) })
    .catch(console.error)
    .finally(() => setLoading(false))

  useEffect(() => { reload() }, [])

  const myBatches    = batches.filter(b => b.mspId === user?.mspId && b.status !== 'SOLD_OUT')
  const targetRole   = user?.role === 'manufacturer' ? 'distributor' : 'retailer'
  const validTargets = participants.filter(p => p.role === targetRole)

  const doTransfer = async (e) => {
    e.preventDefault()
    setTransferring(true)
    try {
      await transferBatch(selBatch, { toParticipantId: selTo })
      toast.success('Transfer committed to blockchain ✓')
      setSelBatch(''); setSelTo('')
      reload()
    } catch (err) {
      toast.error(err.response?.data?.error || err.message)
    } finally {
      setTransferring(false)
    }
  }

  const doSale = async (e) => {
    e.preventDefault()
    setSelling(true)
    try {
      await recordSale(saleBatch, { quantitySold: parseInt(saleQty), saleInfo: {} })
      toast.success('Sale recorded on blockchain ✓')
      setSaleBatch(''); setSaleQty('')
      reload()
    } catch (err) {
      toast.error(err.response?.data?.error || err.message)
    } finally {
      setSelling(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-obsidian-500 text-xs font-mono uppercase tracking-wider">Supply Chain</p>
        <h2 className="font-display font-bold text-xl text-obsidian-50 mt-0.5">Transfers & Sales</h2>
      </div>

      {/* Flow diagram */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl p-6" style={{ background: '#0f0f0c', border: '1px solid #1e1e18' }}>
        <p className="text-obsidian-600 text-xs font-mono uppercase tracking-wider mb-4">Chain of custody</p>
        <div className="flex items-center gap-2">
          {FLOW.map((s, i) => (
            <React.Fragment key={i}>
              {s.label ? (
                <div className="flex-1 flex flex-col items-center gap-2">
                  <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-xl"
                    style={{
                      background: `${s.color}18`,
                      border: `1px solid ${s.color}${user?.role === s.role ? 'aa' : '33'}`,
                      boxShadow: user?.role === s.role ? `0 0 20px ${s.color}33` : 'none',
                    }}>
                    {s.icon}
                  </div>
                  <span className="text-xs font-mono" style={{ color: user?.role === s.role ? s.color : '#3a3a30' }}>
                    {s.label}
                  </span>
                </div>
              ) : (
                <div className="text-obsidian-700 text-lg">→</div>
              )}
            </React.Fragment>
          ))}
        </div>
      </motion.div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {/* Transfer form */}
        {(user?.role === 'manufacturer' || user?.role === 'distributor') && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
            className="rounded-2xl p-6" style={{ background: '#0f0f0c', border: '1px solid #1e1e18' }}>
            <p className="text-obsidian-500 text-xs font-mono uppercase tracking-wider mb-1">Action</p>
            <h3 className="font-display font-semibold text-obsidian-100 mb-5">
              Transfer to {user?.role === 'manufacturer' ? 'Distributor' : 'Retailer'}
            </h3>
            {myBatches.length === 0 ? (
              <div className="text-center py-10 text-obsidian-600 text-sm font-mono">No eligible batches</div>
            ) : (
              <form onSubmit={doTransfer} className="space-y-4">
                <div>
                  <label className="text-obsidian-500 text-xs font-mono block mb-1.5">Select Batch</label>
                  <select value={selBatch} onChange={e => setSelBatch(e.target.value)} className="input-base" required>
                    <option value="">-- choose batch --</option>
                    {myBatches.map(b => (
                      <option key={b.batchId} value={b.batchId}>
                        {b.batchId} · {b.beerType} · {b.quantity.toLocaleString()} units
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-obsidian-500 text-xs font-mono block mb-1.5">Recipient</label>
                  <select value={selTo} onChange={e => setSelTo(e.target.value)} className="input-base" required>
                    <option value="">-- choose recipient --</option>
                    {validTargets.map(p => (
                      <option key={p.participantId} value={p.participantId}>
                        {p.name} · {p.participantId}
                      </option>
                    ))}
                  </select>
                </div>
                <button type="submit" disabled={transferring} className="btn-gold w-full justify-center"
                  style={{ background: 'linear-gradient(135deg, #5b9bd5, #3b6fa0)' }}>
                  {transferring ? 'Submitting...' : '⇄ Submit Transfer'}
                </button>
              </form>
            )}
          </motion.div>
        )}

        {/* Sale form */}
        {user?.role === 'retailer' && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
            className="rounded-2xl p-6" style={{ background: '#0f0f0c', border: '1px solid #1e1e18' }}>
            <p className="text-obsidian-500 text-xs font-mono uppercase tracking-wider mb-1">Action</p>
            <h3 className="font-display font-semibold text-obsidian-100 mb-5">Record Sale</h3>
            {myBatches.length === 0 ? (
              <div className="text-center py-10 text-obsidian-600 text-sm font-mono">No inventory available</div>
            ) : (
              <form onSubmit={doSale} className="space-y-4">
                <div>
                  <label className="text-obsidian-500 text-xs font-mono block mb-1.5">Select Batch</label>
                  <select value={saleBatch} onChange={e => setSaleBatch(e.target.value)} className="input-base" required>
                    <option value="">-- choose batch --</option>
                    {myBatches.map(b => (
                      <option key={b.batchId} value={b.batchId}>
                        {b.batchId} · {b.quantity.toLocaleString()} units left
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-obsidian-500 text-xs font-mono block mb-1.5">Quantity Sold</label>
                  <input type="number" value={saleQty} onChange={e => setSaleQty(e.target.value)}
                    placeholder="e.g. 50" className="input-base" required />
                </div>
                <button type="submit" disabled={selling} className="btn-gold w-full justify-center"
                  style={{ background: 'linear-gradient(135deg, #9b6ab0, #7c4a8c)' }}>
                  {selling ? 'Recording...' : '💰 Record Sale'}
                </button>
              </form>
            )}
          </motion.div>
        )}

        {/* Batch status overview */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
          className="rounded-2xl p-6" style={{ background: '#0f0f0c', border: '1px solid #1e1e18' }}>
          <p className="text-obsidian-500 text-xs font-mono uppercase tracking-wider mb-1">Overview</p>
          <h3 className="font-display font-semibold text-obsidian-100 mb-4">All Batches</h3>
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {batches.map(b => (
              <div key={b.batchId} className="flex items-center justify-between px-4 py-3 rounded-xl"
                style={{ background: '#141410', border: '1px solid #1e1e18' }}>
                <div>
                  <span className="font-mono text-xs" style={{ color: '#c9942a' }}>{b.batchId}</span>
                  <div className="text-obsidian-400 text-xs mt-0.5">{b.beerType} · {b.quantity.toLocaleString()} units</div>
                </div>
                <div className="text-right">
                  <div className="text-obsidian-500 text-xs capitalize">{b.currentLocation}</div>
                </div>
              </div>
            ))}
            {batches.length === 0 && <div className="text-obsidian-600 text-sm font-mono text-center py-6">No batches</div>}
          </div>
        </motion.div>
      </div>
    </div>
  )
}
