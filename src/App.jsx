import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { useEffect, useState } from 'react'
import Navbar from './components/Navbar'
import Home from './pages/Home'
import Tournaments from './pages/Tournaments'
import Leaderboard from './pages/Leaderboard'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import AdminDashboard from './pages/AdminDashboard'
import MatchCenter from './pages/MatchCenter'
import Profile from './pages/Profile'
import Teams from './pages/Teams'
import Bracket from './pages/Bracket'
import Fixtures from './pages/Fixtures'
import { AuthProvider, useAuth } from './context/AuthContext'
import { firebaseConfigured } from './firebase/config'

function ProtectedRoute({ children, admin = false }) {
  const { user, loading } = useAuth(); const [isAdmin, setIsAdmin] = useState(false); const [checking, setChecking] = useState(admin)
  useEffect(() => { let active = true; if (admin && user) user.getIdTokenResult(true).then((token) => { if (active) setIsAdmin(token.claims.admin === true || token.claims.superadmin === true) }).catch(() => {}).finally(() => { if (active) setChecking(false) }); else setChecking(false); return () => { active = false } }, [admin, user])
  if (loading || checking) return <div className="loading">Checking account permissions…</div>
  if (!user) return <Navigate to="/login" replace />
  if (admin && !isAdmin) return <main className="page-wrap"><div className="empty-state">Admin access required.</div></main>
  return children
}
function Layout() { return <><Navbar/><Routes><Route path="/" element={<Home/>}/><Route path="/tournaments" element={<Tournaments/>}/><Route path="/leaderboard" element={<Leaderboard/>}/><Route path="/login" element={<Login/>}/><Route path="/register" element={<Register/>}/><Route path="/dashboard" element={<ProtectedRoute><Dashboard/></ProtectedRoute>}/><Route path="/matches" element={<ProtectedRoute><MatchCenter/></ProtectedRoute>}/><Route path="/profile" element={<ProtectedRoute><Profile/></ProtectedRoute>}/><Route path="/teams" element={<ProtectedRoute><Teams/></ProtectedRoute>}/><Route path="/brackets/:tournamentId" element={<Bracket/>}/><Route path="/fixtures/:tournamentId" element={<Fixtures/>}/><Route path="/admin" element={<ProtectedRoute admin><AdminDashboard/></ProtectedRoute>}/><Route path="*" element={<Navigate to="/" replace/>}/></Routes><footer className="footer"><div className="brand"><span className="brand-mark">GZ</span><span>GAMING<span className="brand-accent">ZONE</span><small>THE ESPORTS ARENA</small></span></div><span>Compete with respect. Play with passion.</span><span>© {new Date().getFullYear()} Gaming Zone</span></footer>{!firebaseConfigured && <div className="setup-banner">Preview mode · Add your Firebase keys in <code>.env</code> to enable accounts and live data.</div>}</> }
export default function App() { return <BrowserRouter basename={(import.meta.env.BASE_URL || "/").replace(/\/$/, "") || "/"}><AuthProvider><Layout/></AuthProvider></BrowserRouter> }
