import { describe, expect, it } from 'vitest'
import { dareTo, readDare, squares } from './link'
import { hash, reseed, roll, shuffle } from './quiz'
const back = (u: string) => readDare(u.split('?')[1])
describe('challenge links', () => {
  it('carry the deal, the score, the name and the eras there and back', () => { const d = { seed: 'k3f9ab', beat: 412, by: 'Sam', e: [1990, 2000] }; expect(back(dareTo('blind', 't', 'houston-rockets', d))).toEqual(d) })
  it('carry the day for a daily game', () => { expect(back(dareTo('today', 't', 'buffalo-bills', { seed: '2026-12-31', day: '2026-12-31', beat: 5 }))).toMatchObject({ day: '2026-12-31', seed: '2026-12-31', beat: 5 }) })
  it('ignore rubbish', () => { for (const q of ['', 'c=', 'c=<script>', 'c=' + 'a'.repeat(40), 'day=tomorrow', 'y=1990']) expect(readDare(q)).toBeNull(); const d = readDare('c=abc&b=-5&by=%3Cimg%20src=x%3E%3Cb%3E&e=x.1995.1990')!; expect(d.beat).toBeUndefined(); expect(d.by).not.toMatch(/[<>=]/); expect(d.e).toEqual([1990]) })
  it('deal the same cards from the same word, and others from another', () => { const l = Array.from({ length: 40 }, (_, i) => i), go = (w: string) => { reseed(w); return shuffle(l, roll).join() }; expect(go('a')).toBe(go('a')); expect(go('a')).not.toBe(go('b')); reseed(null); expect(hash('a')).toBe(hash('a')) })
  it('sum up a result without giving anything away', () => { expect(squares({ score: 2, of: 3, marks: [1, 0, 1] })).toBe('🟩🟥🟩'); for (const n of [0, 37, 64, 96, 100]) expect([...squares({ score: n, of: 100 })]).toHaveLength(10) })
})
