const API_URL = import.meta.env.VITE_API_URL
const TOKEN_KEY = 'autt_token'

export function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token)
  else localStorage.removeItem(TOKEN_KEY)
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY)
}

export async function apiFetch(path, { method = 'GET', body, auth = true } = {}) {
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData
  const headers = {
    Accept: 'application/json',
  }
  if (body !== undefined && !isFormData) headers['Content-Type'] = 'application/json'
  if (auth) {
    const token = getToken()
    if (token) headers.Authorization = `Bearer ${token}`
  }

  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body:
      body === undefined
        ? undefined
        : isFormData
        ? body
        : JSON.stringify(body),
  })

  if (res.status === 204) return null

  let data = null
  const text = await res.text()
  if (text) {
    try { data = JSON.parse(text) } catch { data = { message: text } }
  }

  if (!res.ok) {
    const err = new Error(data?.message || `Erreur ${res.status}`)
    err.status = res.status
    err.errors = data?.errors
    err.data = data
    throw err
  }

  return data
}

function buildQuery(params) {
  if (!params) return ''
  const entries = Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '')
  if (!entries.length) return ''
  const qs = new URLSearchParams(entries).toString()
  return `?${qs}`
}

function unwrap(res) {
  return res?.data ?? res
}

export const departementsApi = {
  list: async () => unwrap(await apiFetch('/departements')),
  create: async (payload) => unwrap(await apiFetch('/departements', { method: 'POST', body: payload })),
  update: async (id, payload) => unwrap(await apiFetch(`/departements/${id}`, { method: 'PUT', body: payload })),
  remove: (id) => apiFetch(`/departements/${id}`, { method: 'DELETE' }),
}

export const divisionsApi = {
  list: async (params) => unwrap(await apiFetch(`/divisions${buildQuery(params)}`)),
  create: async (payload) => unwrap(await apiFetch('/divisions', { method: 'POST', body: payload })),
  update: async (id, payload) => unwrap(await apiFetch(`/divisions/${id}`, { method: 'PUT', body: payload })),
  remove: (id) => apiFetch(`/divisions/${id}`, { method: 'DELETE' }),
}

export const servicesApi = {
  list: async (params) => unwrap(await apiFetch(`/services${buildQuery(params)}`)),
  create: async (payload) => unwrap(await apiFetch('/services', { method: 'POST', body: payload })),
  update: async (id, payload) => unwrap(await apiFetch(`/services/${id}`, { method: 'PUT', body: payload })),
  remove: (id) => apiFetch(`/services/${id}`, { method: 'DELETE' }),
}

export const congesApi = {
  list: ({ scope = 'mine', statut, page } = {}) =>
    apiFetch(`/conges${buildQuery({ scope, statut, page })}`),
  get: async (id) => unwrap(await apiFetch(`/conges/${id}`)),
  create: async (payload) =>
    unwrap(await apiFetch('/conges', { method: 'POST', body: payload })),
  valider: async (id, payload = {}) =>
    unwrap(await apiFetch(`/conges/${id}/valider`, { method: 'POST', body: payload })),
  refuser: async (id, payload = {}) =>
    unwrap(await apiFetch(`/conges/${id}/refuser`, { method: 'POST', body: payload })),
  annuler: async (id) =>
    unwrap(await apiFetch(`/conges/${id}/annuler`, { method: 'POST', body: {} })),
}

export const usersApi = {
  list: async () => unwrap(await apiFetch('/users?minimal=1')),
}

