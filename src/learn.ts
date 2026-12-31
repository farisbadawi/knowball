/** The thinking behind the learning games: blanks in the story, a timeline, passes between teammates, impostors, matching pairs and the course. No screens in here. */
import { fmt, the, type Index, type Lite, type Team } from './data'
import { bank, events, norm, pick, seeded, shuffle, type Q, type Rnd, roll } from './quiz'
import { seasonQs, type Book, type Year } from './seasons'

const uniq = <T,>(a: T[]) => [...new Set(a)], esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/* ---- Finish the story: a chapter of the club's history with its names and years taken out. */
export type Bit = string | { k: number; w: number }
export type Chapter = { id: string; h: string; paras: Bit[][]; rows: { a: string }[] }
const people = (t: Team) => uniq([...(t.bosses ?? []).map(b => b.n), ...(t.captains ?? []).map(b => b.n), ...t.boards.filter(b => !b.what).flatMap(b => b.rows.map(r => r.n)), ...(t.squad ?? []).map(p => p.n), ...(t.retired ?? []).map(p => p.n)]).filter(n => n.length > 5 && n.includes(' '))
const YEAR = /(?<![\d/-])(1[89]\d\d|20[0-2]\d)(?![\d/-]|s\b)/g
export function chapters(t: Team): Chapter[] {
  const names = people(t), out: Chapter[] = [], own = norm(t.name)
  t.story.chapters.forEach((c, ci) => c.p.forEach((_, pi) => {
    if (pi % 2) return; const ps = c.p.slice(pi, pi + 2), text = ps.join('\n'), rows: { a: string }[] = [], find: [RegExp, number][] = []
    const inHead = (w: string) => norm(c.h).includes(norm(w))
    for (const n of names) {
      if (rows.length >= 9 || !text.includes(n) || own.includes(norm(n))) continue
      const last = n.split(' ').at(-1)!; if (inHead(last) || rows.some(r => r.a.split(' ').at(-1) === last)) continue
      // Once a name is out, its surname has to go everywhere else too, or the text would give it away.
      find.push([new RegExp(`(?<![\\p{L}\\d])(?:${esc(n)}|${esc(last)})(?![\\p{L}\\d])`, 'gu'), rows.length]); rows.push({ a: n })
    }
    for (const y of uniq(text.match(YEAR) ?? [])) { if (rows.length >= 13 || c.h.includes(y)) continue; find.push([new RegExp(`(?<![\\d/-])${y}(?![\\d/-]|s\\b)`, 'g'), rows.length]); rows.push({ a: y }) }
    if (rows.length < 4) return
    const paras = ps.map(p => { const at: [number, number, number][] = []; for (const [re, k] of find) for (const m of p.matchAll(re)) if (!at.some(([a, b]) => m.index < b && m.index + m[0].length > a)) at.push([m.index, m.index + m[0].length, k]); at.sort((a, b) => a[0] - b[0]); const bits: Bit[] = []; let i = 0; for (const [a, b, k] of at) { if (a > i) bits.push(p.slice(i, a)); bits.push({ k, w: b - a }); i = b } if (i < p.length) bits.push(p.slice(i)); return bits })
    const used = uniq(paras.flat().flatMap(b => typeof b === 'string' ? [] : [b.k])); if (used.length < 4) return
    const to = new Map(used.map((k, i) => [k, i])); out.push({ id: `${ci}.${pi}`, h: c.h + (pi ? ', continued' : ''), rows: used.map(k => rows[k]), paras: paras.map(p => p.map(b => typeof b === 'string' ? b : { k: to.get(b.k)!, w: b.w })) })
  }))
  return out
}

