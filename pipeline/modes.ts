/** Writes into index.json which games each team can really fill, so nobody opens an empty one. Run last, from the root:
 * for i in 0 1 2 3; do npx vite-node pipeline/modes.ts flags $i & done; wait; npx vite-node pipeline/modes.ts */
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { ARCADE, type Index, type Team } from '../src/data'
import { chapters, deal, moments, pairSets, stages, type Mates } from '../src/learn'
import { clues, estimates, ladders, makeOrder } from '../src/puzzles'
import { bank, nameLists, seeded } from '../src/quiz'
// "flags 0" to "flags 3" work out a quarter of the teams each. With no word, the quarters are put together and the days and player pools are made
const PART = process.argv[2], QUARTER = +(process.argv[3] ?? 0), SHARD = (i: number) => `pipeline/.cache/flags.${i}.json`
import type { Book } from '../src/seasons'
import { bingo, blinds, claims, curves, cuts, hidden, lineups, overs, people, race, shelves, spin, statCards, whose, zeros, type Stats } from '../src/stats'
const J = <T>(p: string): T | null => existsSync(`public/data/${p}.json`) ? JSON.parse(readFileSync(`public/data/${p}.json`, 'utf8')) as T : null, ix = J<Index>('index')!, n: Record<string, number> = {}
if (PART !== 'flags') for (let i = 0; i < 4; i++) { const f = JSON.parse(readFileSync(SHARD(i), 'utf8')) as Record<string, string>; for (const t of ix.teams) if (f[t.id] != null) { t.a = f[t.id]; for (const c of t.a) { const k = ARCADE[c as 's']; n[k] = (n[k] ?? 0) + 1 } } }
else for (const [at, t] of ix.teams.entries()) {
  if (at % 4 !== QUARTER) continue
  const T = J<Team>('t/' + t.id)!, b = J<Book>('g/' + t.id), s = J<Stats>('p/' + t.id), m = J<Mates>('m/' + t.id), l = ladders(T), team = t.kd !== 'person', all = (f: (r: () => number) => boolean) => [1, 2, 3].every(k => { try { return f(seeded(k)) } catch { return false } })
  const can: Record<string, boolean> = {
    stats: !!s && all(r => statCards(s, 5, r).length >= 3), whose: team && !!s && s.k !== 'nation' && all(r => whose(s, 5, r).length >= 3), curve: team && !!s && all(r => curves(s, 6, r).length >= 4), over: !!s && all(r => overs(s, 80, r).length >= 12), zero: team && !!s && zeros(s).length > 0, bingo: team && !!s && all(r => !!bingo(s, r)), spin: team && !!s && all(r => !!spin(s, r)), blind: team && !!s && all(r => blinds(s, 2, r).length >= 1), hot: team && !!s && all(r => !!hidden(s, r)), deep: team && !!s && all(r => cuts(s, 5, r).length >= 4), fake: !!s && all(r => claims(s, b, T.name, 60, r).length >= 15), last: team && new Set([...(s ? people(s).map(x => x.who) : []), ...(m?.n ?? [])]).size >= 24, four: team && !!s && all(r => !!lineups(s, r)), fifteen: team && !!s && all(r => !!shelves(s, r)), draw: team && !!s && all(r => curves(s, 12, r).filter(c => c.bars.length > 5).length >= 3), race: team && !!s && all(r => !!race(s, r)),
    learn: stages(T, t, ix, b).length > 0, story: chapters(T).length > 0, timeline: deal(moments(T, b)).length >= 6, pairs: all(r => pairSets(T, b, r).length > 0), names: nameLists(T).length > 0 || !!b, higher: l.length > 0, order: l.length > 0 && !!makeOrder(l, seeded(1)), who: team && clues(T, seeded(1)).length >= 5, number: l.length > 0 && estimates(l, T, seeded(1)).length >= 4, sudden: bank(T, ix.teams, seeded(1)).length >= 25 || (t.gs?.[0] ?? 0) > 20 }
  t.a = Object.entries(ARCADE).filter(([, k]) => can[k]).map(([c]) => c).join('')
}
if (PART === 'flags') { writeFileSync(SHARD(QUARTER), JSON.stringify(Object.fromEntries(ix.teams.filter((_, i) => i % 4 === QUARTER).map(t => [t.id, t.a])))); process.exit(0) }
console.log(ix.teams.length, 'teams', JSON.stringify(n))

