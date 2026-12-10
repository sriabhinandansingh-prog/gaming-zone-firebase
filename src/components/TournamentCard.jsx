import { CalendarDays, Users, Trophy, ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
export default function TournamentCard({ tournament }) {
  return <article className="tournament-card">
    <div className={`game-art ${tournament.art || 'art-purple'}`}><span className="live-tag">{tournament.tag || 'OPEN FOR ENTRY'}</span><span className="game-name">{tournament.game}</span></div>
    <div className="tournament-info"><div className="eyebrow">{tournament.mode || (tournament.format === 'solo' ? 'SOLO · ONLINE' : `SQUAD · ${tournament.teamSize || 4} PLAYERS`)}</div><h3>{tournament.title}</h3>
      <div className="tournament-meta"><span><CalendarDays size={15}/>{tournament.dateLabel || (tournament.startAt?.toDate ? tournament.startAt.toDate().toLocaleString() : 'Date to be announced')}</span><span><Users size={15}/>{tournament.slots || `${tournament.registeredCount || 0}/${tournament.capacity || '—'}`} slots</span></div>
      <div className="card-bottom"><div><small>ENTRY</small><strong>FREE</strong></div><div><small>REWARD</small><strong className="prize">Non-cash / none</strong></div><Link to="/tournaments" className="round-arrow" aria-label="View tournament"><ArrowUpRight size={19}/></Link></div>
    </div>
  </article>
}
