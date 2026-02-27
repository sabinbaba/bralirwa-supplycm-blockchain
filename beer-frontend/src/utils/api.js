import axios from 'axios'

const api = axios.create({ baseURL: '/api' })

api.interceptors.request.use(config => {
  const token = localStorage.getItem('bsc_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  r => r,
  err => { throw err }
)

// Batches
export const getBatches      = ()         => api.get('/batches').then(r => r.data)
export const getMyBatches    = ()         => api.get('/batches/mine').then(r => r.data)
export const getBatch        = (id)       => api.get(`/batches/${id}`).then(r => r.data)
export const getBatchHistory = (id)       => api.get(`/batches/${id}/history`).then(r => r.data)
export const createBatch     = (data)     => api.post('/batches', data).then(r => r.data)
export const transferBatch   = (id, data) => api.put(`/batches/${id}/transfer`, data).then(r => r.data)
export const updateBatch     = (id, data) => api.put(`/batches/${id}`, data).then(r => r.data)
export const recordSale      = (id, data) => api.post(`/batches/${id}/sale`, data).then(r => r.data)

// Participants
export const getParticipants     = ()    => api.get('/participants').then(r => r.data)
export const getParticipant      = (id)  => api.get(`/participants/${id}`).then(r => r.data)
export const registerParticipant = (d)   => api.post('/participants', d).then(r => r.data)

export default api
