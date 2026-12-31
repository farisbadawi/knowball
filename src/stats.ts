/** Games built on every player's numbers, season by season, and the eras you can narrow them to. */
import { fmt, surname, type Col, type SportData, type Team } from './data'
import type { Mates } from './learn'
import { norm, pick, shuffle, uniq, type NameList, type Q, type Rnd, roll } from './quiz'
import type { Book, Kind } from './seasons'

// ------------------------------------------------------------------ eras
/** The decades in play, such as [1990, 2000]. Empty means everything. */
export type Era = number[]
export const decade = (y: number) => Math.floor(y / 10) * 10
export const inEra = (e: Era, from: number, to = from) => !e.length || e.some(d => from <= d + 9 && to >= d)
export const eraName = (e: Era) => { const s = [...e].sort((a, b) => a - b); if (!s.length) return 'all eras'; const run = s.every((d, i) => !i || d === s[i - 1] + 10); return s.length === 1 ? `the ${s[0]}s` : run && s.length > 2 ? `the ${s[0]}s to the ${s.at(-1)}s` : `the ${s.slice(0, -1).map(d => d + 's').join(', ')} and ${s.at(-1)}s` }
/** What you picked, cut down to the decades this team has. A team with none of them keeps its whole history. */
export const fitEra = (e: Era, has: number[]) => { const l = e.filter(d => has.includes(d)); return l.length === has.length ? [] : l }
export const eraBook = (b: Book, e: Era): Book => e.length ? { ...b, s: b.s.filter(s => inEra(e, s.y)) } : b
export const eraMates = (m: Mates, e: Era): Mates => e.length ? { ...m, y: Object.fromEntries(Object.entries(m.y).filter(([y]) => inEra(e, +y))) } : m
export const eraStats = (s: Stats, e: Era): Stats => { if (!e.length) return s; const cut = <T>(o: Record<string, T>) => Object.fromEntries(Object.entries(o).filter(([y]) => inEra(e, +y))); return { ...s, y: cut(s.y), sets: s.sets.map(x => ({ ...x, y: cut(x.y) })).filter(x => Object.keys(x.y).length) } }
/** The team with only the people and trophies of an era. Totals stay whole, so nothing here is used to ask "how many in all". */
export const eraTeam = (t: Team, e: Era): Team => !e.length ? t : { ...t,
  boards: t.boards.map(b => b.what ? b : { ...b, rows: b.rows.filter(x => x.f && inEra(e, x.f, x.t || (x.t === 0 ? 2026 : x.f))) }).filter(b => b.rows.length > 4),
  honours: t.honours.map(h => { const i = (h.y ?? []).map((y, k) => inEra(e, y) ? k : -1).filter(k => k >= 0); return { ...h, c: i.length, y: i.map(k => h.y![k]), who: h.who && i.map(k => h.who![k]) } }).filter(h => h.c),
  bosses: t.bosses?.filter(b => b.f && inEra(e, b.f, b.t === 0 ? 2026 : b.t ?? b.f)), captains: t.captains?.filter(b => b.f && inEra(e, b.f, b.t === 0 ? 2026 : b.t ?? b.f)), draft: t.draft?.filter(d => inEra(e, d.y)), cups: t.cups?.filter(x => inEra(e, x.y)), tour: t.tour?.filter(x => inEra(e, x[0])), slams: t.slams && Object.fromEntries(Object.entries(t.slams).map(([k, l]) => [k, l.filter(x => inEra(e, x[0]))])), lists: t.lists?.map(l => ({ ...l, rows: l.rows.filter(x => { const y = parseInt(l.kind === 'year' ? x.k! : x.x?.find(z => z[0] === 'Year')?.[1] ?? ''); return y ? inEra(e, y) : false }) })).filter(l => l.rows.length >= 4), finals: t.finals?.filter(f => inEra(e, f.y)), squad: inEra(e, 2025, 2026) ? t.squad : [] }
/** The years a question is about, from its own words and its explanation. */
export const spans = (q: Q): [number, number][] => {
  const s = `${q.q} ${q.o[q.a]}. ${q.why}`, out: [number, number][] = [], used = s.replace(/\b(1[89]\d\d|20[0-2]\d) (?:to|and) (1[89]\d\d|20[0-2]\d|now)\b/g, (_, a, b) => { out.push([+a, b === 'now' ? 2026 : +b]); return ' ' })
  for (const m of used.matchAll(/(?<![\d,.-])(1[89]\d\d|20[0-2]\d)(?:[-/](\d\d))?(?![\d,])/g)) out.push([+m[1], +m[1]])
  return out
}
export const eraQs = <T extends Q>(qs: T[], e: Era): T[] => !e.length ? qs : qs.filter(q => q.topic === 'Squad' ? inEra(e, 2025, 2026) : !/:(count|n:[^:]*|most)$/.test(q.id) && spans(q).some(([a, b]) => b - a < 40 && inEra(e, a, b)))
export const eraLists = (l: NameList[], e: Era): NameList[] => e.length ? l.map(x => ({ ...x, t: `${x.t.replace(/: (top \d+|every winning year)$/, '')}, ${eraName(e)}` })) : l
export const eraSport = (d: SportData, e: Era): SportData => !e.length ? d : { ...d, careers: d.careers.filter(c => { let n = 0, on = 0; for (const [, f, t] of c.path) for (let y = f; y <= (t || 2026); y++) { n++; if (inEra(e, y)) on++ } return on >= Math.min(4, n / 2) && on > 0 }), lists: d.lists.filter(l => l.kind === 'year').map(l => ({ ...l, rows: l.rows.filter(x => inEra(e, +x.k!.slice(0, 4))) })).filter(l => l.rows.length > 3) }