// ------------------------------------------------------------------ on this day, and the pools for a perfect season
import { mkdirSync, rmSync } from 'node:fs'
import { fmt } from '../src/data'
import { five, turns, type Pick5, type Pool } from '../src/perfect'
import type { Year } from '../src/seasons'
import type { Days, StatSet } from '../src/stats'
rmSync('public/data/d', { recursive: true, force: true }); mkdirSync('public/data/d', { recursive: true }); mkdirSync('public/data/x', { recursive: true }); let days = 0
type Rec = { w: number; l: number; d: number }; const rec = new Map<string, Rec>(), sched = new Map<string, { opp: string[]; home: number[] }>()
for (const t of ix.teams) {
  const b = J<Book>('g/' + t.id); if (!b || t.kd === 'person' || b.k === 'racing' || b.k === 'cricket') continue
  const D: Days = { c: [], o: [], d: {} }, at = (l: string[], v: string) => { const i = l.indexOf(v); return i >= 0 ? i : l.push(v) - 1 }, files: Record<number, Record<string, Year>> = {}; let n = 0
  for (const s of b.s) {
    const y = (files[s.f] ??= J<Record<string, Year>>(`g/${t.id}.${s.f}`)!)[String(s.y)], R: Rec = { w: 0, l: 0, d: 0 }, S = { opp: [] as string[], home: [] as number[] }
    for (const g of y.g) {
      const [date, c, rnd, o, where_, us, them] = g; if (typeof us !== 'number' || typeof them !== 'number' || !/^\d{4}-\d\d-\d\d/.test(String(date))) continue
      const k = String(date).slice(5, 7) + String(date).slice(8, 10), row: Days['d'][string][number] = [+String(date).slice(0, 4), at(D.c, y.c[c]), at(D.o, y.o[o]), where_, us, them]; if (rnd && /final|semi|round|game/i.test(rnd)) row.push(rnd); (D.d[k] ??= []).push(row); n++
      if (s.lg ? y.c[c] === s.lg : /^Regular/.test(y.c[c])) { if (us > them) R.w++; else if (us < them) R.l++; else R.d++; S.opp.push(y.o[o]); S.home.push(where_ === 0 ? 1 : 0) }
    }
    rec.set(`${t.lg}|${t.n}|${s.y}`, R); sched.set(`${t.id}|${s.y}`, S)
  }
  if (n >= 60) { writeFileSync(`public/data/d/${t.id}.json`, JSON.stringify(D)); days++; t.a += 'M' }
}
type Job = [slot: string, set: string, pos: RegExp | null, score: (g: (k: string) => number) => number, line: string[]]
const LEAGUES: Record<string, { games: number; min: number; jobs: Job[] }> = {
  nba: { games: 82, min: 60, jobs: [['Guard', 'Regular season', /guard/i, g => g('ppg') + g('rpg') * 1.1 + g('apg') * 1.5, ['ppg', 'rpg', 'apg']], ['Guard', 'Regular season', /guard/i, g => 0, []], ['Forward', 'Regular season', /forward/i, g => g('ppg') + g('rpg') * 1.2 + g('apg') * 1.4, ['ppg', 'rpg', 'apg']], ['Forward', 'Regular season', /forward/i, g => 0, []], ['Centre', 'Regular season', /cent/i, g => g('ppg') + g('rpg') * 1.2 + g('apg') * 1.4 + g('blk') / 40, ['ppg', 'rpg', 'blk']]] },
  nfl: { games: 17, min: 8, jobs: [['Quarterback', 'Regular season', /quarter/i, g => g('py') + g('ptd') * 45 + g('ry') * 1.5 + g('rtd') * 45, ['py', 'ptd', 'ry']], ['Running back', 'Regular season', /running|full/i, g => g('ry') + g('cy') + (g('rtd') + g('ctd')) * 25, ['ry', 'rtd', 'cy']], ['Receiver', 'Regular season', /receiver|tight/i, g => g('cy') + g('ctd') * 25, ['cy', 'ctd', 'rec']], ['Pass rusher', 'Regular season', /end|tackle|lineback|line/i, g => g('sk') * 10, ['sk', 'gp']], ['Defensive back', 'Regular season', /corner|safety|back$/i, g => g('int') * 10 + g('sk') * 3 + g('gp') * .5, ['int', 'gp']]] },
  nhl: { games: 82, min: 40, jobs: [['Centre', 'Skaters', /cent/i, g => g('pts'), ['g', 'a', 'pts']], ['Wing', 'Skaters', /wing/i, g => g('pts'), ['g', 'a', 'pts']], ['Wing', 'Skaters', /wing/i, g => 0, []], ['Defence', 'Skaters', /def/i, g => g('pts') + g('gp') * .1, ['g', 'a', 'pts']], ['Goalkeeper', 'Goalkeepers', null, g => g('w') * 2 + g('so') * 2, ['w', 'so']]] },
  mlb: { games: 162, min: 100, jobs: [['Pitcher', 'Pitchers', null, g => g('w') * 9 + g('so') * .5 + g('sv') * 2, ['w', 'so', 'sv']], ['Catcher', 'Hitters', /catch/i, g => g('hr') * 3 + g('rbi') + g('h') * .6, ['hr', 'rbi', 'avg']], ['Infielder', 'Hitters', /base|short/i, g => g('hr') * 3 + g('rbi') + g('h') * .6 + g('sb'), ['hr', 'rbi', 'avg']], ['Infielder', 'Hitters', /base|short/i, g => 0, []], ['Outfielder', 'Hitters', /field/i, g => g('hr') * 3 + g('rbi') + g('h') * .6 + g('sb'), ['hr', 'rbi', 'avg']]] },
  'football-clubs': { games: 38, min: 30, jobs: [['Striker', 'League', /centre-forward|second striker|^forward|striker/i, g => g('g') * 3 + g('a') * 2 + g('ap') * .2, ['g', 'a', 'ap']], ['Winger', 'League', /wing/i, g => g('g') * 3 + g('a') * 2.4 + g('ap') * .2, ['g', 'a', 'ap']], ['Midfielder', 'League', /midfield/i, g => g('g') * 3 + g('a') * 2.6 + g('ap') * .5, ['g', 'a', 'ap']], ['Midfielder', 'League', /midfield/i, g => 0, []], ['Defender', 'League', /back|defen/i, g => g('g') * 2.4 + g('a') * 2.2 + g('ap') * .8, ['g', 'a', 'ap']]] } }
