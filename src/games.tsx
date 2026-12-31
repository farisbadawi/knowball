import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react'
import { mix } from './color'
import { photograph } from './cloth'
import { cap, ARCADE, fmt, kitOf, loadSport, nick, SPORTS, sportKit, sportName, surname, the, themeFor, useLoad, type Career, type Index, type Lite, type Sport, type SportData, type Team } from './data'
import { cheer, Crowd, groan, hasGL, hush, party, useShout, VIEWS } from './crowd'
import type { Kit, Print } from './kit'
import { clues, estimates, estScore, ladders, makeGrid, makeGroups, makeOrder, showV, type Grid, type Group, type Ladder } from './puzzles'
import { DrawGame, FifteenGame, PerfectGame, RaceGame, TodayGame } from './big'
import { dareTo, readDare, SOLO, squares, word, type Dare } from './link'
import { POOL } from './perfect'
import { poster, type Card } from './poster'
import { ambiguous, bank, choose, even, hash, km, listBank, match, nameLists, nation, nearly, norm, notIt, pick, reseed, roll, seeded, shuffle, spelled, sportLists, tell, type NameList, type Q } from './quiz'
import { chapters, moments, pairSets } from './learn'
import { Trail, up, type Step } from './nav'
import { LineupGame, mixQs, ScoreGame, useYears, WhenGame, yearQs } from './season'
import { bookLists, ord, seasonLists, type Book } from './seasons'
import { calm, Live, Shirt, type LiveApi } from './shirt'
import { BingoGame, BlindGame, CurveGame, DeepGame, FakeGame, FourGame, HotGame, LastGame, OverGame, SpinGame, StatsGame, WhoseGame, ZeroGame } from './arcade'
import { decadesOf, EraBar, EraCtx, Net, TooFew, useBook, useEra } from './era'
import { eraLists, eraQs, eraSport, eraTeam, fitEra, type Era } from './stats'
import { ChainGame, ClockPick, ImpostorGame, LearnGame, PairsGame, ReliveGame, StoryGame, TimelineGame } from './study'
import { clockOn, fastest, finish, finishDaily, getSave, level, record, setClockOn, today, useSave } from './store'
import { Booked, Cards, Fit, go, Guess, Link, plural, Said, Slip, useTitle, useWall } from './ui'

export type ModeId = 'quiz' | 'names' | 'sheet' | 'higher' | 'order' | 'who' | 'number' | 'sudden' | 'path' | 'mystery' | 'grid' | 'groups' | 'shirt' | 'map' | 'seasons' | 'lineup' | 'score' | 'when' | 'relive' | 'learn' | 'story' | 'timeline' | 'pairs' | 'chain' | 'impostor' | 'stats' | 'whose' | 'curve' | 'over' | 'zero' | 'bingo' | 'spin' | 'blind' | 'hot' | 'deep' | 'fake' | 'last' | 'four' | 'perfect' | 'fifteen' | 'draw' | 'race' | 'today'
export const MODES: Record<ModeId, { n: string; d: string }> = {
  quiz: { n: 'Quick quiz', d: 'Ten questions. Every answer tells you why.' },
  names: { n: 'Name them all', d: 'Fill in every blank. With a clock or without.' },
  sheet: { n: 'Hang the squad', d: 'Put each player with their shirt number.' },
  higher: { n: 'Higher or lower', d: 'Two names. Who has more? Two mistakes and you are off.' },
  order: { n: 'Put them in order', d: 'Five names, from most to fewest.' },
  who: { n: 'Who am I?', d: 'One clue at a time. Fewer clues, more points.' },
  number: { n: 'Closest number', d: 'Slide to your best guess.' },
  sudden: { n: 'Sudden death', d: 'Questions until your second card.' },
  path: { n: 'Career path', d: 'The shirts they wore, in order. Name the player.' },
  mystery: { n: 'Mystery player', d: 'Eight guesses. Each one tells you how close you are.' },
  grid: { n: 'Nine squares', d: 'Find a player who fits the row and the column.' },
  groups: { n: 'Four squads', d: 'Sixteen players, four teams. Sort them out.' },
  shirt: { n: 'Whose shirt?', d: 'No badge. Just the colours.' },
  map: { n: 'Find the ground', d: 'Point to where they play.' },
  seasons: { n: 'Season by season', d: 'Scores, scorers and line-ups from any year.' },
  lineup: { n: 'Name the line-up', d: 'A real team sheet. Put a name on every shirt.' },
  score: { n: 'What was the score?', d: 'Eight real games. Flip the board.' },
  when: { n: 'Which season?', d: 'Clues from one year. Find it on the scarf.' },
  relive: { n: 'Relive a season', d: 'Call each result, from the first game to the last.' },
  learn: { n: 'The full course', d: 'Seven facts at a time until you know the lot.' },
  story: { n: 'Finish the story', d: 'The history, with the names and years missing.' },
  timeline: { n: 'Timeline', d: 'The year is hidden. Put each moment in its place.' },
  pairs: { n: 'Match them up', d: 'Join each name to its fact.' },
  chain: { n: 'Pass it on', d: 'Get from one player to another through teammates.' },
  impostor: { n: 'Spot the impostor', d: 'Five shirts. One was never in that side.' },
  stats: { n: 'Guess the stats', d: 'A player and a season. Pull the tape to their numbers.' },
  whose: { n: 'Whose season?', d: 'Only the numbers on the label. Name the player.' },
  over: { n: 'Over or under', d: 'A line goes up on the board. Which side were they?' },
  curve: { n: 'Career in bars', d: 'One season at a time. Say who before it ends.' },
  blind: { n: 'Blind ranking', d: 'Eight names, one by one. No moving them after.' },
  spin: { n: 'Spin the years', d: 'Random seasons. Build the best five you can.' },
  bingo: { n: 'Bingo', d: 'Sixteen squares. Dab the one each player fits.' },
  zero: { n: 'Down to zero', d: 'Name players. Their totals bring the board down.' },
  hot: { n: 'Hot or cold', d: 'One hidden player. Every guess gets a temperature.' },
  deep: { n: 'Deep cuts', d: 'The more forgotten the name, the more it scores.' },
  four: { n: 'Four line-ups', d: 'Sixteen players. Which four played together?' },
  fake: { n: 'True or false', d: 'Sixty seconds. Half of it never happened.' },
  last: { n: 'Last one standing', d: 'Take turns with a friend, or play the house.' },
  perfect: { n: 'Perfect season', d: 'Spin, draft five, then play a real schedule. Win them all.' },
  fifteen: { n: 'Fifteen dollars', d: 'Everyone has a price. Build the best side you can afford.' },
  draw: { n: 'Draw the career', d: 'Draw their numbers by hand. Then see the real line.' },
  race: { n: 'The record race', d: 'Watch the all-time list move. Call who leads next.' },
  today: { n: 'On this day', d: 'Real games from today\'s date, going back decades.' },
}
/** The games a team can fill, from the flags in index.json. No file has to be opened to know. */
export const teamModes = (t: Lite): ModeId[] => {
  const g = t.gs, h = g?.[2] ?? '', out: ModeId[] = ['quiz', ...[...(t.a ?? '')].map(c => ARCADE[c as 's'])]
  if (g) { out.push('seasons'); if (h.includes('l') || t.lg === 'nfl') out.push('lineup'); if (h.includes('n') && g[1] > 40) { out.push('score'); if (t.kd !== 'person') out.push('relive') } if (g[0] > 7) out.push('when'); if (h.includes('m')) out.push('chain'); if (h.includes('i')) out.push('impostor') }
  if (t.sq) out.push('sheet'); return out
}
export const sportModes = (sp: string, d: SportData, ix: Index): ModeId[] => {
  const ts = ix.teams.filter(t => t.sp === sp && t.kd !== 'person'), out: ModeId[] = [], l = ladders(undefined, d.lists)
  if (d.careers.length) out.push('path', 'grid', 'groups'); if (d.careers.some(c => c.p)) out.push('mystery'); if (ts.length >= 8) out.push('shirt'); if (POOL[sp]) out.push('perfect'); if (d.lists.length) out.push('quiz', 'names'); if (l.length) out.push('higher', 'order', 'number'); if (ts.filter(t => t.ll).length >= 6) out.push('map'); if (d.lists.length > 1) out.push('sudden'); return out
}

export type Miss = { q: string; a: string }
type Result = { score: number; of?: number; what: string; missed?: Miss[]; marks?: number[]; on?: string; also?: [to: string, label: string]; card?: Card; notes?: string }
/** t is the whole team. te is the same team with only the people and trophies of the era being played. */
export type P = { day?: string; t?: Team; te?: Team; e: Era; sp: Sport; sd?: SportData; ix: Index; live: RefObject<LiveApi | null>; end: (r: Result) => void; paint: (k: Kit | null) => void }

const isNum = (s: string) => /^[\d.,]+$/.test(s)
const printFor = (q: Q): Print => { const a = q.o[q.a]; return q.print ? { number: q.print.number ?? (isNum(a) && a.length < 5 ? a : undefined), name: q.print.name } : isNum(a) && a.length < 4 ? { number: a } : /^\d{4}$/.test(a) ? { number: a.slice(2) } : isNum(a) ? {} : { name: a.length < 13 ? a : surname(a) } }

