import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { Index, Team } from './data'
import { chapters, deal, impostors, moments, NOTTHEN, pairSets, Squads, stages, type Mates } from './learn'
import { seeded } from './quiz'
import type { Book } from './seasons'
const J = <T,>(p: string) => JSON.parse(readFileSync('public/data/' + p, 'utf8')) as T, ix = J<Index>('index.json'), T = (id: string) => J<Team>(`t/${id}.json`), B = (id: string) => existsSync(`public/data/g/${id}.json`) ? J<Book>(`g/${id}.json`) : null, M = (id: string) => existsSync(`public/data/m/${id}.json`) ? new Squads(J<Mates>(`m/${id}.json`)) : null

describe('finish the story', () => {
  it('never leaves an answer readable in the text or the heading', () => {
    const bad: string[] = []; let n = 0
    for (const t of ix.teams) for (const c of chapters(T(t.id))) { n++; const left = c.paras.map(p => p.map(b => typeof b === 'string' ? b : '#').join('')).join(' '); for (const { a } of c.rows) { const w = a.split(' ').at(-1)!; if (new RegExp(`(?<![\\p{L}\\d/-])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\d/-]|s\\b)`, 'u').test(left + ' ' + c.h)) bad.push(`${t.id} ${c.id} ${a}`) } }
    expect(bad.slice(0, 6)).toEqual([]); expect(n).toBeGreaterThan(300)
  })
})
describe('timeline', () => { it('deals moments from different years', () => { const r = seeded(3); let ok = 0; for (const t of ix.teams) { const d = deal(moments(T(t.id), B(t.id)), 11, r); if (d.length) { ok++; expect(new Set(d.map(m => m.y)).size).toBe(d.length); expect(d.length).toBeGreaterThan(5) } } expect(ok).toBeGreaterThan(250) }) })
describe('timeline wording', () => { it('leaves out years a sentence only looks back to', () => { expect(NOTTHEN.test('It was the first winning season since ____, enough to earn an award.')).toBe(true); expect(NOTTHEN.test('In ____, the club moved to a new ground.')).toBe(false); expect(NOTTHEN.test('On June 20, ____, they played in Montevideo.')).toBe(false) }) })
describe('pass it on', () => {
  const q = M('arsenal')!, at = (n: string) => q.m.n.indexOf(n)
  it('knows who played together', () => { expect(q.shared(at('Thierry Henry'), at('Dennis Bergkamp')).length).toBeGreaterThan(5); expect(q.shared(at('Thierry Henry'), at('Bukayo Saka'))).toEqual([]) })
  it('finds a way between any two, with a shared season at every step', () => { const r = seeded(5); for (let k = 0; k < 20; k++) { const p = q.pair(2, r)!; expect(p).toBeTruthy(); p[2].slice(1).forEach((b, i) => expect(q.shared(p[2][i], b).length).toBeGreaterThan(0)) } })
})
describe('impostors', () => { it('really were not there, and the others were', () => { const r = seeded(9); for (const id of ['arsenal', 'chicago-bulls', 'new-york-yankees', 'toronto-maple-leafs', 'nt-brazil']) { const q = M(id)!, l = impostors(q, 8, r); expect(l.length).toBe(8); for (const x of l) x.who.forEach((n, i) => { const here = q.years.get(q.m.n.indexOf(n))!.includes(x.y); expect(here).toBe(i !== x.bad) }) } }) })
describe('every team that offers a game can fill it', () => { it('has rounds to play', () => { const bad: string[] = [], r = seeded(4); let n = 0; for (const t of ix.teams) { const h = t.gs?.[2] ?? ''; if (!h.includes('m')) continue; const q = M(t.id)!; if (!q.pair(1, r)) bad.push('pass ' + t.id); if (h.includes('i')) { n++; if (impostors(q, 8, r).length < 5) bad.push('impostor ' + t.id) } } expect(bad).toEqual([]); expect(n).toBeGreaterThan(180) }) })
describe('pairs', () => { it('has one right partner for each', () => { let n = 0; for (const t of ix.teams) for (const p of pairSets(T(t.id), B(t.id), seeded(2))) { n++; expect(new Set(p.l).size).toBe(6); expect(new Set(p.r).size).toBe(6) } expect(n).toBeGreaterThan(600) }) })
describe('the course', () => { it('covers a team in stages with no fact twice', () => { const t = ix.teams.find(t => t.id === 'arsenal')!, s = stages(T('arsenal'), t, ix, B('arsenal')); expect(s.length).toBeGreaterThan(15); const ids = s.flatMap(x => x.qs.map(q => q.id)); expect(new Set(ids).size).toBe(ids.length); console.log(s.map(x => `${x.t} ${x.qs.length}`).join(', ')) }) })