// ------------------------------------------------------------------ numbers
export type StatSet = { n: string; cols: Col[]; y: Record<string, (number | null)[][]> }
export type Stats = { k: Kind; n: string[]; p: string[]; y: Record<string, string>; sets: StatSet[] }
export type Line = { i: number; who: string; pos: string; y: number; season: string; set: StatSet; v: (number | null)[] }
/** The numbers worth asking about, best first. The first one that a player has is what they are known for. */
const HEAD: Record<string, string[]> = { tennis: ['ti', 'fi', 'tm', 'tc', 'th', 'tg'], football: ['g', 'a', 'ap'], nation: ['g'], basketball: ['ppg', 'rpg', 'apg', 'tpm', 'blk', 'stl'], 'american-football': ['py', 'ry', 'cy', 'sk', 'int', 'ptd', 'rtd', 'ctd', 'rec'], hockey: ['pts', 'g', 'a', 'w', 'so', 'sv'], baseball: ['hr', 'avg', 'rbi', 'h', 'r', 'sb', 'w', 'so', 'sv'], cricket: ['r', 'w', 'hun', 'fif'], racing: ['w', 'pod', 'pts', 'pol', 'fl', 'r'], rugby: ['t', 'pts'] }
const FLOOR: Record<string, number> = { ppg: 8, rpg: 5, apg: 3, tpm: 30, blk: 40, stl: 60, py: 800, ry: 250, cy: 250, sk: 4, int: 2, ptd: 5, rtd: 3, ctd: 3, rec: 25, pts: 15, hr: 8, avg: .26, rbi: 40, h: 90, r: 50, sb: 10, so: 50, sv: 4, g: 3, a: 3, ap: 15, hun: 1, fif: 2, w: 3, pod: 1, pol: 1, fl: 1, t: 1 }
const floor = (k: Kind, c: string) => k === 'cricket' && c === 'r' ? 150 : k === 'tennis' ? 1 : k === 'racing' ? c === 'pts' ? 10 : 1 : k === 'nation' && c === 'g' ? 1 : k === 'nation' ? 3 : FLOOR[c] ?? 1
const place = (k: string) => k.endsWith('pg') ? 1 : k === 'avg' ? 3 : 0
export const unit = (c: Col, v: number) => v === 1 ? c.u.replace(/s( |$)/, '$1') : c.u
export const say = (c: Col, v: number) => `${fmt(v, place(c.k) ? c.k : v >= 1000 ? 'x' : undefined)} ${unit(c, v)}`
export const num = (c: Col, v: number) => fmt(v, place(c.k) ? c.k : v >= 1000 ? 'x' : undefined)
/** Which competition a set of numbers comes from, in words that follow a season. */
export const where = (s: Stats, set: StatSet) => set.n === 'League' ? ' in the league' : set.n === 'Europe' ? ` in ${s.k === 'football' ? 'continental football' : 'Europe'}` : set.n === 'Playoffs' ? ' in the playoffs' : /match|internationals/.test(set.n) && s.k === 'cricket' ? ` in ${set.n.replace(/^[OT](?!wenty)/, c => c.toLowerCase())}` : ''
const heads = (s: Stats, set: StatSet) => (HEAD[s.k] ?? []).map(k => set.cols.findIndex(c => c.k === k)).filter(i => i >= 0)
/** The best few of every season in each number that matters. */
export function stars(s: Stats, per = 3, sets = s.sets): Line[] {
  const out = new Map<string, Line>()
  for (const set of sets) for (const [y, rows] of Object.entries(set.y)) for (const h of heads(s, set)) {
    const l = rows.filter(r => (r[h + 1] ?? 0) >= floor(s.k, set.cols[h].k)).sort((a, b) => b[h + 1]! - a[h + 1]!).slice(0, per)
    for (const r of l) out.set(`${set.n}:${y}:${r[0]}`, { i: r[0]!, who: s.n[r[0]!], pos: s.p[r[0]!], y: +y, season: s.y[y] ?? y, set, v: r.slice(1) })
  }
  return [...out.values()]
}
/** A player's own columns, the telling ones first, then games played. */
export function shown(s: Stats, l: Line, n = 4): number[] {
  const h = heads(s, l.set).filter(i => (l.v[i] ?? 0) >= floor(s.k, l.set.cols[i].k) * .5), gp = l.set.cols.findIndex(c => ['gp', 'ap', 'm', 'r'].includes(c.k) && !h.some(i => l.set.cols[i] === c))
  return uniq([...h.slice(0, gp >= 0 ? n - 1 : n), ...(gp >= 0 && l.v[gp] ? [gp] : [])]).slice(0, n)
}
/** The same without games played, unless that is all there is. */
const telling = (s: Stats, l: Line, n: number) => { const h = heads(s, l.set), a = shown(s, l, n), b = a.filter(i => h.includes(i)); return b.length ? b : a }
/** Totals for each player over the seasons in play. Averages are left out, because they cannot be added up. */
export type Sum = { who: string; pos: string; from: number; to: number; ys: number[]; v: number[]; best: (number | null)[]; fame: number }
export function totals(s: Stats, set = s.sets[0]): Sum[] {
  const at = new Map<number, Sum>(), max = set.cols.map(() => 1)
  for (const [y, rows] of Object.entries(set.y)) for (const r of rows) {
    const x = at.get(r[0]!) ?? { who: s.n[r[0]!], pos: s.p[r[0]!], from: +y, to: +y, ys: [], v: set.cols.map(() => 0), best: set.cols.map(() => null), fame: 0 }; at.set(r[0]!, x); x.from = Math.min(x.from, +y); x.to = Math.max(x.to, +y); x.ys.push(+y)
    set.cols.forEach((c, i) => { const v = r[i + 1]; if (v == null) return; if (!place(c.k)) x.v[i] += v; x.best[i] = Math.max(x.best[i] ?? 0, v) })
  }
  const l = [...at.values()], hs = heads(s, set); set.cols.forEach((_, i) => { max[i] = Math.max(1e-9, ...l.map(x => place(set.cols[i].k) ? x.best[i] ?? 0 : x.v[i])) })
  for (const x of l) x.fame = Math.max(...hs.map(i => (place(set.cols[i].k) ? (x.best[i] ?? 0) : x.v[i]) / max[i]), 0) + x.ys.length / 40
  return l.sort((a, b) => b.fame - a.fame)
}
/** Hitters and pitchers, or skaters and goalkeepers, in one list. */
export const people = (s: Stats) => { const by = new Map<string, Sum>(); for (const set of s.sets.filter(x => x.n !== 'Playoffs' && x.n !== 'Europe')) for (const p of totals(s, set)) { const o = by.get(p.who); if (!o) by.set(p.who, p); else by.set(p.who, { ...(o.fame >= p.fame ? o : p), ys: uniq([...o.ys, ...p.ys]).sort(), from: Math.min(o.from, p.from), to: Math.max(o.to, p.to) }) } return [...by.values()].sort((a, b) => b.fame - a.fame) }
const step = (k: string, max: number) => place(k) === 1 ? .1 : place(k) === 3 ? .001 : max > 3000 ? 10 : max > 800 ? 5 : 1
const roof = (v: number) => { const p = 10 ** Math.floor(Math.log10(Math.max(v, 1))); return Math.ceil(v * 1.12 / p * 4) / 4 * p }
export const round = (v: number, st: number) => { const n = Math.round(v / st) * st; return +n.toFixed(st < .01 ? 3 : st < 1 ? 1 : 0) }