/** The sentence of history that goes with an answer. */
export function Tale({ t, q }: { t: Team; q: Q }) { const s = useMemo(() => tell(t, q), [t, q]); return s ? <p className="tale">{s}</p> : null }
export function Quiz({ qs, t, live, end, sudden, paint, kits }: { qs: Q[]; t?: Team; live: P['live']; end: P['end']; sudden?: boolean; paint?: P['paint']; kits?: (Kit | undefined)[] }) {
  const [i, setI] = useState(0), [got, setGot] = useState<number | null>(null), [marks, setMarks] = useState<number[]>([]), [miss, setMiss] = useState<Miss[]>([]), q = qs[i], bad = marks.filter(m => !m).length, next = useRef<HTMLButtonElement>(null)
  useEffect(() => { if (kits?.[i]) paint?.(kits[i]!) }, [i])
  const answer = (k: number) => {
    if (got != null) return; const ok = k === q.a; setGot(k); record(q, ok); setMarks(m => [...m, ok ? 1 : 0]); if (!ok) setMiss(m => [...m, { q: q.q, a: q.o[q.a] }]); live.current?.show(printFor(q)); if (ok) cheer(document.querySelectorAll('.tapes .tape')[k]); else groan(); setTimeout(() => next.current?.focus({ preventScroll: true }), 60)
  }
  const on = () => { const over = sudden ? bad >= 2 || i + 1 >= qs.length : i + 1 >= qs.length; if (over) return end({ score: marks.filter(Boolean).length, of: sudden ? undefined : qs.length, what: sudden ? 'right before your second card' : 'right', missed: miss, marks }); setI(i + 1); setGot(null); live.current?.front() }
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.target instanceof HTMLInputElement) return; const k = +e.key; if (k >= 1 && k <= 4 && got == null) answer(k - 1) }; addEventListener('keydown', f); return () => removeEventListener('keydown', f) })
  if (!q) return null
  const long = q.q.length > 110
  return <section className="quiz"><Booked show={got != null && got !== q.a ? i + 1 : 0} red={sudden && bad >= 2} />
    {sudden ? <div className="meter"><b>{marks.filter(Boolean).length} right</b><Cards n={bad} /></div> : <div className="meter" role="img" aria-label={`Question ${i + 1} of ${qs.length}`}><b>{i + 1} of {qs.length}</b><span className="pips">{qs.map((_, k) => <i key={k} className={k < marks.length ? marks[k] ? 'ok' : 'no' : k === i ? 'now' : ''} />)}</span></div>}
    <h2 key={'q' + i} className={(long ? 'q long' : 'q') + ' in-q'}>{q.q.startsWith('Fill in the year. ') ? <><small>Fill in the year</small>{q.q.slice(18)}</> : q.q}</h2>
    <div className="tapes">{q.o.map((o, k) => <button key={q.id + k} style={{ animationDelay: 90 + k * 55 + 'ms' }} className={'tape' + (got == null ? '' : k === q.a ? ' right' : k === got ? ' wrong' : ' dim')} disabled={got != null} onClick={() => answer(k)}><kbd>{k + 1}</kbd>{o}</button>)}</div>
    <div className="why" aria-live="polite">{got != null && <><Slip ok={got === q.a} red={sudden && bad >= 2} you={q.o[got]} was={q.o[q.a]}>{q.why}</Slip>{t && <Tale t={t} q={q} />}<button ref={next} className="go" onClick={on}>{sudden && bad >= 2 || i + 1 >= qs.length ? 'See your result' : 'Next question'}</button></>}</div>
  </section>
}

export function useClock(sec: number, run: boolean, out: () => void) { const [left, set] = useState(sec), f = useRef(out); f.current = out; useEffect(() => { if (!run) return; const t0 = Date.now(), base = left, id = setInterval(() => { const l = Math.max(0, base - (Date.now() - t0) / 1000); set(l); if (l <= 0) { clearInterval(id); f.current() } }, 250); return () => clearInterval(id) }, [run]); return left }
export const mmss = (s: number) => `${Math.floor(Math.ceil(s) / 60)}:${String(Math.ceil(s) % 60).padStart(2, '0')}`

/** The team's own lists, then one season's if the address asks for it, then year by year. */
function Names(p: P) {
  const { t, sd, ix } = p, lite = t && ix.teams.find(x => x.id === t.id), yr = new URLSearchParams(location.hash.split('?')[1]).has('y'), book = useBook(lite?.gs ? lite.id : null), one = useYears(yr && lite?.gs ? lite.id : null, 1)
  if (lite?.gs && (!book || yr && !one)) return <p className="lead">Getting the lists out.</p>
  const b = book && book !== 'error' ? book : null, mine = one && lite ? one.ys.flatMap(x => seasonLists(lite, one.b, x.s, x.y)) : [], rest = eraLists([...(t ? nameLists(p.te!) : sportLists(sd!.lists)), ...(b && lite ? bookLists(lite, b) : [])], p.e)
  if (!mine.length && !rest.length) return <TooFew id={t?.id ?? p.sp} sport={!t} />
  return <NameSheet {...p} all={mine.length ? mine : rest} />
}
/** The lists under a few plain headings, so forty of them can still be scanned. */
const shelved = (all: NameList[]): [string, NameList[]][] => { const is = (x: NameList) => /^book:/.test(x.id) ? 'Records and awards' : /^(draft|late)/.test(x.id) ? 'The draft' : /^tour:/.test(x.id) ? 'Finals, year by year' : /^cup:/.test(x.id) ? 'World Cup squads' : /^(y:|squad|bosses|retired|captains|wc|path)/.test(x.id) || all.length < 9 ? 'The team' : 'Players and seasons', m = new Map<string, NameList[]>(); for (const x of all) m.set(is(x), [...m.get(is(x)) ?? [], x]); return m.size > 1 ? [...m] : [['', all]] }
function NameSheet({ t, sp, end, all }: P & { all: NameList[] }) {
  const [l, setL] = useState<NameList | null>(() => { const w = new URLSearchParams(location.hash.split('?')[1]).get('list'); return all.find(x => x.id === w) ?? null }), [clock, setClock] = useState(clockOn), s = useSave(), pre = `names:${t?.id ?? sp}:`
  if (!l) return <section className="wide"><h2 className="q">Pick a list to fill in.</h2><ClockPick on={clock} set={setClock} />{shelved(all).map(([h, ls]) => <section key={h} className="shelfset">{h && <h3>{h}</h3>}<ul className="lists">{ls.map(x => <li key={x.id}><button onClick={() => setL(x)}><b>{x.t}</b><span>{plural(x.rows.length, 'answer')}{s.best[pre + x.id] != null && `, best ${s.best[pre + x.id]}%`}{s.best['t:' + pre + x.id] != null && `, fastest ${mmss(s.best['t:' + pre + x.id])}`}</span></button></li>)}</ul></section>)}</section>
  return <Fill l={l} id={pre + l.id} end={end} back={() => setL(null)} />
}
function Fill({ l, id, end, back }: { l: NameList; id: string; end: P['end']; back: () => void }) {
  const [got, setGot] = useState<Set<number>>(new Set()), [v, setV] = useState(''), [over, setOver] = useState(false), [clock, setClock] = useState(clockOn), [just, setJust] = useState<number[]>([]), [no, setNo] = useState(false), [note, setNote] = useState(''), ref = useRef<HTMLInputElement>(null)
  const secs = Math.min(600, Math.max(60, Math.ceil(l.rows.length * (l.years ? 8 : 13) / 30) * 30)), left = useClock(secs, clock && !over, () => setOver(true)), full = got.size === l.rows.length
  useEffect(() => { ref.current?.focus({ preventScroll: true }) }, [])
  useEffect(() => { if (!full) return; setOver(true); if (clock) fastest(id, secs - left) }, [full])
  useEffect(() => { if (over) finish(id, Math.round(got.size / l.rows.length * 100)) }, [over])
  const wait = useRef(0), land = (m: number[]) => { setGot(g => new Set([...g, ...m])); setJust(m); setV(''); cheer(null, { sign: false, paper: .6 }) }
  useEffect(() => () => clearTimeout(wait.current), [])
  const type = (x: string, force = false) => { clearTimeout(wait.current); setNote(''); const m = match(l.rows, x, got, l.years); if (m.length && (force || !ambiguous(l.rows, x, got))) return land(m); setV(x); const near = m.length ? m : l.years ? [] : nearly(l.rows, x, got); if (near.length) { if (force) land(near); else wait.current = window.setTimeout(() => land(near), 750) } }
  return <section className="wide fill">
    <div className="fillbar"><div><h2 className="q">{l.ask}</h2></div><div className="fillin">{over ? <button className="go" onClick={() => end({ score: got.size, of: l.rows.length, what: l.t.toLowerCase(), missed: l.rows.filter((_, i) => !got.has(i)).slice(0, 12).map(x => ({ q: x.hint || l.t, a: x.a })) })}>See your result</button> : <><input ref={ref} value={v} onChange={e => type(e.target.value)} className={no ? 'nope' : ''} onAnimationEnd={() => setNo(false)} onKeyDown={e => { if (e.key !== 'Enter' || !v) return; const had = match(l.rows, v, got, l.years).length || nearly(l.rows, v, got).length; type(v, true); if (!had) { setNo(true); setNote(notIt(l.rows, v, l.years)); e.currentTarget.select() } }} placeholder={l.years ? 'Type a year' : 'Type a name. The surname is enough.'} inputMode={l.years ? 'numeric' : undefined} aria-label={l.ask} autoComplete="off" autoCorrect="off" spellCheck={false} />{note && <small className="nomatch" role="status">{note}</small>}</>}
      <b className="count" aria-live="polite">{got.size} of {l.rows.length}</b>{clock && <span className={'count ticks' + (left < 11 && !over ? ' low' : '')}>{mmss(left)}</span>}<button className="plain" onClick={() => { setClockOn(!clock); setClock(!clock) }} disabled={over}>{clock ? 'Stop the clock' : 'Start the clock'}</button>{over ? <button className="plain" onClick={back}>Other lists</button> : <button className="plain" onClick={() => setOver(true)}>Give up</button>}</div></div>
    <ol className={'slots' + (l.years ? ' years' : '')}>{l.rows.map((x, i) => <li key={i} className={got.has(i) ? 'on' + (just.includes(i) ? ' just' : '') : over ? 'gone' : ''}><span className="hint">{x.hint}</span><b>{got.has(i) || over ? x.a : ''}</b>{(got.has(i) || over) && x.after && <small>{x.after}</small>}</li>)}</ol>
  </section>
}

