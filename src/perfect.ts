/** Perfect season: spin a team and a decade, draft five, then play the real schedule of a great side. */
import { shuffle, type Rnd } from './quiz'
export type Pick5 = [name: string, slot: number, rating: number, line: string, season: string]
export type Fixture = { t: string; y: string; w: number; l: number; d: number; g: [opponent: number, home: number][] }
/** One file for each league. `by` is keyed by team id and decade. */
export type Pool = { lg: string; games: number; slots: string[]; ids: string[]; by: Record<string, Record<string, Pick5[]>>; opp: string[]; str: number[][]; sched: Fixture[]; mid: number; gap: number }
/** The league each sport's perfect season is played in. */
export const POOL: Record<string, string> = { basketball: 'nba', 'american-football': 'nfl', hockey: 'nhl', baseball: 'mlb', football: 'football-clubs' }
export type Turn = { id: string; d: string }
/** The spins, in order, with a few to spare for respins. Every one has somebody for each job still open. */
export function turns(p: Pool, decades: number[], r: Rnd): Turn[] {
  const all = p.ids.flatMap(id => Object.keys(p.by[id] ?? {}).filter(d => !decades.length || decades.includes(+d)).map(d => ({ id, d }))).filter(t => new Set(p.by[t.id][t.d].map(x => x[1])).size >= Math.min(3, new Set(p.slots).size))
  return shuffle(all, r).slice(0, 40)
}
export const five = (p: Pool, t: Turn, open: number[]) => (p.by[t.id]?.[t.d] ?? []).filter(x => open.includes(x[1]))
export type Side = (Pick5 | null)[]
export type Played = ('W' | 'D' | 'L')[]
/** Each game on its own: how good your side is, how good the opponent was that year, and where it was played. */
export function play(p: Pool, f: Fixture, side: Side, r: Rnd): Played {
  const power = side.reduce((n, x) => n + (x?.[2] ?? 30), 0) / side.length, i = p.sched.indexOf(f), draws = f.d > 0
  return f.g.map(([, home], k) => { const o = p.str[i][k], over = (power - p.mid) / p.gap, x = (over < 0 ? Math.max(-1.7, over * .45) : over) - (o - .5) * 2.4 + (home ? .25 : -.25), w = 1 / (1 + Math.exp(-x)), q = r(); return q < w * (draws ? .93 : 1) ? 'W' : draws && q < w * .93 + (1 - w * .93) * .55 ? 'D' : 'L' })
}
export const record3 = (l: Played, draws: boolean) => { const n = (k: string) => l.filter(x => x === k).length; return draws ? `${n('W')}-${n('D')}-${n('L')}` : `${n('W')}-${n('L')}` }
