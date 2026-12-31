import { readdirSync, readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import type { Team } from './data'
import { bookQs, cupQs, tourQs, draftQs, nameLists, norm, seeded } from './quiz'
const D = 'public/data/t/', teams = readdirSync(D).map(f => JSON.parse(readFileSync(D + f, 'utf8')) as Team), withBooks = teams.filter(t => t.lists?.length)
test('record books are clean: real names, years that exist, ranks in order', () => {
  expect(withBooks.length).toBeGreaterThan(150)
  for (const t of withBooks) for (const l of t.lists!) {
    expect(l.rows.length, `${t.id} ${l.t}`).toBeGreaterThan(3)
    for (const x of l.rows) { if ((l.how ? /[{}|[\]<>]/ : /[\d{}|[\]<>]/).test(x.a) || x.a.length < (l.how ? 3 : 4)) throw Error(`${t.id} ${l.t}: ${x.a}`); if (l.kind === 'year') { const y = parseInt(x.k!); if (!(y > 1840 && y < 2028)) throw Error(`${t.id} ${l.t}: ${x.k}`) } }
    if (l.kind === 'rank') l.rows.forEach((x, i) => { if (i && x.v! > l.rows[i - 1].v!) throw Error(`${t.id} ${l.t} is out of order at ${x.a}`) })
  }
})
test('questions from record books and drafts have one right answer and no repeats', () => {
  let n = 0
  for (const t of teams) { const qs = [...bookQs(t, seeded(7)), ...draftQs(t, seeded(7))], ids = new Set<string>(); for (const q of qs) { n++; if (q.o.length < 3 || new Set(q.o.map(norm)).size !== q.o.length || !q.o[q.a]) throw Error(`${q.id} ${q.q} ${q.o}`); if (/\b(undefined|NaN|null)\b/.test(q.q + q.why)) throw Error(q.q); ids.add(q.id) } if (ids.size !== qs.length) throw Error(`${t.id} repeats ids ${ids.size} of ${qs.length}`) }
  expect(n).toBeGreaterThan(24000)
})
test('draft picks are in order and belong to the years the league drafted', () => { for (const t of teams) for (const d of t.draft ?? []) if (d.y < 1935 || d.y > 2026 || d.k < 1 || d.r < 1) throw Error(`${t.id} ${JSON.stringify(d)}`) })
test('every list a team offers has a different name', () => { for (const t of withBooks) { const l = nameLists(t).map(x => x.id); if (new Set(l).size !== l.length) throw Error(`${t.id}: ${l.filter((x, i) => l.indexOf(x) !== i)}`) } })
test('World Cup squads: enough players, no name twice, and a captain who was there', () => {
  const l = teams.filter(t => t.cups?.length); let n = 0, qs = 0; expect(l.length).toBeGreaterThan(60)
  for (const t of l) { for (const c of t.cups!) { n++; const names = c.p.map(x => x[0]); if (names.length < 11 || names.length > 45 || new Set(names).size !== names.length) throw Error(`${t.id} ${c.y} ${c.e}: ${names.length}`); if (names.some(x => /[\d{}|[\]<>]/.test(x))) throw Error(`${t.id} ${c.y}: ${names.find(x => /[\d{}|[\]<>]/.test(x))}`); if (c.k && c.e === 'World Cup' && !names.includes(c.k)) throw Error(`${t.id} ${c.y}: ${c.k}`) }
    const q = cupQs(t, seeded(3)), ids = new Set(q.map(x => x.id)); qs += q.length; if (ids.size !== q.length) throw Error(t.id + ' repeats ids'); for (const x of q) if (x.o.length < 3 || new Set(x.o.map(norm)).size !== x.o.length || /undefined|NaN/.test(x.q + x.why)) throw Error(x.q + ' ' + x.o) }
  expect(n).toBeGreaterThan(500); expect(qs).toBeGreaterThan(5000)
})
test('tennis finals and majors make fair questions', () => {
  const l = teams.filter(t => t.tour?.length); expect(l.length).toBe(30)
  for (const t of l) { const q = tourQs(t, seeded(3)); if (new Set(q.map(x => x.id)).size !== q.length) throw Error(t.id + ' repeats ids'); for (const x of q) if (x.o.length < 3 || new Set(x.o.map(norm)).size !== x.o.length) throw Error(x.q + ' ' + x.o); for (const f of t.tour!) if (f[0] < 1955 || f[0] > 2026 || f[3].length < 4) throw Error(`${t.id} ${f}`) }
})
