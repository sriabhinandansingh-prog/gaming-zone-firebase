import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { getMyMatches, submitMatchResult, reportMatch } from '../services/matchService'

export default function MatchCenter() {
  const { user } = useAuth()
  const [matches, setMatches] = useState([])
  const [busy, setBusy] = useState('')
  const [message, setMessage] = useState('')
  const [forms, setForms] = useState({})
  async function refresh() { try { setMatches(await getMyMatches(user.uid)) } catch (e) { setMessage(e.message || 'Could not load matches.') } }
  useEffect(() => { if (user) refresh() }, [user])
  async function submit(matchId) {
    const form = forms[matchId] || {}
    setBusy(matchId); setMessage('')
    try { await submitMatchResult({ matchId, placement: Number(form.placement), score: Number(form.score || 0), evidenceUrl: form.evidenceUrl || '' }); setMessage('Result submitted for admin review.'); await refresh() }
    catch (e) { setMessage(e.message || 'Result submission failed.') }
    finally { setBusy('') }
  }
  async function report(matchId) {
    const reason = window.prompt('Describe the fair-play issue (minimum 8 characters):')
    if (!reason) return
    setBusy(matchId); setMessage('')
    try { await reportMatch({ matchId, reason }); setMessage('Report submitted to the moderation team.') }
    catch (e) { setMessage(e.message || 'Could not submit report.') }
    finally { setBusy('') }
  }
  return <main className="page-wrap"><div className="page-heading"><div className="eyebrow">PLAYER OPERATIONS</div><h1>MATCH <span>CENTER</span></h1><p>Your scheduled matches, private room details and result submissions.</p></div>
    {message && <div className="form-message" role="status">{message}</div>}
    {!matches.length ? <div className="empty-state">No matches assigned to your account yet. Once an admin schedules a match for a tournament you joined, it will appear here.</div> : <div className="match-list">{matches.map((m) => <article className="match-card" key={m.id}><div className="eyebrow">{m.game} · {m.status.toUpperCase()}</div><h2>{m.title}</h2><p>{m.tournamentTitle}</p><div className="match-room"><span>ROOM ID</span><b>{m.roomId}</b><span>ROOM PASSWORD</span><b>{m.roomPassword || 'Not required'}</b></div><p>Start: {m.startAt?.toDate ? m.startAt.toDate().toLocaleString() : 'Time to be announced'}</p><div className="form-grid"><label>Placement<input type="number" min="1" max="100" value={forms[m.id]?.placement || ''} onChange={e=>setForms(v=>({...v,[m.id]:{...v[m.id],placement:e.target.value}}))}/></label><label>Score<input type="number" min="0" value={forms[m.id]?.score || ''} onChange={e=>setForms(v=>({...v,[m.id]:{...v[m.id],score:e.target.value}}))}/></label><label className="full-field">Evidence URL (optional)<input type="url" placeholder="https://..." value={forms[m.id]?.evidenceUrl || ''} onChange={e=>setForms(v=>({...v,[m.id]:{...v[m.id],evidenceUrl:e.target.value}}))}/></label></div><div className="match-actions"><button className="primary-btn" disabled={busy===m.id || m.resultStatus==='approved'} onClick={()=>submit(m.id)}>{m.resultStatus==='approved'?'Result approved':busy===m.id?'Submitting…':'Submit result'}</button><button className="secondary-btn" disabled={busy===m.id} onClick={()=>report(m.id)}>Report fair-play issue</button></div></article>)}</div>}
  </main>
}