export const employesApi = {
  list: (params) => apiFetch(`/users${buildQuery(params)}`),
  get: async (id) => unwrap(await apiFetch(`/users/${id}`)),
  create: async (payload) =>
    unwrap(await apiFetch('/users', { method: 'POST', body: payload })),
  update: async (id, payload) =>
    unwrap(await apiFetch(`/users/${id}`, { method: 'PUT', body: payload })),
  remove: (id) => apiFetch(`/users/${id}`, { method: 'DELETE' }),
  toggleActif: async (id) =>
    unwrap(await apiFetch(`/users/${id}/toggle-actif`, { method: 'POST', body: {} })),
  resetPassword: async (id) =>
    apiFetch(`/users/${id}/reset-password`, { method: 'POST', body: {} }),
  import: async (file) => {
    const fd = new FormData()
    fd.append('file', file)
    return apiFetch('/users/import', { method: 'POST', body: fd })
  },
  downloadTemplate: async () => {
    const token = getToken()
    const res = await fetch(`${API_URL}/users/import/template`, {
      headers: {
        Accept: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    })
    if (!res.ok) throw new Error(`Erreur ${res.status}`)
    const blob = await res.blob()
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'modele_import_employes.xlsx'
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  },
}

export const rolesApi = {
  list: async () => unwrap(await apiFetch('/roles')),
}

export const pointageApi = {
  pointer: async () =>
    unwrap(await apiFetch('/pointage/pointer', { method: 'POST', body: {} })),
  scan: async (matricule) => {
    const res = await apiFetch('/pointage/scan', { method: 'POST', body: { matricule } })
    return { ...(res?.data ?? {}), sens: res?.sens }
  },
  monStatut: async () => {
    const res = await apiFetch('/pointage/mon-statut')
    return res?.data ?? null
  },
  list: ({ date, date_debut, date_fin, user_id, search, page } = {}) =>
    apiFetch(`/pointage${buildQuery({ date, date_debut, date_fin, user_id, search, page })}`),
}

export const retardsApi = {
  list: ({ date, user_id, justifie, page } = {}) =>
    apiFetch(`/retards${buildQuery({ date, user_id, justifie, page })}`),
  justifier: async (id) =>
    unwrap(await apiFetch(`/retards/${id}/justifier`, { method: 'POST', body: {} })),
}

export const absencesApi = {
  list: ({ date, user_id, type, page } = {}) =>
    apiFetch(`/absences${buildQuery({ date, user_id, type, page })}`),
  create: async (payload) =>
    unwrap(await apiFetch('/absences', { method: 'POST', body: payload })),
  justifier: async (id, motif) =>
    unwrap(await apiFetch(`/absences/${id}/justifier`, { method: 'POST', body: { motif } })),
}

export const statistiquesApi = {
  get: (params) => apiFetch(`/statistiques${buildQuery(params)}`),
}

export const rapportsApi = {
  export: async ({ type, format, ...filters }) => {
    const qs = buildQuery({ type, format, ...filters })
    const token = getToken()
    const res = await fetch(`${API_URL}/rapports/export${qs}`, {
      method: 'GET',
      headers: {
        Accept: format === 'pdf' ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    })
    if (!res.ok) {
      const text = await res.text()
      let msg = `Erreur ${res.status}`
      try { msg = JSON.parse(text)?.message || msg } catch { /* ignore */ }
      throw new Error(msg)
    }
    const blob = await res.blob()
    const cd = res.headers.get('Content-Disposition') || ''
    const match = cd.match(/filename="?([^"]+)"?/i)
    const stamp = new Date().toISOString().slice(0, 10)
    const ext = format === 'pdf' ? 'pdf' : 'xlsx'
    const filename = match?.[1] || `rapport_${type}_${stamp}.${ext}`
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  },
}

export const logsApi = {
  list: ({ search, user_id, action, entite, date_debut, date_fin, page } = {}) =>
    apiFetch(`/logs${buildQuery({ search, user_id, action, entite, date_debut, date_fin, page })}`),
}

export const dashboardApi = {
  get: () => apiFetch('/dashboard'),
}

export const calendrierApi = {
  list: async (mois) => {
    const res = await apiFetch(`/calendrier${buildQuery({ mois })}`)
    return res?.data ?? []
  },
}

export const parametresApi = {
  get: async () => unwrap(await apiFetch('/parametres')),
  update: async (map) => unwrap(await apiFetch('/parametres', { method: 'PUT', body: map })),
}

export async function parametresGet() {
  return parametresApi.get()
}

export async function parametresUpdate(map) {
  return parametresApi.update(map)
}

export const notificationsApi = {
  list: ({ page } = {}) => apiFetch(`/notifications${buildQuery({ page })}`),
  unreadCount: async () => {
    const res = await apiFetch('/notifications/unread-count')
    return res?.count ?? 0
  },
  lire: (id) => apiFetch(`/notifications/${id}/lire`, { method: 'POST', body: {} }),
  lireTout: () => apiFetch('/notifications/lire-tout', { method: 'POST', body: {} }),
}
