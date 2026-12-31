/** Games made for learning a team rather than only testing you on it. */
import { useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { cheer, groan } from './crowd'
import { kitOf, surname, the, useLoad } from './data'
import { mmss, Quiz, Tale, useClock, type Miss, type P } from './games'
import { EraCtx, useBook, useMates } from './era'
import { chapters, deal, impostors, moments, pairSets, relive, share, Squads, stages, type Chapter, type Moment } from './learn'
import { ambiguous, choose, match, nearly, norm, notIt, shuffle, type Q } from './quiz'
import { Flip, None, useYears, Wait } from './season'
import { day, result, story, weight, where, type Game } from './seasons'
import { calm, Shirt } from './shirt'
import { eraQs, inEra } from './stats'
import { clockOn, fastest, finish, getSave, level, record, setClockOn, useSave } from './store'
import { Booked, go, Link, plural, Said, Slip } from './ui'

const query = (k: string) => new URLSearchParams(location.hash.split('?')[1]).get(k)
/** Play against the clock or take your time. The choice is kept for next time. */
export function ClockPick({ on, set }: { on: boolean; set: (on: boolean) => void }) { return <div className="clockpick" role="radiogroup" aria-label="Clock">{[[true, 'Race the clock'], [false, 'Take your time']].map(([v, l]) => <button key={l as string} role="radio" aria-checked={on === v} onClick={() => { setClockOn(v as boolean); set(v as boolean) }}>{l}</button>)}</div> }

/** One box that fills any blank it fits, as soon as the word is spelled. */
export function Typer({ rows, got, land, label, off }: { rows: { a: string }[]; got: Set<number>; land: (m: number[]) => void; label: string; off?: boolean }) {
  const [v, setV] = useState(''), [no, setNo] = useState(false), [note, setNote] = useState(''), wait = useRef(0), ref = useRef<HTMLInputElement>(null)
  useEffect(() => { if (matchMedia('(hover: hover)').matches) ref.current?.focus({ preventScroll: true }); return () => clearTimeout(wait.current) }, [])
  const hit = (m: number[]) => { setV(''); land(m) }
  const type = (x: string, force = false) => { clearTimeout(wait.current); setNote(''); const m = match(rows, x, got); if (m.length && (force || !ambiguous(rows, x, got))) return hit(m); setV(x); const near = m.length ? m : nearly(rows, x, got); if (near.length) { if (force) hit(near); else wait.current = window.setTimeout(() => hit(near), 750) } }
  return <><input ref={ref} value={v} disabled={off} onChange={e => type(e.target.value)} className={no ? 'nope' : ''} onAnimationEnd={() => setNo(false)} onKeyDown={e => { if (e.key !== 'Enter' || !v) return; const had = match(rows, v, got).length || nearly(rows, v, got).length; type(v, true); if (!had) { setNo(true); setNote(notIt(rows, v)); e.currentTarget.select() } }} placeholder={label} aria-label={label} autoComplete="off" autoCorrect="off" spellCheck={false} />{note && <small className="nomatch" role="status">{note}</small>}</>
}

/* ------------------------------------------------------------------ finish the story */
export function StoryGame({ t, end }: P) {
  const all = useMemo(() => chapters(t!), [t]), s = useSave(), [c, setC] = useState<Chapter | null>(null), [clock, setClock] = useState(clockOn), pre = `story:${t!.id}:`
  if (!all.length) return <None id={t!.id} />
  if (!c) return <section className="wide"><h2 className="q">Pick a chapter. The names and years are missing.</h2><ClockPick on={clock} set={setClock} /><ul className="lists">{all.map(x => <li key={x.id}><button onClick={() => { setC(x); scrollTo(0, 0) }}><b>{x.h}</b><span>{plural(x.rows.length, 'blank')}{s.best[pre + x.id] != null && `, best ${s.best[pre + x.id]}%`}</span></button></li>)}</ul></section>
  return <Page key={c.id} c={c} id={pre + c.id} clock={clock} tid={t!.id} end={end} back={() => setC(null)} />
}
function Page({ c, id, clock, tid, end, back }: { c: Chapter; id: string; clock: boolean; tid: string; end: P['end']; back: () => void }) {
  const [got, setGot] = useState<Set<number>>(new Set()), [just, setJust] = useState<number[]>([]), [over, setOver] = useState(false), [help, setHelp] = useState<Set<number>>(new Set()), secs = Math.max(90, c.rows.length * 18), left = useClock(secs, clock && !over, () => setOver(true))
  const land = (m: number[]) => { setGot(g => new Set([...g, ...m])); setJust(m); for (const k of m) record({ id: `${tid}:st:${norm(c.rows[k].a)}` }, !help.has(k)); cheer(null, { sign: false, paper: .6 }) }
  useEffect(() => { if (got.size === c.rows.length) { setOver(true); if (clock) fastest(id, secs - left) } }, [got])
  useEffect(() => { if (over) finish(id, Math.round(got.size / c.rows.length * 100)) }, [over])
  const next = c.rows.findIndex((_, i) => !got.has(i) && !help.has(i))
  return <section className="storygame"><div className="fillbar"><h2 className="q">Finish the story.</h2><div className="fillin">{over ? <button className="go" autoFocus onClick={() => end({ score: got.size, of: c.rows.length, what: 'blanks filled', missed: c.rows.filter((_, i) => !got.has(i)).map(r => ({ q: c.h, a: r.a })) })}>See your result</button> : <Typer rows={c.rows} got={got} land={land} label="Type any missing name or year" />}<b className="count" aria-live="polite">{got.size} of {c.rows.length}</b>{clock && <span className={'count ticks' + (left < 11 && !over ? ' low' : '')}>{mmss(left)}</span>}{over ? <button className="plain" onClick={back}>Other chapters</button> : <><button className="plain" disabled={next < 0} onClick={() => setHelp(new Set([...help, next]))}>Give me a letter</button><button className="plain" onClick={() => setOver(true)}>Give up</button></>}</div></div>
    <article className="programme">{over && <h3 className="disp">{c.h}</h3>}{c.paras.map((p, i) => <p key={i}>{p.map((b, j) => typeof b === 'string' ? b : <span key={j} className={'gap' + (got.has(b.k) ? ' on' + (just.includes(b.k) ? ' just' : '') : over ? ' gone' : '')} style={{ minWidth: Math.max(3, Math.min(16, c.rows[b.k].a.length)) * .52 + 'em' }}>{got.has(b.k) || over ? (b.w < c.rows[b.k].a.length && !/^\d/.test(c.rows[b.k].a) ? c.rows[b.k].a.split(' ').at(-1) : c.rows[b.k].a) : help.has(b.k) ? <em>{/^\d/.test(c.rows[b.k].a) ? c.rows[b.k].a.slice(0, 3) : c.rows[b.k].a.split(' ').map(w => w[0]).join(' ')}</em> : <em aria-label="blank">{'\u00a0'}</em>}</span>)}</p>)}</article></section>
}

/* ------------------------------------------------------------------ timeline */
export function TimelineGame({ t, ix, end }: P) {
  const lite = ix.teams.find(x => x.id === t!.id)!, e = useContext(EraCtx), book = useBook(lite.gs ? lite.id : null), deck = useMemo(() => lite.gs && !book ? null : deal(moments(t!, book && book !== 'error' ? book : null).filter(m => inEra(e, m.y))), [book])
  if (!deck) return <Wait />; if (deck.length < 6) return <None id={t!.id} />; return <Line deck={deck} tid={t!.id} end={end} />
}
function Line({ deck, tid, end }: { deck: Moment[]; tid: string; end: P['end'] }) {
  const [line, setLine] = useState<(Moment & { ok?: boolean })[]>([deck[0]]), [i, setI] = useState(1), [ans, setAns] = useState<{ ok: boolean; you: string; gap: number } | null>(null), n = useRef(0), miss = useRef<Miss[]>([]), m = deck[i], box = useRef<HTMLOListElement>(null), last = i + 1 >= deck.length
  const gap = (k: number) => k === 0 ? `before ${line[0].y}` : k === line.length ? `after ${line[k - 1].y}` : line[k - 1].y === line[k].y ? `in ${line[k].y}` : `between ${line[k - 1].y} and ${line[k].y}`
  // The game stops on each card until you ask for the next one, so what it says is always about the card you can see.
  const put = (k: number) => {
    if (ans) return; const ok = (k === 0 || line[k - 1].y <= m.y) && (k === line.length || line[k].y >= m.y), at = line.filter(x => x.y <= m.y).length
    record({ id: `${tid}:tl:${norm(m.s).slice(0, 60)}` }, ok); if (ok) { n.current++; cheer(null, { sign: false, paper: .7 }) } else { groan(); miss.current.push({ q: m.s, a: String(m.y) }) }
    setAns({ ok, you: gap(k), gap: k <= at ? k : k + 1 }); setLine([...line.slice(0, at), { ...m, ok }, ...line.slice(at)])
  }
  const next = () => { if (last) return end({ score: n.current, of: deck.length - 1, what: 'in the right place', missed: miss.current }); setAns(null); setI(i + 1) }
  useEffect(() => { if (ans) box.current?.querySelector('.new')?.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' }) }, [ans])
  const Gap = (k: number) => !ans ? <button className="here" onClick={() => put(k)}>Put it {gap(k)}</button> : !ans.ok && ans.gap === k ? <p className="here put">You put it here</p> : <p className="here shut" aria-hidden />
  return <section className="timeline"><Booked show={ans?.ok === false ? i : 0} /><div className="now"><p className="meter"><b>{i} of {deck.length - 1}</b><span>{n.current} right</span></p>
    <div className="card" key={i}><h2 className="q">{m.s}</h2>{!ans && <p>The year is hidden. Pick the gap where you think this belongs.</p>}</div>
    <div className="why" aria-live="polite">{ans && <><Slip ok={ans.ok} you={ans.you.replace(/^./, c => c.toUpperCase())} was={m.y}>{ans.ok ? `It was ${m.y}.` : ''}</Slip><button className="go" autoFocus onClick={next}>{last ? 'See your result' : 'Next card'}</button></>}</div></div>
    <ol ref={box} className="scarfline">{line.map((x, k) => <li key={x.s}>{Gap(k)}<div className={'band' + (x.ok === false ? ' off' : '') + (ans && x.s === m.s ? ' new' : '')}><b className="disp">{x.y}</b><span>{x.full ?? x.s}{x.ok === false && <small>You missed this one</small>}</span></div></li>)}<li>{Gap(line.length)}</li></ol></section>
}

/* ------------------------------------------------------------------ pass it on */
const Peg = ({ n, sub, kit, no, dim }: { n?: string; sub?: string; kit: ReturnType<typeof kitOf>; no?: string; dim?: boolean }) => <li className={dim ? 'blank' : 'on'}><Shirt kit={kit} w={150} back print={{ name: n ? surname(n) : '', number: no }} shadow={.25} /><b>{n ?? ' '}</b>{sub && <small>{sub}</small>}</li>
export function ChainGame({ t, ix, end }: P) {
  const m = useMates(t!.id), q = useMemo(() => m && m !== 'error' ? new Squads(m) : null, [m]), rounds = useMemo(() => q ? [1, 2, 3].map(k => q.pair(k)).filter(x => x != null) : [], [q]), [i, setI] = useState(0), sum = useRef(0), miss = useRef<Miss[]>([])
  if (!m) return <Wait />; const r = rounds[i]; if (!q || !r) return <None id={t!.id} />
  return <Pass key={i} q={q} way={r[2]} tid={t!.id} kit={kitOf(ix.teams.find(x => x.id === t!.id)!.kit)} at={`Link ${i + 1} of ${rounds.length}`} total={sum.current} done={(pts, seen) => { sum.current += pts; if (pts < 100) miss.current.push({ q: `${q.m.n[r[0]]} to ${q.m.n[r[1]]}`, a: seen }); if (i + 1 >= rounds.length) end({ score: sum.current, of: rounds.length * 100, what: 'points', missed: miss.current }); else setI(i + 1) }} last={i + 1 >= rounds.length} />
}
function Pass({ q, way, tid, kit, at, total, done, last }: { q: Squads; way: number[]; tid: string; kit: ReturnType<typeof kitOf>; at: string; total: number; done: (pts: number, seen: string) => void; last: boolean }) {
  const A = way[0], Z = way.at(-1)!, need = way.length - 2, [path, setPath] = useState<number[]>([A]), [said, setSaid] = useState<ReactNode>(null), [gave, setGave] = useState(false), [tips, setTips] = useState(0), N = q.m.n, Y = (y: string) => q.m.y[y][0], cur = path.at(-1)!, home = path.at(-1) === Z, over = home || gave, rows = useMemo(() => N.map(a => ({ a })), [N])
  const used = useMemo(() => new Set(path), [path]), pts = gave ? 0 : Math.max(20, 100 - Math.max(0, path.length - way.length) * 20 - tips * 25)
  const land = (l: number[]) => {
    const ok = l.filter(j => j !== Z && q.shared(cur, j).length); const j = ok[0]
    if (j == null) { groan(); return setSaid(<span className="slip" key={Date.now()}><b>Wrong. </b>{l[0] === Z ? <>{N[cur]} and {N[Z]} are not on file in the same season. Find somebody in between.</> : <>{N[l[0]]} and {N[cur]} are not on file in the same season. Try somebody else.</>}</span>) }
    const s = q.shared(cur, j), end = q.shared(j, Z); record({ id: `${tid}:m:${norm(N[j])}` }, true); cheer(null, { sign: !!end.length, paper: end.length ? 1.4 : .6 }); setPath([...path, j, ...(end.length ? [Z] : [])]); setSaid(<>{N[j]} and {N[cur]}, together in {Y(s[0])}{s.length > 1 ? ` and ${plural(s.length - 1, 'other season')}` : ''}.</>)
  }
  const tip = () => { const w = q.route(cur, Z); if (!w) return; setTips(tips + 1); const j = w[1], s = q.shared(cur, j); setSaid(<>Try somebody from {Y(s[0])} whose name starts with {surname(N[j])[0]}.</>) }
  const row = gave ? way : path
  return <section className="chain"><p className="meter"><b>{at}</b><span>{plural(total, 'point')}</span></p><h2 className="q">Get from {N[A]} to {N[Z]} through people who played together.</h2><p className="lead2">{need === 1 ? 'One name in between is enough.' : `${need} names in between are enough.`} Each name must have shared a season with the one before.</p>
    <ol className="passes">{row.map((j, k) => <Peg key={k + '-' + j} n={N[j]} kit={kit} sub={k ? Y(q.shared(row[k - 1], j)[0]) : span(q, j)} />)}{!over && <><li className="ask"><Typer rows={rows} got={used} land={land} label={`Who played with ${surname(N[cur])}?`} key={path.length} /></li><Peg n={N[Z]} kit={kit} sub={span(q, Z)} dim /></>}</ol>
    <div className="why" aria-live="polite">{home ? <p><b>{pts === 100 ? 'Straight there.' : 'You got there.'}</b> {pts} points.{path.length > way.length ? ` The short way: ${way.map(j => N[j]).join(', ')}.` : ''}</p> : gave ? <p><b>One way to do it:</b> {way.map(j => N[j]).join(', ')}.</p> : <p>{said ?? ' '}</p>}{over ? <button className="go" autoFocus onClick={() => done(pts, way.map(j => N[j]).join(', '))}>{last ? 'See your result' : 'Next link'}</button> : <p className="row"><button className="plain" onClick={tip}>Give me a hint</button>{path.length > 1 && <button className="plain" onClick={() => { setPath(path.slice(0, -1)); setSaid(null) }}>Take the last one back</button>}<button className="plain" onClick={() => setGave(true)}>Show me</button></p>}</div></section>
}
const span = (q: Squads, i: number) => { const y = (q.years.get(i) ?? []).slice().sort((a, b) => +a - +b); return y.length === 1 ? q.m.y[y[0]][0] : `${q.m.y[y[0]][0]} to ${q.m.y[y.at(-1)!][0]}` }

/* ------------------------------------------------------------------ spot the impostor */
export function ImpostorGame({ t, ix, end }: P) {
  const m = useMates(t!.id), rounds = useMemo(() => m && m !== 'error' ? impostors(new Squads(m)) : null, [m]), [i, setI] = useState(0), [ans, setAns] = useState<number | null>(null), n = useRef(0), miss = useRef<Miss[]>([]), kit = kitOf(ix.teams.find(x => x.id === t!.id)!.kit), r = rounds?.[i]
  const say = (k: number) => { if (ans != null || !r) return; const ok = k === r.bad; setAns(k); record({ id: `${t!.id}:g:${r.y}:imp:${norm(r.who[r.bad])}` }, ok); if (ok) { n.current++; cheer(document.querySelectorAll('.five button')[k]) } else { groan(); miss.current.push({ q: `Not at the club in ${r.n}`, a: r.who[r.bad] }) } }
  useEffect(() => { const f = (e: KeyboardEvent) => { const k = +e.key; if (k >= 1 && k <= 5) say(k - 1) }; addEventListener('keydown', f); return () => removeEventListener('keydown', f) })
  if (!m) return <Wait />; if (!r || rounds!.length < 4) return <None id={t!.id} />
  return <section className="impostor"><Booked show={ans != null && ans !== r.bad ? i + 1 : 0} /><p className="meter"><b>Season {i + 1} of {rounds!.length}</b><span>{n.current} right</span></p><h2 className="disp yrname">{r.n}</h2><p className="q">Four of them played for {the({ n: t!.name, lg: t!.league })} that season. Who did not?</p>
    <ul className="five" key={i}>{r.who.map((w, k) => <li key={w} style={{ animationDelay: k * 70 + 'ms' }}><button className={ans == null ? '' : k === r.bad ? 'out' : k === ans ? 'wrong' : 'dim'} disabled={ans != null} onClick={() => say(k)}><Shirt kit={kit} w={168} hang back print={{ name: surname(w), number: ans != null && k === r.bad ? '?' : undefined }} shadow={.25} /><b>{w}</b></button></li>)}</ul>
    <div className="why" aria-live="polite">{ans != null && <><Slip ok={ans === r.bad} head={ans === r.bad ? 'Caught.' : undefined} you={r.who[ans]} was={r.who[r.bad]}>{r.why}</Slip><button className="go" autoFocus onClick={() => { if (i + 1 >= rounds!.length) end({ score: n.current, of: rounds!.length, what: 'impostors caught', missed: miss.current }); else { setI(i + 1); setAns(null) } }}>{i + 1 >= rounds!.length ? 'See your result' : 'Next season'}</button></>}</div></section>
}

/* ------------------------------------------------------------------ relive a season */
const CALL = { W: 'Won', D: 'Drew', L: 'Lost' } as const
export function ReliveGame({ t, ix, end }: P) {
  const lite = ix.teams.find(x => x.id === t!.id)!, got = useYears(t!.id, 1, s => !!s.h?.includes('g')), y = got?.ys[0], gs = useMemo(() => y ? relive(y.y, weight) : [], [y]), draws = useMemo(() => gs.length > 0 && y!.y.g.some(g => result(g) === 'D'), [gs]), [i, setI] = useState(0), [ans, setAns] = useState<string | null>(null), n = useRef(0), miss = useRef<Miss[]>([]), g = gs[i], keys = draws ? ['W', 'D', 'L'] as const : ['W', 'L'] as const
  const say = (k: string) => { if (ans || !g) return; const ok = k === result(g); setAns(k); record({ id: `${t!.id}:g:${y!.s.y}:r${g[0]}` }, ok); if (ok) { n.current++; cheer(document.querySelector('.flips'), { sign: false }) } else { groan(); miss.current.push({ q: `${y!.y.o[g[3]]}, ${day(g[0])}`, a: `${CALL[result(g) as 'W']} ${g[5]}-${g[6]}` }) } }
  useEffect(() => { const f = (e: KeyboardEvent) => { const k = +e.key; if (k >= 1 && k <= keys.length) say(keys[k - 1]) }; addEventListener('keydown', f); return () => removeEventListener('keydown', f) })
  if (!got) return <Wait />; if (!y || !g) return <None id={t!.id} />
  const away = g[4] === 1, opp = y.y.o[g[3]], names = away ? [opp, lite.n] : [lite.n, opp], nums = away ? [g[6], g[5]] : [g[5], g[6]], plainWhere = where(y.y, g)
  return <section className="scoregame relive"><Booked show={ans && ans !== result(g) ? i + 1 : 0} /><p className="meter"><b>{y.s.n}, game {i + 1} of {gs.length}</b><span>{n.current} right</span></p>
    <ol className="formline" aria-hidden>{gs.map((x: Game, k) => <li key={k} className={k < i || k === i && ans ? result(x) : k === i ? 'now' : ''} />)}</ol><p className="when">{[plainWhere.replace(/^./, c => c.toUpperCase()), day(g[0])].filter(Boolean).join('. ')}</p>
    <div className={'flips' + (Math.max(+nums[0]!, +nums[1]!) > 99 ? ' wide3' : '')} key={i}><h2>{names[0]}</h2><Flip v={nums[0]!} up={!!ans} /><Flip v={nums[1]!} up={!!ans} /><h2>{names[1]}</h2></div>
    <p className="q ask">How did {the(lite)} get on?</p><div className={'tapes ' + (draws ? 'three' : 'two')}>{keys.map((k, j) => <button key={i + k} className={'tape' + (!ans ? '' : k === result(g) ? ' right' : k === ans ? ' wrong' : ' dim')} disabled={!!ans} onClick={() => say(k)}><kbd>{j + 1}</kbd>{CALL[k]}</button>)}</div>
    <div className="why" aria-live="polite">{ans && <><Slip ok={ans === result(g)} you={CALL[ans as 'W']} was={CALL[result(g) as 'W']}>{story(lite, y.y, g)}</Slip><button className="go" autoFocus onClick={() => { if (i + 1 >= gs.length) end({ score: n.current, of: gs.length, what: `results right in ${y.s.n}`, missed: miss.current }); else { setI(i + 1); setAns(null) } }}>{i + 1 >= gs.length ? 'See your result' : 'Next game'}</button></>}</div></section>
}

/* ------------------------------------------------------------------ match them up */
export function PairsGame({ t: whole, te: t, ix, end }: P) {
  const lite = ix.teams.find(x => x.id === t!.id)!, book = useBook(lite.gs ? lite.id : null), sets = useMemo(() => lite.gs && !book ? null : pairSets(t!, book && book !== 'error' ? book : null).slice(0, 3), [book]), [i, setI] = useState(0), n = useRef(0), miss = useRef<Miss[]>([])
  if (!sets) return <Wait />; const s = sets[i]; if (!s) return <None id={whole!.id} />
  return <Match key={i} s={s} at={`Set ${i + 1} of ${sets.length}`} last={i + 1 >= sets.length} tid={t!.id} done={(k, m) => { n.current += k; miss.current.push(...m); if (i + 1 >= sets.length) end({ score: n.current, of: sets.length * 6, what: 'matched first time', missed: miss.current }); else setI(i + 1) }} />
}
function Match({ s, at, last, tid, done }: { s: { id: string; t: string; l: string[]; r: string[] }; at: string; last: boolean; tid: string; done: (n: number, m: Miss[]) => void }) {
  const R = useMemo(() => shuffle(s.r.map((_, i) => i)), [s]), [a, setA] = useState<number | null>(null), [z, setZ] = useState<number | null>(null), [ok, setOk] = useState<number[]>([]), [bad, setBad] = useState<[number, number] | null>(null), wrong = useRef(new Set<number>()), [said, setSaid] = useState(''), box = useRef<HTMLDivElement>(null), [lines, setLines] = useState<[number, number, number, number][]>([])
  useEffect(() => { if (a == null || z == null) return; if (a === z) { setOk(o => [...o, a]); record({ id: `${tid}:pr:${s.id}:${norm(s.l[a])}` }, !wrong.current.has(a)); cheer(null, { sign: false, paper: .6 }); setSaid('') } else { wrong.current.add(a); setBad([a, z]); setSaid(`${s.l[a]} does not go with ${s.r[z]}. Try another.`); groan(); setTimeout(() => setBad(null), 520) } setA(null); setZ(null) }, [a, z])
  // The threads that join a pair, redrawn when the page changes size.
  useEffect(() => { const f = () => { const b = box.current; if (!b) return; const at = (s: string) => { const e = b.querySelector<HTMLElement>(s)!, u = e.closest('ul')!; return [u.offsetLeft + e.offsetLeft, e.offsetWidth, u.offsetTop + e.offsetTop + e.offsetHeight / 2] }; setLines(ok.map(k => { const [x, w, y] = at(`[data-l="${k}"]`), [X, , Y] = at(`[data-r="${k}"]`); return [x + w, y, X, Y] })) }; f(); addEventListener('resize', f); return () => removeEventListener('resize', f) }, [ok])
  const full = ok.length === s.l.length, first = s.l.length - wrong.current.size
  return <section className="match"><p className="meter"><b>{at}</b><span>{ok.length} of {s.l.length} joined</span></p><h2 className="q">{s.t}.</h2><Said bad={!!said} n={said}>{said || (full ? 'All joined.' : 'Tap one on each side.')}</Said><div className="sides" ref={box}><svg aria-hidden>{lines.map(([x, y, X, Y], k) => <path key={k} d={`M${x} ${y} C${x + (X - x) / 2} ${y} ${x + (X - x) / 2} ${Y} ${X} ${Y}`} pathLength={1} />)}</svg>
    <ul>{s.l.map((x, k) => <li key={x}><button data-l={k} disabled={ok.includes(k)} aria-pressed={a === k} className={'tape' + (ok.includes(k) ? ' right' : a === k ? ' held' : '') + (bad?.[0] === k ? ' shake' : '')} onClick={() => setA(a === k ? null : k)}>{x}</button></li>)}</ul><ul>{R.map(k => <li key={k}><button data-r={k} disabled={ok.includes(k)} aria-pressed={z === k} className={'tape' + (ok.includes(k) ? ' right' : z === k ? ' held' : '') + (bad?.[1] === k ? ' shake' : '')} onClick={() => setZ(z === k ? null : k)}>{s.r[k]}</button></li>)}</ul></div>
    <div className="why">{full ? <button className="go" autoFocus onClick={() => done(first, [...wrong.current].map(k => ({ q: s.l[k], a: s.r[k] })))}>{last ? 'See your result' : 'Next set'}</button> : null}</div></section>
}

/* ------------------------------------------------------------------ the course */
export function useStages({ t, ix }: Pick<P, 't' | 'ix'>) { const lite = ix.teams.find(x => x.id === t!.id)!, e = useContext(EraCtx), book = useBook(lite.gs ? lite.id : null); return useMemo(() => lite.gs && !book ? null : stages(t!, lite, ix, book && book !== 'error' ? book : null).map(x => x.era ? x : { ...x, qs: eraQs(x.qs, e) }).filter(x => x.qs.length > 2), [book, t, e]) }
export function LearnGame(p: P) {
  const all = useStages(p), s = useSave(), id = query('s'), box = (q: string) => s.facts[q]?.[0] ?? 0, st = all?.find(x => x.id === id)
  if (!all) return <Wait />; if (!all.length) return <None id={p.t!.id} />
  if (st) return <Lesson key={st.id} p={p} title={st.t} qs={st.qs} next={all[all.indexOf(st) + 1]?.id} />
  const sh = all.map(x => share(x, box)), met = sh.reduce((a, x) => a + x.met, 0), of = sh.reduce((a, x) => a + x.of, 0), at = Math.max(0, sh.findIndex(x => x.met < x.of * .8)), T = the({ n: p.t!.name, lg: p.t!.league })
  return <section className="course"><h2 className="disp verdict">Learn {T}</h2><p className="facts">{all.length} stages, {of.toLocaleString('en-US')} facts. Each lesson shows you seven, then asks for them back until you have them all. What you learn comes round again later, so it stays.</p><p className="row"><Link to={`/play/learn/t/${p.t!.id}?s=${all[at].id}`} className="go">{met ? `Carry on with ${all[at].t.replace(/^The/, 'the')}` : 'Start the first lesson'}</Link>{met > 0 && <span>{met} learned so far</span>}</p>
    <ol className="stages">{all.map((x, k) => { const c = sh[k], full = c.met >= c.of; return <li key={x.id} className={(k === at ? 'at' : '') + (full ? ' full' : '')}><Link to={`/play/learn/t/${p.t!.id}?s=${x.id}`}><span className="wool2" aria-hidden><i style={{ width: c.met / c.of * 100 + '%' }} /><u style={{ width: c.sure / c.of * 100 + '%' }} /></span><b>{x.t}</b><small>{x.d}</small><em>{full ? 'All learned' : `${c.met} of ${c.of}`}</em></Link></li> })}</ol><p className="key2"><i /> answered right once <u /> right more than once</p></section>
}
function Lesson({ p, title, qs, next }: { p: P; title: string; qs: Q[]; next?: string }) {
  const set = useMemo(() => choose(qs, 7, level), []), [i, setI] = useState(0), [ask, setAsk] = useState<Q[] | null>(null), [lap, setLap] = useState(0), first = useRef<Miss[]>([]), q = set[i], old = getSave().facts[q?.id]?.[0] ?? 0
  useEffect(() => { if (!ask && q) p.live.current?.show(q.print?.name || q.print?.number ? { name: q.print.name, number: q.print.number } : { name: surname(q.o[q.a]).slice(0, 13) }) }, [i, ask])
  if (!q) return null
  if (ask) return <><p className="lead2">{lap ? `Again: ${plural(ask.length, 'fact')} you missed.` : `${title}. Now from memory.`}</p><Quiz key={lap} t={p.t} qs={ask} live={p.live} end={r => { const w = ask.filter((_, k) => !r.marks?.[k]); if (!lap) first.current = r.missed ?? []; if (w.length) { setAsk(w); setLap(lap + 1); scrollTo(0, 0) } else p.end({ score: set.length, of: set.length, what: `facts learned, ${set.length - first.current.length} of them first time`, missed: first.current, on: qs.length > 7 ? 'Next seven' : 'Go over it again', also: next ? [`/play/learn/t/${p.t!.id}?s=${next}`, 'Next stage'] : undefined }) }} /></>
  const step = () => { if (i + 1 < set.length) setI(i + 1); else { setAsk(shuffle(set)); p.live.current?.front() } }
  return <section className="lesson"><p className="meter"><b>{title}, {i + 1} of {set.length}</b><span>{old ? 'Seen before' : 'New'}</span></p><div className="card2" key={i}><h2 className="q">{q.q.replace(/^Fill in the year\. /, '')}</h2><p className="disp answer">{q.o[q.a]}</p>{!q.q.startsWith('Fill in the year') && <p>{q.why}</p>}{p.t && <Tale t={p.t} q={q} />}</div><p className="row"><button className="go" key={'b' + i} autoFocus onClick={step}>{i + 1 < set.length ? 'Got it' : 'Ask me'}</button>{i > 0 && <button className="plain" onClick={() => setI(i - 1)}>Back one</button>}<button className="plain" onClick={() => { setAsk(shuffle(set)); p.live.current?.front() }}>Skip to the questions</button></p></section>
}

