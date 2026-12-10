import { ArrowUpRight, Crosshair, ShieldCheck, Trophy, Zap } from 'lucide-react'
import { Link } from 'react-router-dom'
import TournamentCard from '../components/TournamentCard'

const featured = [
  { id: 'demo-1', title: 'Clash Squad Championship', game: 'FREE FIRE', mode: '4V4 · CLASH SQUAD', entryFee: 0, prizePool: 0, slots: '32/64', dateLabel: 'Registration open', art: 'art-fire', tag: 'REGISTRATION OPEN' },
  { id: 'demo-2', title: 'Battle Royale Showdown', game: 'BGMI', mode: 'SQUAD · TPP', entryFee: 0, prizePool: 0, slots: '18/64', dateLabel: 'Coming soon', art: 'art-blue', tag: 'UPCOMING' },
  { id: 'demo-3', title: 'Valorant Night Cup', game: 'VALORANT', mode: '5V5 · COMPETITIVE', entryFee: 0, prizePool: 0, slots: '8/32', dateLabel: 'Coming soon', art: 'art-red', tag: 'UPCOMING' },
]
const stats = [{ value: '01', label: 'YOUR NEXT MATCH' }, { value: '24/7', label: 'ESPORTS ACTION' }, { value: '100%', label: 'COMPETITIVE SPIRIT' }]
export default function Home() {
  return <>
    <section className="hero"><div className="hero-grid"/><div className="hero-content"><div className="pill"><span className="pulse-dot"/> THE NEXT LEVEL OF COMPETITION</div><h1>PLAY HARD.<br/><span>RISE HIGHER.</span></h1><p>Discover competitions across popular esports titles, build your team, verify match results and climb the rankings.</p><div className="hero-actions"><Link className="btn btn-primary" to="/tournaments">Explore tournaments <ArrowUpRight size={18}/></Link><Link className="btn btn-ghost" to="/leaderboard">View leaderboard</Link></div><div className="hero-trust"><span><ShieldCheck size={16}/> Fair play focused</span><span><Zap size={16}/> Competitive events</span></div></div><div className="hero-visual"><div className="hero-orbit orbit-one"/><div className="hero-orbit orbit-two"/><div className="hero-emblem"><Crosshair size={116} strokeWidth={1.2}/><span>GZ</span></div><div className="floating-card card-top"><Trophy size={17}/><span>CHASE THE<br/><b>CHAMPION</b></span></div><div className="floating-card card-bottom"><span className="mini-dot"/> <span>ARENA STATUS<br/><b>READY TO PLAY</b></span></div></div><div className="hero-index">01 <span>/ 03</span></div></section>
    <section className="stats-strip">{stats.map((s) => <div className="stat" key={s.label}><strong>{s.value}</strong><span>{s.label}</span></div>)}</section>
    <section className="section-wrap"><div className="section-heading"><div><div className="eyebrow"><span/> COMPETE FOR GLORY</div><h2>FEATURED <span>TOURNAMENTS</span></h2><p>Find your game. Build your squad. Take the crown.</p></div><Link className="text-link" to="/tournaments">View all tournaments <ArrowUpRight size={17}/></Link></div><div className="tournament-grid">{featured.map((t) => <TournamentCard tournament={t} key={t.id}/>)}</div></section>
    <section className="join-banner"><div><div className="eyebrow">YOUR SQUAD IS WAITING</div><h2>READY TO ENTER<br/><span>THE ARENA?</span></h2><p>Create your player account and get ready for upcoming competitions.</p></div><Link to="/register" className="btn btn-primary">Create player account <ArrowUpRight size={18}/></Link></section>
  </>
}