/* ---- Timeline: things that happened, each in one year. */
export type Moment = { y: number; s: string; full?: string }
export const NOTTHEN = /\b(since|until|till|through|before|after|from|by|to|and|or|than|than in|back to|as|pick in|picks? in|season since|until (?:the|after)|since (?:the|winning the)|contract (?:in|until)|not (?:again )?until) (?:early |late |mid-)?____|\b(since|until|not since|first time since)\b[^,.;]*____/i
const ordinal = (n: number) => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th')
export function moments(t: Team, b: Book | null): Moment[] {
  const out: Moment[] = [], add = (y: number | undefined, s: string, full?: string) => { if (y && y > 1800 && y < 2100) out.push({ y, s, full }) }, one = t.kind === 'person'
  if (!one) add(t.info?.founded, `${t.name} ${t.kind === 'maker' ? 'begin' : 'are founded'}`); if (t.info?.venue?.op && !one) add(t.info.venue.op, `${t.info.venue.name} opens`)
  for (const h of t.honours) { if (!h.y?.length || h.who || /runner|second place|third place/i.test(h.n)) continue; const n = h.n.split(' / ')[0], y = uniq(h.y).sort((a, z) => a - z); add(y[0], y.length > 1 ? `Win the ${n} for the first time` : `Win the ${n}`); if (y.length > 2 && y.at(-1)! - y[0] > 8) add(y.at(-1), `Win the ${n} for the ${ordinal(y.length)} time`) }
  for (const x of t.bosses ?? []) if ((x.w ?? 0) > 40 || (x.t ?? 0) - (x.f ?? 0) > 2) add(x.f, `${x.n} takes charge`)
  const one1 = t.tour?.find(x => x[2]); if (one1) add(one1[0], `Wins a first tour title, the ${one1[1]}`); for (const n of [25, 50, 75, 100]) { const w = t.tour?.filter(x => x[2])[n - 1]; if (w) add(w[0], `Wins title number ${n}, the ${w[1]}`) }
  const main = t.boards.find(x => !x.what && x.rows.some(r => r.f)); for (const r of main?.rows.slice(0, 14) ?? []) add(r.f, `${r.n} ${/^(nt|cr|ru)-/.test(t.id) ? 'plays a first game' : 'arrives'}`)
  // "The first title since 1947" is not about 1947, so those stay out.
  for (const e of events(t)) if (e.s.length < 150 && !NOTTHEN.test(e.blank)) add(e.y, e.blank, e.s)
  if (b && ['football', 'american-football', 'basketball'].includes(b.k)) for (const s of b.s) { if (s.l === 0 && (s.w ?? 0) > 12) add(s.y, `Unbeaten in the ${b.k === 'football' ? 'league' : 'regular season'}, ${s.n}`) }
  const seen = new Set<string>(); return out.filter(m => !seen.has(m.s) && seen.add(m.s))
}
/** Eleven moments spread over the years, no two from the same one. */
export function deal(ms: Moment[], n = 11, r: Rnd = roll): Moment[] {
  const by = new Map<number, Moment[]>(); for (const m of ms) by.set(m.y, [...by.get(m.y) ?? [], m]); const ys = [...by.keys()].sort((a, z) => a - z); if (ys.length < 6) return []
  const step = Math.max(1, ys.length / n), take = uniq(Array.from({ length: Math.min(n, ys.length) }, (_, i) => ys[Math.min(ys.length - 1, Math.floor(i * step + r() * step))])); return shuffle(take.map(y => pick(by.get(y)!, r)), r)
}

/* ---- Pass it on: two players joined by the people they played with. */
export type Mates = { n: string[]; y: Record<string, [string, ...number[]]> }
export class Squads {
  years = new Map<number, string[]>()
  constructor(public m: Mates) { for (const [y, [, ...l]] of Object.entries(m.y)) for (const i of l) this.years.set(i, [...this.years.get(i) ?? [], y]) }
  mates(i: number) { const s = new Set<number>(); for (const y of this.years.get(i) ?? []) for (const j of this.m.y[y].slice(1) as number[]) if (j !== i) s.add(j); return s }
  /** The seasons two players shared, newest first. */
  shared(a: number, b: number) { const s = new Set(this.years.get(a)); return (this.years.get(b) ?? []).filter(y => s.has(y)).sort((p, q) => +q - +p) }
  /** The shortest way from one to the other, both ends included. */
  route(a: number, b: number): number[] | null {
    const from = new Map<number, number>([[a, -1]]); let edge = [a]
    while (edge.length) { const next: number[] = []; for (const i of edge) for (const j of this.mates(i)) if (!from.has(j)) { from.set(j, i); if (j === b) { const o = [j]; for (let k = i; k >= 0; k = from.get(k)!) o.unshift(k); return o } next.push(j) } edge = next }
    return null
  }
  /** Two well known players who never met, with a given number of men between them. */
  pair(between: number, r: Rnd = roll): [number, number, number[]] | null {
    const big = [...this.years].filter(([, y]) => y.length >= 3).sort((a, z) => z[1].length - a[1].length).slice(0, 140).map(([i]) => i)
    let best: [number, number, number[]] | null = null
    for (const a of shuffle(big, r).slice(0, 30)) {
      const far = shuffle(big.filter(b => b !== a && !this.shared(a, b).length), r).slice(0, 8)
      for (const b of far) { const w = this.route(a, b); if (!w) continue; if (w.length - 2 === between) return [a, b, w]; if (!best || Math.abs(w.length - 2 - between) < Math.abs(best[2].length - 2 - between)) best = [a, b, w] }
    }
    return best
  }
}

