/** One season of one team: its place on the scarf, the side that played, every game and every player. And the games made from them. */
import { useEffect, useMemo, useRef, useState } from 'react'
import { TooFew, useBook } from './era'
import { cheer, groan } from './crowd'
import { fmt, kitOf, nick, surname, the, useLoad, type Index, type Lite } from './data'
import { Field, type Man } from './field'
import type { P, Miss } from './games'
import { ambiguous, match, nearly, notIt, pick, poss, shuffle, type Q } from './quiz'
import { board, day, draw, goals, loadYear, man, ord, pickYears, result, scores, seasonQs, story, weight, where, type Book, type Game, type Sum, type Year } from './seasons'
import { getSave, record, setLast, useSave } from './store'
import { Jump, Trail, up } from './nav'
import { Booked, go, Link, plural, Slip, useTitle, useWall } from './ui'

const share = (s: Sum) => { const n = (s.w ?? 0) + (s.d ?? 0) + (s.l ?? 0) + (s.o ?? 0); return n ? ((s.w ?? 0) + (s.d ?? 0) / 2) / n : .1 }
export const sums = (b: Book, s: Sum) => {
  const n = (s.w ?? 0) + (s.l ?? 0) + (s.d ?? 0) + (s.o ?? 0), out: string[] = [], race = b.k === 'racing', lg = s.lg && !/^as the/.test(s.lg) ? s.lg : ''
  if (s.pos) out.push(race ? `${ord(s.pos)} in the championship with ${plural(s.pts ?? 0, 'point')}.` : `${ord(s.pos)} of ${s.of} in the ${lg}.`); else if (lg && b.k !== 'nation' && !race && n) out.push(`${lg}.`); if (s.lg && /^as the/.test(s.lg)) out.push(`Played ${s.lg}.`); if (race && lg) out.push(`Drove for ${lg}.`)
  if (n) out.push(race ? `Won ${s.w} of ${plural(n, 'race')}.` : b.k === 'cricket' && s.d ? `Won ${s.w}, lost ${s.l}, and ${s.d} drawn or not finished.` : `Won ${s.w}${s.d ? `, drew ${s.d}` : ''}, lost ${s.l}${s.o ? ` and ${s.o} in overtime` : ''}.`)
  if (s.gf != null && b.k !== 'basketball') out.push(`Scored ${s.gf} ${b.k === 'baseball' ? 'runs' : b.k === 'american-football' || b.k === 'rugby' ? 'points' : 'goals'} and gave up ${s.ga}.`)
  if (s.m?.length) out.push(`${b.k === 'american-football' ? 'Head coach' : 'Manager'}: ${s.m.join(', then ')}.`)
  return out.join(' ')
}
const best = (b: Book, s: Sum) => { const t = (s.t ?? []).slice(0, 2), u = (x: [number, string, number]) => `${fmt(x[2], b.cols[x[0]].k)} ${s.lo ? 'league ' : ''}${b.cols[x[0]].u}`; return t.length > 1 && t[0][1] === t[1][1] ? `${t[0][1]}, ${u(t[0])} and ${u(t[1])}` : t.map(x => `${x[1]}, ${u(x)}`).join('. ') }

/** The club's whole life as a knitted scarf: one row a season, taller for more wins, gold for a trophy. */
export function Scarf({ b, at, onAt, truth, label }: { b: Book; at: number; onAt: (i: number) => void; truth?: number; label: string }) {
  const ref = useRef<HTMLDivElement>(null), down = useRef(false), to = (x: number) => { const el = ref.current!, r = el.getBoundingClientRect(); onAt(Math.max(0, Math.min(b.s.length - 1, Math.floor((x - r.left) / r.width * b.s.length)))) }
  return <div className="scarf"><div ref={ref} className="knit" role="slider" tabIndex={0} aria-label={label} aria-valuemin={0} aria-valuemax={b.s.length - 1} aria-valuenow={at} aria-valuetext={b.s[at]?.n}
    onPointerDown={e => { down.current = true; e.currentTarget.setPointerCapture(e.pointerId); to(e.clientX) }} onPointerMove={e => { if (down.current || e.pointerType === 'mouse' && truth == null && !e.buttons && ref.current!.dataset.hover) to(e.clientX) }} onPointerUp={() => { down.current = false }} onPointerCancel={() => { down.current = false }}
    onKeyDown={e => { const d = { ArrowLeft: -1, ArrowRight: 1, ArrowDown: -1, ArrowUp: 1, PageDown: -10, PageUp: 10 }[e.key]; if (d) { e.preventDefault(); onAt(Math.max(0, Math.min(b.s.length - 1, at + d))) } }}>
    {b.s.map((s, i) => <i key={s.y} className={(Math.floor(s.y / 10) % 2 ? 'odd' : '') + (s.won?.length ? ' won' : '') + (i === at ? ' at' : '') + (i === truth ? ' truth' : '')} style={{ height: 34 + share(s) * 66 + '%', animationDelay: Math.min(900, i * 9) + 'ms' }} />)}</div>
    <div className="decades" aria-hidden>{b.s.map((s, i) => s.y % (b.s.length > 70 ? 20 : b.s.length > 26 ? 10 : 5) === 0 && i < b.s.length - 2 ? <span key={s.y} style={{ left: (i + .5) / b.s.length * 100 + '%' }}>{s.y}</span> : null)}</div></div>
}
/** The scarf on a team page. */
export function Seasons({ id, lite }: { id: string; lite: Lite }) {
  const b = useLoad<Book>('g/' + id), [at, setAt] = useState<number | null>(null)
  if (b === 'error') return null; if (!b) return <section className="wool" id="seasons" data-j="Seasons" style={{ minHeight: 420 }} />
  const start = b.s.reduce((a, s, i) => s.won?.length && s.h?.includes('l') ? i : a, b.s.length - 1), i = at ?? start, s = b.s[i], games = lite.gs?.[1] ?? 0
  return <section className="wool" id="seasons" data-j="Seasons"><div className="in"><div className="woolhead"><h2 className="disp">{b.s.length} {b.k === 'nation' || b.k === 'cricket' ? 'years' : 'seasons'}, game by game</h2><p>{b.k === 'racing' ? plural(games, 'race').replace(/^\d+/, games.toLocaleString('en-US')) : games.toLocaleString('en-US') + ' games'} on file. One row for each season. The taller it is, the more they won. Gold means a trophy.</p></div>
    <Scarf b={b} at={i} onAt={setAt} label="Season" />
    <div className="pickyr"><p><b className="disp">{s.n}</b></p><p className="say">{sums(b, s)}{s.won?.length ? ` Won: ${s.won.map(w => cup(w, s)).join(', ')}.` : ''}{best(b, s) ? ` ${best(b, s)}.` : ''}</p><Link to={`/t/${id}/${s.y}`} className="go">Open {s.n}</Link></div></div></section>
}

