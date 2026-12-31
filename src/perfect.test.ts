import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { five, play, POOL, turns, type Pool, type Side } from './perfect'
import { seeded } from './quiz'
const J = <T,>(p: string) => JSON.parse(readFileSync(`public/data/${p}.json`, 'utf8')) as T
/** Draft a side by a rule, then play a schedule. Gives the share of games won. */
const season = (x: Pool, choose: (m: ReturnType<typeof five>, r: () => number) => ReturnType<typeof five>[number], seed: number) => {
  const r = seeded(seed), t = turns(x, [], r), side: Side = x.slots.map(() => null); let at = 0
  while (side.some(s => !s) && at < t.length) { const open = x.slots.flatMap((s, i) => side[i] ? [] : [x.slots.indexOf(s)]), l = five(x, t[at++], open).filter(m => !side.some(s => s?.[0] === m[0])); if (!l.length) continue; const m = choose(l, r), i = x.slots.findIndex((s, k) => !side[k] && x.slots.indexOf(s) === m[1]); side[i] = m }
  const f = x.sched[Math.floor(r() * x.sched.length)], out = play(x, f, side, r); return { won: out.filter(o => o === 'W').length / out.length, all: out.every(o => o === 'W'), real: f.w / (f.w + f.l + f.d), full: side.every(Boolean) }
}
describe('a perfect season', () => {
  for (const [sport, lg] of Object.entries(POOL)) it(`${sport}: good drafting wins, and perfection is rare`, () => {
    const x = J<Pool>('x/' + lg), run = (f: Parameters<typeof season>[1]) => { const l = Array.from({ length: 400 }, (_, i) => season(x, f, i + 1)); return { won: l.reduce((n, s) => n + s.won, 0) / l.length, all: l.filter(s => s.all).length / l.length, real: l.reduce((n, s) => n + s.real, 0) / l.length, beat: l.filter(s => s.won >= s.real).length / l.length, full: l.every(s => s.full) } }
    const best = run(m => m.reduce((a, b) => b[2] > a[2] ? b : a)), any = run((m, r) => m[Math.floor(r() * m.length)]), worst = run(m => m.reduce((a, b) => b[2] < a[2] ? b : a))
    if (process.env.SHOW) console.log(sport, 'best', best, 'random', any.won.toFixed(2), 'worst', worst.won.toFixed(2))
    expect(best.full && any.full).toBe(true); expect(best.won).toBeGreaterThan(any.won + .1); expect(any.won).toBeGreaterThan(worst.won + .1); expect(best.beat).toBeGreaterThan(.3); expect(best.all).toBeLessThan(.25)
  })
})