/* ---- Spot the impostor: five shirts, one of them from another time. */
export type Lineout = { y: string; n: string; who: string[]; bad: number; why: string }
const span = (m: Mates, ys: string[]) => { const s = ys.slice().sort((a, z) => +a - +z), n = (y: string) => m.y[y][0]; return s.length === 1 ? n(s[0]) : `${n(s[0])} to ${n(s.at(-1)!)}` }
export function impostors(q: Squads, n = 8, r: Rnd = roll): Lineout[] {
  const { m, years } = q, out: Lineout[] = [], used = new Set<string>(), size = (y: string) => (m.y[y]?.length ?? 1) - 1, mid = Object.keys(m.y).map(size).sort((a, z) => a - z)[Object.keys(m.y).length >> 1]
  // Some old seasons only have a cup final on file. A name missing from one of those proves nothing, so they are not used, and nor is anybody on the far side of one.
  const thick = (y: string) => size(y) >= mid * .6, ys = Object.keys(m.y).filter(thick), last = (i: number) => m.n[i].split(' ').at(-1)
  const away = (l: string[], y: string) => { const n = l.map(Number), lo = Math.min(...n), hi = Math.max(...n), a = +y < lo ? +y : hi, b = +y < lo ? lo : +y; if (+y >= lo - 1 && +y <= hi + 1 || b - a > 9) return false; for (let k = a; k <= b; k++) if (!thick(String(k))) return false; return true }
  for (let k = 0; k < 160 && out.length < n; k++) {
    const y = pick(ys, r); if (used.has(y)) continue; const here = m.y[y].slice(1) as number[], set = new Set(here), long = (i: number) => years.get(i)!.length
    const real = shuffle(here.filter(i => long(i) > 1).sort((a, z) => long(z) - long(a)).slice(0, 14), r).slice(0, 4)
    const other = pick([...years].filter(([i, l]) => l.length > 2 && !set.has(i) && away(l, y) && !here.some(j => last(j) === last(i))).map(([i]) => i), r)
    if (real.length < 4 || other == null) continue; used.add(y); const who = shuffle([...real, other], r); out.push({ y, n: m.y[y][0], who: who.map(i => m.n[i]), bad: who.indexOf(other), why: `${m.n[other]} is on file here for ${span(m, years.get(other)!)}.` })
  }
  return out
}

/* ---- Match them up: six names on one side, six facts on the other. */
export type Pairs = { id: string; t: string; l: string[]; r: string[] }
export function pairSets(t: Team, b: Book | null, r: Rnd = roll): Pairs[] {
  const out: Pairs[] = [], set = (id: string, title: string, all: [string, string][]) => { const L = new Set<string>(), R = new Set<string>(), l = shuffle(all, r).filter(([a, z]) => a && z && !L.has(a) && !R.has(z) && L.add(a) && R.add(z)).slice(0, 6); if (l.length === 6) out.push({ id, t: title, l: l.map(x => x[0]), r: l.map(x => x[1]) }) }
  set('boss', `Match each ${(t.bossTitle ?? 'managers').toLowerCase().replace(/(?<=[a-z])e?s$/, x => x === 'es' ? 'e' : '')} to the year they took over`, (t.bosses ?? []).slice(-24).filter(x => x.f).map(x => [x.n, String(x.f)]))
  for (const x of t.boards.filter(x => !x.what && x.cols.length)) { const c = x.cols[0]; set('b' + x.id, `Match each player to their ${c.u}`, x.rows.filter(z => z.v[0]).sort((a, z) => z.v[0]! - a.v[0]!).slice(0, 16).map(z => [z.n, `${fmt(z.v[0]!, c.k)} ${c.u}`])); if (x.rows.filter(z => z.f).length > 8) set('f' + x.id, 'Match each player to their first year', x.rows.filter(z => z.f).slice(0, 16).map(z => [z.n, String(z.f)])) }
  set('no', 'Match each player to their number', (t.squad ?? []).filter(p => p.no != null && p.no !== '').map(p => [p.n, `Number ${p.no}`]))
  set('won', 'Match each trophy to how often it was won', t.honours.filter(h => !h.who && h.c).map(h => [h.n.split(' / ').at(-1)!, h.c === 1 ? 'Once' : `${h.c} times`]))
  if (b) { const k = b.s.find(s => s.t?.length)?.t![0][0]; if (k != null) set('top', `Match each season to who had the most ${b.cols[k].u}`, b.s.filter(s => !s.lo).flatMap(s => { const x = s.t?.find(z => z[0] === k); return x ? [[s.n, x[1]] as [string, string]] : [] }).slice(-40)); set('pos', 'Match each season to where they finished', b.s.filter(s => s.pos && s.of).slice(-30).map(s => [s.n, `${ordinal(s.pos!)} of ${s.of}`])) }
  return shuffle(out, r)
}

