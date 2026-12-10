import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Trophy, GitBranch, RefreshCw } from 'lucide-react'
import { getTournamentBracket, setBracketMatchWinner } from '../services/bracketService'
import { useAuth } from '../context/AuthContext'

export default function Bracket() {
  const { tournamentId } = useParams()
  const { user } = useAuth()
  const [matches, setMatches] = useState([])
  const [isAdmin, setIsAdmin] = useState(false)
  const [busy, setBusy] = useState('')
  const [message, setMessage] = useState('')
  async function refresh() {
    try { setMatches(await getTournamentBracket(tournamentId)); setMessage('') }
    catch (e) { setMessage(e.message || 'Could not load bracket. Check that the bracket has been generated.') }
  }
  useEffect(() => { refresh() }, [tournamentId])
  useEffect(() => { let active = true; if (user) user.getIdTokenResult().then(t => { if (active) setIsAdmin(t.claims.admin === true || t.claims.superadmin === true) }).catch(() => {}); return () => { active = false } }, [user])
  const rounds = useMemo(() => [...new Set(matches.map(m => m.round))].sort((a,b)=>a-b).map(round => ({ round, items: matches.filter(m=>m.round===round).sort((a,b)=>a.matchNumber-b.matchNumber) })), [matches])
  async function chooseWinner(match, entryId) {
    setBusy(match.id); setMessage('')
    try { await setBracketMatchWinner({ tournamentId, matchId: match.id, winnerEntryId: entryId }); setMessage('Winner confirmed and advanced to the next round.'); await refresh() }
    catch (e) { setMessage(e.message || 'Could not advance winner.') }
    finally { setBusy('') }
  }
  return <main className="page-wrap bracket-page">
    <div className="page-heading"><div className="eyebrow"><GitBranch size={14}/> TOURNAMENT STRUCTURE</div><h1>TOURNAMENT <span>BRACKET</span></h1><p>Single-elimination fixture tree. Only authorised admins can confirm winners.</p></div>
    <div className="bracket-toolbar"><span>TOURNAMENT ID · {tournamentId}</span><button className="secondary-btn" onClick={refresh}><RefreshCw size={15}/> Refresh bracket</button></div>
    {message && <div className="form-message" role="status">{message}</div>}
    {!matches.length ? <div className="empty-state">No bracket is available yet. An administrator must generate it after at least two registrations are confirmed. <Link to="/tournaments">Browse tournaments</Link>.</div> : <>
      <div className="bracket-rounds">{rounds.map(({round,items})=><section className="bracket-round" key={round}><div className="eyebrow">ROUND {round}</div>{items.map(match=>{
        const winner = match.winnerEntryId
        const entrants = [match.participantA,match.participantB]
        return <article className="bracket-match" key={match.id}>
          <div className="bracket-match-head"><span>{match.id.toUpperCase()}</span><span className={`bracket-status ${match.status}`}>{match.status.replace('_',' ')}</span></div>
          {entrants.map((entry,i)=><div className={`bracket-entrant ${winner===entry?.entryId?'winner':''}`} key={entry?.entryId || `empty-${i}`}>
            <span>{entry?.label || 'Waiting for opponent'}</span>{winner===entry?.entryId && <Trophy size={14} />}
            {isAdmin && match.status==='ready' && entry && <button disabled={!!busy} className="pick-winner" onClick={()=>chooseWinner(match,entry.entryId)}>{busy===match.id?'Saving…':'Select winner'}</button>}
          </div>)}
          {match.status==='bye' && <small className="bracket-note">Automatic bye · advanced</small>}
        </article>
      })}</section>)}</div>
      {matches.some(m=>['completed','bye'].includes(m.status) && !m.nextMatchId && m.winnerEntryId) && <div className="champion-banner"><Trophy size={26}/><div><small>TOURNAMENT CHAMPION</small><strong>{matches.find(m=>['completed','bye'].includes(m.status)&&!m.nextMatchId&&m.winnerEntryId)?.participantA?.entryId===matches.find(m=>['completed','bye'].includes(m.status)&&!m.nextMatchId&&m.winnerEntryId)?.winnerEntryId ? matches.find(m=>['completed','bye'].includes(m.status)&&!m.nextMatchId&&m.winnerEntryId)?.participantA?.label : matches.find(m=>['completed','bye'].includes(m.status)&&!m.nextMatchId&&m.winnerEntryId)?.participantB?.label}</strong></div></div>}
    </>}
    <p className="bracket-footnote">Bracket generation locks the confirmed registration list. For fairness, resolve disputes and verify results before an admin confirms a winner.</p>
  </main>
}
