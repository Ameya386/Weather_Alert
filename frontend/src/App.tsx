import { type FormEvent, useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient, type UseMutationResult, type UseQueryResult } from '@tanstack/react-query'
import axios from 'axios'

type UserStatus = 'PENDING' | 'APPROVED' | 'REJECTED'
type UserRole = 'ADMIN' | 'USER'

type User = {
  id: string
  email: string
  status: UserStatus
  role: UserRole
}

type AuthResponse = {
  access_token: string
}

// login payload handled inline where needed

const api = axios.create({ baseURL: 'http://localhost:3000' })

function App() {
  const [currentView, setCurrentView] = useState<'landing' | 'login' | 'admin'>('landing')
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('weatherapp_token'))
  const queryClient = useQueryClient()

  useEffect(() => {
    if (token) localStorage.setItem('weatherapp_token', token)
    else localStorage.removeItem('weatherapp_token')
  }, [token])

  const usersQuery = useQuery<User[], Error>({
    queryKey: ['users'],
    enabled: Boolean(token),
    queryFn: async () => api.get<User[]>('/users', { headers: token ? { Authorization: `Bearer ${token}` } : undefined }).then((r) => r.data),
    staleTime: 30_000,
  })

  const pendingUsers = useMemo(() => usersQuery.data?.filter((u) => u.status === 'PENDING') ?? [], [usersQuery.data])
  const approvedUsers = useMemo(() => usersQuery.data?.filter((u) => u.status === 'APPROVED') ?? [], [usersQuery.data])

  const loginMutation = useMutation<AuthResponse, Error, { email: string; password: string }>({
    mutationFn: async ({ email, password }) => {
      if (email !== 'admin@weatherapp.com' || password !== 'admin') throw new Error('Invalid credentials')
      return api.post('/auth/login', { email }).then((r) => r.data)
    },
    onSuccess(data) {
      setToken(data.access_token)
      setCurrentView('admin')
    },
  })

  const approveMutation = useMutation<unknown, Error, string>({
    mutationFn: async (id: string) => api.patch(`/users/approve/${id}`, null, { headers: { Authorization: `Bearer ${token}` } }),
    onSuccess() {
      queryClient.invalidateQueries({ queryKey: ['users'] })
    },
  })

  const rejectMutation = useMutation<unknown, Error, string>({
    mutationFn: async (id: string) => api.patch(`/users/reject/${id}`, null, { headers: { Authorization: `Bearer ${token}` } }),
    onSuccess() {
      queryClient.invalidateQueries({ queryKey: ['users'] })
    },
  })

  const inviteMutation = useMutation<unknown, Error, string>({
    mutationFn: async (email: string) => api.post('/users/request-invite', { email }),
    onSuccess() {
      queryClient.invalidateQueries({ queryKey: ['users'] })
    },
  })

  const logout = () => {
    setToken(null)
    setCurrentView('landing')
    queryClient.clear()
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-900 via-indigo-950 to-slate-950 text-slate-100">
      <div className="mx-auto max-w-7xl px-6 py-8">
        <header className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">WeatherApp</h1>
            <p className="text-sm text-slate-300">Reliable alerts for what matters</p>
          </div>
          <div>
            <button
              className="rounded-2xl bg-white/6 px-4 py-2 text-sm font-semibold text-white backdrop-blur-md hover:bg-white/10"
              onClick={() => setCurrentView('login')}
            >
              Admin Access
            </button>
          </div>
        </header>

        <main>
          {currentView === 'landing' && <LandingView inviteMutation={inviteMutation} onAdmin={() => setCurrentView('login')} />}
          {currentView === 'login' && (
            <LoginView
              loginMutation={loginMutation}
              onBack={() => setCurrentView('landing')}
            />
          )}
          {currentView === 'admin' && (
            <AdminView
              usersQuery={usersQuery}
              pendingUsers={pendingUsers}
              approvedUsers={approvedUsers}
              approveMutation={approveMutation}
              rejectMutation={rejectMutation}
              onLogout={logout}
            />
          )}
        </main>
      </div>
    </div>
  )
}

