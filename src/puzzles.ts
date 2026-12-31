/** Builders for the puzzle modes. Pure functions, tested without a screen. */
import type { Board, Career, Col, Lite, List, Team } from './data'
import { fmt, the, surname } from './data'
import { norm, pick, rankable, shuffle, type Rnd, scope, roll } from './quiz'

const teamsOf = (c: Career) => new Set(c.path.map(p => p[0]))
export type Cond = { label: string; club?: string; test: (c: Career) => boolean }
export type Grid = { rows: Cond[]; cols: Cond[] }
/** Three by three. Every square has at least two well known answers. */
export function makeGrid(cs: Career[], r: Rnd = roll): Grid | null {
  const by = new Map<string, Career[]>(); for (const c of cs) for (const t of teamsOf(c)) by.set(t, [...by.get(t) ?? [], c])
  const big = [...by].filter(([, l]) => l.length >= 12).sort((a, b) => b[1].length - a[1].length).slice(0, 34).map(([t]) => t)
  const club = (t: string): Cond => ({ label: t, club: t, test: c => c.path.some(p => p[0] === t) })
  const lands = [...cs.reduce((m, c) => c.c ? m.set(c.c, (m.get(c.c) ?? 0) + 1) : m, new Map<string, number>())].filter(([, n]) => n >= 25 && n < cs.length * .4).map(([c]) => c)
  const extra: Cond[] = [...lands.map(l => ({ label: `From ${l}`, test: (c: Career) => c.c === l })), { label: 'Played for five or more teams', test: (c: Career) => teamsOf(c).size >= 5 }, { label: 'Born in the 1980s', test: (c: Career) => !!c.b && c.b >= 1980 && c.b < 1990 }, { label: 'Born in the 1990s or later', test: (c: Career) => !!c.b && c.b >= 1990 }].filter(x => cs.filter(x.test).length >= 30)
  for (let k = 0; k < 900; k++) {
    const six = shuffle(big, r).slice(0, 6), rows = six.slice(0, 3).map(club), cols = six.slice(3).map(club); if (extra.length && k % 3) cols[2] = pick(extra, r)
    if (rows.every(a => cols.every(b => cs.filter(c => a.test(c) && b.test(c)).length >= 2))) return { rows, cols }
  }
  return null
}
export type Group = { club: string; who: string[] }
/** Four squads of four, where nobody fits two of them. */
export function makeGroups(cs: Career[], r: Rnd = roll): Group[] | null {
  const star = cs.slice(0, 420), by = new Map<string, Career[]>(); for (const c of star) for (const t of teamsOf(c)) by.set(t, [...by.get(t) ?? [], c])
  const big = [...by].filter(([, l]) => l.length >= 8).map(([t]) => t)
  for (let k = 0; k < 400; k++) {
    const four = shuffle(big, r).slice(0, 4); if (four.length < 4) return null
    const out = four.map(club => ({ club, who: shuffle(by.get(club)!.filter(c => four.every(o => o === club || !teamsOf(c).has(o))), r).slice(0, 4).map(c => c.n) }))
    const all = out.flatMap(g => g.who); if (out.every(g => g.who.length === 4) && new Set(all.map(n => norm(surname(n)))).size === 16) return out
  }
  return null
}
export type Pair = { n: string; v: number; note?: string }
export type Ladder = { ask: string; of?: string; unit: string; k: string; rows: Pair[] }
/** Everything a team or sport can compare by. */
export function ladders(t?: Team, lists?: List[]): Ladder[] {
  const out: Ladder[] = []
  for (const b of t?.boards ?? []) { if (b.rows.length < 8) continue; for (const [c, i] of rankable(b).slice(0, 3)) { const rows = b.rows.filter(x => x.v[i]).slice(0, 60).map(x => ({ n: x.n, v: x.v[i]!, note: x.f ? `${x.f}${x.t === 0 ? ' to now' : x.t && x.t !== x.f ? ' to ' + x.t : ''}` : x.p })); if (new Set(rows.map(x => x.v)).size >= 7) out.push({ ask: ladderName(t!, b, c), of: ['opp', 'races', 'mates', 'rivals', 'met', 'cups'].includes(b.id) ? undefined : `for ${the(t!)}${scope(b)}`, unit: c.u, k: c.k, rows }) } }
  for (const l of t?.lists ?? []) if (l.kind === 'rank' && l.rows.length >= 8 && new Set(l.rows.map(x => x.v)).size >= 6) out.push({ ask: l.t, of: t!.kind === 'person' ? undefined : `for ${the(t!)}`, unit: l.u ?? '', k: 'x', rows: l.rows.slice(0, 40).map(x => ({ n: x.a, v: x.v! })) })
  for (const l of lists ?? []) if (l.kind === 'rank' && l.rows.length >= 8) out.push({ ask: l.t, unit: l.u ?? '', k: 'x', rows: l.rows.slice(0, 40).map(x => ({ n: x.a, v: x.v!, note: x.x?.[0]?.[1] })) })
  return out
}
const ladderName = (t: Team, b: Board, c: Col) => b.id === 'opp' ? `Matches against ${t.name}` : b.id === 'races' ? `${t.name}: wins by grand prix` : b.id === 'mates' ? `Races as ${t.name}'s team-mate` : b.id === 'met' ? c.k === 'w' ? `Finals lost to ${t.name}` : `Finals against ${t.name}` : b.id === 'cups' ? `${t.name}: ${c.n.toLowerCase()} by tournament` : b.id === 'rivals' ? `Major finals against ${t.name}` : `${c.n} for ${the(t)}${scope(b)}`
const verb = (u: string) => / a game$/.test(u) ? 'average' : /goals|tries|points|runs|touchdowns/.test(u) ? 'score' : /wickets/.test(u) ? 'take' : /caps|wins/.test(u) ? 'win' : /assists|appearances|saves/.test(u) ? 'make' : /games|matches|races/.test(u) ? 'play' : 'have'
export const showV = (l: Ladder, v: number) => fmt(v, l.k)
/** Items for the ordering game, each with a clear gap to the next. */
export function makeOrder(ls: Ladder[], r: Rnd = roll, n = 5): { l: Ladder; rows: Pair[] } | null {
  for (let k = 0; k < 60; k++) {
    const l = pick(ls, r); if (!l) return null
    const rows: Pair[] = []; for (const x of shuffle(l.rows.slice(0, 30), r)) if (rows.length < n && rows.every(y => Math.abs(y.v - x.v) > Math.max(x.v, y.v) * .05 && y.n !== x.n)) rows.push(x)
    if (rows.length === n) return { l, rows }
  }
  return null
}
export type Clue = { n: string; clues: string[] }
/** Clues from hardest to easiest about one person in a team file. */
export function clues(t: Team, r: Rnd = roll): Clue[] {
  const out: Clue[] = [], T = the(t)
  for (const b of t.boards) {
    if (b.what || b.rows.length < 8) continue
    b.rows.slice(0, 26).forEach((x, i) => {
      const c: string[] = [], sq = t.squad?.find(p => p.n === x.n)
      if (x.f) c.push(x.d ? `My first match for ${T} was in ${x.f}.` : x.t === 0 ? `I joined ${T} in ${x.f} and I am still here.` : x.t && x.t !== x.f ? `I was with ${T} from ${x.f} to ${x.t}.` : `I was with ${T} in ${x.f}.`)
      if (x.c && t.league !== 'football-nations') c.push(`I am from ${x.c}.`)
      if (x.p ?? sq?.p) c.push(`I play as a ${(x.p ?? sq!.p!).toLowerCase()}.`.replace('play as', x.t ? 'played as' : 'play as').replace(/ a ([aeiou])/, ' an $1'))
      const known = b.cols.map((k, j) => [k, x.v[j]] as const).filter(([, v]) => v != null && v !== 0)
      for (const [k, v] of known.slice().reverse().slice(0, 3)) c.push(k.k === 'avg' ? `I batted ${fmt(v!, 'avg')}.` : k.k === 'era' ? `My earned run average was ${fmt(v!, 'era')}.` : `I have ${fmt(v!, k.k)} ${v === 1 ? k.u.replace(/s$/, '') : k.u} here.`.replace('have', / a game$/.test(k.u) ? 'averaged' : 'have'))
      c.push(i === 0 ? `Nobody is above me on this list: ${b.n.toLowerCase()}, ${b.cols[0].n.toLowerCase()}.` : `I am number ${i + 1} on the list for ${b.cols[0].n.toLowerCase()}.`)
      if (sq?.no != null && sq.no !== '') c.push(`I wear number ${sq.no}.`); const rt = t.retired?.find(p => p.n === x.n); if (rt) c.push(`${T.replace(/^the/, 'The')} retired my number, ${rt.no}.`)
      c.push(`My initials are ${x.n.split(' ').map(w => w[0]).join('. ')}.`)
      if (c.length >= 5) out.push({ n: x.n, clues: c.slice(0, 7) })
    })
  }
  return shuffle(out, r)
}
/** Numbers to estimate, with the range to slide across. */
export type Est = { q: string; v: number; min: number; max: number; k: string; unit: string; why: string }
export function estimates(ls: Ladder[], t: Team | undefined, r: Rnd = roll): Est[] {
  const out: Est[] = []
  for (const l of shuffle(ls, r).slice(0, 8)) for (const x of shuffle(l.rows.slice(0, 16), r).slice(0, 2)) { if (l.k === 'avg' || x.v < 6) continue; const top = Math.max(...l.rows.map(z => z.v)), step = top > 5000 ? 100 : top > 800 ? 10 : 1; out.push({ q: l.of ? `How many ${l.unit} did ${x.n} ${verb(l.unit)} ${l.of}?` : `${l.ask}. What is the number for ${x.n}?`, v: x.v, min: 0, max: Math.ceil(top * 1.35 / step) * step, k: l.k, unit: l.unit, why: `${x.n}: ${showV(l, x.v)} ${l.unit}.` }) }
  const v = t?.info?.venue; if (v?.cap) out.push({ q: `How many people fit in ${v.name}?`, v: v.cap, min: 0, max: 120000, k: 'x', unit: 'seats', why: `${v.name} holds ${v.cap.toLocaleString('en-US')}.` })
  if (t?.info?.founded) out.push({ q: `When was ${the(t)} founded?`, v: t.info.founded, min: 1850, max: 2026, k: 'year', unit: '', why: `Founded in ${t.info.founded}.` })
  return shuffle(out, r)
}
export const estScore = (e: Est, g: number) => Math.max(0, Math.round(100 * (1 - Math.abs(g - e.v) / ((e.max - e.min) * .3))))
export const kitByName = (all: Lite[], n: string) => all.find(t => t.n === n)
