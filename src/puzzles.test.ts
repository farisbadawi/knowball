import { readdirSync, readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import type { SportData, Team } from './data'
import { clues, estimates, estScore, ladders, makeGrid, makeGroups, makeOrder } from './puzzles'
import { seeded } from './quiz'
const J = <T,>(p: string) => JSON.parse(readFileSync('public/data/' + p, 'utf8')) as T
const teams = readdirSync('public/data/t').map(f => J<Team>('t/' + f))
for (const s of ['football', 'basketball', 'american-football', 'hockey', 'baseball']) it('builds puzzles for ' + s, () => {
  const c = J<SportData>(`s/${s}.json`).careers
  for (let i = 0; i < 12; i++) {
    const g = makeGrid(c, seeded(i))!; expect(g, 'grid ' + i).toBeTruthy(); for (const a of g.rows) for (const b of g.cols) expect(c.filter(x => a.test(x) && b.test(x)).length).toBeGreaterThan(1)
    const q = makeGroups(c, seeded(i))!; expect(q, 'groups ' + i).toBeTruthy(); expect(new Set(q.flatMap(x => x.who)).size).toBe(16)
    for (const x of q) for (const w of x.who) for (const o of q) if (o !== x) expect(c.find(z => z.n === w)!.path.some(p => p[0] === o.club)).toBe(false)
  }
})
it('gives every team something to order and clue', () => {
  const no: string[] = []
  for (const t of teams) { const l = ladders(t), o = l.length ? makeOrder(l, seeded(1)) : null; if (!o) { no.push(t.id); continue } const v = o.rows.map(x => x.v); expect(new Set(v).size).toBe(5); for (const c of clues(t, seeded(2)).slice(0, 5)) expect(c.clues.join(' ')).not.toMatch(/undefined|NaN/); for (const e of estimates(l, t, seeded(3))) { expect(e.v).toBeLessThanOrEqual(e.max); expect(e.v).toBeGreaterThanOrEqual(e.min) } }
  console.log('no ladder:', no.join(' '))
})
it('scores a perfect guess 100', () => { const e = { q: '', v: 50, min: 0, max: 100, k: '', unit: '', why: '' }; expect(estScore(e, 50)).toBe(100); expect(estScore(e, 95)).toBe(0) })