function LandingView({ onAdmin, inviteMutation }: { onAdmin: () => void; inviteMutation: UseMutationResult<unknown, Error, string, unknown> }) {
  const [email, setEmail] = useState('')
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!email.trim()) return
    inviteMutation.mutate(email.trim())
    setEmail('')
  }

  return (
    <section className="grid gap-8 lg:grid-cols-2">
      <div className="rounded-3xl bg-white/5 p-10 backdrop-blur-md border border-white/6">
        <h2 className="text-4xl font-semibold">Stay weather-ready</h2>
        <p className="mt-3 text-slate-300">Request an invite to receive curated weather alerts.</p>
        <form className="mt-8 space-y-4" onSubmit={submit}>
          <input
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-2xl border border-white/8 bg-transparent px-4 py-3 text-white outline-none focus:ring-2 focus:ring-sky-400"
            required
          />
          <div className="flex gap-3">
            <button className="rounded-2xl bg-amber-400 px-4 py-2 font-semibold text-slate-900">Request Invite</button>
            <button type="button" onClick={onAdmin} className="rounded-2xl border border-white/8 px-4 py-2 text-white">Admin Access</button>
          </div>
        </form>
      </div>

      <div className="rounded-3xl bg-gradient-to-br from-sky-600/10 to-indigo-800/10 p-10 backdrop-blur-md border border-white/6">
        <h3 className="text-2xl font-semibold">Why join?</h3>
        <ul className="mt-4 space-y-3 text-slate-300">
          <li className="flex items-center gap-3"><span className="rounded-full bg-emerald-400/20 px-3 py-1 text-emerald-200">Approved</span> Receive trusted alerts</li>
          <li className="flex items-center gap-3"><span className="rounded-full bg-amber-400/20 px-3 py-1 text-amber-200">Curated</span> Timely warnings</li>
          <li className="flex items-center gap-3"><span className="rounded-full bg-sky-400/20 px-3 py-1 text-sky-200">Clear</span> Minimal noise</li>
        </ul>
      </div>
    </section>
  )
}

function LoginView({ loginMutation, onBack }: { loginMutation: UseMutationResult<AuthResponse, Error, { email: string; password: string }, unknown>; onBack: () => void }) {
  const [email, setEmail] = useState('admin@weatherapp.com')
  const [password, setPassword] = useState('')
  const submit = (e: FormEvent) => {
    e.preventDefault()
    loginMutation.mutate({ email, password })
  }

  return (
    <div className="mx-auto max-w-md rounded-3xl bg-white/5 p-8 backdrop-blur-md border border-white/6">
      <h2 className="text-2xl font-semibold">Admin Login</h2>
      <p className="mt-2 text-slate-300">Sign in with the admin account to manage invites.</p>
      <form className="mt-6 space-y-4" onSubmit={submit}>
        <input value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-2xl border border-white/8 bg-transparent px-4 py-3 text-white" />
        <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" className="w-full rounded-2xl border border-white/8 bg-transparent px-4 py-3 text-white" />
        <div className="flex items-center gap-3">
          <button className="rounded-2xl bg-sky-500 px-4 py-2 font-semibold">Sign in</button>
          <button type="button" onClick={onBack} className="rounded-2xl border border-white/8 px-4 py-2 text-white">Back to Home</button>
        </div>
        {loginMutation.isError ? <p className="text-rose-300">{loginMutation.error?.message}</p> : null}
      </form>
    </div>
  )
}

function AdminView({
  usersQuery,
  pendingUsers,
  approvedUsers,
  approveMutation,
  rejectMutation,
  onLogout,
}: {
  usersQuery: UseQueryResult<User[], Error>
  pendingUsers: User[]
  approvedUsers: User[]
  approveMutation: UseMutationResult<unknown, Error, string, unknown>
  rejectMutation: UseMutationResult<unknown, Error, string, unknown>
  onLogout: () => void
}) {
  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <div className="rounded-3xl bg-white/5 p-6 backdrop-blur-md border border-white/6">
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-semibold">Pending Invite Requests</h3>
          <button onClick={onLogout} className="rounded-2xl border border-white/8 px-3 py-1 text-sm">Logout</button>
        </div>
        <div className="mt-4 space-y-3">
          {usersQuery.isLoading ? (
            <p className="text-slate-300">Loading…</p>
          ) : pendingUsers.length === 0 ? (
            <p className="text-slate-300">No pending requests.</p>
          ) : (
            pendingUsers.map((u) => (
              <div key={u.id} className="flex items-center justify-between rounded-2xl border border-white/8 p-3">
                <div>
                  <p className="font-medium">{u.email}</p>
                  <p className="text-xs text-slate-400">{u.role}</p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => approveMutation.mutate(u.id)} className="rounded-xl bg-emerald-400 px-3 py-1 text-slate-900">Approve</button>
                  <button onClick={() => rejectMutation.mutate(u.id)} className="rounded-xl border border-white/8 px-3 py-1 text-white">Reject</button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="rounded-3xl bg-white/5 p-6 backdrop-blur-md border border-white/6">
        <h3 className="text-xl font-semibold">Approved System Users</h3>
        <div className="mt-4 space-y-3">
          {approvedUsers.length === 0 ? (
            <p className="text-slate-300">No approved users yet.</p>
          ) : (
            approvedUsers.map((u) => (
              <div key={u.id} className="flex items-center justify-between rounded-2xl border border-white/8 p-3">
                <div>
                  <p className="font-medium">{u.email}</p>
                  <p className="text-xs text-slate-400">{u.role}</p>
                </div>
                <span className="rounded-full bg-emerald-400/20 px-3 py-1 text-emerald-200">Approved</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}

export default App