const FULL = { tennis: '', football: 'The team that started', nation: 'The team that started', basketball: 'The starting five', baseball: 'The starting nine', 'american-football': 'First choice', hockey: 'Best by position', cricket: 'The eleven, in batting order', racing: '', rugby: 'The team that started' }
export const lineup = (b: Book, y: Year, g: Game): { men: Man[]; form?: string } | null => {
  const x = g[7]; if (!x?.l || x.l.length < 5) return null; const l = b.k === 'baseball' && x.sp != null && !x.f?.includes('1') ? [...x.l, x.sp] : x.l
  return { men: l.map((i, k) => ({ n: man(y, i), no: b.k === 'cricket' ? k + 1 : y.p[i][2], hint: b.k === 'cricket' ? `Number ${k + 1}` : b.k === 'baseball' ? SPOT[(x.f + 'P')[k]] : y.p[i][1] || 'Player', c: x.k === i })), form: b.k === 'baseball' && l !== x.l ? x.f + 'P' : x.f }
}
const SPOT: Record<string, string> = { 1: 'Pitcher', 2: 'Catcher', 3: 'First base', 4: 'Second base', 5: 'Third base', 6: 'Shortstop', 7: 'Left field', 8: 'Centre field', 9: 'Right field', D: 'Designated hitter', P: 'Pitcher' }
/** No line-ups in the records for hockey: show the best season at each position, and say so. */
const topSix = (y: Year): Man[] | null => {
  const sk = y.st?.[0], gk = y.st2?.[0]; if (!sk) return null; const by = (re: RegExp, n: number) => sk.filter(r => re.test(y.p[r[0]][1] ?? '')).sort((a, z) => z[4] - a[4]).slice(0, n), l = [gk?.[0], ...by(/Defence/, 2), ...by(/Left/, 1), ...by(/Centre/, 1), ...by(/Right/, 1)]
  return l.length === 6 && l.every(Boolean) ? l.map((r, i) => ({ n: man(y, r![0]), hint: y.p[r![0]][1], sub: i ? plural(r![4], 'point') : plural(r![2], 'win') })) : null
}
const LET = { W: 'Won', D: 'Drew', L: 'Lost' }
function GameRow({ b, y, g, i, open, set, yr, lite }: { b: Book; y: Year; g: Game; i: number; open: boolean; set: () => void; yr: number; lite: Lite }) {
  const r = result(g), x = g[7] ?? {}, L = lineup(b, y, g), kit = kitOf(lite.kit), race = b.k === 'racing', who = goals(y, g), more = !!(L || who || x.t?.length || x.a || x.q || x.d || x.bt || x.sp != null || x.gk != null || x.m)
  return <li className={open ? 'open' : ''}><button className="gm" onClick={set} aria-expanded={open} disabled={!more}><span className="dt">{day(g[0], false)}</span><i className={'wdl ' + (race ? g[5] === 1 ? 'W' : typeof g[5] === 'number' && g[5] < 4 ? 'D' : 'N' : r)}>{race ? g[5] ?? 'x' : r}<span className="sr">{race ? '' : LET[r]}</span></i><span className="op"><b>{y.o[g[3]]}</b><small>{where(y, g) || x.v}</small></span><span className="sco">{race ? '' : x.nr ? 'No result' : typeof g[5] === 'string' ? <><i>{g[5]}</i><i>{g[6]}</i></> : board(g)}{x.p && <small>{x.p} on penalties</small>}{x.pw != null && !x.p && <small>{x.pw ? 'Won' : 'Lost'} on penalties</small>}{x.by && <small>by {x.by}</small>}{x.ot ? <small>{x.ot === 2 ? 'shootout' : 'overtime'}</small> : null}</span></button>
    {open && <div className="deep"><div className="notes">
      {(who || !!x.t?.length) && <p>{who && <><b>{nick(lite)}:</b> {who}. </>}{!!x.t?.length && <><b>{y.o[g[3]]}:</b> {x.t.map(([m, n, k]) => `${surname(n)} ${m || ''}${k === 1 ? ' pen' : k === 2 ? ' own goal' : ''}`.trim()).join(', ')}.</>}</p>}
      {x.d && <ul className="cars">{x.d.map(d => <li key={d[0]}><b>{man(y, d[0])}</b> {typeof d[2] === 'number' ? ord(d[2]) : 'did not finish'}{d[1] ? `, started ${ord(d[1])}` : ''}{d[4] ? ` (${d[4].toLowerCase()})` : ''}{d[3] ? `, ${plural(d[3], 'point')}` : ''}</li>)}{x.w && <li>Won by <b>{x.w.split(', ')[0]}</b> for {x.w.split(', ')[1]}</li>}</ul>}
      {x.q && b.k === 'basketball' && <p><b>Leaders:</b> {man(y, x.q[0])} {x.q[1]} points, {man(y, x.q[2])} {x.q[3]} rebounds, {man(y, x.q[4])} {x.q[5]} assists.</p>}
      {b.k === 'american-football' && x.sp != null && <p><b>Quarterback:</b> {man(y, x.sp)}.{x.q ? ` ${man(y, x.q[0])} threw for ${x.q[1]} yards, ${man(y, x.q[2])} ran for ${x.q[3]}, ${man(y, x.q[4])} caught ${x.q[5]}.` : ''}</p>}
      {b.k === 'baseball' && x.sp != null && <p><b>Starting pitcher:</b> {man(y, x.sp)}.</p>}
      {(x.gk != null || x.gw != null) && <p>{x.gw != null && <><b>Winning goal:</b> {man(y, x.gw)}. </>}{x.gk != null && <><b>In goal:</b> {man(y, x.gk)}.</>}</p>}
      {(x.bt || x.bw) && <p>{x.bt && <><b>Top scorer:</b> {man(y, x.bt[0])}, {x.bt[1]} runs. </>}{x.bw && <><b>Best bowler:</b> {man(y, x.bw[0])}, {x.bw[1]} for {x.bw[2]}. </>}{x.pm != null && <><b>Player of the match:</b> {typeof x.pm === 'number' ? man(y, x.pm) : x.pm}.</>}</p>}
      {!!x.tr?.length && <p><b>Tries:</b> {x.tr.map(([n, c]) => n + (c > 1 ? ` ${c}` : '')).join(', ')}.</p>}
      {!!x.b?.length && <p><b>Came on:</b> {x.b.map(k => man(y, k)).join(', ')}.</p>}
      <p>{[x.m && `${b.k === 'american-football' ? 'Head coach' : 'Manager'}: ${x.m}`, x.v && b.k !== 'racing' && x.v, x.a && `Attendance: ${x.a.toLocaleString('en-US')}`].filter(Boolean).join('. ')}</p></div>
      {L && <div className="wallbit"><Field kit={kit} kind={b.k} men={L.men} form={L.form} label={FULL[b.k]} /><Link to={`/play/lineup/t/${lite.id}?y=${yr}&g=${i}`} className="tape btn">Name this line-up from memory</Link></div>}</div>}</li>
}