function SheetGame({ t, end }: P) {
  const sq = useMemo(() => shuffle((t!.squad ?? []).filter((p, i, a) => p.no != null && p.no !== '' && a.findIndex(z => z.no === p.no) === i)).slice(0, 12).sort((a, b) => +a.no! - +b.no!), []), order = useMemo(() => shuffle(sq), []), kit = kitOf(useKit(t!.id))
  const [i, setI] = useState(0), [done, setDone] = useState<Record<string, boolean>>({}), [bad, setBad] = useState<string | null>(null), [tries, setTries] = useState(0), [said, setSaid] = useState<{ bad: boolean; t: string } | null>(null), miss = useRef<Miss[]>([]), p = order[i]
  const tap = (no: string) => {
    if (!p || done[no] != null) return; const ok = no === String(p.no)
    if (!ok && tries === 0) { setBad(no); setTries(1); setSaid({ bad: true, t: `${p.n} is not number ${no}. One more try.` }); setTimeout(() => setBad(null), 600); return }
    record({ id: `${t!.id}:no:${norm(p.n)}` }, ok); if (ok) cheer(); else groan(); if (!ok) miss.current.push({ q: `Number ${p.no}`, a: p.n }); setSaid({ bad: !ok, t: ok ? `Right. ${p.n} is number ${p.no}.` : `${p.n} is number ${p.no}, not ${no}.` })
    setDone(d => ({ ...d, [String(p.no)]: ok })); setTries(0); setI(i + 1)
  }
  const right = Object.values(done).filter(Boolean).length
  return <section className="wide"><Booked show={miss.current.length} /><div className="fillbar"><h2 className="q">{p ? <>Which shirt is <em>{p.n}</em>{p.p ? `, ${p.p.toLowerCase()}` : ''}?</> : 'Every shirt has a name.'}</h2><div className="fillin">{p ? <b className="count">{i} of {order.length}</b> : <button className="go" onClick={() => end({ score: right, of: order.length, what: 'shirts hung first or second time', missed: miss.current })}>See your result</button>}</div></div>
    <Said bad={said?.bad} n={i + '.' + tries}>{said?.t}</Said>
    <div className="pegs">{sq.map(x => { const no = String(x.no), d = done[no]; return <button key={no} className={'peg' + (d ? ' ok' : d === false ? ' no' : '') + (bad === no ? ' shake' : '')} onClick={() => tap(no)} aria-label={`Number ${no}${d != null ? ', ' + x.n : ''}`}><Shirt kit={kit} w={158} hang back print={{ number: x.no, name: d != null ? surname(x.n) : '' }} shadow={.22} /></button> })}</div></section>
}
const useKit = (id: string) => { const ix = useLoad<Index>('index') as Index; return ix.teams.find(t => t.id === id)!.kit }

function Higher({ te: t, sd, sp, ix, end }: P) {
  const ls = useMemo(() => ladders(t, sd?.lists), []), [l, setL] = useState<Ladder>(() => pick(ls)), fresh = (not: string[]) => pick(l.rows.filter(x => !not.includes(x.n)))
  const [a, setA] = useState(() => pick(l.rows)), [b, setB] = useState(() => pick(l.rows.filter(x => x.n !== a.n && x.v !== a.v))), [got, setGot] = useState<boolean | null>(null), [n, setN] = useState(0), [bad, setBad] = useState(0), miss = useRef<Miss[]>([])
  const kit = t ? kitOf(ix.teams.find(x => x.id === t.id)!.kit) : sportKit(sp), num = (v: number) => v < 1000 && Number.isInteger(v) ? v : undefined
  const say = (more: boolean) => { if (got != null) return; const ok = more === b.v > a.v; setGot(ok); if (ok) cheer(); else groan(); if (ok) setN(n + 1); else { setBad(bad + 1); miss.current.push({ q: l.ask, a: `${b.n} ${showV(l, b.v)}, ${a.n} ${showV(l, a.v)}` }) } }
  const on = () => { if (bad >= 2) return end({ score: n, what: 'right before your second card', missed: miss.current }); setGot(null); if ((n + bad) % 5 === 0 && ls.length > 1) { const k = pick(ls.filter(x => x !== l)), p = pick(k.rows); setL(k); setA(p); setB(pick(k.rows.filter(x => x.n !== p.n && x.v !== p.v))) } else { setA(b); setB(fresh([a.n, b.n, ...l.rows.filter(x => x.v === b.v).map(x => x.n)])) } }
  return <section className="wide higher"><Booked show={got === false ? n + bad : 0} red={bad >= 2} /><div className="meter"><b>{n} right</b><Cards n={bad} /></div><h2 className="q">{l.ask}</h2>
    <div className="duel"><figure><Shirt kit={kit} w={260} back print={{ number: num(a.v), name: surname(a.n) }} shadow={.24} /><figcaption><b>{a.n}</b><span className="val">{showV(l, a.v)}</span><small>{l.unit}</small></figcaption></figure>
      <figure><Shirt kit={kit} w={260} back print={{ number: got != null ? num(b.v) : '?', name: surname(b.n) }} shadow={.24} /><figcaption><b>{b.n}</b>{got == null ? <span className="pick"><button className="tape" onClick={() => say(true)}>More than {showV(l, a.v)}</button><button className="tape" onClick={() => say(false)}>Fewer</button></span> : <><span className={'val ' + (got ? 'ok' : 'no')}>{showV(l, b.v)}</span><small>{l.unit}</small></>}</figcaption></figure></div>
    <div className="why" aria-live="polite">{got != null && <><Slip ok={got} red={bad >= 2} you={`${b.v > a.v ? 'Fewer' : 'More'} than ${showV(l, a.v)}`} was={`${b.v > a.v ? 'More' : 'Fewer'}: ${showV(l, b.v)}`}>{b.n} {showV(l, b.v)}, {a.n} {showV(l, a.v)}.</Slip><button autoFocus className="go" onClick={on}>{bad >= 2 ? 'See your result' : 'Next one'}</button></>}</div></section>
}

function Order({ te: t, sd, end }: P) {
  const ls = useMemo(() => ladders(t, sd?.lists), []), rounds = useMemo(() => Array.from({ length: 4 }, () => makeOrder(ls)!), []), [i, setI] = useState(0), [seq, setSeq] = useState<number[]>([]), [pts, setPts] = useState(0), miss = useRef<Miss[]>([]), { l, rows } = rounds[i], best = rows.map((_, k) => k).sort((a, b) => rows[b].v - rows[a].v), full = seq.length === rows.length, right = full ? seq.filter((k, j) => best[j] === k).length : 0
  const tap = (k: number) => { if (full) return; const s = seq.includes(k) ? seq.filter(x => x !== k) : [...seq, k]; setSeq(s); if (s.length === rows.length) { const r = s.filter((x, j) => best[j] === x).length; setPts(p => p + r); if (r >= 3) cheer(null, { sign: false, paper: r / 5 }); else groan(); if (r < 5) miss.current.push({ q: l.ask, a: best.map(x => `${rows[x].n} ${showV(l, rows[x].v)}`).join(', ') }) } }
  return <section className="quiz"><div className="meter"><b>Round {i + 1} of 4</b><span>{pts} points</span></div><h2 className="q"><small>Tap from most to fewest</small>{l.ask}</h2>
    <ol className="order">{(full ? best : rows.map((_, k) => k)).map((k, j) => { const at = seq.indexOf(k); return <li key={rows[k].n}><button className={'tape' + (full ? at === j ? ' right' : ' wrong' : at >= 0 ? ' held' : '')} onClick={() => tap(k)} disabled={full}><kbd>{at >= 0 ? at + 1 : ''}</kbd><span>{rows[k].n}{full && at !== j && <small>You put this {ord(at + 1)}</small>}</span>{full && <b>{showV(l, rows[k].v)}</b>}</button></li> })}</ol>
    <div className="why" aria-live="polite">{full && <><Slip ok head={right === 5 ? 'All five.' : `${right} of 5 in the right place.`}>{right < 5 && 'This is the right order. The red ones were in the wrong place.'}</Slip><button autoFocus className="go" onClick={() => { if (i === 3) end({ score: pts, of: 20, what: 'in the right place', missed: miss.current }); else { setI(i + 1); setSeq([]) } }}>{i === 3 ? 'See your result' : 'Next five'}</button></>}</div></section>
}

