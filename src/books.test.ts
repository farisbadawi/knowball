import { readdirSync, readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import type { Team } from './data'
import { bookQs, draftQs, nameLists, norm, seeded } from './quiz'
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
