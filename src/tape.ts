/** Ticker tape: torn paper and streamers thrown from the stand. One canvas, and it only exists while paper is in the air. */
type Bit = { x: number; y: number; vx: number; vy: number; w: number; h: number; rot: number; spin: number; flip: number; rate: number; c: string; tail?: [number, number][]; sway: number }
let cv: HTMLCanvasElement | null = null, bits: Bit[] = [], raf = 0, last = 0
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const tick = (t: number) => {
  const c = cv!, x = c.getContext('2d')!, dt = Math.min(.033, (t - last) / 1000 || .016), d = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight; last = t
  if (c.width !== Math.round(W * d) || c.height !== Math.round(H * d)) { c.width = Math.round(W * d); c.height = Math.round(H * d) } x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, W, H)
  for (const b of bits) {
    b.flip += b.rate * dt; b.rot += b.spin * dt; const drag = Math.exp(-(b.tail ? 1.5 : 2.5) * dt); b.vx = b.vx * drag + Math.sin(b.flip * .5 + b.sway) * 46 * dt; b.vy = b.vy * drag + (b.tail ? 560 : 760) * dt; b.x += b.vx * dt; b.y += b.vy * dt
    if (b.tail) {
      const [hx, hy] = b.tail[0]; if (Math.hypot(b.x - hx, b.y - hy) > 11) { b.tail.unshift([b.x, b.y]); if (b.tail.length > 24) b.tail.pop() }
      const pt = (i: number): [number, number] => { const [u, v] = i ? b.tail![i] : [b.x, b.y], k = Math.min(9, i * .9); return [u + Math.sin(i * .62 + b.flip * .7) * k, v + Math.cos(i * .62 + b.flip * .7) * k * .6] }
      x.strokeStyle = b.c; x.lineWidth = b.w; x.lineCap = 'round'; x.beginPath(); x.moveTo(...pt(0)); for (let i = 1; i < b.tail.length - 1; i++) { const p = pt(i), q = pt(i + 1); x.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2) } x.stroke()
    } else { const s = Math.cos(b.flip); x.save(); x.translate(b.x, b.y); x.rotate(b.rot); x.scale(1, s); x.fillStyle = b.c; x.fillRect(-b.w / 2, -b.h / 2, b.w, b.h); x.fillStyle = s > 0 ? 'rgb(255 255 255/.14)' : 'rgb(0 0 0/.16)'; x.fillRect(-b.w / 2, -b.h / 2, b.w, b.h); x.restore() }
  }
  bits = bits.filter(b => (b.tail ? b.tail.at(-1)![1] : b.y) < H + 30)
  if (bits.length) raf = requestAnimationFrame(tick); else { raf = 0; c.remove(); cv = null }
}
const launch = (more: Bit[]) => { if (calm() || !more.length) return; bits = [...bits, ...more].slice(-520); if (!cv) { cv = document.createElement('canvas'); cv.className = 'tapeair'; cv.setAttribute('aria-hidden', 'true'); document.body.append(cv) } if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick) } }
const R = (a: number, b: number) => a + Math.random() * (b - a)
const scrap = (x: number, y: number, vx: number, vy: number, cs: string[]): Bit => ({ x, y, vx, vy, w: R(6, 11), h: R(9, 17), rot: R(0, 6.3), spin: R(-4, 4), flip: R(0, 6.3), rate: R(6, 15), c: cs[Math.floor(Math.random() * cs.length)], sway: R(0, 6.3) })
/** A handful thrown up from one spot. */
export const toss = (x: number, y: number, n: number, cs: string[]) => launch(Array.from({ length: n }, () => { const a = R(-2.7, -.44), v = R(260, 860); return scrap(x + R(-20, 20), y + R(-10, 10), Math.cos(a) * v, Math.sin(a) * v, cs) }))
/** The whole stand lets go: paper from above, streamers from both sides. */
export const shower = (n: number, cs: string[]) => { const W = innerWidth, H = innerHeight; launch([...Array.from({ length: n }, () => scrap(R(0, W), R(-H * .9, -10), R(-60, 60), R(40, 240), cs)), ...Array.from({ length: Math.round(n / 13 * Math.min(1, W / 1100 + .15)) }, (_, i): Bit => { const left = i % 2 === 0; return { ...scrap(left ? -10 : W + 10, H * R(.35, .8), (left ? 1 : -1) * R(380, 1000), R(-900, -480), cs), w: R(3, 5), rate: R(5, 9), tail: [[left ? -10 : W + 10, H * .6]] } })]) }