function Who({ te: t, live, end }: P) {
  const five = useMemo(() => clues(t!).filter((c, i, a) => a.findIndex(z => z.n === c.n) === i).slice(0, 5), []), names = useMemo(() => [...new Set(t!.boards.filter(b => !b.what).flatMap(b => b.rows.map(x => x.n)).concat((t!.squad ?? []).map(p => p.n)))], []), [i, setI] = useState(0), [open, setOpen] = useState(1), [wrong, setWrong] = useState<string[]>([]), [got, setGot] = useState<number | null>(null), [pts, setPts] = useState(0), miss = useRef<Miss[]>([]), c = five[i]
  const worth = Math.max(10, 100 - (open - 1) * 15 - wrong.length * 10), settle = (ok: boolean) => { const p = ok ? worth : 0; if (ok) cheer(); else groan(); setGot(p); setPts(x => x + p); if (!ok) miss.current.push({ q: c.clues[0], a: c.n }); live.current?.show({ name: surname(c.n), number: p || undefined }) }
  const guess = (n: string) => { if (n === c.n) settle(true); else { setWrong(w => [...w, n]); if (open < c.clues.length) setOpen(open + 1); else settle(false) } }
  return <section className="quiz"><Booked show={wrong.length} /><div className="meter"><b>Player {i + 1} of 5</b><span>{got == null ? `Worth ${worth} points now` : `${pts} points`}</span></div><h2 className="q">Who am I?</h2>
    <ul className="clues">{c.clues.slice(0, got == null ? open : undefined).map(x => <li key={x}>{x}</li>)}</ul>
    {got == null ? <>{wrong.length > 0 && <Said bad n={wrong.length}>It is not {wrong.at(-1)}. Here is another clue.</Said>}<Guess names={names} used={wrong} onPick={guess} label="Type a player" hit={x => { const w = spelled(x, c.n, names); return w && { n: c.n, when: w } }} /><p className="row">{open < c.clues.length ? <button className="plain" onClick={() => setOpen(open + 1)}>Another clue</button> : null}<button className="plain" onClick={() => settle(false)}>Tell me</button>{wrong.length > 1 && <span>Tried so far: {wrong.join(', ')}.</span>}</p></> : <div className="why"><Slip ok={!!got} head={got ? `Yes, ${c.n}.` : wrong.length ? undefined : 'You passed'} you={wrong.length ? wrong.join(', ') : undefined} was={c.n}>{got ? `${got} points.` : ''}</Slip><button autoFocus className="go" onClick={() => { if (i === 4) end({ score: pts, of: 500, what: 'points', missed: miss.current }); else { setI(i + 1); setOpen(1); setWrong([]); setGot(null); live.current?.front() } }}>{i === 4 ? 'See your result' : 'Next player'}</button></div>}</section>
}

function Closest({ te: t, sd, live, end }: P) {
  const five = useMemo(() => estimates(ladders(t, sd?.lists), t).slice(0, 5), []), [i, setI] = useState(0), e = five[i], [v, setV] = useState(() => Math.round((e.min + e.max) / 2)), [got, setGot] = useState<number | null>(null), [pts, setPts] = useState(0), miss = useRef<Miss[]>([]), show = (n: number) => e.k === 'year' ? String(n) : fmt(n, e.k), step = e.max > 20000 ? 100 : e.max > 6000 ? 25 : e.max > 1200 ? 5 : e.max < 60 && !Number.isInteger(e.v) ? .1 : 1
  const lock = () => { const s = estScore(e, v); if (s >= 70) cheer(null, { sign: false, paper: s / 80 }); else groan(); setGot(s); setPts(p => p + s); if (s < 60) miss.current.push({ q: e.q, a: `${show(e.v)} ${e.unit}` }); live.current?.show({ number: e.k === 'year' ? String(e.v).slice(2) : e.v < 1000 ? Math.round(e.v) : undefined }) }
  const pc = (n: number) => `${(n - e.min) / (e.max - e.min) * 100}%`
  return <section className="quiz"><div className="meter"><b>{i + 1} of {five.length}</b><span>{pts} points</span></div><h2 className="q">{e.q}</h2>
    <output className="big">{show(v)} <small>{e.unit}</small></output>
    <div className="slide"><input type="range" min={e.min} max={e.max} step={step} value={v} disabled={got != null} onChange={x => setV(+x.target.value)} aria-label="Your guess" />{got != null && <i style={{ left: pc(e.v) }}><b>{show(e.v)}</b></i>}</div>
    <div className="why" aria-live="polite">{got == null ? <button className="go" onClick={lock}>Lock it in</button> : <><Slip ok={got >= 70} head={`${got >= 95 ? 'Spot on.' : got >= 70 ? 'Close.' : got >= 30 ? 'In the area.' : 'Way off.'} ${plural(got, 'point')}.`} you={`${show(v)} ${e.unit}`} was={`${show(e.v)} ${e.unit}`}>{got >= 70 && v !== e.v && `You said ${show(v)}, it was ${show(e.v)}. `}{e.why}</Slip><button autoFocus className="go" onClick={() => { if (i + 1 >= five.length) end({ score: pts, of: five.length * 100, what: 'points', missed: miss.current }); else { const n = five[i + 1]; setI(i + 1); setV(Math.round((n.min + n.max) / 2)); setGot(null); live.current?.front() } }}>{i + 1 >= five.length ? 'See your result' : 'Next number'}</button></>}</div></section>
}

const plain = (sp: Sport): Kit => ({ ...sportKit(sp), pattern: 'plain', body: '#d9dad6', sleeve: '#d9dad6', trim: '#a9aca8', mark: '#a9aca8', num: '#555a58' })
const clubKit = (ix: Index, sp: Sport, n: string) => { const t = ix.teams.find(x => x.n === n && x.sp === sp); return t ? kitOf(t.kit) : plain(sp) }
function Path({ sd, sp, ix, end }: P) {
  const pool = useMemo(() => sd!.careers.filter(c => new Set(c.path.map(p => p[0])).size >= 3 && c.path.length <= 9).slice(0, 330), []), five = useMemo(() => shuffle(pool).slice(0, 5), []), names = useMemo(() => sd!.careers.map(c => c.n), []), [i, setI] = useState(0), [hint, setHint] = useState(0), [wrong, setWrong] = useState<string[]>([]), [got, setGot] = useState<number | null>(null), [pts, setPts] = useState(0), miss = useRef<Miss[]>([]), c = five[i]
  const hints = [c.p && `Position: ${c.p.toLowerCase()}`, c.c && `From ${nation(c.c)}`, c.b && `Born in ${c.b}`, `Initials ${c.n.split(' ').map(w => w[0]).join('. ')}.`].filter(Boolean) as string[], worth = Math.max(10, 100 - hint * 20 - wrong.length * 15)
  const settle = (ok: boolean) => { const p = ok ? worth : 0; if (ok) cheer(); else groan(); setGot(p); setPts(x => x + p); if (!ok) miss.current.push({ q: c.path.map(p => p[0]).join(', '), a: c.n }) }
  return <section className="wide"><Booked show={wrong.length} /><div className="meter"><b>Player {i + 1} of 5</b><span>{got == null ? `Worth ${worth} points now` : `${pts} points`}</span></div><h2 className="q">Who wore these shirts, in this order?</h2>
    <ol className="path" key={i}>{c.path.map((p, k) => <li key={k} style={{ animationDelay: k * 90 + 'ms' }}><Shirt kit={clubKit(ix, sp, p[0])} w={c.path.length > 6 ? 138 : c.path.length > 4 ? 184 : 220} hang back={got != null} print={got != null ? { name: surname(c.n) } : undefined} shadow={.22} /><b>{p[0]}</b><small>{p[1]}{p[2] && p[2] !== p[1] ? ` to ${p[2]}` : p[2] ? '' : ' to now'}</small>{got != null && p[3] ? <small>{plural(p[3], 'game')}{p[4] ? `, ${plural(p[4], 'goal')}` : ''}</small> : null}</li>)}</ol>
    {got == null ? <div className="under">{wrong.length > 0 && <Said bad n={wrong.length}>It is not {wrong.at(-1)}. {4 - wrong.length === 1 ? 'Last try.' : `${4 - wrong.length} tries left.`}</Said>}<Guess names={names} used={wrong} onPick={n => { if (n === c.n) settle(true); else { setWrong(w => [...w, n]); if (wrong.length >= 3) settle(false) } }} label="Type a player" hit={x => { const w = spelled(x, c.n, names); return w && { n: c.n, when: w } }} /><p className="row">{hints.slice(0, hint).map(h => <span key={h}>{h}</span>)}{hint < hints.length && <button className="plain" onClick={() => setHint(hint + 1)}>Give me a hint</button>}<button className="plain" onClick={() => settle(false)}>Tell me</button>{wrong.length > 1 && <span>Tried so far: {wrong.join(', ')}.</span>}</p></div> : <div className="why"><Slip ok={!!got} head={got ? `Yes, ${c.n}.` : wrong.length ? undefined : 'You passed'} you={wrong.length ? wrong.join(', ') : undefined} was={c.n}>{got ? `${got} points.` : ''}</Slip><button autoFocus className="go" onClick={() => { if (i === 4) end({ score: pts, of: 500, what: 'points', missed: miss.current }); else { setI(i + 1); setHint(0); setWrong([]); setGot(null) } }}>{i === 4 ? 'See your result' : 'Next player'}</button></div>}</section>
}

