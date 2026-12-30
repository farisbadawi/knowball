import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { accepts, bank, choose, events, km, listBank, match, nameLists, nearNumbers, nearYears, norm, seeded, sentences, sportLists, tell } from './quiz'
import type { Index, SportData, Team } from './data'
const J = <T,>(p: string) => JSON.parse(readFileSync('public/data/' + p, 'utf8')) as T
const idx = J<Index>('index.json'), teams = readdirSync('public/data/t').map(f => J<Team>('t/' + f)), sports = readdirSync('public/data/s').map(f => [f.replace('.json', ''), J<SportData>('s/' + f)] as const)

describe('answers', () => {
  it('forgives accents, punctuation and first names', () => {
    expect(accepts('Mesut Özil')).toContain('ozil'); expect(accepts("Shaquille O'Neal")).toContain('oneal'); expect(accepts('Virgil van Dijk')).toContain('van dijk'); expect(accepts('Ken Griffey Jr.')).toContain('griffey')
    expect(accepts('Manchester United')).toContain('man utd'); expect(accepts('Manchester United')).toContain('manchester'); expect(accepts('Boston Celtics')).toContain('celtics')
  })
  it('fills every row a name fits', () => { const rows = [{ a: 'Spain' }, { a: 'Italy' }, { a: 'Spain' }]; expect(match(rows, 'spain', new Set())).toEqual([0, 2]); expect(match(rows, 'spain', new Set([0]))).toEqual([2]) })
  it('does not accept a first name or a common word', () => { expect(accepts('Cristiano Ronaldo')).not.toContain('cristiano'); expect(accepts('Manchester City')).not.toContain('manchester united') })
})
describe('numbers', () => {
  it('gives three different wrong numbers', () => { const r = seeded(1); for (const v of [1, 2, 3, 7, 14, 90, 411, 2297, 60338, 24.3]) { const n = nearNumbers(v, r); expect(n.length).toBe(3); expect(new Set(n).size).toBe(3); expect(n).not.toContain(String(v)) } })
  it('never offers another right year', () => { const r = seeded(2); for (let i = 0; i < 200; i++) expect(nearYears(2004, r, [2002, 1998, 2003])).not.toContain('2002') })
  it('measures distance', () => expect(Math.round(km([51.555, -.1083], [53.4631, -2.2913]))).toBeGreaterThan(250))
})
describe('every team', () => {
  it('makes sound questions', () => {
    const thin: string[] = []; let total = 0
    for (const t of teams) {
      const b = bank(t, idx.teams, seeded(7)); total += b.length; if (b.length < 20) thin.push(`${t.id} ${b.length}`)
      expect(new Set(b.map(q => q.id)).size).toBe(b.length)
      for (const q of b) { expect(q.o.length, q.q).toBe(4); expect(new Set(q.o.map(norm)).size, q.id + q.o).toBe(4); expect(q.a).toBeGreaterThanOrEqual(0); expect(q.q + q.why + q.o, q.id).not.toMatch(/undefined|\bnull\b|NaN|[\u2013\u2014]|&\w+;|\{\{|\[\[/) }
    }
    console.log('team questions', total, 'thin:', thin.join(', ')); expect(thin.length).toBeLessThan(12)
  })
  it('names every trophy', () => { for (const t of teams) for (const h of t.honours) expect(h.n, t.id).not.toMatch(/^(champions?|winners?|promoted|play-?off.*|titles?)$|^\W|\|/i) })
  it('makes lists that can be completed', () => { for (const t of teams) for (const l of nameLists(t)) { const got = new Set<number>(); for (const x of l.rows) for (const i of match(l.rows, x.a, got, l.years)) got.add(i); expect(got.size, t.id + l.id).toBe(l.rows.length) } })
  it('finds dated events with one year each', () => { const n = teams.map(t => events(t).length); expect(n.reduce((a, b) => a + b)).toBeGreaterThan(2500) })
})
if (process.env.SHOW) it('shows samples', () => { const r = seeded(+process.env.SHOW!); for (const id of process.env.IDS!.split(',')) { const t = teams.find(t => t.id === id)!, b = bank(t, idx.teams, r); console.log('\n## ' + id + ' ' + b.length + '\n' + choose(b, 14, () => ({ box: 0, due: 0, missed: false }), r).map(q => q.q + '\n   ' + q.o.map((o, i) => i === q.a ? '[' + o + ']' : o).join(' / ') + '\n   ' + q.why).join('\n')) } for (const [s, d] of sports.slice(0, 4)) console.log('\n## ' + s + '\n' + choose(listBank(s as never, d.lists, r), 6, () => ({ box: 0, due: 0, missed: false }), r).map(q => q.q + ' ' + q.o.join(' / ') + ' => ' + q.why).join('\n')) })

describe('every sport', () => {
  it('makes sound questions and lists', () => {
    let n = 0
    for (const [s, d] of sports) { const b = listBank(s as never, d.lists, seeded(3)); n += b.length; for (const q of b) { expect(new Set(q.o.map(norm)).size, q.id).toBe(4); expect(q.q + q.why, q.id).not.toMatch(/undefined|NaN|[\u2013\u2014]/) } for (const l of sportLists(d.lists)) expect(l.rows.length, l.id).toBeGreaterThan(4) }
    console.log('sport questions', n); expect(n).toBeGreaterThan(2000)
  })
})
describe('what to ask next', () => {
  it('brings back misses and mixes topics', () => {
    const b = bank(teams.find(t => t.id === 'arsenal')!, idx.teams, seeded(5)), miss = b[3].id, got = choose(b, 10, id => ({ box: 0, due: 0, missed: id === miss }), seeded(6))
    expect(got.length).toBe(10); expect(got.some(q => q.id === miss)).toBe(true); expect(new Set(got.map(q => q.topic)).size).toBeGreaterThan(2)
  })
})

describe('the story behind an answer', () => {
  it('splits prose without breaking at initials', () => expect(sentences('He joined St. Louis in 1990. J. R. Smith left. It rained.')).toEqual(['He joined St. Louis in 1990.', 'J. R. Smith left.', 'It rained.']))
  it('finds a sentence that names the answer or its year', () => {
    let hit = 0, all = 0; const show: string[] = []
    for (const t of teams.filter((_, i) => i % 6 === 0 || i === 20)) for (const q of bank(t, idx.teams, seeded(3))) { all++; const s = tell(t, q); if (!s) continue; hit++; expect(s.length).toBeLessThan(290); expect(q.why).not.toContain(s); if (/^(1[89]|20)\d\d$/.test(q.o[q.a])) expect(s).toContain(q.o[q.a]); if (hit % 97 === 0) show.push(`${q.q} [${q.o[q.a]}]\n     ${s}`) }
    if (process.env.SHOW) console.log(hit, 'of', all, '\n' + show.join('\n')); expect(hit / all).toBeGreaterThan(.05)
  })
})
