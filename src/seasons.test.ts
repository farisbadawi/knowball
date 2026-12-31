import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { Index, Lite } from './data'
import { seeded } from './quiz'
import { result, seasonLists, seasonQs, type Book, type Year } from './seasons'

const D = join(__dirname, '../public/data'), read = <T,>(p: string): T => JSON.parse(readFileSync(join(D, p), 'utf8')), ix = read<Index>('index.json'), withG = ix.teams.filter(t => t.gs)
const book = (id: string) => read<Book>(`g/${id}.json`), year = (id: string, y: number): Year => { const b = book(id), s = b.s.find(x => x.y === y)!; return read<Record<string, Year>>(`g/${id}.${s.f}.json`)[y] }
const names = (y: Year, l?: number[]) => (l ?? []).map(i => y.p[i][0])

describe('season files', () => {
  it('has a file for every team that says it has one, and nothing left over', () => {
    for (const t of withG) expect(existsSync(join(D, `g/${t.id}.json`)), t.id).toBe(true)
    const ids = new Set(withG.map(t => t.id)); for (const f of readdirSync(join(D, 'g'))) expect(ids.has(f.replace(/(\.\d+)?\.json$/, '')), f).toBe(true)
  })
  it('points only at people, opponents and competitions that exist', () => {
    const bad: string[] = []
    for (const t of withG) for (const f of readdirSync(join(D, 'g')).filter(f => f.startsWith(t.id + '.') && /\.\d+\.json$/.test(f) && f.replace(/\.\d+\.json$/, '') === t.id)) for (const [k, y] of Object.entries(read<Record<string, Year>>('g/' + f))) {
      const p = (i: unknown) => typeof i !== 'number' || i === -1 || !!y.p[i]
      for (const g of y.g) { const x = g[7] ?? {}; if (!y.c[g[1]] || !y.o[g[3]] || !/^\d{4}-\d\d-\d\d$/.test(g[0]) || ![...(x.l ?? []), ...(x.b ?? []), x.k ?? -1, ...(x.s ?? []).flatMap(s => [s[1], s[2]])].every(p)) bad.push(`${t.id} ${k} ${g[0]}`) }
      for (const [c, rows] of Object.entries(y.st ?? {})) if (!y.c[+c] || !rows.every(r => y.p[r[0]])) bad.push(`${t.id} ${k} table`)
    }
    expect(bad.slice(0, 5)).toEqual([])
  }, 120000)
  it('never lists more or fewer goals than the score', () => {
    const bad: string[] = []
    for (const t of withG.filter(t => t.sp === 'football')) for (const s of book(t.id).s.filter((_, i) => i % 5 === 0)) for (const g of year(t.id, s.y).g) { const x = g[7]; if (x?.s && x.s.length !== g[5] || x?.t && x.t.length !== g[6]) bad.push(`${t.id} ${s.y} ${g[0]}`) }
    expect(bad.slice(0, 5)).toEqual([])
  }, 120000)
})
describe('known results', () => {
  it('knows the Arsenal double of 1971', () => {
    const y = year('arsenal', 1970), f = y.g.find(g => y.c[g[1]] === 'FA Cup' && g[2] === 'Final')!
    expect([y.o[f[3]], f[5], f[6]]).toEqual(['Liverpool', 2, 1]); expect(names(y, f[7]!.l).sort()).toEqual(['Bob McNab', 'Bob Wilson', 'Charlie George', 'Frank McLintock', 'George Armstrong', 'George Graham', 'John Radford', 'Pat Rice', 'Peter Simpson', 'Peter Storey', 'Ray Kennedy'])
  })
  it('knows the unbeaten season', () => { const s = book('arsenal').s.find(s => s.y === 2003)!; expect([s.w, s.d, s.l, s.gf, s.ga]).toEqual([26, 12, 0, 73, 26]) })
  it('knows the 72 win Bulls', () => { const s = book('chicago-bulls').s.find(s => s.y === 1995)!; expect([s.w, s.l]).toEqual([72, 10]) })
  it('knows the 1966 final', () => { const y = year('nt-england', 1966), f = y.g.find(g => g[2] === 'Final')!; expect([y.o[f[3]], f[5], f[6]]).toEqual(['West Germany', 4, 2]); expect(names(y, f[7]!.l)).toContain('Bobby Moore') })
})
describe('season questions', () => {
  it('always has the right answer once among four different choices', () => {
    const r = seeded(7), bad: string[] = []; let n = 0
    for (const t of withG as Lite[]) { const b = book(t.id); for (const s of b.s.filter((_, i) => i % 17 === 3)) { const y = year(t.id, s.y); for (const q of seasonQs(t, b, s, y, r)) { n++; if (!q.o[q.a] || new Set(q.o).size !== q.o.length || q.o.length < 2 || /undefined|NaN|null/.test([q.q, q.why, ...q.o].join())) bad.push(`${q.id}: ${q.q} ${q.o.join('/')} ${q.why}`) }
      for (const l of seasonLists(t, b, s, y)) for (const n of new Set(l.rows.map(x => x.a))) if (l.rows.filter(x => x.a === n).length > Math.max(1, y.p.filter(p => p[0] === n).length)) bad.push(`${t.id} ${s.y} ${l.id} repeats a name`) } }
    expect(bad.slice(0, 6)).toEqual([]); expect(n).toBeGreaterThan(5000)
  }, 120000)
  it('reads a result the right way round', () => { expect(result(['2020-01-01', 0, '', 0, 0, 2, 1])).toBe('W'); expect(result(['2020-01-01', 0, '', 0, 0, 1, 1])).toBe('D') })
})
