import { useEffect, useState } from 'react'
import { Crown, Medal } from 'lucide-react'
import { getLeaderboard } from '../services/leaderboardService'

export default function Leaderboard() {
  const [players, setPlayers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  useEffect(() => { getLeaderboard().then(setPlayers).catch((e) => setError(e.message || 'Could not load rankings.')).finally(() => setLoading(false)) }, [])
  return <main className="page-wrap"><div className="page-heading"><div className="eyebrow">VERIFIED COMPETITIVE PERFORMANCE</div><h1>HALL OF <span>FAME</span></h1><p>Rankings are based on admin-approved match results.</p></div>{loading ? <div className="empty-state">Loading verified rankings…</div> : error ? <div className="empty-state">{error}</div> : !players.length ? <div className="empty-state">No verified leaderboard results yet. Approved match results will appear here.</div> : <div className="leaderboard"><div className="leader-head"><span>RANK / PLAYER ID</span><span>APPROVED RESULTS</span><span>POINTS</span></div>{players.map((p, i) => <div className="leader-row" key={p.id}><div className="player-cell"><strong className={`rank rank-${i+1}`}>{i===0?<Crown size={18}/>:i===1?<Medal size={18}/>:i+1}</strong><span className="player-avatar">{p.id.slice(0,1).toUpperCase()}</span><span><b>Player {p.id.slice(0,8)}</b><small>Verified competitor</small></span></div><span>{p.approvedResults || 0}</span><strong className="points">{Number(p.points||0).toLocaleString('en-IN')}</strong></div>)}</div>}<p className="demo-note">Only results approved by Gaming Zone administrators contribute to official rankings. Player account details are not exposed on this public leaderboard.</p></main>
}