export function SeasonPage({ id, yr }: { id: string; yr: number }) {
  const ix = useLoad<Index>('index'), b = useLoad<Book>('g/' + id), lite = ix && ix !== 'error' ? ix.teams.find(t => t.id === id) : undefined, B = b && b !== 'error' ? b : null, i = B ? B.s.findIndex(s => s.y === yr) : -1, s = B?.s[i], f = useLoad<Record<string, Year>>(s ? `g/${id}.${s.f}` : null)
  const y = f && f !== 'error' ? f[String(yr)] : null, kit = lite ? kitOf(lite.kit) : null, [comp, setComp] = useState(-1), [open, setOpen] = useState<number | null>(null), [all, setAll] = useState(false); useWall(kit); useTitle(lite && s ? `${lite.n} ${s.n}` : 'Season')
  useEffect(() => { setLast(id) }, [id])
  useEffect(() => { const f = (e: KeyboardEvent) => { if (!B || i < 0 || e.target instanceof HTMLElement && e.target.closest('input,.knit,.search')) return; const n = e.key === 'ArrowLeft' ? B.s[i - 1] : e.key === 'ArrowRight' ? B.s[i + 1] : null; if (n) go(`/t/${id}/${n.y}`) }; addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [B, i, id])
  const star = useMemo(() => { if (!y || !B) return null; let g: Game | null = null, m = -1; for (const z of y.g) { const w = lineup(B, y, z) ? weight(y, z) + (z[7]!.a ?? 0) / 4e5 + (result(z) === 'W' ? .3 : 0) : -1; if (w > m) { m = w; g = z } } return m > 0 ? g : null }, [y, B])
  if (ix === 'error' || b === 'error' || (B && !s) || (ix && !lite)) return <main className="wide"><h1 className="q">That season is not on file.</h1><button className="go" onClick={() => go(`/t/${id}`)}>Back to the team</button></main>
  if (!lite || !B || !s || !kit) return <main className="wide"><p className="lead">Finding the season.</p></main>
  const L = star && y ? lineup(B, y, star) : null, six = y && B.k === 'hockey' ? topSix(y) : null, xi = y?.xi, list = y ? y.g.map((g, k) => [g, k] as [Game, number]).filter(([g]) => comp < 0 || g[1] === comp) : [], P = `/play/%/t/${id}?y=${yr}`, way = (m: string) => P.replace('%', m), old = B.s[i - 1], next = B.s[i + 1]
  return <main className="yr"><section className="yrhero" id="top" data-j={B.k === 'rugby' ? 'The year' : 'The side'}><div className="in">
    <Trail steps={[...up(lite), [s.n]]}><p className="hop">{old && <Link to={`/t/${id}/${old.y}`}>Before: {old.n}</Link>}{next && <Link to={`/t/${id}/${next.y}`}>After: {next.n}</Link>}</p></Trail>
    <div className="yrgrid"><div><h1 className="disp yrname">{s.n}</h1><p className="facts">{sums(B, s)}</p>{!!s.won?.length && <ul className="gold">{s.won.map(w => <li key={w}>{cup(w, s)}</li>)}</ul>}{best(B, s) && <p className="facts">{best(B, s)}.</p>}
      {y && <div className="row acts"><Link to={way('seasons')} className="go">Quiz me on {s.n}</Link>{s.h?.includes('l') && <Link to={way('lineup')} className="tape btn">Name a line-up</Link>}{B.k !== 'racing' && B.k !== 'cricket' && y.g.length > 7 && <Link to={way('score')} className="tape btn">What was the score?</Link>}{B.k !== 'racing' && B.k !== 'cricket' && y.g.length > 7 && <Link to={way('relive')} className="tape btn">Relive it</Link>}<Link to={way('names')} className="tape btn">{B.k === 'racing' ? 'Name the drivers' : B.k === 'rugby' ? 'Name the opponents' : 'Name the players'}</Link></div>}</div>
      <div className="starfield">{y && (L && star ? <><Field kit={kit} kind={B.k} men={L.men} form={L.form} label={FULL[B.k]} /><p>{story(lite, y, star)}</p></> : xi ? <Sides kit={kit} y={y} xi={xi} /> : six ? <><Field kit={kit} kind="hockey" men={six} label={FULL.hockey} /><p>The top scorer at each position this season, and the goalkeeper with the most wins.</p></> : usual(B, y) ? <><Field kit={kit} kind={B.k} men={usual(B, y)!} form="442" label="The eleven who played most" /><p>The goalkeeper, four defenders, four midfielders and two forwards who played most in {s.n}. The team sheets for this season are not on file, so where each one stood is our guess.</p></> : y.st ? <Leaders kit={kit} b={B} y={y} /> : <Form y={y} />)}</div></div>
    <Scarf b={B} at={i} onAt={k => { if (k !== i) go(`/t/${id}/${B.s[k].y}`) }} label="Change season" /></div></section>
    <Jump name={`${nick(lite)} ${s.n}`} dep={y ? id + yr : ''} />
    <div className="paper file"><div className="in">{!y ? <p className="lead">{f === 'error' ? 'That did not load. Check your connection and reload the page.' : 'Getting the results out.'}</p> : <>
      {!!y.g.length && <section className="sec" id="games" data-j={B.k === 'racing' ? 'Races' : 'Games'}><header><h2>{B.k === 'racing' ? 'Every race' : 'Every game'}</h2><p>{B.k === 'racing' ? plural(y.g.length, 'race') : plural(y.g.length, 'game')} on file. Open one to see {B.k === 'rugby' ? 'who scored the tries' : 'who played'}.</p></header><div>{y.c.length > 1 && <div className="tabs"><button aria-pressed={comp < 0} onClick={() => { setComp(-1); setOpen(null) }}>All</button>{y.c.map((c, k) => y.g.some(g => g[1] === k) && <button key={c} aria-pressed={comp === k} onClick={() => { setComp(k); setOpen(null) }}>{c}</button>)}</div>}
        <ol className="gms">{(all || list.length < 90 ? list : list.slice(0, 60)).map(([g, k]) => <GameRow key={k} b={B} y={y} g={g} i={k} open={open === k} set={() => setOpen(open === k ? null : k)} yr={yr} lite={lite} />)}</ol>{list.length >= 90 && !all && <button className="tape btn" onClick={() => setAll(true)}>Show all {list.length}</button>}</div></section>}
      {y.st && <Stats b={B} y={y} head={B.n1 ?? 'Players'} st={y.st} cols={B.cols} />}{y.st2 && <Stats b={B} y={y} head={B.n2 ?? 'Goalkeepers'} st={y.st2} cols={B.cols2!} />}
      {!!y.r?.length && <Roster y={y} />}
      <p className="src">Sources: {B.src.join(', ')}. Older seasons have fewer line-ups and scorers on record. <Link to="/about">About the data</Link></p></>}</div></div></main>
}
/** Everyone on the roster, by shirt number. */
function Roster({ y }: { y: Year }) {
  const [all, set] = useState(false), num = y.r!.filter(i => y.p[i][2]).length > y.r!.length * .6, l = y.r!.map(i => y.p[i]).sort((a, b) => num ? (a[2] || 999) - (b[2] || 999) : 0)
  return <section className="sec" id="roster" data-j="Roster"><header><h2>The roster</h2><p>{l.length} players{num ? ', by shirt number' : ', by position'}.</p></header><div><div className="tablewrap"><table><thead><tr>{num && <th className="n">Number</th>}<th>Name</th><th>Position</th></tr></thead><tbody>{l.slice(0, all ? 999 : 14).map((x, i) => <tr key={i}>{num && <td className="n">{x[2] || ''}</td>}<th>{x[0]}</th><td>{x[1]}</td></tr>)}</tbody></table></div>{l.length > 14 && !all && <button className="tape btn" onClick={() => set(true)}>Show all {l.length}</button>}</div></section>
}
function Sides({ kit, y, xi }: { kit: ReturnType<typeof kitOf>; y: Year; xi: NonNullable<Year['xi']> }) { const [k, set] = useState(0), s = xi[k]; return <><div className="tabs">{xi.map((x, i) => <button key={x.n} aria-pressed={i === k} onClick={() => set(i)}>{x.n}</button>)}</div><Field key={k} kit={kit} kind="american-football" men={s.l.map(i => ({ n: man(y, i), no: y.p[i][2] }))} tags={s.q} label={s.n} /><p>First choice for most of the season, from the weekly depth charts.</p></> }
/** Honours lists run a trophy's old and new names together. Use the one it had that year: [names, the last year of the old one, old, new]. */
const NAMES: [RegExp, number, string, string][] = [[/^First Division \/ Premier/, 1991, 'First Division', 'Premier League'], [/Charity Shield/, 2001, 'Charity Shield', 'Community Shield'], [/^European Cup \/ UEFA Ch/, 1991, 'European Cup', 'Champions League'], [/^German Champions/, 1962, 'German championship', 'Bundesliga'], [/^South American Ch/, 1974, 'South American Championship', 'Copa América'], [/^Football League Cup/, 0, '', 'League Cup'], [/^UEFA Cup \/ UEFA Eu/, 2008, 'UEFA Cup', 'Europa League'], [/^CONCACAF Ch/, 1990, 'CONCACAF Championship', 'Gold Cup'], [/^European (Super Cup )?\/ UEFA Super/, 1994, 'European Super Cup', 'UEFA Super Cup'], [/^Italian Football Ch/, 1928, 'Italian championship', 'Serie A'], [/^French Division 1 \/ Ligue 1$/, 2001, 'Division 1', 'Ligue 1'], [/^Third Division South/, 1957, 'Third Division South', 'League One'], [/^Third Division North/, 1957, 'Third Division North', 'League One']]
const cup = (w: string, s: Sum) => { if (/^Second Division \/.*Championship/.test(w)) return s.y < 1992 ? 'Second Division' : s.y < 2004 ? 'First Division' : 'Championship'; const m = NAMES.find(n => n[0].test(w)); return m ? s.y <= m[1] ? m[2] : m[3] : w }
/** Only results survive for this season, so the results are the picture: one square a game. */
function Form({ y }: { y: Year }) { const n = { W: 0, D: 0, L: 0 }; for (const g of y.g) n[result(g) as 'W']++; return <div className="form"><ol aria-hidden>{y.g.map((g, i) => <li key={i} className={result(g)} title={`${y.o[g[3]]} ${board(g)}`} style={{ animationDelay: 200 + i * 14 + 'ms' }} />)}</ol><p><b>{n.W}</b> won{n.D ? <>, <b>{n.D}</b> drawn</> : ''}, <b>{n.L}</b> lost, in the order they were played.</p></div> }
/** With no team sheets to go on: the men who played most in each part of the team. */
const usual = (b: Book, y: Year): Man[] | null => {
  if (b.k !== 'football' || !y.st) return null
  const ap = new Map<number, number>(); for (const l of Object.values(y.st)) for (const r of l) ap.set(r[0], (ap.get(r[0]) ?? 0) + (r[1] ?? 0))
  const top = (re: RegExp, n: number) => [...ap].filter(([i]) => re.test(y.p[i][1] ?? '')).sort((a, z) => z[1] - a[1]).slice(0, n).map(([i]) => i), l = [...top(/^Goal/, 1), ...top(/^Def|back$/, 4), ...top(/^Mid|midfielder$/, 4), ...top(/^Forw|winger|striker|forward$/, 2)]
  return l.length === 11 ? l.map(i => ({ n: man(y, i), no: y.p[i][2] || undefined })) : null
}
function Leaders({ kit, b, y }: { kit: ReturnType<typeof kitOf>; b: Book; y: Year }) { const t = Object.values(y.st ?? {})[0]?.slice(0, b.k === 'racing' ? 3 : 5); if (!t?.length) return null; const k = b.k === 'racing' ? 6 : b.k === 'basketball' && t.every(r => !r[2] && r[8]) ? 8 : 2; return <><Field kit={kit} kind={b.k} men={t.map(r => ({ n: man(y, r[0]), sub: `${fmt(r[k], b.cols[k - 1].k)} ${r[k] === 1 ? b.cols[k - 1].u.replace(/s$/, '') : b.cols[k - 1].u}` }))} label="Leaders" /><p>{b.k === 'racing' ? 'Drivers this season, with the points they scored.' : `The leaders in ${b.cols[k - 1].u.replace(/ a game$/, '')} this season.`}</p></> }
function Stats({ b, y, head, st, cols }: { b: Book; y: Year; head: string; st: Record<string, number[][]>; cols: Book['cols'] }) {
  const cs = Object.keys(st), rate = b.k === 'basketball' && Object.values(st).some(l => l.some(r => r[8])), sum = b.k !== 'cricket' && !rate, [c, setC] = useState(cs.length > 1 && sum ? 'all' : cs[0]), [k, setK] = useState(() => rate ? 7 : Math.max(0, cols.findIndex(x => ['g', 'pts', 'hr', 'w', 'py', 'r'].includes(x.k)))), [more, setMore] = useState(false)
  const rows = useMemo(() => { if (c !== 'all') return st[c] ?? []; const m = new Map<number, number[]>(); for (const l of Object.values(st)) for (const r of l) { const o = m.get(r[0]); m.set(r[0], o ? o.map((v, i) => i ? v + (r[i] ?? 0) : v) : r.slice()) } return [...m.values()] }, [c, st]), l = rows.slice().sort((a, z) => (z[k + 1] ?? 0) - (a[k + 1] ?? 0)), used = cols.map((_, i) => rows.some(r => r[i + 1]))
  return <section className="sec" id={'st' + head} data-j={head}><header><h2>{head}</h2></header><div>{cs.length > 1 && <div className="tabs">{sum && <button aria-pressed={c === 'all'} onClick={() => setC('all')}>Everything</button>}{cs.map(x => <button key={x} aria-pressed={c === x} onClick={() => setC(x)}>{y.c[+x]}</button>)}</div>}
    <div className="tablewrap"><table><thead><tr><th>Name</th><th>Position</th>{cols.map((x, i) => used[i] && <th key={x.k} className="n" aria-sort={i === k ? 'descending' : undefined}><button onClick={() => setK(i)}>{x.n}</button></th>)}</tr></thead><tbody>{(more ? l : l.slice(0, 18)).map(r => <tr key={r[0]}><th><Link to={'/p/' + encodeURIComponent(man(y, r[0]))}>{man(y, r[0])}</Link></th><td>{y.p[r[0]][1]}</td>{cols.map((x, i) => used[i] && <td key={x.k} className={'n' + (i === k ? ' on' : '')}>{r[i + 1] ? fmt(r[i + 1], x.k) : ''}</td>)}</tr>)}</tbody></table></div>{l.length > 18 && <button className="tape btn" onClick={() => setMore(!more)}>{more ? 'Show fewer' : `Show all ${l.length}`}</button>}</div></section>
}

/* ------------------------------------------------------------------ games */
const param = (k: string) => new URLSearchParams(location.hash.split('?')[1]).get(k)
type Got = { b: Book; ys: { s: Sum; y: Year }[] }
/** Load some seasons to play with. A season in the address wins; then ones with facts due again; then the luck of the draw. */
export function useYears(id: string | null, n: number, ok: (s: Sum) => boolean = () => true): Got | null {
  const whole = useLoad<Book>(id ? 'g/' + id : null), cut = useBook(id), b = param('y') ? whole : cut, [got, set] = useState<Got | null>(null)
  useEffect(() => {
    if (!id || !b || b === 'error') return; let on = true; const want = param('y'), one = want ? b.s.find(s => String(s.y) === want) : undefined, pre = id + ':g:', due = new Set(Object.entries(getSave().facts).filter(([k, f]) => k.startsWith(pre) && f[1] < Date.now()).map(([k]) => k.slice(pre.length).split(':')[0])), again = shuffle(b.s.filter(s => due.has(String(s.y)) && ok(s))).slice(0, Math.ceil(n / 3))
    const use = one ? [one] : [...again, ...pickYears(b, n, s => ok(s) && !again.includes(s))].slice(0, n)
    Promise.all(use.map(s => loadYear(id, s).then(y => ({ s, y })))).then(ys => { if (on) set({ b, ys: ys.filter(x => x.y) }) }, () => { if (on) set({ b, ys: [] }) }); return () => { on = false }
  }, [id, b])
  return id && b === 'error' ? { b: { k: 'football', cols: [], s: [], src: [] }, ys: [] } : got
}
export const yearQs = (lite: Lite, g: Got): Q[] => g.ys.flatMap(({ s, y }) => seasonQs(lite, g.b, s, y))
/** Ten questions that do not all ask the same thing. */
export const mixQs = (qs: Q[], n: number) => { const by = new Map<string, Q[]>(); for (const q of shuffle(qs)) { const k = q.id.split(':g:')[1]?.replace(/^\d+:/, '').replace(/[\d-].*$/, '') ?? 'x'; by.set(k, [...by.get(k) ?? [], q]) } const ks = shuffle([...by.keys()]), out: Q[] = [], seen = new Set<string>(); while (out.length < n && by.size) for (const k of ks) { const l = by.get(k); if (!l) continue; const q = l.pop()!; if (!l.length) by.delete(k); if (!seen.has(q.id) && out.length < n) { seen.add(q.id); out.push(q) } } return shuffle(out) }

export const Wait = () => <p className="lead">Getting the team sheets out.</p>
export const None = ({ id }: { id: string }) => <TooFew id={id} />
/** The old flip board: two numbers, face down until you answer. */
export const Flip = ({ v, up }: { v: number | string; up: boolean }) => <span className={'flap' + (up ? ' up' : '')}><i>?</i><b>{v}</b></span>

export function LineupGame({ t, ix, end }: P) {
  const lite = ix.teams.find(x => x.id === t!.id)!, got = useYears(t!.id, 6, s => !!s.h?.includes('l') || lite.sp === 'american-football' && s.y > 2000), kit = kitOf(lite.kit)
  const all = useMemo(() => {
    if (!got) return null; const gi = param('g'), out: { s: Sum; y: Year; g?: Game; men: Man[]; form?: string; tags?: string[] }[] = []
    for (const { s, y } of got.ys) {
      if (y.xi && !gi) { const x = pick(y.xi); out.push({ s, y, men: x.l.map((i, k) => ({ n: man(y, i), no: y.p[i][2], hint: got.b.k === 'american-football' && x.n === 'Defence' ? ['Defensive line', 'Linebacker', 'Defensive back'][+x.q[k]] : y.p[i][1] })), tags: x.q }); continue }
      const l = y.g.filter(g => lineup(got.b, y, g)); if (!l.length) continue; const many = got.ys.length === 1 && !gi ? 3 : 1, used = new Set<Game>()
      for (let k = 0; k < many; k++) { const g = gi && y.g[+gi] ? y.g[+gi] : draw(l, z => weight(y, z)), L = lineup(got.b, y, g); if (L && !used.has(g)) { used.add(g); out.push({ s, y, g, ...L }) } }
    }
    return out.slice(0, got.b.k === 'basketball' ? 4 : 2)
  }, [got])
  const [i, setI] = useState(0), [on, setOn] = useState<Set<number>>(new Set()), [v, setV] = useState(''), [over, setOver] = useState(false), [just, setJust] = useState<number[]>([]), [hint, setHint] = useState<Set<number>>(new Set()), [no, setNo] = useState(false), [note, setNote] = useState(''), pts = useRef(0), miss = useRef<{ q: string; a: string }[]>([]), box = useRef<HTMLInputElement>(null), wait = useRef(0), r = all?.[i]
  useEffect(() => { if (matchMedia('(hover: hover)').matches) box.current?.focus({ preventScroll: true }); return () => clearTimeout(wait.current) }, [i, !!r])
  const rows = useMemo(() => r?.men.map(m => ({ a: m.n })) ?? [], [r]), close = (n: Set<number>) => { pts.current += n.size; rows.forEach((x, k) => { if (!n.has(k)) miss.current.push({ q: [r!.men[k].hint, r!.s.n].filter(Boolean).join(', '), a: x.a }) }); setOver(true); record({ id: `${t!.id}:g:${r!.s.y}:xi${r!.g?.[0] ?? ''}` }, n.size > rows.length * .6) }
  if (!all) return <Wait />; if (!r || !got) return <None id={t!.id} />
  const land = (m: number[]) => { const n = new Set([...on, ...m]); setOn(n); setJust(m); setV(''); cheer(null, { sign: false, paper: .6 }); if (n.size === rows.length) close(n) }
  const type = (x: string, force = false) => { clearTimeout(wait.current); setNote(''); const m = match(rows, x, on); if (m.length && (force || !ambiguous(rows, x, on))) return land(m); setV(x); const near = m.length ? m : nearly(rows, x, on); if (near.length) { if (force) land(near); else wait.current = window.setTimeout(() => land(near), 750) } }
  const next = () => { if (i + 1 >= all.length) return end({ score: pts.current, of: all.reduce((a, x) => a + x.men.length, 0), what: 'names on the team sheet', missed: miss.current.slice(0, 14) }); setI(i + 1); setOn(new Set()); setHint(new Set()); setJust([]); setV(''); setOver(false) }
  const T = the(lite), blank = r.men.findIndex((_, k) => !on.has(k) && !hint.has(k))
  return <section className="linegame"><div className="sheet"><p className="meter"><b>Line-up {i + 1} of {all.length}</b><b className="count" aria-live="polite">{on.size} of {rows.length}</b></p>
    <h2 className="q">{r.g ? <>Who started for {T}?<small className="sub">{`${lite.n} ${board(r.g)} ${r.y.o[r.g[3]]}. ${[where(r.y, r.g), day(r.g[0])].filter(Boolean).join(', ')}.`.replace(/^./, c => c.toUpperCase())}</small></> : <>Who was first choice for {T} in {r.s.n}?<small className="sub">{r.tags!.some(x => /\d/.test(x)) ? 'The defence.' : 'The offence.'}</small></>}</h2>
    {over ? <div className="why"><p><b>{on.size === rows.length ? 'Every one of them.' : `${on.size} of ${rows.length}.`}</b> {r.g ? story(lite, r.y, r.g) : sums(got.b, r.s)}</p><button autoFocus className="go" onClick={next}>{i + 1 >= all.length ? 'See your result' : 'Next line-up'}</button></div> :
      <><div className="fillin"><input ref={box} value={v} onChange={e => type(e.target.value)} className={no ? 'nope' : ''} onAnimationEnd={() => setNo(false)} onKeyDown={e => { if (e.key !== 'Enter' || !v) return; if (!match(rows, v, on).length && !nearly(rows, v, on).length) { setNo(true); setNote(notIt(rows, v)); e.currentTarget.select() } else type(v, true) }} placeholder="Type a surname" aria-label="Type a player who started" autoComplete="off" autoCorrect="off" spellCheck={false} />{note && <small className="nomatch" role="status">{note}</small>}</div>
        <p className="row"><button className="plain" disabled={blank < 0} onClick={() => setHint(new Set([...hint, blank]))}>Give me initials</button><button className="plain" onClick={() => close(on)}>Show me the rest</button></p></>}</div>
    <Field key={i} kit={kit} kind={got.b.k} form={r.form} tags={r.tags} label="Team sheet" men={r.men.map((m, k) => ({ ...m, on: on.has(k) || over, just: just.includes(k), missed: over && !on.has(k), hint: hint.has(k) ? m.n.split(' ').map(w => w[0]).join('. ') + '.' : m.hint }))} /></section>
}

export function ScoreGame({ t, ix, end }: P) {
  const lite = ix.teams.find(x => x.id === t!.id)!, got = useYears(t!.id, 5, s => !!s.h?.includes('g')), rounds = useMemo(() => {
    if (!got) return null; const out: { s: Sum; y: Year; g: Game; o: string[] }[] = []; for (let k = 0; k < 60 && out.length < 8 && got.ys.length; k++) { const { s, y } = got.ys[k % got.ys.length], l = y.g.filter(g => typeof g[5] === 'number' && typeof g[6] === 'number'); if (!l.length) continue; const g = draw(l, z => weight(y, z)); if (out.some(x => x.g === g)) continue; const w = scores(g); if (w.length > 2) out.push({ s, y, g, o: shuffle([board(g), ...w.slice(0, 3)]) }) } return out
  }, [got]), [i, setI] = useState(0), [ans, setAns] = useState<string | null>(null), n = useRef(0), miss = useRef<{ q: string; a: string }[]>([]), r = rounds?.[i]
  const say = (o: string) => { if (ans || !r) return; const ok = o === board(r.g); setAns(o); record({ id: `${t!.id}:g:${r.s.y}:s${r.g[0]}` }, ok); if (ok) { n.current++; cheer(document.querySelector('.flips')) } else { groan(); miss.current.push({ q: `${lite.n} v ${r.y.o[r.g[3]]}, ${day(r.g[0])}`, a: board(r.g) }) } }
  useEffect(() => { const f = (e: KeyboardEvent) => { const k = +e.key; if (k >= 1 && k <= 4 && r && !ans) say(r.o[k - 1]) }; addEventListener('keydown', f); return () => removeEventListener('keydown', f) })
  if (!rounds) return <Wait />; if (!r || rounds.length < 4) return <None id={t!.id} />
  const right = board(r.g), home = r.g[4] !== 1, opp = r.y.o[r.g[3]], names = home ? [lite.n, opp] : [opp, lite.n], nums = home ? [r.g[5], r.g[6]] : [r.g[6], r.g[5]], say2 = (o: string) => home ? o : o.split('-').reverse().join('-')
  return <section className="scoregame"><Booked show={ans && ans !== right ? i + 1 : 0} /><p className="meter"><b>Game {i + 1} of {rounds.length}</b><span>{n.current} right</span></p><p className="when">{[where(r.y, [...r.g.slice(0, 4), 2, ...r.g.slice(5)] as Game).replace(/^./, c => c.toUpperCase()), day(r.g[0])].filter(Boolean).join('. ')}</p>
    <div className={'flips' + (Math.max(+nums[0]!, +nums[1]!) > 99 ? ' wide3' : '')} key={i}><h2>{names[0]}</h2><Flip v={nums[0]!} up={!!ans} /><Flip v={nums[1]!} up={!!ans} /><h2>{names[1]}</h2></div>
    <div className="tapes four">{r.o.map((o, k) => <button key={i + o} className={'tape' + (!ans ? '' : o === right ? ' right' : o === ans ? ' wrong' : ' dim')} disabled={!!ans} onClick={() => say(o)}><kbd>{k + 1}</kbd>{say2(o)}</button>)}</div>
    <div className="why" aria-live="polite">{ans && <><Slip ok={ans === right} you={`${names[0]} ${say2(ans)} ${names[1]}`} was={`${names[0]} ${say2(right)} ${names[1]}`}>{story(lite, r.y, r.g, false)}</Slip><button autoFocus className="go" onClick={() => { if (i + 1 >= rounds.length) end({ score: n.current, of: rounds.length, what: 'scores right', missed: miss.current }); else { setI(i + 1); setAns(null) } }}>{i + 1 >= rounds.length ? 'See your result' : 'Next game'}</button></>}</div></section>
}

export function WhenGame({ t, ix, end }: P) {
  const lite = ix.teams.find(x => x.id === t!.id)!, got = useYears(t!.id, 5), rounds = useMemo(() => got?.ys.map(({ s, y }) => {
    const b = got.b, c: string[] = [], big = y.g.filter(g => typeof g[5] === 'number' && typeof g[6] === 'number' && result(g) === 'W').sort((a, z) => (+z[5]! - +z[6]!) - (+a[5]! - +a[6]!))[0], imp = y.g.slice().sort((a, z) => weight(y, z) - weight(y, a))[0], bit = (g: Game) => `${board(g)} ${result(g) === 'W' ? 'win over' : result(g) === 'L' ? 'defeat by' : 'draw with'} ${y.o[g[3]]}${g[4] === 1 ? ' away' : ''}, ${day(g[0], false)}`
    if (big && b.k !== 'racing') c.push(`Biggest win: ${bit(big)}.`); const lead = y.st && Object.values(y.st)[0], second = lead?.[Math.min(3, lead.length - 1)]; if (second) c.push(`${man(y, second[0])} was in the side.`)
    if (s.w != null && b.k !== 'racing') c.push(sums({ ...b }, { ...s, pos: undefined, m: undefined, lg: undefined })); if (imp && b.k !== 'racing' && weight(y, imp) > 2) c.push(`${y.c[imp[1]]} ${imp[2].toLowerCase()}: ${bit(imp)}.`); if (b.k === 'racing') { const w = y.g.filter(g => g[5] === 1); if (w.length) c.push(`Won the ${y.o[pick(w)[3]]}.`); c.push(sums(b, { ...s, lg: undefined })) }
    if (s.m?.length && t!.kind !== 'person') c.push(`In charge: ${s.m.join(', then ')}.`); const top = best(b, s); if (top) c.push(`Top of the list: ${top}.`); if (s.pos || s.won) c.push([s.pos && b.k !== 'racing' ? `Finished ${ord(s.pos)}.` : '', s.won ? `Won: ${s.won.map(w => cup(w, s)).join(', ')}.` : ''].filter(Boolean).join(' '))
    return { s, clues: [...new Set(c.filter(Boolean))], at: b.s.indexOf(s) }
  }).filter(x => x.clues.length > 1) ?? null, [got]), [i, setI] = useState(0), [open, setOpen] = useState(2), [at, setAt] = useState<number | null>(null), [pts, setPts] = useState<number | null>(null), sum = useRef(0), miss = useRef<{ q: string; a: string }[]>([]), r = rounds?.[i]
  if (!rounds || !got) return <Wait />; if (!r || got.b.s.length < 6) return <None id={t!.id} />
  const b = got.b, k = at ?? Math.floor(b.s.length / 2), worth = Math.max(40, 100 - (open - 2) * 15), lock = () => { const off = Math.abs(k - r.at), p = Math.round(worth * Math.max(0, 1 - off / Math.max(5, b.s.length * .16))); setPts(p); sum.current += p; if (p > 60) cheer(null, { sign: false, paper: p / 80 }); else groan(); if (off) miss.current.push({ q: r.clues.at(-1)!, a: r.s.n }); record({ id: `${t!.id}:g:${r.s.y}:year` }, off === 0) }
  return <section className="whengame"><p className="meter"><b>Season {i + 1} of {rounds.length}</b><span>{pts == null ? `Worth ${worth} points now` : `${sum.current} points`}</span></p><h2 className="q">Which season is this?</h2>{pts == null && <ul className="clues">{r.clues.slice(0, open).map(c => <li key={c}>{c}</li>)}</ul>}
    <Scarf b={b} at={k} onAt={n => { if (pts == null) setAt(n) }} truth={pts == null ? undefined : r.at} label="Slide to the season" />
    <div className="pickyr"><p><b className="disp">{b.s[k].n}</b></p>{pts == null ? <><button className="go" onClick={lock} disabled={at == null}>{at == null ? 'Slide along the scarf' : `It was ${b.s[k].n}`}</button>{open < r.clues.length && <button className="plain" onClick={() => setOpen(open + 1)}>Another clue</button>}</> : <><Slip ok={k === r.at} head={k === r.at ? `Exactly right. ${plural(pts, 'point')}.` : `${pts > 40 ? 'Close' : 'Wrong'}. ${plural(pts, 'point')}`} you={b.s[k].n} was={r.s.n}>{sums(b, r.s)}</Slip><button autoFocus className="go" onClick={() => { if (i + 1 >= rounds.length) end({ score: sum.current, of: rounds.length * 100, what: 'points', missed: miss.current }); else { setI(i + 1); setOpen(2); setAt(null); setPts(null) } }}>{i + 1 >= rounds.length ? 'See your result' : 'Next season'}</button></>}</div></section>
}
export const seasonFacts = (id: string) => { const s = useSave(), pre = id + ':g:'; let n = 0; for (const k in s.facts) if (k.startsWith(pre) && s.facts[k][0] > 0) n++; return n }
export { poss }