/* ---- The course: everything on file about a team, cut into stages you can finish. */
export type Stage = { id: string; t: string; d: string; qs: Q[]; era?: [number, number] }
export function stages(t: Team, lite: Lite, ix: Index, b: Book | null): Stage[] {
  const all = bank(t, ix.teams, seeded(11)), T = the(t), get = (...k: string[]) => all.filter(q => k.includes(q.topic)), out: Stage[] = []
  const add = (id: string, title: string, d: string, qs: Q[], era?: Stage['era']) => { if (qs.length >= 3) out.push({ id, t: title, d, qs, era }) }
  add('club', t.kind === 'person' ? 'The person' : t.kind !== 'maker' && t.sport === 'football' && !t.id.startsWith('nt-') ? 'The club' : 'The team', t.kind === 'person' ? 'Where they came from and how it went' : 'Where, when and how it began', get('History', 'Ground')); add('cups', 'The trophies', 'What they won and when', get('Trophies'))
  add('greats', 'The greats', 'The names on the records', get('Players', 'Records').filter(q => !q.id.includes(':book:'))); add('bosses', `The ${(t.bossTitle ?? 'managers').toLowerCase()}`, 'Who was in charge', get('Managers')); add('book', 'Records and awards', 'Who holds what, and who won what', get('Awards').concat(all.filter(q => q.topic === 'Records' && q.id.includes(':book:')))); add('cars', 'The cars', 'What was raced, and who was in the other one', get('Cars')); add('worldcups', 'World Cup squads', 'Who went, who led them', get('World Cups')); add('majors', 'The four majors', 'How far, every year', get('Majors')); add('tour', 'The finals', 'Who was across the net', get('Finals')); add('draft', 'The draft', 'Who they picked, and where they found them', get('Draft')); add('now', 'The squad now', `Who plays for ${T} today`, get('Squad'))
  if (b) for (const d of uniq(b.s.map(s => Math.floor(s.y / 10) * 10)).reverse()) { const ss = b.s.filter(s => Math.floor(s.y / 10) * 10 === d); add('d' + d, `The ${d}s`, `${ss.length === 1 ? 'One season' : `${ss.length} seasons`}, ${ss[0].n}${ss.length > 1 ? ` to ${ss.at(-1)!.n}` : ''}`, ss.flatMap(s => seasonQs(lite, b, s, null, seeded(s.y))), [ss[0].y, ss.at(-1)!.y]) }
  return out
}
export const share = (st: Stage, box: (id: string) => number) => { let a = 0, b = 0; for (const q of st.qs) { const x = box(q.id); if (x > 0) a++; if (x > 1) b++ } return { met: a, sure: b, of: st.qs.length } }

/* ---- Relive a season: the games that mattered, in the order they came. */
export const relive = (y: Year, w: (y: Year, g: Year['g'][number]) => number, n = 12) => { const g = y.g.filter(g => typeof g[5] === 'number' && typeof g[6] === 'number'); if (g.length < 6) return []; const top = new Set([g[0], g.at(-1)!, ...g.slice().sort((a, z) => w(y, z) - w(y, a))]); return [...top].slice(0, n).sort((a, z) => a[0] < z[0] ? -1 : 1) }
