import { expect, it } from 'vitest'
import { block } from './block'
const pic = (b: ReturnType<typeof block>) => Array.from({ length: b!.h }, (_, j) => Array.from({ length: b!.w }, (_, i) => b!.at(i, j) ? '#' : '.').join(''))
it('keeps the holes in letters at the smallest size', () => { expect(pic(block('AR', 11, 7))).toEqual(['.###..####.', '#...#.#...#', '#...#.#...#', '#####.####.', '#...#.#..#.', '#...#.#...#', '#...#.#...#']) })
it('fits the space and says no when it cannot', () => { for (const [w, h] of [[60, 9], [71, 24], [130, 17]]) { const b = block('MANCHESTER', w, h)!; expect(b.w).toBeLessThanOrEqual(w); expect(b.h).toBeLessThanOrEqual(h) } expect(block('MANCHESTER', 40, 20)).toBe(null); expect(block('Atlético', 60, 12)).not.toBe(null) })
it('draws every letter and digit differently', () => { const all = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'].map(c => pic(block(c, 9, 14)).join('/')); expect(new Set(all).size).toBe(36) })
