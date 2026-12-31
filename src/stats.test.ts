import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { Index } from './data'
import { seeded } from './quiz'
import { bestBuy, bingo, blinds, budget, claims, curves, eraName, fitEra, inEra, lineups, onDay, overs, race, shelves, spans, statCards, tapeScore, whose, zeros, type Stats } from './stats'

const read = <T>(p: string): T => JSON.parse(readFileSync('public/data/' + p + '.json', 'utf8')), ix = read<Index>('index')
const teams = ix.teams.filter(t => existsSync(`public/data/p/${t.id}.json`)).map(t => ({ t, s: read<Stats>('p/' + t.id) }))

describe('eras', () => {
  it('reads out loud', () => { expect(eraName([])).toBe('all eras'); expect(eraName([1990])).toBe('the 1990s'); expect(eraName([2000, 1990])).toBe('the 1990s and 2000s'); expect(eraName([2000, 1990, 2010])).toBe('the 1990s to the 2010s') })
  it('keeps a spell that touches the decade', () => { expect(inEra([1990], 1985, 1991)).toBe(true); expect(inEra([1990], 1980, 1989)).toBe(false); expect(inEra([], 1900)).toBe(true) })
  it('falls back to everything for a team without those years', () => { expect(fitEra([1920], [2000, 2010])).toEqual([]); expect(fitEra([2010], [2000, 2010])).toEqual([2010]) })
  it('finds the years a question is about', () => { expect(spans({ id: '', q: 'Who was captain from 1999 to 2004?', o: ['A'], a: 0, why: 'A, 2003/04.', topic: 'Players' })).toEqual([[1999, 2004], [2003, 2003]]) })
})
describe('games built on numbers', () => {
  it.each([0, 1, 2, 3])('never asks something it cannot answer, quarter %i', k => {
    for (const { t, s } of teams.filter((_, i) => i % 4 === k)) {
      const r = seeded(7)
      for (const c of statCards(s, 5, r)) for (const x of c.tapes) { expect(x.v, t.id).toBeGreaterThanOrEqual(0); expect(x.v, `${t.id} ${x.c.k}`).toBeLessThanOrEqual(x.max); expect(tapeScore(x, x.v)).toBe(100) }
      for (const o of overs(s, 40, r)) { expect(o.line, t.id).not.toBe(o.v); expect(o.line).toBeGreaterThan(0) }
      for (const c of curves(s, 6, r)) { expect(c.o[c.a]).toBe(c.who); expect(new Set(c.o).size).toBe(4) }
      for (const w of whose(s, 5, r)) expect(w.clues.length, t.id).toBeGreaterThan(3)
      for (const b of blinds(s, 2, r)) expect(new Set(b.rows.map(x => x.v)).size, t.id).toBe(8)
      for (const c of claims(s, null, t.n, 60, r)) expect(c.t + c.truth, t.id).not.toMatch(/undefined|NaN|null/)
    }
  })
  it.each([0, 1, 2, 3])('deals a bingo card that can be filled, quarter %i', k => { let n = 0; for (const { t, s } of teams.filter((_, i) => i % 4 === k)) { const b = bingo(s, seeded(3)); if (!b) continue; n++; expect(b.card.length).toBe(16); expect(new Set(b.call.map(p => p.who)).size, t.id).toBe(b.call.length); for (const c of b.card) expect(b.call.some(c.ok), `${t.id} ${c.t}`).toBe(true) } expect(n).toBeGreaterThan(30) })
  it('can always reach zero', () => { for (const { t, s } of teams) for (const z of zeros(s)) expect(z.rows.slice(0, 12).reduce((n, x) => n + x.v, 0), `${t.id} ${z.c.k}`).toBeGreaterThanOrEqual(z.from) })
  it('keeps four line-ups apart', () => { for (const { t, s } of teams) { const l = lineups(s, seeded(5)); if (l) expect(new Set(l.flatMap(x => x.who)).size, t.id).toBe(16) } })
  it('prices five players a shelf, and somebody can afford a side', () => { let n = 0; for (const { t, s } of teams) { const l = shelves(s, seeded(4)); if (!l) continue; n++; const b = bestBuy(l); expect(new Set(l.flatMap(x => x.five.map(p => p.who))).size, t.id).toBe(l.length * 5); expect(b.l).toHaveLength(l.length); expect(b.l.reduce((c, p) => c + p.price, 0), t.id).toBeLessThanOrEqual(budget(l.length)); for (const x of l) for (const p of x.five) expect(p.pts, `${t.id} ${p.who}`).toBeLessThanOrEqual(20) } expect(n).toBeGreaterThan(150) })
  it('runs a race whose answer really leads', () => { let n = 0; for (const { t, s } of teams) { const x = race(s, seeded(6)); if (!x) continue; n++; for (const z of x.stops) { expect(new Set(z.o).size, t.id).toBe(4); const top = Math.max(...[...x.run.values()].map(l => l[z.to])); expect(x.run.get(z.a)![z.to], `${t.id} ${x.c.k}`).toBe(top); expect(z.at).toBeLessThan(z.to) } } expect(n).toBeGreaterThan(150) })
  it('finds games for any date, played on or near it', () => { const now = new Date(2026, 11, 31, 12); for (const t of ix.teams.filter(t => existsSync(`public/data/d/${t.id}.json`))) { const { l } = onDay(read('d/' + t.id), now); for (const g of l) { expect(typeof g.us, t.id).toBe('number'); const d = Math.abs(((g.date.getMonth() * 31 + g.date.getDate()) - (11 * 31 + 31))); expect(Math.min(d, 372 - d), t.id).toBeLessThan(10) } } })
})