for (const [lg, L] of Object.entries(LEAGUES)) {
  const slots = L.jobs.map(j => j[0]), first = L.jobs.map((j, i) => slots.indexOf(j[0]) === i), raw: { id: string; d: string; slot: number; who: string; v: number; line: string; season: string }[] = [], P: Pool = { lg, games: L.games, slots, ids: [], by: {}, opp: [], str: [], sched: [], mid: 64, gap: 6 }
  for (const t of ix.teams.filter(t => t.lg === lg)) {
    const s = J<Stats>('p/' + t.id); if (!s) continue; const best = new Map<string, (typeof raw)[number]>()
    L.jobs.forEach((j, slot) => { if (!first[slot]) return; const set = s.sets.find(x => x.n === j[1]) as StatSet | undefined; if (!set) return
      for (const [y, rows] of Object.entries(set.y)) if (+y >= 1901) for (const x of rows) { if (j[2] && !j[2].test(s.p[x[0]!])) continue; const g = (k: string) => { const i = set.cols.findIndex(c => c.k === k); return i < 0 ? 0 : x[i + 1] ?? 0 }, v = j[3](g), d = String(Math.floor(+y / 10) * 10), k = `${d}|${slot}|${s.n[x[0]!]}`; if (v <= 0 || (best.get(k)?.v ?? 0) >= v) continue; best.set(k, { id: t.id, d, slot, who: s.n[x[0]!], v, line: j[4].filter(c => g(c) > 0).map(c => { const o = set.cols.find(z => z.k === c)!; return `${fmt(g(c), /pg$|avg/.test(c) ? c : g(c) >= 1000 ? 'x' : undefined)} ${g(c) === 1 ? o.u.replace(/s$/, '') : o.u}` }).join(', '), season: s.y[y] }) } })
    raw.push(...best.values())
  }
  // half against everyone who ever did the job, half against their own decade, so no era is a cheat code
  const cap = (l: number[]) => l.sort((a, b) => b - a)[Math.floor(l.length * .006)] ?? 1, top = slots.map((_, i) => cap(raw.filter(x => x.slot === i).map(x => x.v))), tops = new Map<string, number>(); for (const x of raw) { const k = x.slot + x.d; if (!tops.has(k)) tops.set(k, cap(raw.filter(z => z.slot === x.slot && z.d === x.d).map(z => z.v))) }
  for (const x of raw) { const r = Math.round(Math.min(99, 38 + 30.5 * Math.min(1, x.v / top[x.slot]) + 30.5 * Math.min(1, x.v / tops.get(x.slot + x.d)!))); ((P.by[x.id] ??= {})[x.d] ??= []).push([x.who, x.slot, r, x.line, x.season]) }
  for (const t of ix.teams) if (P.by[t.id] && Object.keys(P.by[t.id]).length >= 3) t.a += 'P'
  for (const id of Object.keys(P.by)) { for (const d of Object.keys(P.by[id])) { const l = P.by[id][d]; P.by[id][d] = slots.flatMap((_, i) => l.filter(x => x[1] === i).sort((a, b) => b[2] - a[2]).slice(0, i === slots.lastIndexOf(slots[i]) ? 3 : 5)) as Pick5[] } P.ids.push(id) }
  // how hard it is: a side picked blind wins half its games, the best draft open to you goes unbeaten about one time in twenty
  const power = (best: boolean) => { let sum = 0; for (let n = 1; n <= 500; n++) { const r = seeded(n), side: (Pick5 | null)[] = slots.map(() => null); for (const t of turns(P, [], r)) { const open = slots.flatMap((s, i) => side[i] ? [] : [slots.indexOf(s)]); if (!open.length) break; const l = five(P, t, open).filter(m => !side.some(s => s?.[0] === m[0])); if (!l.length) continue; const m = best ? l.reduce((a, b) => b[2] > a[2] ? b : a) : l[Math.floor(r() * l.length)]; side[slots.findIndex((s, k) => !side[k] && slots.indexOf(s) === m[1])] = m } sum += side.reduce((a, m) => a + (m?.[2] ?? 30), 0) / slots.length } return sum / 500 }
  const q = Math.pow(.06, 1 / L.games), lo = power(false), hi = power(true); P.mid = Math.round(lo * 100) / 100; P.gap = Math.round((hi - lo) / Math.log(q / (1 - q)) * 1000) / 1000; console.log('  blind', P.mid, 'best', hi.toFixed(1), 'gap', P.gap)
  // the schedules: the best record of each decade, with how good every opponent was that year
  const cand = ix.teams.filter(t => t.lg === lg).flatMap(t => (J<Book>('g/' + t.id)?.s ?? []).map(s => ({ t, s, r: rec.get(`${lg}|${t.n}|${s.y}`)! }))).filter(x => x.r && x.r.w + x.r.l + x.r.d >= L.min), byd = new Map<number, typeof cand>()
  for (const c of cand) { const d = Math.floor(c.s.y / 10) * 10; byd.set(d, [...byd.get(d) ?? [], c]) }
  for (const [d, l] of byd) if (d >= 1950) for (const c of l.sort((a, b) => (b.r.w + b.r.d / 3) / (b.r.w + b.r.l + b.r.d) - (a.r.w + a.r.d / 3) / (a.r.w + a.r.l + a.r.d)).slice(0, 3)) {
    const S = sched.get(`${c.t.id}|${c.s.y}`)!, str = S.opp.map(o => { const r = rec.get(`${lg}|${o}|${c.s.y}`), n = r ? r.w + r.l + r.d : 0; return r && n > 5 ? Math.round((r.w + r.d / 2) / n * 100) / 100 : lg === 'football-clubs' ? .42 : .5 })
    P.sched.push({ t: c.t.n, y: c.s.n, ...c.r, g: S.opp.map((o, i) => { let k = P.opp.indexOf(o); if (k < 0) k = P.opp.push(o) - 1; return [k, S.home[i]] }) }); P.str.push(str)
  }
  writeFileSync(`public/data/x/${lg}.json`, JSON.stringify(P)); console.log(lg, P.ids.length, 'teams', raw.length, 'player decades', P.sched.length, 'schedules', slots.map((_, i) => first[i] ? raw.filter(x => x.slot === i).sort((a, b) => b.v - a.v)[0]?.who : '').filter(Boolean).join(', '))
}
writeFileSync('public/data/index.json', JSON.stringify(ix)); console.log(days, 'teams with days')
