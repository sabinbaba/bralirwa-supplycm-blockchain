import React, { useState, useEffect } from 'react'
import { getBatchHistory, getBatches } from '../utils/api'
import { motion, AnimatePresence } from 'framer-motion'
import toast from 'react-hot-toast'

const STATUS_COLOR = {
  PRODUCED: '#c9942a', IN_TRANSIT: '#3b6fa0', PARTIALLY_SOLD: '#7c4a8c', SOLD_OUT: '#3a3a30',
}

export default function AuditPage() {
  const [batchId, setBatchId] = useState('')
  const [history, setHistory] = useState([])
  const [batches, setBatches] = useState([])
  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(false)

  useEffect(() => { getBatches().then(setBatches).catch(console.error) }, [])

  const search = async (id) => {
    const q = id || batchId
    if (!q.trim()) return
    setBatchId(q)
    setLoading(true)
    try {
      const result = await getBatchHistory(q.trim())
      setHistory(result)
      setSearched(true)
    } catch {
      toast.error('Batch not found on the ledger')
      setHistory([])
      setSearched(true)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-obsidian-500 text-xs font-mono uppercase tracking-wider">Blockchain</p>
        <h2 className="font-display font-bold text-xl text-obsidian-50 mt-0.5">Audit Trail</h2>
      </div>

      {/* Search box */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl p-6" style={{ background: '#0f0f0c', border: '1px solid #1e1e18' }}>
        <div className="flex gap-3">
          <input value={batchId} onChange={e => setBatchId(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && search()}
            placeholder="Enter Batch ID  e.g. BATCH-1234567890"
            className="input-base flex-1" />
          <button onClick={() => search()} disabled={loading} className="btn-gold px-8">
            {loading ? '...' : '⌖ Search'}
          </button>
        </div>

        {batches.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-4 items-center">
            <span className="text-obsidian-600 text-xs font-mono">Quick:</span>
            {batches.slice(0, 8).map(b => (
              <button key={b.batchId} onClick={() => search(b.batchId)}
                className="text-xs font-mono px-3 py-1 rounded-lg transition hover:bg-amber-900/20"
                style={{ background: '#141410', border: '1px solid #2a2a22', color: '#c9942a' }}>
                {b.batchId}
              </button>
            ))}
          </div>
        )}
      </motion.div>

      {/* No results */}
      {searched && history.length === 0 && !loading && (
        <div className="text-center py-16 text-obsidian-600 font-mono text-sm">
          No history found for "{batchId}"
        </div>
      )}

      {/* Timeline */}
      <AnimatePresence>
        {history.length > 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-obsidian-400 text-sm font-mono">
                <span className="text-amber-500">{history.length}</span> transactions for{' '}
                <span style={{ color: '#c9942a' }}>{batchId}</span>
              </p>
              <p className="text-obsidian-600 text-xs font-mono">newest → oldest</p>
            </div>

            <div className="relative pl-8">
              {/* Vertical line */}
              <div className="absolute left-3 top-0 bottom-0 w-px" style={{ background: '#1e1e18' }} />

              <div className="space-y-4">
                {history.map((record, idx) => (
                  <motion.div key={record.txId}
                    initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.04 }}
                    className="relative">

                    {/* Dot */}
                    <div className="absolute -left-5 top-4 w-4 h-4 rounded-full flex items-center justify-center"
                      style={{
                        background: idx === 0 ? '#c9942a' : '#141410',
                        border: `2px solid ${idx === 0 ? '#c9942a' : '#2a2a22'}`,
                      }}>
                      {idx === 0 && <div className="w-1.5 h-1.5 rounded-full bg-obsidian-900" />}
                    </div>

                    <div className="rounded-2xl p-5" style={{ background: '#0f0f0c', border: `1px solid ${idx === 0 ? '#2a2218' : '#1a1a14'}` }}>
                      {/* TX header */}
                      <div className="flex items-start justify-between mb-4">
                        <div>
                          <div className="font-mono text-xs text-obsidian-500 truncate max-w-xs">
                            {record.txId}
                          </div>
                          <div className="font-mono text-xs text-obsidian-600 mt-0.5">
                            {record.timestamp
                              ? new Date(record.timestamp.seconds * 1000).toLocaleString()
                              : '—'}
                          </div>
                        </div>
                        <div className="flex gap-2">
                          {idx === 0 && (
                            <span className="text-xs font-mono px-2 py-0.5 rounded"
                              style={{ background: '#c9942a22', color: '#c9942a' }}>LATEST</span>
                          )}
                          {record.isDelete && (
                            <span className="text-xs font-mono px-2 py-0.5 rounded"
                              style={{ background: '#ff444422', color: '#ff6666' }}>DELETED</span>
                          )}
                        </div>
                      </div>

                      {/* State data */}
                      {record.value && (
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-3 pt-4"
                          style={{ borderTop: '1px solid #1a1a14' }}>
                          {[
                            ['Status',    record.value.status, STATUS_COLOR[record.value.status]],
                            ['Location',  record.value.currentLocation, null],
                            ['Owner',     record.value.currentOwnerId, null],
                            ['Quantity',  record.value.quantity?.toLocaleString(), '#4a7c59'],
                            ['Beer Type', record.value.beerType, null],
                            ['MSP',       record.value.mspId, null],
                          ].map(([label, val, color]) => val && (
                            <div key={label}>
                              <div className="text-obsidian-600 text-xs font-mono uppercase tracking-wider">{label}</div>
                              <div className="text-sm mt-0.5 capitalize" style={{ color: color || '#a89f8c' }}>{val}</div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