/** Guess the stats: a player, a season and up to three numbers to set by hand. */
export type Tape = { c: Col; v: number; max: number; min: number; step: number }
export type Card = { l: Line; tapes: Tape[] }
export function statCards(s: Stats, n = 5, r: Rnd = roll): Card[] {
  const out: Card[] = [], used = new Set<string>(), solo = s.n.length < 4
  for (const l of shuffle(stars(s, 2), r)) {
    if (out.length >= n) break; const key = solo ? String(l.y) : l.who; if (used.has(key)) continue
    const cs = shown(s, l, 3).filter(i => l.v[i] != null); if (cs.length < Math.min(2, l.set.cols.length)) continue; used.add(key)
    out.push({ l, tapes: cs.map(i => { const c = l.set.cols[i], top = Math.max(...Object.values(l.set.y).flat().map(x => x[i + 1] ?? 0)), max = c.k === 'avg' ? .42 : Math.max(roof(top), 4), min = c.k === 'avg' ? .18 : 0; return { c, v: l.v[i]!, max, min, step: step(c.k, max) } }) })
  }
  return out
}
/** 100 for exact, falling to nothing a third of the way along the tape. Small counts are kinder. */
export const tapeScore = (t: Tape, g: number) => { const d = Math.abs(g - t.v); return d < t.step / 2 ? 100 : Math.max(0, Math.round(100 - 100 * d / Math.max((t.max - t.min) * .3, t.step * 4))) }

/** Whose season? Clues from the numbers alone, then the easier ones. */
export type Whose = { l: Line; clues: [string, string][] }
export function whose(s: Stats, n = 5, r: Rnd = roll): Whose[] {
  const out: Whose[] = [], used = new Set<string>()
  for (const l of shuffle(stars(s, 2), r)) {
    if (out.length >= n) break; if (used.has(l.who)) continue; const cs = shown(s, l, 4); if (cs.length < 2) continue
    if (Object.values(l.set.y).flat().some(x => x[0] !== l.i && cs.every(i => x[i + 1] === l.v[i]))) continue
    used.add(l.who); const all = totals(s, l.set).find(x => x.who === l.who)!, w = l.who.split(' ')
    out.push({ l, clues: [...cs.map(i => [l.set.cols[i].n, num(l.set.cols[i], l.v[i]!)] as [string, string]), ...(/Playoffs|Europe|internationals/.test(l.set.n) ? [['From', l.set.n] as [string, string]] : []), ['Season', l.season], ...(l.pos ? [['Position', l.pos] as [string, string]] : []), ['Seasons on file', all.ys.length === 1 ? 'Only this one' : `${all.ys.length}, from ${s.y[all.from] ?? all.from}`], ['Initials', w.map(x => x[0]).join(' ')]] })
  }
  return out
}

