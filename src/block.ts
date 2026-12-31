/** A block alphabet for card displays. Each letter is five columns by seven rows that can be made wider and taller without losing its holes. */
const G: Record<string, string> = {
  A: '.###.#...##...#######...##...##...#', B: '####.#...##...#####.#...##...#####.', C: '.#####....#....#....#....#.....####', D: '####.#...##...##...##...##...#####.', E: '######....#....####.#....#....#####', F: '######....#....####.#....#....#....',
  G: '.#####....#....#..###...##...#.####', H: '#...##...##...#######...##...##...#', I: '#', J: '....#....#....#....##...##...#.###.', K: '#...##...##..#.###..#..#.#...##...#', L: '#....#....#....#....#....#....#####', M: '#...###.###.#.##.#.##...##...##...#',
  N: '#...##...###..##.#.##..###...##...#', O: '.###.#...##...##...##...##...#.###.', P: '####.#...##...#####.#....#....#....', Q: '.###.#...##...##...##.#.##..#..##.#', R: '####.#...##...#####.#..#.#...##...#', S: '.#####....#.....###.....#....#####.',
  T: '#####..#....#....#....#....#....#..', U: '#...##...##...##...##...##...#.###.', V: '#...##...##...##...##...#.#.#...#..', W: '#...##...##...##.#.##.#.###.###...#', X: '#...##...#.#.#...#...#.#.#...##...#', Y: '#...##...#.#.#...#....#....#....#..', Z: '#####....#...#...#...#...#....#####',
  0: '.###.#...##..###.#.###..##...#.###.', 1: '.##..', 2: '.###.#...#....#..##..#...#....#####', 3: '####.....#....#.###.....#....#####.', 4: '#...##...##...######....#....#....#', 5: '######....#....####.....#....#####.', 6: '.#####....#....####.#...##...#.###.', 7: '#####....#....#...#...#....#....#..',
  8: '.###.#...##...#.###.#...##...#.###.', 9: '.###.#...##...#.####....#....#####.', '-': '...............#####...............', '&': '.##..#..#.#.#...#...#.#.##..#..##.#', '/': '....#....#...#...#...#...#....#....', '.': '.', "'": "'",
}
const STEM = 'TY', bare = (s: string) => s.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/Ø/g, 'O').replace(/Ł/g, 'L').replace(/ẞ|ß/g, 'SS')
const stroke = (w: number) => Math.max(1, Math.min(Math.round(w * .28), Math.floor((w - 3) / 2)))
const cols = (ch: string, w: number): number[] => {
  const t = stroke(w); if (STEM.includes(ch)) { const b = (w - t) % 2 ? t + 1 : t, side = (w - b) / 2, o = Math.max(1, Math.ceil(side / 2)); return [o, side - o, b, side - o, o] }
  const n = w - 2 * t, a = Math.max(1, Math.floor((n + 1) / 3)); return [t, a, n - 2 * a, a, t]
}
const rows = (h: number, w: number) => { const t = Math.max(1, Math.min(stroke(w), Math.floor((h - 4) / 3))), n = h - 3 * t, c = [0, 1, 2, 3].map(i => Math.floor(n / 4) + ([0, 3, 1, 2].indexOf(i) < n % 4 ? 1 : 0)); return [t, c[0], c[1], t, c[2], c[3], t] }
const wide = (ch: string, w: number) => ch === ' ' ? Math.max(2, Math.round(w * .45)) : ch === 'I' || ch === '.' || ch === "'" ? stroke(w) : ch === '1' ? stroke(w) + Math.max(1, Math.round(w * .2)) : w
const gapOf = (w: number) => Math.max(1, Math.round(w * .15))
const length = (s: string, w: number) => [...s].reduce((n, c) => n + wide(c, w) + gapOf(w), -gapOf(w))

export type Block = { w: number; h: number; wide: number; at: (i: number, j: number) => boolean }
/** The biggest version of these words that fits in this many cards. */
export function block(text: string, W: number, H: number): Block | null {
  const s = bare(text); if (!s || H < 7) return null; let w = 5; if (length(s, w) > W) return null; while (w < H * .95 && length(s, w + 1) <= W) w++
  const h = Math.min(Math.floor(H), Math.round(w * 2.5)), total = length(s, w), grid = new Uint8Array(total * h), rs = rows(h, w); let x = 0
  const box = (x0: number, y0: number, a: number, b: number) => { for (let j = y0; j < y0 + b; j++) for (let i = x0; i < x0 + a; i++) if (i >= 0 && i < total && j >= 0 && j < h) grid[j * total + i] = 1 }
  for (const c of s) {
    const cw = wide(c, w), t = stroke(w), g = G[c]
    if (c === 'I') box(x, 0, t, h); else if (c === '.') box(x, h - t, t, t); else if (c === "'") box(x, 0, t, Math.ceil(h * .28)); else if (c === '1') { box(x + cw - t, 0, t, h); box(x, rs[0], cw - t, Math.max(1, t)) }
    else if (g?.length === 35) { const cs = cols(c, w); let y = 0; for (let r = 0; r < 7; r++) { let u = x; for (let k = 0; k < 5; k++) { if (g[r * 5 + k] === '#') box(u, y, cs[k], rs[r]); u += cs[k] } y += rs[r] } }
    x += cw + gapOf(w)
  }
  return { w: total, h, wide: w, at: (i, j) => i >= 0 && j >= 0 && i < total && j < h && grid[j * total + i] === 1 }
}
