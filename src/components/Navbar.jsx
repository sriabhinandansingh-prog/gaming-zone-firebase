import { Link, NavLink } from 'react-router-dom'
import { Gamepad2, Menu, X, UserRound, LogOut } from 'lucide-react'
import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { logOut } from '../services/authService'

export default function Navbar() {
  const [open, setOpen] = useState(false)
  const { user } = useAuth()
  const close = () => setOpen(false)
  return <header className="site-header"><div className="nav-wrap">
    <Link to="/" className="brand" onClick={close}><span className="brand-mark"><Gamepad2 size={22}/></span><span>GAMING<span className="brand-accent">ZONE</span><small>THE ESPORTS ARENA</small></span></Link>
    <button className="mobile-menu" onClick={() => setOpen(!open)} aria-label="Toggle navigation">{open ? <X/> : <Menu/>}</button>
    <nav className={open ? 'nav-links open' : 'nav-links'}>
      <NavLink to="/" onClick={close}>Home</NavLink><NavLink to="/tournaments" onClick={close}>Tournaments</NavLink><NavLink to="/leaderboard" onClick={close}>Leaderboard</NavLink>
      {user ? <><NavLink to="/dashboard" onClick={close}>Dashboard</NavLink><NavLink to="/matches" onClick={close}>My Matches</NavLink><NavLink to="/profile" onClick={close}>Profile</NavLink><NavLink to="/teams" onClick={close}>Teams</NavLink><NavLink to="/admin" onClick={close}>Admin</NavLink><button className="nav-login" onClick={async () => { await logOut(); close() }}><LogOut size={16}/> Logout</button></> : <Link className="nav-login" to="/login" onClick={close}><UserRound size={16}/> Login / Join</Link>}
    </nav>
  </div></header>
}