/** A career as bars, one season at a time, with four names to choose from. */
export type Curve = { who: string; c: Col; bars: { y: string; v: number }[]; max: number; o: string[]; a: number; pos: string }
export function curves(s: Stats, n = 6, r: Rnd = roll): Curve[] {
  const out: Curve[] = []
  for (const set of s.sets.filter(x => x.n !== 'Playoffs' && x.n !== 'Europe')) for (const i of heads(s, set).slice(0, 2)) {
    const all = totals(s, set).filter(x => x.ys.length >= 4 && x.ys.filter(y => (set.y[y].find(z => s.n[z[0]!] === x.who)?.[i + 1] ?? 0) >= floor(s.k, set.cols[i].k)).length >= 3).slice(0, 60), ys = Object.keys(set.y).map(Number)
    for (const x of all) {
      const o = shuffle(all.filter(z => z !== x && Math.abs(z.from - x.from) <= 14), r).slice(0, 3); if (o.length < 3) continue
      // a season away counts as nothing for a total. An average nobody recorded is left out, never drawn as zero
      const bars = ys.filter(y => y >= x.from && y <= x.to).map(y => { const z = set.y[y].find(z => s.n[z[0]!] === x.who); return { y: s.y[y] ?? String(y), v: z ? z[i + 1] : place(set.cols[i].k) ? null : 0 } }).filter((b): b is { y: string; v: number } => b.v != null); if (bars.length > 24 || bars.length < 4) continue
      const op = shuffle([x, ...o], r).map(z => z.who); out.push({ who: x.who, c: set.cols[i], bars, max: Math.max(...bars.map(b => b.v)), o: op, a: op.indexOf(x.who), pos: x.pos })
    }
  }
  const seen = new Set<string>(); return shuffle(out, r).filter(x => !seen.has(x.who) && seen.add(x.who)).slice(0, n)
}

/** Over or under: a real season and a line set a little to one side of it. */
export type Over = { l: Line; c: Col; v: number; line: number }
export function overs(s: Stats, n = 60, r: Rnd = roll): Over[] {
  const out: Over[] = []
  for (const l of shuffle(stars(s, 3), r)) {
    if (out.length >= n) break; const i = pick(telling(s, l, 3), r), c = l.set.cols[i], v = l.v[i]; if (v == null) continue
    const p = place(c.k), off = v * (.07 + r() * .26) * (r() < .5 ? -1 : 1), line = p === 1 ? Math.round(v + (Math.abs(off) < 1 ? Math.sign(off) * 1.2 : off)) + .5 : p === 3 ? round(v + off * .5, .005) : v > 1500 ? Math.round((v + off) / 50) * 50 + .5 : v > 200 ? Math.round((v + off) / 10) * 10 + .5 : Math.round(v + (Math.abs(off) < 1 ? Math.sign(off) : off)) + .5
    if (line <= 0 || line === v || v >= 1 && Math.abs(line - v) > v * .7) continue; out.push({ l, c, v, line })
  }
  return out
}

/** Down to zero: name players until their totals bring the board to nothing. */
export type Zero = { c: Col; set: StatSet; from: number; near: number; rows: { a: string; v: number }[] }
export function zeros(s: Stats): Zero[] {
  const NICE = [31, 51, 101, 151, 201, 301, 401, 501, 701, 1001, 1501, 2001, 3001, 4001, 5001, 7001, 10001, 15001, 20001, 30001, 40001, 50001, 75001]
  return s.sets.filter(x => x.n !== 'Playoffs').flatMap(set => { const t = totals(s, set); return set.cols.flatMap((c, i) => { if (place(c.k) || ['yc', 'fl', 'l'].includes(c.k)) return []; const rows = t.filter(x => x.v[i] > 0).map(x => ({ a: x.who, v: x.v[i] })).sort((a, b) => b.v - a.v); if (rows.length < 14) return []
    const want = rows.slice(2, 10).reduce((n, x) => n + x.v, 0) / 8 * 5, from = NICE.filter(n => n <= want).at(-1); return from ? [{ c, set, from, near: Math.max(1, Math.round(from * .02)), rows }] : [] }) })
}