function Mystery({ sd, sp, end }: P) {
  const pool = useMemo(() => sd!.careers.filter(c => c.p && c.b), []), names = useMemo(() => pool.map(c => c.n), [pool]), c = useMemo(() => pick(pool.slice(0, 160)), []), [tries, setTries] = useState<Career[]>([]), won = tries.at(-1) === c, over = won || tries.length >= 8, clubs = (x: Career) => [...new Set(x.path.map(p => p[0]))], landed = pool.some(x => x.c)
  return <section className="wide"><div className="fillbar"><h2 className="q">{over ? won ? `${c.n}, in ${plural(tries.length, 'guess').replace('guesss', 'guesses')}.` : `It was ${c.n}.` : `Name the mystery player. ${8 - tries.length} ${tries.length === 7 ? 'guess' : 'guesses'} left.`}</h2></div>
    {over ? <div className="why"><p>{clubs(c).join(', ')}.</p><button autoFocus className="go" onClick={() => end({ score: won ? 9 - tries.length : 0, of: 8, what: 'points, one off for every guess', missed: won ? [] : [{ q: clubs(c).join(', '), a: c.n }] })}>See your result</button></div> : <Guess names={names} used={tries.map(t => t.n)} onPick={n => { if (n === c.n) cheer(); else if (tries.length === 7) groan(); setTries(t => [...t, pool.find(x => x.n === n)!]) }} label="Guess any player to start" hit={x => { const w = spelled(x, c.n, names); return w && { n: c.n, when: w } }} />}
    {tries.length > 0 && <div className="tablewrap"><table className="mys"><thead><tr><th>Guess</th><th>Position</th>{landed && <th>From</th>}<th>Born</th><th>Teams in common</th><th>Number of teams</th></tr></thead><tbody>{tries.slice().reverse().map(x => { const both = clubs(x).filter(k => clubs(c).includes(k)), n = clubs(x).length, m = clubs(c).length; return <tr key={x.n}><th>{x.n}</th><td className={x.p === c.p ? 'ok' : ''}>{x.p}</td>{landed && <td className={x.c === c.c ? 'ok' : ''}>{x.c}</td>}<td className={x.b === c.b ? 'ok' : Math.abs(x.b! - c.b!) <= 3 ? 'near' : ''}>{x.b}{x.b !== c.b && <small>{x.b! < c.b! ? 'born later' : 'born earlier'}</small>}</td><td className={both.length ? 'ok' : ''}>{both.join(', ') || 'None'}</td><td className={n === m ? 'ok' : ''}>{n}{n !== m && <small>{n < m ? 'played for more' : 'played for fewer'}</small>}</td></tr> })}</tbody></table></div>}
    {!tries.length && <p className="lead">A well known {sportName(sp).toLowerCase()} player. Green means you matched them, yellow means within three years.</p>}</section>
}

const Head = ({ c, ix, sp }: { c: Grid['rows'][0]; ix: Index; sp: Sport }) => <div className="ghead">{c.club ? <Shirt kit={clubKit(ix, sp, c.club)} w={78} shadow={.2} /> : null}<b>{c.label}</b></div>
function GridGame({ sd, sp, ix, end }: P) {
  const g = useMemo(() => makeGrid(sd!.careers) as Grid, []), names = useMemo(() => sd!.careers.map(c => c.n), []), [cell, setCell] = useState<number | null>(null), [got, setGot] = useState<Record<number, string>>({}), [left, setLeft] = useState(12), [bad, setBad] = useState(0), [said, setSaid] = useState(''), over = left <= 0 || Object.keys(got).length === 9
  const guess = (n: string) => { const c = sd!.careers.find(x => x.n === n)!, k = cell!, ok = g.rows[Math.floor(k / 3)].test(c) && g.cols[k % 3].test(c) && !Object.values(got).includes(n); setLeft(left - 1); if (ok) cheer(); else groan(); if (ok) { setGot({ ...got, [k]: n }); setCell(null); setSaid('') } else { const R = g.rows[Math.floor(k / 3)], C = g.cols[k % 3], r = R.test(c), q = C.test(c); setBad(bad + 1); setSaid(r ? `${n} fits "${R.label}" but not "${C.label}".` : q ? `${n} fits "${C.label}" but not "${R.label}".` : `${n} fits neither "${R.label}" nor "${C.label}".`) } }
  const fits = useMemo(() => cell == null ? [] : sd!.careers.filter(c => g.rows[Math.floor(cell / 3)].test(c) && g.cols[cell % 3].test(c)).map(c => c.n), [cell])
  const hit = (x: string) => { if (norm(x).length < 4) return null; for (const n of fits) if (!Object.values(got).includes(n)) { const w = spelled(x, n, names); if (w) return { n, when: w } } return null }
  const eg = (k: number) => sd!.careers.find(c => g.rows[Math.floor(k / 3)].test(c) && g.cols[k % 3].test(c) && !Object.values(got).includes(c.n))?.n ?? ''
  return <section className="wide"><Booked show={bad} /><div className="fillbar"><h2 className="q">{over ? `${Object.keys(got).length} of 9 filled.` : 'Fill each square with someone who fits both.'}</h2><div className="fillin"><b className="count">{over ? '' : `${plural(left, 'guess').replace('guesss', 'guesses')} left`}</b>{over ? <button className="go" autoFocus onClick={() => end({ score: Object.keys(got).length, of: 9, what: 'squares filled', missed: Array.from({ length: 9 }, (_, k) => k).filter(k => !got[k]).map(k => ({ q: `${g.rows[Math.floor(k / 3)].label} and ${g.cols[k % 3].label}`, a: eg(k) })) })}>See your result</button> : <button className="plain" onClick={() => setLeft(0)}>Give up</button>}</div></div>
    <div className="grid9"><span />{g.cols.map(c => <Head key={c.label} c={c} ix={ix} sp={sp} />)}{g.rows.map((r, i) => [<Head key={r.label} c={r} ix={ix} sp={sp} />, ...g.cols.map((c, j) => { const k = i * 3 + j; return <button key={k} className={'sq' + (got[k] ? ' ok' : over ? ' gone' : cell === k ? ' on' : '')} disabled={!!got[k] || over} onClick={() => { setCell(k); setSaid('') }} aria-label={`${r.label} and ${c.label}${got[k] ? ': ' + got[k] : ''}`}>{got[k] ?? (over ? <small>{eg(k)}</small> : cell === k ? 'Who?' : '')}</button> })])}</div>
    {cell != null && !over && <div className="under"><p><b>{g.rows[Math.floor(cell / 3)].label}</b> and <b>{g.cols[cell % 3].label}</b></p>{said && <Said bad n={bad}>{said}</Said>}<Guess key={cell} names={names} used={Object.values(got)} onPick={guess} label="Type a player" hit={hit} /></div>}{over && said && <div className="under"><Said bad n={bad}>{said}</Said></div>}</section>
}

function Groups({ sd, sp, ix, end }: P) {
  const g = useMemo(() => makeGroups(sd!.careers) as Group[], []), [tiles, setTiles] = useState(() => shuffle(g.flatMap(x => x.who))), [sel, setSel] = useState<string[]>([]), [done, setDone] = useState<Group[]>([]), [bad, setBad] = useState(0), [say, setSay] = useState(''), over = bad >= 4 || done.length === 4, rest = tiles.filter(n => !done.some(d => d.who.includes(n)))
  const check = () => { const hit = g.find(x => sel.every(n => x.who.includes(n))); if (hit) cheer(); else groan(); if (hit) { setDone([...done, hit]); setSel([]); setSay('') } else { const near = g.some(x => sel.filter(n => x.who.includes(n)).length === 3); setBad(bad + 1); setSay(near ? 'So close. Three of those belong together, one does not.' : `${sel.slice(0, 3).join(', ')} and ${sel[3]} did not all play for one of these teams.`) } }
  return <section className="wide"><Booked show={bad} red={bad >= 4} /><div className="fillbar"><h2 className="q">Find four players who wore the same shirt.</h2><div className="fillin"><Cards n={bad} max={4} /></div></div>
    <div className="squads">{[...done, ...(over ? g.filter(x => !done.includes(x)) : [])].map(d => { const k = clubKit(ix, sp, d.club), th = themeFor(k); return <div key={d.club} className="squad" style={{ background: th.wall, color: th.ink }}><Shirt kit={k} w={74} /><span><b>{d.club}</b>{d.who.join(', ')}</span></div> })}</div>
    {!over && <><div className="names16">{rest.map(n => <button key={n} className={'tape' + (sel.includes(n) ? ' held' : '')} aria-pressed={sel.includes(n)} onClick={() => setSel(s => s.includes(n) ? s.filter(x => x !== n) : s.length < 4 ? [...s, n] : s)}>{n}</button>)}</div><Said bad n={bad}>{say}</Said><p className="row"><button className="go" disabled={sel.length !== 4} onClick={check}>Check these four</button><button className="plain" onClick={() => setTiles(shuffle(tiles))}>Shuffle</button><button className="plain" onClick={() => setSel([])} disabled={!sel.length}>Clear</button></p></>}
    {over && <div className="why"><button autoFocus className="go" onClick={() => end({ score: done.length, of: 4, what: bad ? `squads found, ${plural(bad, 'mistake')}` : 'squads found, no mistakes', missed: g.filter(x => !done.includes(x)).map(x => ({ q: x.club, a: x.who.join(', ') })) })}>See your result</button></div>}</section>
}

