import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import TournamentCard from '../components/TournamentCard'
import { getOpenTournaments, registerForTournament } from '../services/tournamentService'
import { useAuth } from '../context/AuthContext'
import { games } from '../data/games'
const demos = [
  { id: 'demo-1', title: 'Clash Squad Championship', game: 'FREE FIRE', mode: '4V4 · CLASH SQUAD', format: 'squad', entryFee: 0, prizePool: 0, capacity: 64, registeredCount: 32, startAt: null, art: 'art-fire', tag: 'DEMO PREVIEW' },
  { id: 'demo-2', title: 'Battle Royale Showdown', game: 'BGMI', mode: 'SQUAD · TPP', format: 'squad', entryFee: 0, prizePool: 0, capacity: 64, registeredCount: 18, art: 'art-blue', tag: 'DEMO PREVIEW' },
  { id: 'demo-3', title: 'Valorant Night Cup', game: 'VALORANT', mode: 'SOLO · COMPETITIVE', format: 'solo', entryFee: 0, prizePool: 0, capacity: 32, registeredCount: 8, art: 'art-red', tag: 'DEMO PREVIEW' },
]
export default function Tournaments() {
  const [items, setItems] = useState(demos), [filter, setFilter] = useState('ALL'), [selected, setSelected] = useState(null), [teamName, setTeamName] = useState(''), [members, setMembers] = useState(''), [busy, setBusy] = useState(false), [message, setMessage] = useState('')
  const { user } = useAuth()
  useEffect(() => { getOpenTournaments().then(setItems).catch((e) => console.error(e)) }, [])
  const shown = filter === 'ALL' ? items : items.filter((t) => String(t.game).toUpperCase().includes(filter))
  async function submitRegistration(e) {
    e.preventDefault()
    if (!user) { setMessage('Please log in before registering.'); return }
    setBusy(true); setMessage('Confirming your free tournament slot…')
    try {
      const teamMembers = selected.format === 'squad' ? members.split(',').map(x => x.trim()).filter(Boolean) : []
      const result = await registerForTournament({ tournamentId: selected.id, teamName: selected.format === 'squad' ? teamName : '', teamMembers })
      setMessage(result.message || 'Registration confirmed! Your slot is secured.')
    } catch (error) { setMessage(error.message || 'Registration failed.') }
    finally { setBusy(false) }
  }
  return <main className="page-wrap"><div className="page-heading"><div className="eyebrow">FIND YOUR NEXT CHALLENGE</div><h1>TOURNAMENT <span>ARENA</span></h1><p>Choose your battleground and compete for the top spot.</p></div><div className="filter-row">{['ALL', ...games].map((f) => <button className={filter === f ? 'filter active' : 'filter'} key={f} onClick={() => setFilter(f)}>{f}</button>)}</div><div className="tournament-grid">{shown.map((t) => <div className="tournament-wrap" key={t.id}><TournamentCard tournament={t}/><div className="tournament-extra"><span>{t.format === 'solo' ? 'SOLO ENTRY' : `SQUAD · ${t.teamSize || 4} PLAYERS`}</span><span>{t.registeredCount || 0}/{t.capacity || t.maxPlayers || 0} {t.format === 'solo' ? 'players' : 'teams'}</span><div className="tournament-actions"><Link className="small-action" to={`/brackets/${t.id}`}>Bracket</Link><button className="small-action" onClick={()=>{setSelected(t);setMessage('');setTeamName('');setMembers('')}}>Register</button></div></div></div>)}</div>{!shown.length && <div className="empty-state">No tournaments in this category yet.</div>}<p className="demo-note">Launch policy: free-entry tournaments only. No deposits, cash entry fees, cash prizes or real-money wallet features are enabled. Demo cards are illustrative; live tournaments load from Firestore after Firebase setup.</p>
    {selected && <div className="modal-backdrop" role="presentation" onClick={()=>setSelected(null)}><section className="registration-modal" role="dialog" aria-modal="true" aria-labelledby="registration-title" onClick={e=>e.stopPropagation()}><button className="modal-close" onClick={()=>setSelected(null)} aria-label="Close">×</button><div className="eyebrow">TOURNAMENT ENTRY</div><h2 id="registration-title">{selected.title}</h2><p>{selected.game} · {selected.format === 'solo' ? 'Solo' : 'Squad'} · Free entry</p><small className="payment-test-note">Free-entry competition · No deposits or cash prizes</small><form onSubmit={submitRegistration}>{selected.format === 'squad' && <><label>Team name<input required minLength="2" maxLength="32" value={teamName} onChange={e=>setTeamName(e.target.value)} placeholder="Enter team name"/></label><label>Teammate names / game IDs<textarea rows="3" value={members} onChange={e=>setMembers(e.target.value)} placeholder="Enter teammate names or IDs separated by commas"/></label><small>Leader account is taken from your signed-in profile. Backend checks team size.</small></>}{selected.format === 'solo' && <p>Your signed-in player account will be registered as the participant.</p>}<button className="primary-btn" disabled={busy || selected.id.startsWith('demo-')}>{selected.id.startsWith('demo-') ? 'Connect Firebase to register' : busy ? 'Reserving…' : 'Reserve slot'}</button>{message && <div className="form-message" role="status">{message}</div>}{!user && <p><Link to="/login">Log in</Link> to register.</p>}</form></section></div>}
  </main>
}