// ------------------------------------------------------------------ conditions, for bingo and deep cuts
export type Rule = { id: string; t: string; ok: (p: Sum) => boolean; who: Sum[] }
/** Things that are true of some players and not of others, all of them checkable from the file. */
export function rules(s: Stats, pool: Sum[]): Rule[] {
  const out: Rule[] = [], ys = Object.keys(s.y).map(Number), add = (id: string, t: string, ok: Rule['ok']) => { const who = pool.filter(ok); if (who.length >= 2 && who.length <= pool.length * .62) out.push({ id, t, ok, who }) }
  const verb = s.k === 'nation' ? 'Scored' : s.k === 'racing' ? 'Raced' : s.k === 'tennis' ? 'Reached finals' : 'Played', gaps = ys.length ? Array.from({ length: Math.max(...ys) - Math.min(...ys) + 1 }, (_, i) => Math.min(...ys) + i).filter(y => !(y in s.y)) : [], thin = s.k === 'nation'
  const ds = uniq(ys.map(decade)); if (ds.length > 1) for (const d of ds) add('d' + d, `${verb} in the ${d}s`, p => p.ys.some(y => decade(y) === d))
  for (const y of ys) add('y' + y, `${verb} in ${s.y[y]}`, p => p.ys.includes(y))
  for (const x of uniq(pool.map(p => p.pos).filter(Boolean))) add('p' + norm(x), x, p => p.pos === x)
  for (const S of s.sets) for (const i of heads(s, S)) {
    const c = S.cols[i], T = new Map(totals(s, S).map(x => [x.who, x])), at = (q: number) => { const l = [...T.values()].map(x => x.best[i] ?? 0).filter(v => v > 0).sort((a, b) => b - a); return l[Math.floor(l.length * q)] ?? 0 }
    const nice = (v: number) => place(c.k) === 3 ? round(v, .01) : place(c.k) === 1 ? Math.round(v) : v >= 2000 ? Math.round(v / 500) * 500 : v >= 200 ? Math.round(v / 50) * 50 : v >= 25 ? Math.round(v / 5) * 5 : Math.round(v), tail = where(s, S)
    for (const q of [.06, .16]) { const v = nice(at(q)); if (v >= floor(s.k, c.k)) add(`${S.n}${c.k}${v}`, `${num(c, v).replace(/\.0$/, '')} or more ${c.u} in a season${tail}`, p => (T.get(p.who)?.best[i] ?? 0) >= v) }
    if (!place(c.k) && ['g', 'pts', 'gp', 'ap', 'hr', 'w', 'r', 'so', 'sk', 'ptd', 'rtd', 'ctd'].includes(c.k)) { const l = [...T.values()].map(x => x.v[i]).filter(v => v > 0).sort((a, b) => b - a), v = nice(l[Math.floor(l.length * .1)] ?? 0); if (v >= floor(s.k, c.k) * 2) add(`t${S.n}${c.k}${v}`, `${num(c, v)} or more ${c.u} in all${tail}`, p => (T.get(p.who)?.v[i] ?? 0) >= v) }
  }
  if (!thin) { add('one', 'Only one season on file', p => p.ys.length === 1); add('five', 'Five seasons or more', p => p.ys.length >= 5); add('ten', 'Ten seasons or more', p => p.ys.length >= 10) }
  // Where a season is missing from the file and both were around it, they get the benefit of the doubt.
  if (!thin) for (const star of pool.slice(0, 14)) add('m' + norm(star.who), `Shared a season with ${star.who}`, p => p !== star && (p.ys.some(y => star.ys.includes(y)) || gaps.some(y => y > p.from && y < p.to && y > star.from && y < star.to)))
  for (const L of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') add('l' + L, `Surname begins with ${L}`, p => norm(surname(p.who)).startsWith(L.toLowerCase()))
  return out
}
/** A bingo card that can always be filled: every square gets its own player, then a few extras join the queue. */
export function bingo(s: Stats, r: Rnd = roll, size = 16): { card: Rule[]; call: Sum[] } | null {
  const pool = people(s).slice(0, 90); if (pool.length < 30) return null
  const all = rules(s, pool), kind = (x: Rule) => x.id[0], card: Rule[] = [], cap: Record<string, number> = { y: 3, l: 2, d: 3, m: 3, p: 3 }, n: Record<string, number> = {}
  for (const x of shuffle(all, r)) { if (card.length >= size) break; const k = kind(x); if ((n[k] ?? 0) >= (cap[k] ?? 3) || x.who.length < 4 || x.who.length > pool.length * .45) continue; n[k] = (n[k] ?? 0) + 1; card.push(x) }
  for (const x of shuffle(all, r)) if (card.length < size && !card.includes(x)) card.push(x); if (card.length < size) return null
  const mine = new Map<Sum, number>(), give = (k: number, seen: Set<Sum>): boolean => { for (const p of shuffle(card[k].who, r)) { if (seen.has(p)) continue; seen.add(p); const o = mine.get(p); if (o == null || give(o, seen)) { mine.set(p, k); return true } } return false }
  for (let k = 0; k < size; k++) if (!give(k, new Set())) return null
  const extra = shuffle(pool.filter(p => !mine.has(p)), r).slice(0, 8); return { card, call: shuffle([...mine.keys(), ...extra], r) }
}
/** Deep cuts: the rarer the name, the higher the score. */
export type Cut = { rule: Rule; rows: { a: string; p: Sum; v: number }[] }
export function cuts(s: Stats, n = 5, r: Rnd = roll): Cut[] {
  const pool = people(s), big = rules(s, pool).filter(x => x.id[0] !== 'l' && x.id !== 'one' && x.who.length >= 6), out: Cut[] = [], used = new Set<string>()
  for (const x of shuffle(big, r)) { if (out.length >= n) break; if (used.has(x.id[0]) && r() < .75) continue; used.add(x.id[0]); const l = x.who.slice().sort((a, b) => b.fame - a.fame); out.push({ rule: x, rows: l.map((p, i) => ({ a: p.who, p, v: Math.round(5 + 95 * i / (l.length - 1)) })) }) }
  return out
}

/** Spin the years: five jobs, five random seasons, one player from each. */
export type Slot = { c: Col; set: StatSet; i: number; best: number; by: string }
export type Spin = { slots: Slot[]; years: number[] }
const SLOTS: Record<string, [string, string][]> = { basketball: [['Regular season', 'ppg'], ['Regular season', 'rpg'], ['Regular season', 'apg'], ['Regular season', 'tpm'], ['Regular season', 'blk'], ['Regular season', 'stl']], football: [['League', 'g'], ['League', 'a'], ['League', 'ap'], ['Europe', 'g'], ['League', 'yc']], nation: [['Internationals', 'g'], ['Internationals', 'ap'], ['Internationals', 'a']], 'american-football': [['Regular season', 'py'], ['Regular season', 'ry'], ['Regular season', 'cy'], ['Regular season', 'sk'], ['Regular season', 'int'], ['Regular season', 'rec']], hockey: [['Skaters', 'g'], ['Skaters', 'a'], ['Goalkeepers', 'w'], ['Goalkeepers', 'so'], ['Skaters', 'pts']], baseball: [['Hitters', 'hr'], ['Hitters', 'avg'], ['Hitters', 'sb'], ['Pitchers', 'w'], ['Pitchers', 'so'], ['Pitchers', 'sv']], cricket: [['Test matches', 'r'], ['Test matches', 'w'], ['One-day internationals', 'r'], ['One-day internationals', 'w'], ['Twenty20 internationals', 'r']] }
export function spin(s: Stats, r: Rnd = roll): Spin | null {
  const slots = (SLOTS[s.k] ?? []).flatMap(([sn, k]) => { const set = s.sets.find(x => x.n === sn), i = set?.cols.findIndex(c => c.k === k) ?? -1; if (!set || i < 0) return []; let best = 0, by = ''; for (const [y, l] of Object.entries(set.y)) for (const x of l) if ((x[i + 1] ?? 0) > best) { best = x[i + 1]!; by = `${s.n[x[0]!]}, ${s.y[y]}` } return best > 0 ? [{ c: set.cols[i], set, i, best, by }] : [] }).slice(0, 5)
  const ys = Object.keys(s.y).map(Number).filter(y => slots.filter(x => x.set.y[y]?.some(z => z[x.i + 1])).length >= Math.min(slots.length, 3)); if (slots.length < 3 || ys.length < 8) return null
  return { slots, years: shuffle(ys, r).slice(0, slots.length + 2) }
}
export const roster = (s: Stats, y: number): { who: string; pos: string }[] => { const m = new Map<string, string>(); for (const set of s.sets) if (set.n !== 'Playoffs') for (const x of set.y[y] ?? []) m.set(s.n[x[0]!], s.p[x[0]!]); return [...m].map(([who, pos]) => ({ who, pos })).sort((a, b) => surname(a.who).localeCompare(surname(b.who))) }
export const statOf = (s: Stats, who: string, y: number, x: Slot) => x.set.y[y]?.find(z => s.n[z[0]!] === who)?.[x.i + 1] ?? 0

/** Blind ranking: eight players, one at a time, no going back. */
export type Blind = { ask: string; c: Col; rows: { who: string; v: number; note: string }[] }
export function blinds(s: Stats, n = 2, r: Rnd = roll): Blind[] {
  const out: Blind[] = []
  for (const set of shuffle(s.sets, r)) for (const i of heads(s, set)) {
    const c = set.cols[i], avg = !!place(c.k), l = totals(s, set).map(x => ({ x, v: avg ? x.best[i] ?? 0 : x.v[i] })).filter(z => z.v >= floor(s.k, c.k)).sort((a, b) => b.v - a.v).slice(0, 40), rows: Blind['rows'] = []
    for (const z of shuffle(l, r)) if (rows.length < 8 && !rows.some(q => Math.abs(q.v - z.v) < Math.max(z.v * .03, 1e-9))) rows.push({ who: z.x.who, v: z.v, note: z.x.from === z.x.to ? s.y[z.x.from] : `${z.x.from} to ${z.x.to}` })
    if (rows.length === 8) out.push({ ask: avg ? `Best season for ${c.u}${where(s, set)}` : `Total ${c.u}${where(s, set)}`, c, rows })
  }
  return shuffle(out, r).slice(0, n)
}

/** Hot or cold: one hidden player and what each guess tells you. */
export const hidden = (s: Stats, r: Rnd = roll): { p: Sum; pool: Sum[]; c: Col; i: number; gp: number } | null => { const set = s.sets[0], pool = totals(s, set), i = heads(s, set).find(k => !place(set.cols[k].k)) ?? set.cols.findIndex(c => c.k === 'pts'), gp = 0; if (pool.length < 25 || i < 0) return null; return { p: pick(pool.slice(0, Math.min(40, Math.ceil(pool.length / 3))), r), pool, c: set.cols[i], i, gp } }

/** True or false, sixty seconds. A false one is a real season with one thing changed. */
export type Claim = { t: string; ok: boolean; truth: string }
export function claims(s: Stats, b: Book | null, name: string, n = 60, r: Rnd = roll): Claim[] {
  const out: Claim[] = [], ls = shuffle(stars(s, 2), r), solo = s.n.length < 4
  for (const l of ls.slice(0, n)) {
    const i = pick(telling(s, l, 2), r), c = l.set.cols[i], v = l.v[i]; if (!v) continue; const ok = r() < .5, line = (who: string, x: number, sn: string) => `${who}: ${say(c, x)} in ${sn}${where(s, l.set)}.`, truth = line(l.who, v, l.season)
    if (ok) { out.push({ t: truth, ok, truth: '' }); continue }
    const rows = l.set.y[l.y].filter(x => x[0] !== l.i && (x[i + 1] ?? 0) > 0 && x[i + 1] !== v && x[i + 1]! < v * .8), who = rows.length && !solo && r() < .5 ? s.n[pick(rows.slice(0, 5), r)[0]!] : null
    if (who) out.push({ t: line(who, v, l.season), ok, truth: `That was ${l.who}.` }); else { const p = place(c.k), k = 1 + (.3 + r() * .5) * (r() < .5 ? -1 : 1), x = p ? round(v * (p === 3 ? 1 + (k - 1) / 3 : k), p === 3 ? .001 : .1) : Math.round(v * k) === v || v < 3 ? v + 2 : Math.round(v * k); out.push({ t: line(l.who, x, l.season), ok, truth: `It was ${say(c, v)}.` }) }
  }
  if (!solo && s.k !== 'nation') { const ps = people(s).slice(0, 50); for (let k = 0; k < Math.min(14, Math.floor(ps.length / 4)); k++) { const [x, y] = shuffle(ps, r), on = x.ys.filter(z => y.ys.includes(z)); if (!on.length && (x.from <= y.to + 3 && y.from <= x.to + 3)) continue; out.push({ t: `${x.who} and ${y.who} were in the same team.`, ok: on.length > 0, truth: on.length ? '' : `On file here: ${x.who} ${x.from === x.to ? x.from : `${x.from} to ${x.to}`}, ${y.who} ${y.from === y.to ? y.from : `${y.from} to ${y.to}`}.` }) } }
  if (b) for (const x of shuffle(b.s.filter(z => z.w != null && (z.w ?? 0) > 2), r).slice(0, 14)) { const ok = r() < .5, w = x.w!, f = ok ? w : Math.max(0, w + pick([-1, 1], r) * Math.max(3, Math.round(w * .3))); out.push({ t: `${name} won ${f} ${b.k === 'racing' ? 'races' : 'games'} in ${x.n}.`, ok: f === w, truth: `They won ${w}.` }) }
  return shuffle(out, r).slice(0, n)
}
/** Four line-ups: sixteen players from four seasons that had nobody in common. */
export function lineups(s: Stats, r: Rnd = roll): { club: string; y: number; who: string[] }[] | null {
  if (s.k === 'nation') return null
  const fame = new Map(people(s).map(p => [p.who, p])), ys = Object.keys(s.y).map(Number).filter(y => roster(s, y).length >= 8)
  for (let k = 0; k < 60; k++) {
    const four: number[] = []; for (const y of shuffle(ys, r)) if (four.length < 4 && four.every(z => Math.abs(z - y) >= (ys.length > 30 ? 6 : 3))) four.push(y); if (four.length < 4) continue
    const in4 = four.map(y => new Set(roster(s, y).map(x => x.who))), who = in4.map((q, i) => shuffle([...q].filter(n => in4.every((z, j) => i === j || !z.has(n))).sort((a, b) => (fame.get(b)?.fame ?? 0) - (fame.get(a)?.fame ?? 0)).slice(0, 8), r).slice(0, 4))
    if (who.every(w => w.length === 4)) return four.map((y, i) => ({ club: s.y[y], y, who: who[i] })).sort((a, b) => a.y - b.y)
  }
  return null
}

// ------------------------------------------------------------------ fifteen dollars
/** Five shelves, five prices. Prices follow career totals, points follow the best single season, and that gap is the game. */
export type Buy = { who: string; price: number; total: number; peak: number; season: string; pts: number }
export type Shelf = { t: string; c: Col; set: StatSet; five: Buy[] }
type Want = [label: string, set: string, col: string, pos: RegExp | null]
const SHELF: Record<string, Want[]> = {
  basketball: [['Guard', 'Regular season', 'ppg', /guard/i], ['Forward', 'Regular season', 'ppg', /forward/i], ['Centre', 'Regular season', 'rpg', /cent/i], ['Playmaker', 'Regular season', 'apg', null], ['Shooter', 'Regular season', 'tpm', null]],
  'american-football': [['Quarterback', 'Regular season', 'py', /quarter/i], ['Runner', 'Regular season', 'ry', null], ['Receiver', 'Regular season', 'cy', null], ['Pass rusher', 'Regular season', 'sk', null], ['Ball winner', 'Regular season', 'int', null]],
  hockey: [['Goalkeeper', 'Goalkeepers', 'w', null], ['Defence', 'Skaters', 'pts', /def/i], ['Centre', 'Skaters', 'pts', /cent/i], ['Wing', 'Skaters', 'g', /wing/i], ['Playmaker', 'Skaters', 'a', null]],
  baseball: [['Starter', 'Pitchers', 'w', null], ['Strikeouts', 'Pitchers', 'so', null], ['Power', 'Hitters', 'hr', null], ['Contact', 'Hitters', 'h', null], ['Speed', 'Hitters', 'sb', null]],
  football: [['Defender', 'League', 'ap', /back|defen/i], ['Midfielder', 'League', 'ap', /midfield/i], ['Creator', 'League', 'a', null], ['Striker', 'League', 'g', /forward|strik|wing|attack/i], ['Continental nights', 'Europe', 'g', null]],
  cricket: [['Test runs', 'Test matches', 'r', null], ['Test wickets', 'Test matches', 'w', null], ['One-day runs', 'One-day internationals', 'r', null], ['One-day wickets', 'One-day internationals', 'w', null], ['Twenty20 runs', 'Twenty20 internationals', 'r', null]],
}
export function shelves(s: Stats, r: Rnd = roll): Shelf[] | null {
  const out: Shelf[] = [], used = new Set<string>()
  for (const [t, sn, k, pos] of SHELF[s.k] ?? []) {
    const set = s.sets.find(x => x.n === sn), i = set?.cols.findIndex(c => c.k === k) ?? -1; if (!set || i < 0) continue; const c = set.cols[i], gp = 0
    const l = totals(s, set).filter(x => !used.has(x.who) && (!pos || pos.test(x.pos)) && (x.best[i] ?? 0) >= floor(s.k, k)).map(x => ({ x, total: place(k) ? (x.best[i] ?? 0) * Math.sqrt(x.v[gp] || 1) : x.v[i] })).sort((a, b) => b.total - a.total).slice(0, 20); if (l.length < 7) continue
    const n = Math.min(4, Math.floor(l.length / 5)) || 1, five = [0, 1, 2, 3, 4].map(b => pick(l.slice(b * n, b * n + n), r)).filter(Boolean); if (new Set(five).size < 5) continue
    const top = Math.max(...l.map(z => z.x.best[i] ?? 0)); five.forEach(z => used.add(z.x.who))
    out.push({ t, c, set, five: five.map((z, b) => { const y = z.x.ys.find(y => set.y[y].some(q => s.n[q[0]!] === z.x.who && q[i + 1] === z.x.best[i]))!; return { who: z.x.who, price: 5 - b, total: z.total, peak: z.x.best[i]!, season: s.y[y], pts: Math.round(20 * z.x.best[i]! / top) } }) })
  }
  return out.length >= 4 ? out : null
}
export const budget = (n: number) => n * 3
/** The best side the money could buy. */
export const bestBuy = (sh: Shelf[]) => { let best: Buy[] = [], top = -1; const go = (i: number, cash: number, pts: number, l: Buy[]) => { if (i === sh.length) { if (pts > top) { top = pts; best = l } return } for (const b of sh[i].five) if (cash - b.price >= sh.length - i - 1) go(i + 1, cash - b.price, pts + b.pts, [...l, b]) }; go(0, budget(sh.length), 0, []); return { l: best, pts: top } }

// ------------------------------------------------------------------ the record race
export type Race = { c: Col; set: StatSet; ys: number[]; run: Map<string, number[]>; stops: { at: number; to: number; o: string[]; a: string }[] }
/** Running totals, season by season, with a question before each time the lead changes hands. */
export function race(s: Stats, r: Rnd = roll): Race | null {
  const all = s.sets.filter(x => x.n !== 'Playoffs' && x.n !== 'Europe').flatMap(set => heads(s, set).filter(i => !place(set.cols[i].k) && !/^(sv|yc|l|gp|ap)$/.test(set.cols[i].k)).slice(0, 4).map(i => ({ set, i })))
  for (const { set, i } of shuffle(all, r)) {
    const all_ = Object.keys(set.y).map(Number), from = all_.findIndex(y => set.y[y].filter(x => x[i + 1]).length >= 4), ys = from < 0 ? [] : all_.slice(from), run = new Map<string, number[]>(); if (ys.length < 9) continue
    for (const [n, y] of ys.entries()) for (const x of set.y[y]) { const v = x[i + 1] ?? 0; if (!v) continue; const w = s.n[x[0]!], l = run.get(w) ?? run.set(w, new Array(ys.length).fill(0)).get(w)!; l[n] += v }
    for (const l of run.values()) for (let n = 1; n < l.length; n++) l[n] += l[n - 1]
    const rank = (n: number) => [...run].map(([w, l]) => [w, l[n]] as const).sort((a, b) => b[1] - a[1]), lead = ys.map((_, n) => rank(n)[0][0]), turns = lead.map((w, n) => n > 3 && w !== lead[n - 1] ? n : -1).filter(n => n > 0), stops: Race['stops'] = []
    const ends = uniq([...turns, ys.length - 1]).filter((n, k, a) => !k || n - a[k - 1] >= 3), use = ends.length > 4 ? [...shuffle(ends.slice(0, -1), r).slice(0, 3), ends.at(-1)!].sort((a, b) => a - b) : ends
    for (const to of use) { const at = Math.max(1, to - Math.max(2, Math.min(5, Math.round(ys.length / 9)))), prev = stops.at(-1); if (prev && at < prev.to) continue; const l = rank(to).filter(x => x[1] > 0), a = l[0][0]; if (l.length < 4 || l[0][1] === l[1][1]) continue; const near = uniq([rank(at)[0][0], ...l.slice(1, 6).map(x => x[0])]).filter(w => w !== a).slice(0, 5); stops.push({ at, to, a, o: shuffle([a, near[0], ...shuffle(near.slice(1), r).slice(0, 2)], r) }) }
    if (stops.length >= 3) { const keep = new Set<string>(); ys.forEach((_, n) => rank(n).slice(0, 8).forEach(([w]) => keep.add(w))); return { c: set.cols[i], set, ys, run: new Map([...run].filter(([w]) => keep.has(w))), stops } }
  }
  return null
}

// ------------------------------------------------------------------ on this day
/** Every game with a score, by the day it was played. d is keyed by month and day, such as "1231". */
export type Days = { c: string[]; o: string[]; d: Record<string, [y: number, c: number, o: number, at: number, us: number, them: number, rnd?: string][]> }
export type OnDay = { date: Date; comp: string; opp: string; at: number; us: number; them: number; rnd: string }
export function onDay(x: Days, now: Date, n = 8): { l: OnDay[]; wide: number } {
  const key = (d: Date) => String((d.getMonth() + 1) * 100 + d.getDate()).padStart(4, '0'), l: OnDay[] = []; let wide = 0
  for (; wide < 8 && l.length < 5; wide++) for (const k of wide ? [-wide, wide] : [0]) { const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + k); for (const g of x.d[key(d)] ?? []) l.push({ date: new Date(g[0], d.getMonth(), d.getDate()), comp: x.c[g[1]], opp: x.o[g[2]], at: g[3], us: g[4], them: g[5], rnd: g[6] ?? '' }) }
  const big = (g: OnDay) => (/final/i.test(g.rnd) ? 6 : 0) + (/playoff|cup|champions/i.test(g.comp) ? 3 : 0) + Math.abs(g.us - g.them) / Math.max(4, g.us + g.them) * 4 + (g.date.getFullYear() > 1990 ? 1.5 : 0)
  return { l: l.sort((a, b) => big(b) - big(a)).slice(0, n).sort((a, b) => +a.date - +b.date), wide: Math.max(0, wide - 1) }
}