type LL = [number, number]
const merc = ([la, lo]: LL) => [lo, Math.log(Math.tan(Math.PI / 4 + la * Math.PI / 360)) * 180 / Math.PI], unmerc = (x: number, y: number): LL => [(Math.atan(Math.exp(y * Math.PI / 180)) - Math.PI / 4) * 360 / Math.PI, x]
function MapGame({ sp, ix, end, t }: P) {
  const { pool, title } = useMemo(() => {
    const ts = ix.teams.filter(x => x.ll && x.sp === sp && x.kd === 'team'), by = new Map<string, Lite[]>(); for (const x of ts) { const k = x.lg === 'football-clubs' ? x.g : x.lg; by.set(k, [...by.get(k) ?? [], x]) }
    const ok = [...by].filter(([, l]) => l.length >= 6), [k, l] = pick(ok.length ? ok : [['', ts] as [string, Lite[]]]); return { pool: l, title: /^(England|Spain|Italy|Germany|France)$/.test(k) ? k : '' }
  }, []), six = useMemo(() => shuffle(pool).slice(0, 6), []), box = useMemo(() => { const p = pool.map(x => merc(x.ll!)), xs = p.map(q => q[0]), ys = p.map(q => q[1]), a = [Math.min(...xs), Math.max(...xs)], b = [Math.min(...ys), Math.max(...ys)], px = Math.max(1.6, (a[1] - a[0]) * .16), py = Math.max(1.2, (b[1] - b[0]) * .16); return [a[0] - px, b[0] - py, a[1] + px, b[1] + py] }, [])
  const far = useMemo(() => km(unmerc(box[0], box[1]), unmerc(box[2], box[3])) * .3, []), ref = useRef<HTMLCanvasElement>(null), land = useRef<{ land: number[][][]; lines: number[][][] } | null>(null), [ready, setReady] = useState(0), [i, setI] = useState(0), [g, setG] = useState<LL | null>(null), [pts, setPts] = useState(0), [aim, setAim] = useState<LL | null>(null), miss = useRef<Miss[]>([]), q = six[i]
  useEffect(() => { let on = true; (async () => { const [{ feature, mesh }, url] = await Promise.all([import('topojson-client'), import('world-atlas/countries-50m.json?url')]), w = await (await fetch(url.default)).json(); const f = feature(w, w.objects.land) as never as { features?: { geometry: { type: string; coordinates: never } }[]; geometry?: { type: string; coordinates: never } }, rings: number[][][] = []; for (const x of f.features ?? [f as never]) { const c = x.geometry.coordinates as number[][][][]; if (x.geometry.type === 'Polygon') rings.push(...c as never as number[][][]); else for (const p of c) rings.push(...p) } const m = mesh(w, w.objects.countries, ((a: unknown, b: unknown) => a !== b) as never) as { coordinates: number[][][] }; if (on) { land.current = { land: rings, lines: m.coordinates }; setReady(1) } })(); return () => { on = false } }, [])
  const view = () => { const c = ref.current!, W = c.clientWidth, H = c.clientHeight, k = Math.min(W / (box[2] - box[0]), H / (box[3] - box[1])), cx = (box[0] + box[2]) / 2, cy = (box[1] + box[3]) / 2; return { W, H, k, at: (ll: LL) => { const [x, y] = merc(ll); return [(x - cx) * k + W / 2, (cy - y) * k + H / 2] }, inv: (x: number, y: number) => unmerc((x - W / 2) / k + cx, cy - (y - H / 2) / k) } }
  useEffect(() => {
    const c = ref.current; if (!c || !land.current) return
    const draw = () => {
      const d = Math.min(2, devicePixelRatio || 1), v = view(); c.width = v.W * d; c.height = v.H * d; const x = c.getContext('2d')!; x.scale(d, d); const css = getComputedStyle(document.documentElement), ink = css.getPropertyValue('--ink').trim(), wl = css.getPropertyValue('--wall').trim(); x.fillStyle = mix(wl, '#000000', .16); x.fillRect(0, 0, v.W, v.H)
      const line = (r: number[][]) => { let pen = false; for (const [lo, la] of r) { const [a, b] = v.at([Math.max(-84, Math.min(84, la)), lo]); if (pen) x.lineTo(a, b); else x.moveTo(a, b); pen = true } }
      x.beginPath(); for (const r of land.current!.land) line(r); x.fillStyle = mix(wl, ink, .2); x.fill('evenodd'); x.strokeStyle = mix(wl, ink, .55); x.lineWidth = 1; x.stroke(); x.beginPath(); for (const r of land.current!.lines) line(r); x.strokeStyle = mix(wl, ink, .38); x.stroke()
      const pt = g ?? aim; if (pt) { const [a, b] = v.at(pt); x.strokeStyle = ink; x.lineWidth = 2.5; x.beginPath(); x.arc(a, b, 8, 0, 7); x.moveTo(a - 15, b); x.lineTo(a + 15, b); x.moveTo(a, b - 15); x.lineTo(a, b + 15); x.stroke()
        if (g) { const [e, f] = v.at(q.ll!); x.setLineDash([5, 5]); x.beginPath(); x.moveTo(a, b); x.lineTo(e, f); x.stroke(); x.setLineDash([]); x.fillStyle = ink; x.beginPath(); x.arc(e, f, 5, 0, 7); x.fill(); const s = document.createElement('canvas'); photograph(s, kitOf(q.kit), { w: 72, h: 80, shadow: .3 }); x.drawImage(s, e - 36, f - 88, 72, 80) } }
    }
    draw(); const ro = new ResizeObserver(draw); ro.observe(c); return () => ro.disconnect()
  }, [ready, g, aim, i])
  const lock = (p: LL) => { const d = km(p, q.ll!), s = Math.max(0, Math.round(100 * (1 - d / far))); setG(p); setAim(null); setPts(n => n + s); if (s >= 70) cheer(null, { sign: false, paper: s / 80 }); else groan(); if (s < 60) miss.current.push({ q: q.v ?? q.n, a: q.c }) }, dist = g ? Math.round(km(g, q.ll!)) : 0
  return <section className="wide"><div className="fillbar"><h2 className="q">{g ? <>{q.v}, {q.c}. You were {dist.toLocaleString('en-US')} km away.<small className="sub">The shirt hangs on the right spot. The cross is your guess.</small></> : <>Where do <em>{the({ n: q.n, lg: q.lg })}</em> play?{title && <small className="sub">{title}. Tap the map.</small>}</>}</h2><div className="fillin"><b className="count">{i + 1} of 6, {pts} points</b>{g ? <button autoFocus className="go" onClick={() => { if (i === 5) end({ score: pts, of: 600, what: 'points', missed: miss.current }); else { setI(i + 1); setG(null) } }}>{i === 5 ? 'See your result' : 'Next ground'}</button> : aim ? <button className="go" onClick={() => lock(aim)}>It is here</button> : null}</div></div>
    <canvas ref={ref} className="map" role="application" aria-label="Map. Tap to place your guess." onPointerDown={e => { if (g) return; const r = e.currentTarget.getBoundingClientRect(); setAim(view().inv(e.clientX - r.left, e.clientY - r.top)) }} /></section>
}

/** Whose shirt is this? A question per shirt, with rivals from the same league as wrong answers. */
export function shirtQs(ts: Lite[], n: number, r = roll): { q: Q; kit: Kit }[] {
  const use = shuffle(ts.filter(t => t.kd !== 'person'), r).slice(0, n)
  return use.flatMap(t => { const looks = JSON.stringify(t.kit.slice(1)), near = shuffle(ts.filter(x => x.id !== t.id && x.lg === t.lg && JSON.stringify(x.kit.slice(1)) !== looks), r).sort((a, b) => +(b.g === t.g) - +(a.g === t.g)).slice(0, 6), w = shuffle(near, r).slice(0, 3); if (w.length < 3) return []; const o = shuffle([t, ...w], r); return [{ kit: kitOf(t.kit), q: { id: `${t.id}:shirt`, q: 'Whose shirt is this?', o: o.map(x => x.n), a: o.indexOf(t), why: `${t.n}${t.c ? `, ${t.c}` : ''}${t.f ? `, founded in ${t.f}` : ''}.`, topic: 'History' as const, tid: t.id, print: { name: t.s, number: t.f ? String(t.f).slice(2) : undefined } } }] })
}

