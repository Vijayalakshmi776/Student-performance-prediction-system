import { useState, useEffect, createContext, useContext, useCallback } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom'
import axios from 'axios'
import {
  BarChart, Bar, PieChart, Pie, Cell, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts'
import {
  Moon, Sun, LogOut, Users, BookOpen, TrendingUp, AlertTriangle,
  CheckCircle, XCircle, AlertCircle, Send, Download, RefreshCw,
  GraduationCap, Calendar, Bell, Menu, X, Award, MessageSquare,
  BarChart2, Shield
} from 'lucide-react'

// ── axios base URL ─────────────────────────────────────────────────────────────
axios.defaults.baseURL = 'http://127.0.0.1:5000'

// Clear bad tokens automatically
axios.interceptors.response.use(
  res => res,
  err => {
    if (err.response && (err.response.status === 422 || err.response.status === 401)) {
      localStorage.clear()
      delete axios.defaults.headers.common['Authorization']
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)


// ── Theme Context ──────────────────────────────────────────────────────────────
const ThemeCtx = createContext()
function ThemeProvider({ children }) {
  const [dark, setDark] = useState(() => localStorage.getItem('spps_theme') === 'dark')
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    localStorage.setItem('spps_theme', dark ? 'dark' : 'light')
  }, [dark])
  return <ThemeCtx.Provider value={{ dark, setDark }}>{children}</ThemeCtx.Provider>
}

// ── Auth Context ───────────────────────────────────────────────────────────────
const AuthCtx = createContext()
function AuthProvider({ children }) {
  const [user, setUser]       = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('spps_token')
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`
      axios.get('/api/auth/verify')
        .then(r => setUser(r.data.user))
        .catch(() => {
          localStorage.removeItem('spps_token')
          delete axios.defaults.headers.common['Authorization']
        })
        .finally(() => setLoading(false))
    } else {
      setLoading(false)
    }
  }, [])

  const login = async (email, password) => {
    const r = await axios.post('/api/auth/login', { email, password })
    localStorage.setItem('spps_token', r.data.access_token)
    axios.defaults.headers.common['Authorization'] = `Bearer ${r.data.access_token}`
    setUser(r.data.user)
    return r.data.user
  }

  const logout = () => {
    localStorage.removeItem('spps_token')
    delete axios.defaults.headers.common['Authorization']
    setUser(null)
  }

  return <AuthCtx.Provider value={{ user, loading, login, logout }}>{children}</AuthCtx.Provider>
}

// ── Small helpers ──────────────────────────────────────────────────────────────
function RiskBadge({ risk }) {
  if (risk === 'safe')     return <span className="badge-safe"><CheckCircle size={11} />Safe</span>
  if (risk === 'high')     return <span className="badge-high"><XCircle size={11} />High Risk</span>
  return                          <span className="badge-moderate"><AlertCircle size={11} />Moderate</span>
}

function StatCard({ icon: Icon, label, value, sub, color = 'violet' }) {
  const bg = {
    violet: 'bg-primary-100 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400',
    green:  'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400',
    amber:  'bg-amber-100  dark:bg-amber-900/30  text-amber-600  dark:text-amber-400',
    red:    'bg-red-100    dark:bg-red-900/30    text-red-600    dark:text-red-400',
    blue:   'bg-blue-100   dark:bg-blue-900/30   text-blue-600   dark:text-blue-400',
  }
  const txt = {
    violet: 'text-primary-600 dark:text-primary-400',
    green:  'text-emerald-600 dark:text-emerald-400',
    amber:  'text-amber-600  dark:text-amber-400',
    red:    'text-red-600    dark:text-red-400',
    blue:   'text-blue-600   dark:text-blue-400',
  }
  return (
    <div className="card fade-up flex items-start justify-between">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1">{label}</p>
        <p className={`text-3xl font-bold ${txt[color]}`}>{value}</p>
        {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
      </div>
      <span className={`p-3 rounded-xl ${bg[color]}`}>
        <Icon size={20} />
      </span>
    </div>
  )
}

function Loader() {
  return (
    <div className="flex justify-center items-center py-24">
      <div className="w-10 h-10 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin" />
    </div>
  )
}

// ── Navbar ─────────────────────────────────────────────────────────────────────
function Navbar() {
  const { user, logout } = useContext(AuthCtx)
  const { dark, setDark } = useContext(ThemeCtx)
  const [open, setOpen]   = useState(false)
  const nav = useNavigate()

  const roleClr = user?.role === 'hod' ? 'bg-amber-500' : user?.role === 'faculty' ? 'bg-blue-500' : 'bg-primary-500'

  return (
    <nav className="sticky top-0 z-50 bg-white/90 dark:bg-gray-950/90 backdrop-blur border-b border-gray-100 dark:border-gray-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">

        {/* Logo */}
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center shadow">
            <GraduationCap size={19} className="text-white" />
          </div>
          <div>
            <p className="font-bold text-gray-900 dark:text-white leading-none text-lg">SPPS</p>
            <p className="text-[10px] text-gray-400 leading-none">Performance System</p>
          </div>
        </div>

        {/* Desktop right */}
        <div className="hidden md:flex items-center gap-2">
          {user && (
            <div className="flex items-center gap-2 bg-gray-50 dark:bg-gray-800 rounded-xl px-3 py-2">
              <span className={`w-7 h-7 rounded-lg ${roleClr} flex items-center justify-center text-white text-xs font-bold`}>
                {user.name[0]}
              </span>
              <div>
                <p className="text-sm font-semibold text-gray-800 dark:text-gray-200 leading-none">{user.name}</p>
                <p className="text-[10px] text-gray-400 capitalize">{user.role}{user.class_name ? ` · ${user.class_name}` : ''}</p>
              </div>
            </div>
          )}
          <button onClick={() => setDark(!dark)} className="btn-ghost !px-2.5">
            {dark ? <Sun size={17} /> : <Moon size={17} />}
          </button>
          <button onClick={() => { logout(); nav('/login') }}
            className="btn-ghost text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20">
            <LogOut size={15} /> Logout
          </button>
        </div>

        {/* Mobile hamburger */}
        <button className="md:hidden btn-ghost !px-2" onClick={() => setOpen(!open)}>
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {open && (
        <div className="md:hidden border-t border-gray-100 dark:border-gray-800 px-4 py-3 space-y-1">
          {user && <p className="text-sm text-gray-500 py-1">{user.name} · <span className="capitalize">{user.role}</span></p>}
          <button onClick={() => setDark(!dark)} className="btn-ghost w-full justify-start">
            {dark ? <Sun size={15} /> : <Moon size={15} />} {dark ? 'Light Mode' : 'Dark Mode'}
          </button>
          <button onClick={() => { logout(); nav('/login') }}
            className="btn-ghost w-full justify-start text-red-500">
            <LogOut size={15} /> Logout
          </button>
        </div>
      )}
    </nav>
  )
}

// ── LOGIN ──────────────────────────────────────────────────────────────────────
function LoginPage() {
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [error, setError]       = useState('')
  const [busy, setBusy]         = useState(false)
  const { login } = useContext(AuthCtx)
  const nav = useNavigate()

  const submit = async (e) => {
    e.preventDefault(); setError(''); setBusy(true)
    try {
      await login(email, password)
      nav('/dashboard')
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed. Check credentials.')
    } finally { setBusy(false) }
  }

  const quick = (type) => {
    const map = {
      student: ['student1@university.edu', 'student123'],
      faculty: ['faculty1@university.edu', 'faculty123'],
      hod:     ['hod@university.edu',      'hod123'],
    }
    setEmail(map[type][0]); setPassword(map[type][1])
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-primary-600 via-primary-700 to-indigo-800 relative overflow-hidden">
      {/* blobs */}
      <div className="absolute -top-40 -right-40 w-96 h-96 bg-white/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-indigo-400/10 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md relative fade-up">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex w-20 h-20 rounded-2xl bg-white/15 backdrop-blur border border-white/25 items-center justify-center mb-4">
            <GraduationCap size={42} className="text-white" />
          </div>
          <h1 className="text-4xl font-bold text-white">Welcome Back</h1>
          <p className="text-primary-200 mt-1 text-sm">Student Performance Prediction System</p>
        </div>

        {/* Card */}
        <div className="bg-white dark:bg-gray-900 rounded-3xl shadow-2xl p-8">
          <form onSubmit={submit} className="space-y-5">
            {error && (
              <div className="flex items-center gap-2 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 px-4 py-3 rounded-xl text-sm">
                <AlertCircle size={15} />{error}
              </div>
            )}

            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Email</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)}
                className="field" placeholder="you@university.edu" required />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Password</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)}
                className="field" placeholder="••••••••" required />
            </div>

            <button type="submit" disabled={busy} className="btn-primary w-full justify-center py-3 text-base">
              {busy ? <><RefreshCw size={15} className="animate-spin" />Signing in...</> : 'Sign In'}
            </button>
          </form>

          {/* Quick logins */}
          <div className="mt-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="flex-1 h-px bg-gray-200 dark:bg-gray-700" />
              <span className="text-xs text-gray-400 font-medium">Quick Demo</span>
              <div className="flex-1 h-px bg-gray-200 dark:bg-gray-700" />
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[
                ['student','Student','bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300'],
                ['faculty','Faculty','bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'],
                ['hod',    'HOD',    'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300'],
              ].map(([t,l,c]) => (
                <button key={t} type="button" onClick={() => quick(t)}
                  className={`py-2 rounded-xl text-sm font-semibold transition-all hover:scale-105 active:scale-95 ${c}`}>
                  {l}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

// ── STUDENT DASHBOARD ──────────────────────────────────────────────────────────
function StudentDashboard() {
  const [data, setData]       = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    axios.get('/api/student/dashboard')
      .then(r => setData(r.data))
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <Loader />
  if (!data)   return <p className="text-center text-gray-400 py-20">Failed to load data</p>

  const { user, attendance: att, performances: perfs, overall_average, prediction: pred, messages, alerts } = data
  const unread = messages?.filter(m => !m.is_read).length || 0

  const chartData = perfs?.map(p => ({
    subject:   p.subject.split(' ').pop(),
    Internal1: p.internal1,
    Internal2: p.internal2,
    Internal3: p.internal3,
    Average:   p.average,
  })) || []
  

  return (
    <div className="space-y-6 fade-up">
      {/* Header */}
      <button onClick={() => window.print()} className="btn-outline">
          <Download size={15} />Download Report
        </button>
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Hello, {user.name.split(' ')[0]} 👋
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {user.roll_number} · {user.class_name} · Semester {user.semester}
          </p>
        </div>
        {pred && <RiskBadge risk={pred.risk_level} />}
      </div>
      {/* ── EARLY WARNING ALERTS ───────────────────── */}
    {alerts?.length > 0 && (
      <div className="space-y-3">
        {alerts.map((a, i) => (
          <div
            key={i}
            className={`rounded-2xl border p-4 flex gap-3 ${
              a.level === "danger"
                ? "bg-red-50 dark:bg-red-900/10 border-red-200 dark:border-red-800"
                : "bg-amber-50 dark:bg-amber-900/10 border-amber-200 dark:border-amber-800"
            }`}
          >
            <AlertTriangle
              size={18}
              className={
                a.level === "danger"
                  ? "text-red-500 mt-0.5"
                  : "text-amber-500 mt-0.5"
              }
            />

            <div>
              <p className="font-semibold text-sm">Early Warning</p>
              <p className="text-sm">{a.message}</p>
            </div>
          </div>
        ))}
      </div>
    )}


      {/* Risk Alert */}
      {pred && pred.risk_level !== 'safe' && (
        <div className={`rounded-2xl border p-4 flex gap-3 ${
          pred.risk_level === 'high'
            ? 'bg-red-50 dark:bg-red-900/10 border-red-200 dark:border-red-800'
            : 'bg-amber-50 dark:bg-amber-900/10 border-amber-200 dark:border-amber-800'
        }`}>
          <AlertTriangle size={20} className={pred.risk_level === 'high' ? 'text-red-500 mt-0.5 shrink-0' : 'text-amber-500 mt-0.5 shrink-0'} />
          <div>
            <p className={`font-semibold text-sm ${pred.risk_level === 'high' ? 'text-red-700 dark:text-red-300' : 'text-amber-700 dark:text-amber-300'}`}>
              {pred.risk_level === 'high' ? '🚨 Urgent Action Required' : '⚠️ Attention Needed'}
            </p>
            <p className={`text-sm mt-1 ${pred.risk_level === 'high' ? 'text-red-600 dark:text-red-400' : 'text-amber-600 dark:text-amber-400'}`}>
              {pred.suggestions}
            </p>
          </div>
        </div>
      )}

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Calendar}    label="Attendance"  value={`${att?.percentage?.toFixed(1)}%`}
          sub={`${att?.attended_classes}/${att?.total_classes} classes`}
          color={att?.percentage >= 75 ? 'green' : 'red'} />
        <StatCard icon={BookOpen}    label="Avg Marks"   value={overall_average?.toFixed(1)}
          sub="All subjects" color={overall_average >= 70 ? 'green' : overall_average >= 50 ? 'amber' : 'red'} />
        <StatCard icon={TrendingUp}  label="Score"       value={pred?.overall_score?.toFixed(0) || '--'}
          sub="Performance score" color="violet" />
       <div onClick={() => {
  if (messages?.length > 0) {
    document.getElementById('messages-section')?.scrollIntoView({ behavior: 'smooth' })
  }
}} className="cursor-pointer">
  <div onClick={() => {
  const msgSection = document.getElementById('messages-section')
  if (msgSection) {
    msgSection.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
}} className="cursor-pointer hover:scale-105 transition-transform">
  <StatCard icon={Bell}        label="Messages"    value={unread > 0 ? `${unread} New` : messages?.length || 0}
    sub={unread > 0 ? 'Unread' : 'Total messages'} color={unread > 0 ? 'amber' : 'blue'} />
</div>

</div>
      </div>

      {/* Attendance + Prediction side by side */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Attendance Card */}
        <div className="card space-y-4">
          <h2 className="font-bold text-gray-800 dark:text-white flex items-center gap-2">
            <Calendar size={17} className="text-primary-500" />Attendance Tracker
          </h2>
          {att && (
            <>
              <div>
                <div className="flex justify-between text-sm mb-1.5">
                  <span className="font-semibold">{att.percentage.toFixed(1)}%</span>
                  <span className="text-gray-400 text-xs">Target: 75%</span>
                </div>
                <div className="w-full bg-gray-100 dark:bg-gray-800 rounded-full h-2">
                  <div className={`h-2 rounded-full transition-all duration-700 ${
                    att.percentage >= 75 ? 'bg-emerald-500' : att.percentage >= 60 ? 'bg-amber-500' : 'bg-red-500'
                  }`} style={{ width: `${Math.min(att.percentage, 100)}%` }} />
                </div>
              </div>

              <div className={`rounded-xl p-4 text-sm font-medium ${
                att.percentage >= 75
                  ? 'bg-emerald-50 dark:bg-emerald-900/10 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                  : 'bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300'
              }`}>
                {att.percentage >= 75
                  ? '✅ You have met the 75% attendance requirement!'
                  : `📚 Attend ${att.classes_needed} more consecutive classes to reach 75%`}
              </div>

              <div className="grid grid-cols-3 gap-3 text-center">
                {[
                  ['Attended', att.attended_classes, 'text-emerald-600 dark:text-emerald-400'],
                  ['Missed',   att.total_classes - att.attended_classes, 'text-red-600 dark:text-red-400'],
                  ['Total',    att.total_classes,   'text-primary-600 dark:text-primary-400'],
                ].map(([lbl, val, cls]) => (
                  <div key={lbl} className="bg-gray-50 dark:bg-gray-800 rounded-xl p-3">
                    <p className={`text-xl font-bold ${cls}`}>{val}</p>
                    <p className="text-xs text-gray-400 mt-0.5">{lbl}</p>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Prediction Card */}
        <div className="card space-y-4">
          <h2 className="font-bold text-gray-800 dark:text-white flex items-center gap-2">
            <Shield size={17} className="text-primary-500" />AI Performance Prediction
          </h2>
          {pred && (
            <>
              <div className="flex items-center gap-4">
                <div className={`w-20 h-20 rounded-2xl flex items-center justify-center text-2xl font-black text-white shadow-md ${
                  pred.risk_level === 'safe' ? 'bg-gradient-to-br from-emerald-400 to-emerald-600'
                  : pred.risk_level === 'high' ? 'bg-gradient-to-br from-red-400 to-red-600'
                  : 'bg-gradient-to-br from-amber-400 to-amber-600'
                }`}>{pred.overall_score.toFixed(0)}</div>
                <div className="flex-1">
                  <RiskBadge risk={pred.risk_level} />
                  <p className="text-xs text-gray-400 mt-2">Confidence: {pred.confidence_score.toFixed(1)}%</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{pred.suggestions}</p>
                </div>
              </div>

              {[['Attendance Score', pred.attendance_score, 'bg-blue-500'],
                ['Marks Score',     pred.marks_score,      'bg-primary-500'],
              ].map(([lbl, val, clr]) => (
                <div key={lbl}>
                  <div className="flex justify-between text-xs font-medium mb-1">
                    <span>{lbl}</span><span>{val.toFixed(1)}%</span>
                  </div>
                  <div className="w-full bg-gray-100 dark:bg-gray-800 rounded-full h-2">
                    <div className={`h-2 rounded-full ${clr} transition-all duration-700`} style={{ width: `${val}%` }} />
                  </div>
                </div>
              ))}
            </>
          )}
        </div>
      </div>
      {/* Class Comparison */}
      <div className="card space-y-4">
        <h2 className="font-bold text-gray-800 dark:text-white flex items-center gap-2">
          <Users size={17} className="text-primary-500" />
          Class Comparison
        </h2>
        <div className="grid grid-cols-2 gap-4">
          <div className="text-center">
            <p className="text-sm text-gray-500">Your Average</p>
            <p className="text-3xl font-bold text-primary-600">{overall_average}%</p>
          </div>
          <div className="text-center">
            <p className="text-sm text-gray-500">Class Average</p>
            <p className="text-3xl font-bold text-gray-600">68.5%</p>
          </div>
        </div>
        <div className={`text-center py-3 rounded-xl font-semibold ${
          overall_average > 68.5 
            ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400' 
            : 'bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400'
        }`}>
          {overall_average > 68.5 
            ? '📈 You are above class average!' 
            : '📚 Room for improvement'}
        </div>
      </div>

      {/* Bar Chart */}
      <div className="card">
        <h2 className="font-bold text-gray-800 dark:text-white mb-4 flex items-center gap-2">
          <BarChart2 size={17} className="text-primary-500" />Subject-wise Performance
        </h2>
        <ResponsiveContainer width="100%" height={250}>
          <BarChart data={chartData} barSize={14} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" />
            <XAxis dataKey="subject" tick={{ fontSize: 11 }} />
            <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
            <Tooltip contentStyle={{ borderRadius: 10, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }} />
            <Legend />
            <Bar dataKey="Internal1" fill="#8b5cf6" radius={[3,3,0,0]} />
            <Bar dataKey="Internal2" fill="#6d28d9" radius={[3,3,0,0]} />
            <Bar dataKey="Internal3" fill="#4c1d95" radius={[3,3,0,0]} />
            <Bar dataKey="Average"   fill="#10b981" radius={[3,3,0,0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      {/* Performance Trend */}
      <div className="card">
        <h2 className="font-bold text-gray-800 dark:text-white mb-4 flex items-center gap-2">
          <TrendingUp size={17} className="text-primary-500" />
          Performance Trend
        </h2>
        <ResponsiveContainer width="100%" height={250}>
          <LineChart data={[
            {name: 'Internal 1', avgMark: perfs.length ? perfs.reduce((a,p) => a + p.internal1, 0) / perfs.length : 0},
            {name: 'Internal 2', avgMark: perfs.length ? perfs.reduce((a,p) => a + p.internal2, 0) / perfs.length : 0},
            {name: 'Internal 3', avgMark: perfs.length ? perfs.reduce((a,p) => a + p.internal3, 0) / perfs.length : 0},
          ]} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" />
            <XAxis dataKey="name" tick={{ fontSize: 11 }} />
            <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
            <Tooltip contentStyle={{ borderRadius: 10, border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }} />
            <Line type="monotone" dataKey="avgMark" stroke="#8b5cf6" strokeWidth={3} dot={{ fill: '#8b5cf6', r: 5 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Marks Table */}
      <div className="card !p-0 overflow-hidden">
        <div className="p-5 border-b border-gray-100 dark:border-gray-800">
          <h2 className="font-bold text-gray-800 dark:text-white flex items-center gap-2">
            <BookOpen size={17} className="text-primary-500" />Detailed Marks
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr>{['Subject','Internal 1','Internal 2','Internal 3','Assignment','Average'].map(h => (
                <th key={h} className="th">{h}</th>
              ))}</tr>
            </thead>
            <tbody>
              {perfs?.map((p, i) => (
                <tr key={i} className="tr">
                  <td className="td font-semibold">{p.subject}</td>
                  <td className="td text-center">{p.internal1}</td>
                  <td className="td text-center">{p.internal2}</td>
                  <td className="td text-center">{p.internal3}</td>
                  <td className="td text-center">{p.assignment_score}</td>
                  <td className="td text-center font-bold">
                    <span className={p.average >= 70 ? 'text-emerald-600 dark:text-emerald-400' : p.average >= 50 ? 'text-amber-600 dark:text-amber-400' : 'text-red-600 dark:text-red-400'}>
                      {p.average}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Messages */}
      {messages?.length > 0 && (
        <div id="messages-section" className="card space-y-3">
          <h2 className="font-bold text-gray-800 dark:text-white flex items-center gap-2">
            <MessageSquare size={17} className="text-primary-500" />Messages from Faculty
          </h2>
          {messages.map(m => (
            <div key={m.id} className={`rounded-xl p-4 border ${
              m.is_read
                ? 'bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700'
                : 'bg-primary-50 dark:bg-primary-900/20 border-primary-200 dark:border-primary-800'
            }`}>
              <div className="flex gap-2 justify-between">
                <div>
                  <p className="font-semibold text-sm text-gray-800 dark:text-gray-200">{m.subject}</p>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{m.message}</p>
                  <p className="text-xs text-gray-400 mt-2">From {m.from_user_name} · {new Date(m.created_at).toLocaleDateString()}</p>
                </div>
                {!m.is_read && <span className="w-2 h-2 rounded-full bg-primary-500 mt-1 shrink-0" />}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ── FACULTY DASHBOARD ──────────────────────────────────────────────────────────
// Copy this entire FacultyDashboard function and replace the existing one in App.jsx
// Find "function FacultyDashboard()" (around line 530) and replace everything until "// ── HOD DASHBOARD"

function FacultyDashboard() {
  const [students, setStudents]   = useState([])
  const [analytics, setAnalytics] = useState(null)
  const [messages, setMessages]   = useState([])
  const [loading, setLoading]     = useState(true)
  const [activeTab, setActiveTab] = useState('all')
  const [msgTarget, setMsgTarget] = useState(null)
  const [form, setForm]           = useState({ subject: '', message: '' })
  const [sending, setSending]     = useState(false)
  const [viewTab, setViewTab]     = useState('students')
  const [selected, setSelected]   = useState([])

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [sr, ar, mr] = await Promise.all([
        axios.get('/api/faculty/students'),
        axios.get('/api/faculty/analytics'),
        axios.get('/api/faculty/messages'),
      ])
      setStudents(sr.data)
      setAnalytics(ar.data)
      setMessages(mr.data)
    } catch (e) { console.error(e) }
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  const sendMsg = async (e) => {
    e.preventDefault(); setSending(true)
    try {
      await axios.post('/api/faculty/send-message', { student_id: msgTarget.student.id, ...form })
      setMsgTarget(null); setForm({ subject: '', message: '' })
      alert('✅ Message sent successfully!')
    } catch { alert('❌ Failed to send message') }
    setSending(false)
  }

  const tabs = [
    ['all','All',null],
    ['safe','Safe','emerald'],
    ['moderate','Moderate','amber'],
    ['high','High Risk','red'],
  ]

  const filtered = activeTab === 'all' ? students : students.filter(s => s.prediction?.risk_level === activeTab)
  const count = (t) => t === 'all' ? students.length : students.filter(s => s.prediction?.risk_level === t).length

  if (loading) return <Loader />

  return (
    <div className="space-y-6 fade-up">
     <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Faculty Dashboard</h1>
          <p className="text-sm text-gray-500 mt-0.5">Monitor and support your students</p>
        </div>
        <div className="flex gap-2">
          {selected.length > 0 && (
            <button onClick={() => {/* Schedule remedial */}} className="btn-primary">
              <Send size={15} />Schedule Remedial ({selected.length})
            </button>
          )}
          <button onClick={load} className="btn-outline"><RefreshCw size={15} />Refresh</button>
        </div>
      </div>
      {/* Stats */}
      {analytics && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard icon={Users}        label="Total"       value={analytics.total_students} color="violet" />
          <StatCard icon={CheckCircle}  label="Safe"        value={analytics.risk_distribution.safe} color="green" />
          <StatCard icon={AlertCircle}  label="Moderate"    value={analytics.risk_distribution.moderate} color="amber" />
          <StatCard icon={XCircle}      label="High Risk"   value={analytics.risk_distribution.high} color="red" />
        </div>
      )}

      {/* View Tabs */}
      <div className="flex gap-2">
        {[['students', 'Students'], ['messages', 'Messages from HOD']].map(([tab, label]) => (
          <button key={tab} onClick={() => setViewTab(tab)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
              viewTab === tab
                ? 'bg-primary-600 text-white shadow'
                : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-gray-700'
            }`}>
            {label}
            {tab === 'messages' && messages.filter(m => !m.is_read).length > 0 && (
              <span className="ml-2 px-2 py-0.5 bg-red-500 text-white text-xs rounded-full">
                {messages.filter(m => !m.is_read).length}
              </span>
            )}
          </button>
        ))}
      </div>

      {viewTab === 'students' && (
        <>
          {/* Filter Tabs */}
          <div className="flex gap-2 flex-wrap">
            {tabs.map(([t, lbl]) => (
              <button key={t} onClick={() => setActiveTab(t)}
                className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
                  activeTab === t
                    ? 'bg-primary-600 text-white shadow'
                    : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-gray-700 hover:border-primary-300'
                }`}>
                {lbl} <span className="opacity-70">({count(t)})</span>
              </button>
            ))}
          </div>

          {/* Table */}
          <div className="card !p-0 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
               <thead>
                <tr>{['Select','Student','Roll No','Class','Attendance','Avg Marks','Risk','Action'].map(h => (
                  <th key={h} className="th">{h}</th>
                ))}</tr>
              </thead>
                <tbody>
                  {filtered.length === 0 ? (
                    <tr><td colSpan={7} className="text-center py-12 text-gray-400">No students found</td></tr>
                 ) : filtered.map((s, i) => (
                    <tr key={i} className="tr">
                      <td className="td text-center">
                        <input 
                          type="checkbox" 
                          className="w-4 h-4 rounded cursor-pointer" 
                          checked={selected.includes(s.student.id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelected([...selected, s.student.id])
                            } else {
                              setSelected(selected.filter(id => id !== s.student.id))
                            }
                          }} 
                        />
                      </td>
                      <td className="td">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-lg bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center text-primary-700 dark:text-primary-300 font-bold text-xs">
                            {s.student.name[0]}
                          </div>
                          <span className="font-semibold text-gray-800 dark:text-gray-200">{s.student.name}</span>
                        </div>
                      </td>
                      <td className="td font-mono text-xs">{s.student.roll_number}</td>
                      <td className="td">{s.student.class_name}</td>
                      <td className="td">
                        <span className={`font-bold ${s.attendance?.percentage >= 75 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                          {s.attendance?.percentage?.toFixed(1)}%
                        </span>
                      </td>
                      <td className="td">
                        <span className={`font-bold ${s.overall_average >= 70 ? 'text-emerald-600 dark:text-emerald-400' : s.overall_average >= 50 ? 'text-amber-600 dark:text-amber-400' : 'text-red-600 dark:text-red-400'}`}>
                          {s.overall_average?.toFixed(1)}
                        </span>
                      </td>
                      <td className="td">{s.prediction && <RiskBadge risk={s.prediction.risk_level} />}</td>
                      <td className="td">
                        <button onClick={() => setMsgTarget(s)}
                          className="btn-outline !py-1.5 !px-3 text-xs">
                          <Send size={12} />Message
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {viewTab === 'messages' && (
        <div className="card space-y-3">
          <h2 className="font-bold text-gray-800 dark:text-white flex items-center gap-2 mb-4">
            <MessageSquare size={18} className="text-primary-500" />
            Messages from HOD
          </h2>
          {messages.length === 0 ? (
            <p className="text-center text-gray-400 py-8">No messages yet</p>
          ) : (
            messages.map(m => (
              <div key={m.id} className={`rounded-xl p-4 border ${
                m.is_read
                  ? 'bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700'
                  : 'bg-primary-50 dark:bg-primary-900/20 border-primary-200 dark:border-primary-800'
              }`}>
                <div className="flex gap-2 justify-between">
                  <div className="flex-1">
                    <p className="font-semibold text-sm text-gray-800 dark:text-gray-200">{m.subject}</p>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{m.message}</p>
                    <p className="text-xs text-gray-400 mt-2">
                      From {m.from_user_name} · {new Date(m.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  {!m.is_read && (
                    <button onClick={async () => {
                      await axios.put(`/api/faculty/messages/${m.id}/read`)
                      load()
                    }} className="text-xs text-primary-600 hover:text-primary-700 font-medium shrink-0">
                      Mark Read
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Message Modal */}
      {msgTarget && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-md p-6 fade-up">
            <div className="flex items-start justify-between mb-5">
              <div>
                <h3 className="font-bold text-gray-900 dark:text-white text-lg">Send Message</h3>
                <p className="text-sm text-gray-500 mt-0.5">To: {msgTarget.student.name} ({msgTarget.student.roll_number})</p>
              </div>
              <button onClick={() => setMsgTarget(null)} className="btn-ghost !px-2 !py-1">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={sendMsg} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold mb-1.5">Subject</label>
                <input type="text" value={form.subject}
                  onChange={e => setForm({...form, subject: e.target.value})}
                  className="field" placeholder="e.g. Attendance Warning" required />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1.5">Message</label>
                <textarea rows={4} value={form.message}
                  onChange={e => setForm({...form, message: e.target.value})}
                  className="field resize-none" placeholder="Type your message..." required />
              </div>
              <div className="flex gap-3">
                <button type="submit" disabled={sending} className="btn-primary flex-1 justify-center">
                  {sending ? <RefreshCw size={14} className="animate-spin" /> : <Send size={14} />}
                  {sending ? 'Sending...' : 'Send'}
                </button>
                <button type="button" onClick={() => setMsgTarget(null)} className="btn-ghost flex-1 justify-center border border-gray-200 dark:border-gray-700">
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

// ── HOD DASHBOARD ──────────────────────────────────────────────────────────────
function HODDashboard() {
  const [ov, setOv]             = useState(null)
  const [faculty, setFaculty]   = useState([])
  const [loading, setLoading]   = useState(true)
  const [exporting, setExp]     = useState(false)
  const [activeTab, setActiveTab] = useState('overview')
  const [msgTarget, setMsgTarget] = useState(null)
  const [form, setForm]         = useState({ subject: '', message: '' })
  const [sending, setSending]   = useState(false)

useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
        const [ovr, fac] = await Promise.all([
          axios.get('/api/hod/overview'),
          axios.get('/api/hod/faculty')
        ])
        setOv(ovr.data)
        setFaculty(fac.data)
      } catch (e) { console.error(e) }
      setLoading(false)
    }
    load()
  }, [])
 

  const doExport = async (fmt) => {
    setExp(true)
    try {
      const r = await axios.get(`/api/hod/export?format=${fmt}`, { responseType: 'blob' })
      const url = URL.createObjectURL(new Blob([r.data]))
      const a = document.createElement('a')
      a.href = url
      a.download = `report.${fmt === 'excel' ? 'xlsx' : 'pdf'}`
      a.click()
      URL.revokeObjectURL(url)
    } catch { alert('Export failed') }
    setExp(false)
  }
const sendMsg = async (e) => {
    e.preventDefault(); setSending(true)
    try {
      await axios.post('/api/hod/send-faculty-message', { 
        faculty_id: msgTarget.id, 
        ...form 
      })
      setMsgTarget(null)
      setForm({ subject: '', message: '' })
      alert('✅ Message sent to faculty!')
    } catch { alert('❌ Failed to send message') }
    setSending(false)
  }

  if (loading) return <Loader />
  if (!ov)     return <p>Error loading data</p>

  const { total_students, risk_distribution: rd, class_wise_data: cd } = ov
  const passRate = total_students > 0 ? ((rd.safe / total_students) * 100).toFixed(1) : 0

  const pieData = [
    { name: 'Safe',     value: rd.safe,     color: '#10b981' },
    { name: 'Moderate', value: rd.moderate, color: '#f59e0b' },
    { name: 'High Risk',value: rd.high,     color: '#ef4444' },
  ]

  const classArr = Object.entries(cd).map(([name, v]) => ({
    name, ...v,
    pass_rate: v.total > 0 ? ((v.safe / v.total) * 100).toFixed(0) : 0
  }))

  return (
    <div className="space-y-6 fade-up">
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">HOD Dashboard</h1>
          <p className="text-sm text-gray-500 mt-0.5">Department-wide performance overview</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => doExport('excel')} disabled={exporting} className="btn-primary">
            <Download size={15} />Excel
          </button>
          <button onClick={() => doExport('pdf')} disabled={exporting} className="btn-outline">
            <Download size={15} />PDF
          </button>
        </div>
      </div>
      {/* Tabs */}
      <div className="flex gap-2">
        {[['overview', 'Overview'], ['faculty', 'Faculty Messages']].map(([tab, label]) => (
          <button key={tab} onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
              activeTab === tab
                ? 'bg-primary-600 text-white shadow'
                : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-gray-700'
            }`}>
            {label}
          </button>
        ))}
      </div>

      {activeTab === 'overview' && (
        <>
        </>
      )}

      {activeTab === 'faculty' && (
        <div className="card !p-0 overflow-hidden">
          <div className="p-5 border-b border-gray-100 dark:border-gray-800">
            <h2 className="font-bold text-gray-800 dark:text-white">Send Messages to Faculty</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>{['Faculty Name','Email','Class','Students','Action'].map(h => (
                  <th key={h} className="th">{h}</th>
                ))}</tr>
              </thead>
              <tbody>
                {faculty.length === 0 ? (
                  <tr><td colSpan={5} className="text-center py-12 text-gray-400">No faculty found</td></tr>
                ) : faculty.map((f, i) => (
                  <tr key={i} className="tr">
                    <td className="td">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-blue-700 dark:text-blue-300 font-bold text-xs">
                          {f.name[0]}
                        </div>
                        <span className="font-semibold">{f.name}</span>
                      </div>
                    </td>
                    <td className="td text-sm">{f.email}</td>
                    <td className="td font-semibold">{f.class_name || 'N/A'}</td>
                    <td className="td text-center">{f.total_students}</td>
                    <td className="td">
                      <button onClick={() => setMsgTarget(f)}
                        className="btn-outline !py-1.5 !px-3 text-xs">
                        <Send size={12} />Message
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Message Modal */}
      {msgTarget && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-md p-6 fade-up">
            <div className="flex items-start justify-between mb-5">
              <div>
                <h3 className="font-bold text-gray-900 dark:text-white text-lg">Send Message to Faculty</h3>
                <p className="text-sm text-gray-500 mt-0.5">To: {msgTarget.name} ({msgTarget.class_name})</p>
              </div>
              <button onClick={() => setMsgTarget(null)} className="btn-ghost !px-2 !py-1">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={sendMsg} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold mb-1.5">Subject</label>
                <input type="text" value={form.subject}
                  onChange={e => setForm({...form, subject: e.target.value})}
                  className="field" placeholder="e.g. Student Performance Review" required />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1.5">Message</label>
                <textarea rows={4} value={form.message}
                  onChange={e => setForm({...form, message: e.target.value})}
                  className="field resize-none" placeholder="Type your message..." required />
              </div>
              <div className="flex gap-3">
                <button type="submit" disabled={sending} className="btn-primary flex-1 justify-center">
                  {sending ? <RefreshCw size={14} className="animate-spin" /> : <Send size={14} />}
                  {sending ? 'Sending...' : 'Send'}
                </button>
                <button type="button" onClick={() => setMsgTarget(null)} className="btn-ghost flex-1 justify-center border border-gray-200 dark:border-gray-700">
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Users}         label="Total Students" value={total_students}        color="violet" />
        <StatCard icon={Award}         label="Pass Rate"      value={`${passRate}%`}        color="green"  sub="Predicted safe" />
        <StatCard icon={AlertTriangle} label="At Risk"        value={rd.moderate + rd.high} color="amber"  sub="Need intervention" />
        <StatCard icon={XCircle}       label="High Risk"      value={rd.high}               color="red"    sub="Urgent attention" />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h2 className="font-bold text-gray-800 dark:text-white mb-4">Risk Distribution</h2>
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie data={pieData} cx="50%" cy="50%" innerRadius={60} outerRadius={100}
                dataKey="value" label={({ name, percent }) => `${name} ${(percent*100).toFixed(0)}%`} labelLine={false}>
                {pieData.map((e, i) => <Cell key={i} fill={e.color} />)}
              </Pie>
              <Tooltip formatter={(v) => [`${v} students`]} contentStyle={{ borderRadius: 10, border: 'none' }} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h2 className="font-bold text-gray-800 dark:text-white mb-4">Class-wise Breakdown</h2>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={classArr} barSize={22} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip contentStyle={{ borderRadius: 10, border: 'none' }} />
              <Legend />
              <Bar dataKey="safe"     fill="#10b981" name="Safe"     radius={[3,3,0,0]} stackId="a" />
              <Bar dataKey="moderate" fill="#f59e0b" name="Moderate"                   stackId="a" />
              <Bar dataKey="high"     fill="#ef4444" name="High Risk" radius={[0,0,3,3]} stackId="a" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Class Table */}
      <div className="card !p-0 overflow-hidden">
        <div className="p-5 border-b border-gray-100 dark:border-gray-800">
          <h2 className="font-bold text-gray-800 dark:text-white">Class-wise Analytics</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr>{['Class','Total','Safe','Moderate','High Risk','Avg Attendance','Pass Rate'].map(h => (
                <th key={h} className="th">{h}</th>
              ))}</tr>
            </thead>
            <tbody>
              {classArr.map((c, i) => (
                <tr key={i} className="tr">
                  <td className="td font-bold">{c.name}</td>
                  <td className="td text-center">{c.total}</td>
                  <td className="td text-center font-semibold text-emerald-600 dark:text-emerald-400">{c.safe}</td>
                  <td className="td text-center font-semibold text-amber-600  dark:text-amber-400">{c.moderate}</td>
                  <td className="td text-center font-semibold text-red-600    dark:text-red-400">{c.high}</td>
                  <td className="td text-center font-semibold">{c.avg_attendance}%</td>
                  <td className="td text-center">
                    <span className={`font-bold ${Number(c.pass_rate) >= 70 ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>
                      {c.pass_rate}%
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

// ── LAYOUT + ROUTING ───────────────────────────────────────────────────────────
function Layout() {
  const { user } = useContext(AuthCtx)
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-gray-950">
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {user?.role === 'student' && <StudentDashboard />}
        {user?.role === 'faculty' && <FacultyDashboard />}
        {user?.role === 'hod'     && <HODDashboard />}
      </main>
    </div>
  )
}

function Guard({ children }) {
  const { user, loading } = useContext(AuthCtx)
  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-gray-950">
      <div className="w-10 h-10 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin" />
    </div>
  )
  return user ? children : <Navigate to="/login" replace />
}

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <Routes>
            <Route path="/login"     element={<LoginPage />} />
            <Route path="/dashboard" element={<Guard><Layout /></Guard>} />
            <Route path="*"          element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  )
}