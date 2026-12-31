import { existsSync, readFileSync } from 'node:fs'
import { describe, it } from 'vitest'
import type { Index } from './data'
import { seeded } from './quiz'
import { bingo, blinds, claims, curves, cuts, decade, eraStats, hidden, lineups, overs, race, shelves, spin, statCards, whose, zeros, type Stats } from './stats'

const read = <T>(p: string): T => JSON.parse(readFileSync('public/data/' + p + '.json', 'utf8')), ix = read<Index>('index')
const teams = ix.teams.filter(t => existsSync(`public/data/p/${t.id}.json`)).map(t => ({ t, s: read<Stats>('p/' + t.id) }))
describe('the number games', () => {
  it.each([0, 1, 2, 3, 4, 5, 6, 7])('survive any single decade, part %i', async part => {
    const got: Record<string, Record<string, number>> = {}
    for (const { t, s } of teams.filter((_, i) => i % 8 === part)) {
      await new Promise(done => setImmediate(done)) // lets the test runner report in on a busy machine
      const g = got[t.lg + '/' + t.kd] ??= { teams: 0 }; g.teams++
      for (const d of [0, ...new Set(Object.keys(s.y).map(y => decade(+y)))]) {
        const e = d ? eraStats(s, [d]) : s, r = seeded(2), has = { stats: statCards(e, 5, r).length > 2, whose: whose(e, 5, r).length > 2, curve: curves(e, 6, r).length > 3, over: overs(e, 40, r).length > 11, zero: zeros(e).length > 0, bingo: !!bingo(e, r), fifteen: !!shelves(e, r), race: !!race(e, r), deep: cuts(e, 5, r).length > 3, spin: !!spin(e, r), blind: blinds(e, 2, r).length > 0, hot: !!hidden(e, r), fake: claims(e, null, t.n, 60, r).length > 14, four: !!lineups(e, r) }
        for (const [k, v] of Object.entries(has)) if (v) g[(d ? 'dec ' : '') + k] = (g[(d ? 'dec ' : '') + k] ?? 0) + 1; if (d) g.decades = (g.decades ?? 0) + 1
      }
    }
    if (process.env.SHOW) console.log(Object.entries(got).map(([k, v]) => k + ' ' + JSON.stringify(v).replace(/"/g, '')).join('\n'))
  })
})