/** Games about today, about one text, or about places. Eras do not change them. */
const ALL_YEARS: Era = []      // one list, so nothing is dealt again just because the page redrew
const ERALESS: ModeId[] = ['sheet', 'story', 'map', 'shirt', 'today']
const sportDecades = (d: SportData) => { const s = new Set<number>(); for (const c of d.careers) for (const [, f, t] of c.path) for (let y = Math.floor(f / 10) * 10; y <= (t || 2026); y += 10) s.add(y); if (!s.size) for (const l of d.lists) if (l.kind === 'year') for (const x of l.rows) s.add(Math.floor(+x.k!.slice(0, 4) / 10) * 10); return [...s].filter(y => y > 1800).sort((a, b) => a - b) }
export function Play({ mode, scope, id }: { mode: ModeId; scope: 't' | 's'; id: string }) {
  const ix = useLoad<Index>('index'), t = useLoad<Team>(scope === 't' ? 't/' + id : null), lite = ix && ix !== 'error' ? ix.teams.find(x => x.id === id) : undefined, sp = (scope === 's' ? id : lite?.sp ?? 'football') as Sport, [sd, setSd] = useState<SportData | null>(null), [over, dead] = useState(false)
  useEffect(() => { if (scope === 's') loadSport(id).then(setSd) }, [scope, id])
  const base = scope === 't' ? lite ? kitOf(lite.kit) : null : sportKit(sp), [kit, setKit] = useState<Kit | null>(null), [res, setRes] = useState<Result | null>(null), [round, setRound] = useState(0), live = useRef<LiveApi | null>(null), show = kit ?? base
  useWall(show); const name = scope === 't' ? lite?.n ?? '' : sportName(sp); useTitle(`${MODES[mode].n}, ${name}`)
  useEffect(() => { hush(); setKit(null); setRes(null) }, [mode, id, round])
  const yr = new URLSearchParams(location.hash.split('?')[1]).get('y'), bk = useLoad<Book>(yr && scope === 't' ? 'g/' + id : null), lab = bk && bk !== 'error' ? bk.s.find(s => String(s.y) === yr)?.n ?? yr! : yr ?? '', home = scope === 't' ? `/t/${id}${yr ? '/' + yr : ''}` : `/s/${id}`, others = useMemo(() => !ix || ix === 'error' ? [] : (scope === 't' ? lite ? teamModes(lite) : [] : sd ? sportModes(id, sd, ix) : []).filter(m => m !== mode), [ix, t, sd, mode])
  const book = useLoad<Book>(scope === 't' && lite?.gs ? 'g/' + id : null), whole = t && t !== 'error' && scope === 't' ? t : null, has = useMemo(() => scope === 't' ? lite?.gs && !book ? [] : decadesOf(whole, book && book !== 'error' ? book : null) : sd ? sportDecades(sd) : [], [whole, book, sd, lite, scope]), saved = useEra(), dare = useMemo(() => readDare(location.hash.split('?')[1] ?? ''), [mode, id]), daring = !!dare && !round, chosen = daring ? dare.e ?? ALL_YEARS : saved, fixed = !!yr || !!dare?.day || ERALESS.includes(mode), e = useMemo(() => fixed ? ALL_YEARS : fitEra(chosen, has), [chosen, has, fixed]), te = useMemo(() => whole ? eraTeam(whole, e) : undefined, [whole, e]), sde = useMemo(() => sd ? eraSport(sd, e) : undefined, [sd, e])
  useEffect(() => { hush(); setRes(null); setKit(null) }, [e])
  // The whole deal hangs on one word. A link carries it, so a friend gets the same game.
  const seed = useMemo(() => { const w = daring ? dare!.seed : dare?.day ?? word(); reseed(SOLO.includes(mode) ? null : `${mode}/${id}/${w}/${e.join()}`); return w }, [mode, id, round, daring, e])
  if (ix === 'error' || t === 'error' || over) return <main className="wide"><h2 className="q">That did not load.</h2><p className="lead">Check your connection, then try again.</p><button className="go" onClick={() => location.reload()}>Try again</button></main>
  const ready = ix && (scope === 't' ? t && lite && (!lite.gs || book) : sd); void dead
  const end = (r: Result) => { const key = `${mode}:${scope}:${id}`; if (dare?.day) finish(`day:${id}:${dare.day}`, r.of ? Math.round(r.score / r.of * 100) : r.score); if (mode !== 'names' && mode !== 'story') finish(key, r.of ? Math.round(r.score / r.of * 100) : r.score); setRes(r); setKit(null); scrollTo(0, 0) }
  const p: P = { day: dare?.day, t: t && scope === 't' ? t as Team : undefined, te, e, sp, sd: sde, ix: ix as Index, live, end, paint: setKit }
  const st = new URLSearchParams(location.hash.split('?')[1]).get('s'), side = mode === 'learn' ? !!st : ['stats', 'whose', 'quiz', 'sudden', 'who', 'number', 'order', 'shirt', 'seasons'].includes(mode)
  return <><Trail steps={[...(scope === 't' && lite ? up(lite) : [[name || 'Back', `/s/${id}`] as Step]), ...(yr ? [[lab, home] as Step] : []), ...(mode === 'learn' && st ? [[MODES.learn.n, `/play/learn/${scope}/${id}`] as Step, ['Lesson'] as Step] : [[MODES[mode].n] as Step])]} />
    {ready && dare && !res && (daring || dare.day) && <Dared d={dare} />}
    {ready && !fixed && !daring && !res && !st && <EraBar has={has} on={e} again={mode !== 'names' && mode !== 'learn'} />}
    {!ready || !show ? <main className="wide"><p className="lead">Getting the kit out.</p></main> : res ? <Done res={res} kit={base!} mode={mode} dare={SOLO.includes(mode) || yr ? undefined : { seed, day: dare?.day, e }} from={daring || dare?.day ? dare! : undefined} to={[scope, id]} again={dare?.day ? undefined : () => { setRes(null); setRound(r => r + 1) }} home={home} name={name} next={shuffle(others).slice(0, 3).map(m => [m, `/play/${m}/${scope}/${id}${yr && ['seasons', 'lineup', 'score', 'names', 'relive'].includes(m) ? '?y=' + yr : ''}`])} /> :
      <main key={mode + id + round + e.join()} className={side ? 'play' : 'play full'}>{side && <div className="stage"><Live kit={show} api={live} /></div>}<div className="act"><EraCtx.Provider value={e}><Net id={id} sport={scope === 's'}><Body mode={mode} p={p} /></Net></EraCtx.Provider></div></main>}{ready && show && !res && <Strip kit={show} word={lite ? lite.kd === 'person' ? surname(lite.n) : nick(lite) : sportName(sp)} />}</>
}
/** The front rows, under every game. They hold up your name for a run of right answers. */
function Strip({ kit, word }: { kit: Kit; word: string }) { const s = useShout(); return hasGL() ? <Crowd kit={kit} word={s.word ?? word} up={s.up} view={VIEWS.strip} className="strip" at={[.7, .5]} /> : null }
/** Questions about the team and questions about single seasons, shuffled together. */
const fresh = () => ({ box: 0, due: 0, missed: false })
function Mixed({ p, mode }: { p: P; mode: 'quiz' | 'sudden' | 'seasons' }) {
  const lite = p.ix.teams.find(x => x.id === p.t!.id)!, got = useYears(lite.id, mode === 'sudden' ? 8 : mode === 'seasons' ? 5 : 3), qs = useMemo(() => {
    if (!got) return null; const s = yearQs(lite, got); if (mode === 'seasons') return mixQs(s, 10); const n = mode === 'quiz' ? 5 : 40, a = choose(eraQs(bank(p.t!, p.ix.teams), p.e), mode === 'quiz' ? 10 : 80, even() ? fresh : level), b = mixQs(s, n); return b.length < n ? shuffle([...a.slice(0, 2 * n - b.length), ...b]) : shuffle([...a.slice(0, n), ...b])
  }, [got])
  return !qs ? <p className="lead">Getting the team sheets out.</p> : qs.length < 4 ? <TooFew id={lite.id} /> : <Quiz t={p.t} qs={qs} live={p.live} end={p.end} paint={p.paint} sudden={mode === 'sudden'} />
}
function Body({ mode, p }: { mode: ModeId; p: P }) {
  const lite = p.t && p.ix.teams.find(x => x.id === p.t!.id), deep = !!lite?.gs && (mode === 'quiz' || mode === 'sudden' || mode === 'seasons')
  const made = useMemo(() => {
    if (mode === 'shirt') return shirtQs(p.ix.teams.filter(x => x.sp === p.sp), 10)
    if (deep || mode !== 'quiz' && mode !== 'sudden') return null
    const b = eraQs(p.t ? bank(p.t, p.ix.teams) : listBank(p.sp, p.sd!.lists), p.e); return choose(b, mode === 'quiz' ? 10 : 80, even() ? fresh : level).map(q => ({ q, kit: undefined }))
  }, [])
  if (deep) return <Mixed p={p} mode={mode as 'quiz'} />
  if (made && made.length < 4) return <TooFew id={p.t?.id ?? p.sp} sport={!p.t} />
  if (made) return <Quiz t={p.t} qs={made.map(x => x.q)} kits={made.map(x => x.kit)} live={p.live} end={p.end} paint={p.paint} sudden={mode === 'sudden'} />
  const G = { names: Names, sheet: SheetGame, higher: Higher, order: Order, who: Who, number: Closest, path: Path, mystery: Mystery, grid: GridGame, groups: Groups, map: MapGame, lineup: LineupGame, score: ScoreGame, when: WhenGame, relive: ReliveGame, learn: LearnGame, story: StoryGame, timeline: TimelineGame, pairs: PairsGame, chain: ChainGame, impostor: ImpostorGame, stats: StatsGame, whose: WhoseGame, curve: CurveGame, over: OverGame, zero: ZeroGame, bingo: BingoGame, spin: SpinGame, blind: BlindGame, hot: HotGame, deep: DeepGame, fake: FakeGame, last: LastGame, four: FourGame, perfect: PerfectGame, fifteen: FifteenGame, draw: DrawGame, race: RaceGame, today: TodayGame }[mode as 'names']; return <G {...p} />
}

/** Count up to a number, slowing down at the end. */
export function useCount(to: number, ms = 900) { const [n, set] = useState(calm() ? to : 0); useEffect(() => { if (calm()) return set(to); let raf = 0; const t0 = performance.now(), f = (t: number) => { const k = Math.min(1, Math.max(0, t - t0) / ms); set(Math.round(to * (1 - (1 - k) ** 3))); if (k < 1) raf = requestAnimationFrame(f) }; raf = requestAnimationFrame(f); return () => cancelAnimationFrame(raf) }, [to]); return n }

const focus = (e: HTMLElement | null) => e?.focus({ preventScroll: true })
/** Who sent this, and what there is to beat. */
function Dared({ d }: { d: Dare }) { return <p className="dared">{d.day ? <><b>Today's game.</b> Everyone gets this one.</> : <><b>{d.by ? `${d.by} sent you this.` : 'A friend sent you this.'}</b> Same game, same order.</>}{d.beat != null && <span>Beat {d.beat.toLocaleString('en-GB')}</span>}</p> }
export function Done({ res, kit, mode, again, home, name, share, next, dare, from, to }: { next?: [ModeId, string][]; res: Result; kit: Kit; mode?: ModeId; again?: () => void; home: string; name: string; share?: string; dare?: Dare; from?: Dare; to?: [string, string] }) {
  const s = useSave(), pc = res.of ? res.score / res.of : Math.min(1, res.score / 15), [copied, setCopied] = useState(''), line = pc >= .9 ? 'You know ball.' : pc >= .65 ? 'Good. A few gaps left.' : pc >= .35 ? 'You have seen the highlights.' : 'Plenty left to learn.', live = useRef<LiveApi>(null)
  const sq = squares(res), site = location.href.split('#')[0], host = location.host + location.pathname.replace(/\/$/, ''), big = res.card?.big ?? (res.of ? `${res.score}/${res.of}` : String(res.score)), what = mode ? MODES[mode].n : 'Daily', shown = useCount(res.score), said = res.of ? `${res.score} of ${res.of}` : String(res.score)
  const url = dare && to && mode ? site + '#' + dareTo(mode, to[0], to[1], { ...dare, beat: res.score, by: s.name || undefined }) : site + (to && mode ? `#/play/${mode}/${to[0]}/${to[1]}` : ''), text = share ?? `${name}, ${what.toLowerCase()}: ${big}${sq ? '\n' + sq : ''}${dare ? `\n${dare.day ? 'Same game for everyone today.' : 'Same game for you. Beat it.'}` : ''}`
  const gap = from?.beat != null ? res.score - from.beat : null, them = from?.by ?? 'your friend', head = gap == null ? line : gap > 0 ? `You beat ${them}.` : gap === 0 ? `Dead level with ${them}.` : `${cap(them)} still leads.`
  useEffect(() => { hush(); if (calm()) return; const a = setTimeout(() => { live.current?.kick(pc >= .65 ? 2.6 : 1); party(gap != null && gap > 0 ? 1 : pc) }, 700); return () => clearTimeout(a) }, [])
  const send = async () => { try { if (navigator.share && matchMedia('(hover: none)').matches) await navigator.share({ text: `${text}\n${url}` }); else { await navigator.clipboard.writeText(`${text}\n${url}`); setCopied('link') } } catch { /* they closed the share sheet */ } }
  const picture = async () => { const b = await poster(kit, name, what, res.card ?? { big }, sq, host); if (!b) return; const f = new File([b], 'knowball.png', { type: 'image/png' }); try { if (matchMedia('(hover: none)').matches && navigator.canShare?.({ files: [f] })) return await navigator.share({ files: [f], text: url }) } catch { return } const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `knowball ${name.toLowerCase()} ${what.toLowerCase()}.png`.replace(/[^a-z0-9. ]/g, '').replace(/ +/g, '-'); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); setCopied('picture') }
  return <main className="done">{hasGL() && <Crowd kit={kit} word={/^\d+-\d/.test(res.card?.big ?? '') ? res.card!.big : said} up={Math.max(.12, Math.min(1, pc + .04))} view={VIEWS.score} className="full" at={[.5, .1]} />}<div className="play"><div className="stage"><Live kit={kit} api={live} turned print={{ name: s.name || 'You', number: res.score }} /></div>
    <div className="act"><h1 className="disp verdict">{head}</h1><p className="score"><b>{shown}</b>{res.of ? ` of ${res.of}` : ''} {res.what}</p>{gap != null && <p className="lead versus">{gap > 0 ? `They had ${from!.beat}. Send it back.` : gap === 0 ? 'Not a point in it.' : `They had ${from!.beat}, ${-gap} more than you.`}</p>}
      <div className="send"><button className="go" ref={gap != null || !again ? focus : undefined} onClick={send}>{copied === 'link' ? 'Copied. Now paste it to them' : dare ? 'Challenge a friend' : 'Share'}</button><button className="tape btn" onClick={picture}>{copied === 'picture' ? 'Saved' : 'Save as a picture'}</button>{sq && <span className="emo" aria-hidden>{sq}</span>}</div>
      <p className="row">{again && <button className="tape btn" ref={gap == null ? focus : undefined} onClick={again}>{res.on ?? 'Play again'}</button>}{res.also && <Link to={res.also[0]} className="tape btn">{res.also[1]}</Link>}<Link to={home} className="plain">{again ? `More on ${name}` : 'Keep playing'}</Link></p>
      {!!next?.length && <section className="upnext"><h2 className="lab">Play next</h2><ul>{next.map(([m, to]) => <li key={m}><Link to={to} className="way"><b>{MODES[m].n}</b><span>{MODES[m].d}</span></Link></li>)}</ul></section>}
      {!!res.missed?.length && <section className="missed"><h2>{res.notes ?? 'Learn these'}</h2><dl>{res.missed.map((m, i) => <div key={i}><dt>{m.q}</dt><dd>{m.a}</dd></div>)}</dl></section>}</div></div></main>
}

/** Seven questions, the same for everyone, new each day. */
export function Daily() {
  const ix = useLoad<Index>('index'), d = today(), s = useSave(), [set, setSet] = useState<{ q: Q; kit: Kit }[] | null>(null), [kit, setKit] = useState<Kit | null>(null), [res, setRes] = useState<Result | null>(null), live = useRef<LiveApi | null>(null), had = s.daily[d]
  useTitle('Daily')
  useEffect(() => {
    if (!ix || ix === 'error') return; const r = seeded(hash('knowball ' + d)), sps = shuffle(['football', 'basketball', 'american-football', 'baseball', 'hockey', 'cricket', 'golf', 'olympics', 'cycling', 'rugby', 'combat', 'tennis'] as Sport[], r), use = sps.slice(0, 5)
    Promise.all(use.map(loadSport)).then(ds => { const qs = ds.map((x, i) => ({ q: pick(listBank(use[i], x.lists, r).filter(q => q.q.length < 100), r), kit: sportKit(use[i]) })), sh = shuffle([...new Set(ix.teams.filter(t => t.kd !== 'person').map(t => t.sp))], r).flatMap(sp => shirtQs(ix.teams.filter(t => t.sp === sp), 1, r)).slice(0, 2); setSet([sh[0], ...qs.slice(0, 3), sh[1], ...qs.slice(3)].filter(x => x?.q)) })
  }, [ix, d])
  const show = kit ?? (set ? set[0].kit : sportKit(SPORTS[0].id)); useWall(show); useEffect(hush, [])
  const marks = res?.marks ?? had, day = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }), share = marks ? `Knowball, ${day}: ${marks.filter(Boolean).length} of ${marks.length}\n${marks.map(m => m ? '🟩' : '🟥').join('')}` : ''
  if (marks) return <Done res={res ?? { score: marks.filter(Boolean).length, of: marks.length, what: 'right today. New questions at midnight.' }} kit={show} home="/" name="Daily" share={share} />
  return <><Trail steps={[['Home', '/'], [`Daily, ${day}`]]} />{!set ? <main className="wide"><p className="lead">Setting today's questions.</p></main> : <main className="play"><div className="stage"><Live kit={show} api={live} /></div><div className="act"><Quiz qs={set.map(x => x.q)} kits={set.map(x => x.kit)} live={live} paint={setKit} end={r => { finishDaily(d, r.marks!); setRes({ ...r, what: 'right today. New questions at midnight.' }) }} /></div></main>}{set && <Strip kit={show} word="Knowball" />}</>
}
export function Review() {
  const first = useMemo(() => getSave().missed.slice(0, 12), []), ix = useLoad<Index>('index'), [kit, setKit] = useState<Kit | null>(null), [res, setRes] = useState<Result | null>(null), live = useRef<LiveApi | null>(null), kits = first.map(q => q.sp ? sportKit(q.sp) : ix && ix !== 'error' && q.tid ? kitOf(ix.teams.find(t => t.id === q.tid)?.kit ?? SPORTS[0].kit) : sportKit(SPORTS[0].id)), show = kit ?? kits[0] ?? sportKit(SPORTS[0].id); useWall(show); useTitle('Your mistakes')
  const end = useCallback((r: Result) => setRes(r), [])
  if (!ix) return <main className="wide"><p className="lead">Getting the kit out.</p></main>
  if (res) return <Done res={res} kit={show} home="/you" name="your mistakes" />
  if (!first.length) return <main className="wide"><h2 className="q">No mistakes to fix.</h2><p className="lead">When you get a question wrong it waits here until you get it right.</p><button className="go" onClick={() => go('/')}>Find a team</button></main>
  return <><Trail steps={[['You', '/you'], ['Fix your mistakes']]} /><main className="play"><div className="stage"><Live kit={show} api={live} /></div><div className="act"><Quiz qs={first} kits={kits} live={live} paint={setKit} end={end} /></div></main><Strip kit={show} word="Knowball" /></>
}
export type { ReactNode }
