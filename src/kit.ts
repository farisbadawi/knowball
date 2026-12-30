/** Shirts: eight garment shapes, a set of patterns, and a painter that draws them flat on a canvas. */
export type Kit = { shape: ShapeId; pattern: string; body: string; sleeve: string; trim: string; mark: string; num: string }
export type ShapeId = 'tee' | 'singlet' | 'gridiron' | 'button' | 'sweater' | 'suit' | 'polo' | 'tank' | 'rugby'
export const VW = 200, VH = 224

type Seg = ['L', number, number] | ['Q', number, number, number, number]
type Shape = { neck: [number, number]; front: number; back: number; S: [number, number]; sleeve: Seg[]; seam: [number, number]; A: [number, number]; side: Seg[]; cuff?: [number, number, number, number]; collar: 'crew' | 'vee' | 'polo' | 'stand' }

export const SHAPES: Record<ShapeId, Shape> = {
  tee: { neck: [78, 15], front: 46, back: 24, S: [49, 27], sleeve: [['Q', 35, 33, 30, 48], ['L', 9, 101], ['Q', 21, 111, 37, 112], ['L', 48, 84]], seam: [57, 52], A: [48, 84], side: [['Q', 52, 150, 48, 209], ['Q', 72, 215, 100, 215]], cuff: [9, 101, 37, 112], collar: 'crew' },
  singlet: { neck: [72, 13], front: 62, back: 34, S: [57, 16], sleeve: [], seam: [66, 62], A: [42, 88], side: [['Q', 47, 150, 43, 210], ['Q', 72, 215, 100, 215]], collar: 'vee' },
  gridiron: { neck: [78, 17], front: 42, back: 25, S: [40, 27], sleeve: [['Q', 22, 32, 17, 50], ['L', 5, 90], ['Q', 18, 99, 36, 99], ['L', 43, 84]], seam: [51, 52], A: [43, 84], side: [['Q', 46, 150, 42, 208], ['Q', 72, 212, 100, 212]], cuff: [5, 90, 36, 99], collar: 'vee' },
  button: { neck: [77, 15], front: 52, back: 24, S: [46, 27], sleeve: [['Q', 31, 33, 26, 50], ['L', 5, 116], ['Q', 18, 127, 35, 127], ['L', 47, 88]], seam: [54, 54], A: [47, 88], side: [['Q', 51, 150, 47, 198], ['Q', 52, 214, 76, 216], ['Q', 90, 217, 100, 217]], cuff: [5, 116, 35, 127], collar: 'vee' },
  sweater: { neck: [79, 17], front: 41, back: 25, S: [43, 28], sleeve: [['Q', 26, 34, 21, 56], ['L', 3, 182], ['Q', 14, 191, 30, 190], ['L', 45, 94]], seam: [51, 56], A: [45, 94], side: [['Q', 46, 152, 41, 209], ['Q', 70, 215, 100, 215]], cuff: [3, 182, 30, 190], collar: 'vee' },
  suit: { neck: [80, 14], front: 26, back: 18, S: [47, 27], sleeve: [['Q', 31, 33, 26, 54], ['L', 9, 190], ['Q', 19, 198, 33, 196], ['L', 48, 92]], seam: [55, 56], A: [48, 92], side: [['Q', 55, 150, 55, 208], ['Q', 76, 211, 100, 211]], cuff: [9, 190, 33, 196], collar: 'stand' },
  polo: { neck: [77, 14], front: 44, back: 22, S: [49, 27], sleeve: [['Q', 35, 33, 30, 48], ['L', 11, 97], ['Q', 23, 107, 39, 107], ['L', 49, 84]], seam: [57, 52], A: [49, 84], side: [['Q', 52, 150, 48, 209], ['Q', 72, 214, 100, 214]], cuff: [11, 97, 39, 107], collar: 'polo' },
  rugby: { neck: [77, 14], front: 40, back: 22, S: [46, 27], sleeve: [['Q', 31, 33, 26, 48], ['L', 8, 93], ['Q', 20, 103, 38, 104], ['L', 47, 84]], seam: [55, 52], A: [47, 84], side: [['Q', 51, 150, 47, 208], ['Q', 72, 213, 100, 213]], cuff: [8, 93, 38, 104], collar: 'polo' },
  tank: { neck: [71, 13], front: 52, back: 30, S: [61, 15], sleeve: [], seam: [70, 58], A: [49, 80], side: [['Q', 58, 122, 46, 210], ['Q', 72, 216, 100, 216]], collar: 'crew' }
}

const m = (x: number) => VW - x
const fwd = (segs: Seg[]) => segs.map(s => s[0] === 'L' ? `L${s[1]} ${s[2]}` : `Q${s[1]} ${s[2]} ${s[3]} ${s[4]}`).join('')
/** The same run of segments mirrored to the other half and walked backwards, from its end to `from`. */
const back = (from: [number, number], segs: Seg[]) => {
  const pts = [from, ...segs.map(s => (s[0] === 'L' ? [s[1], s[2]] : [s[3], s[4]]) as [number, number])]
  let d = ''
  for (let i = segs.length - 1; i >= 0; i--) { const s = segs[i], p = pts[i]; d += s[0] === 'L' ? `L${m(p[0])} ${p[1]}` : `Q${m(s[1])} ${s[2]} ${m(p[0])} ${p[1]}` }
  return d
}

export type Paths = { all: string; body: string; left: string; right: string; neckline: string; seams: string }
const cache = new Map<string, Paths>()
export function paths(id: ShapeId, side: 'front' | 'back'): Paths {
  const key = id + side; const hit = cache.get(key); if (hit) return hit
  const s = SHAPES[id], ny = side === 'front' ? s.front : s.back
  const [nx, nY] = s.neck, [sx, sy] = s.S, [ax, ay] = s.A
  const neck = s.collar === 'vee' && side === 'front' ? `L${m(nx)} ${nY}Q${m(nx) - 4} ${nY + (ny - nY) * .5} 100 ${ny}Q${nx + 4} ${nY + (ny - nY) * .5} ${nx} ${nY}` : `Q100 ${2 * ny - nY} ${nx} ${nY}`
  const neckline = s.collar === 'vee' && side === 'front' ? `M${m(nx)} ${nY}Q${m(nx) - 4} ${nY + (ny - nY) * .5} 100 ${ny}Q${nx + 4} ${nY + (ny - nY) * .5} ${nx} ${nY}` : `M${m(nx)} ${nY}Q100 ${2 * ny - nY} ${nx} ${nY}`
  const seamL = `Q${s.seam[0]} ${s.seam[1]} ${ax} ${ay}`, seamR = `Q${m(s.seam[0])} ${s.seam[1]} ${m(sx)} ${sy}`
  const body = `M${nx} ${nY}L${sx} ${sy}${seamL}${fwd(s.side)}${back(s.A, s.side)}${seamR}L${m(nx)} ${nY}${neck}Z`
  const left = s.sleeve.length ? `M${sx} ${sy}${fwd(s.sleeve)}Q${s.seam[0]} ${s.seam[1]} ${sx} ${sy}Z` : ''
  const right = s.sleeve.length ? `M${m(ax)} ${ay}${back(s.S, s.sleeve)}Q${m(s.seam[0])} ${s.seam[1]} ${m(ax)} ${ay}Z` : ''
  const all = s.sleeve.length ? `M${nx} ${nY}L${sx} ${sy}${fwd(s.sleeve)}${fwd(s.side)}${back(s.A, s.side)}${back(s.S, s.sleeve)}L${m(nx)} ${nY}${neck}Z` : body
  const seams = `M${sx} ${sy}${seamL}M${m(sx)} ${sy}Q${m(s.seam[0])} ${s.seam[1]} ${m(ax)} ${ay}`
  const out = { all, body, left, right, neckline, seams }
  cache.set(key, out); return out
}

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D
const rect = (c: Ctx, f: string, x: number, y: number, w: number, h: number) => { c.fillStyle = f; c.fillRect(x, y, w, h) }
const poly = (c: Ctx, f: string, p: number[]) => { c.fillStyle = f; c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); c.fill() }
const within = (c: Ctx, d: string, f: () => void) => { if (!d) return; c.save(); c.clip(new Path2D(d)); f(); c.restore() }
/** Draw across a sleeve in its own frame: u runs from the shoulder to the cuff. */
const sleeve = (c: Ctx, k: Kit, p: Paths, f: (len: number) => void) => {
  const s = SHAPES[k.shape]; if (!s.cuff) return
  const mx = (s.cuff[0] + s.cuff[2]) / 2, my = (s.cuff[1] + s.cuff[3]) / 2, ox = s.S[0] - 2, oy = s.S[1] + 12
  const len = Math.hypot(mx - ox, my - oy), a = Math.atan2(my - oy, mx - ox)
  within(c, p.left, () => { c.translate(ox, oy); c.rotate(a); f(len) })
  within(c, p.right, () => { c.translate(VW, 0); c.scale(-1, 1); c.translate(ox, oy); c.rotate(a); f(len) })
}

export type Print = { number?: string | number | null; name?: string | null }
export const FONT = '"Anybody Variable", "Arial Narrow", sans-serif'

export function paint(c: Ctx, k: Kit, side: 'front' | 'back', pr: Print = {}) {
  const s = SHAPES[k.shape], p = paths(k.shape, side), { body, sleeve: sl, trim, mark } = k
  const front = side === 'front'
  c.lineJoin = 'round'
  within(c, p.all, () => {
    rect(c, body, 0, 0, VW, VH)
    if (sl !== body) for (const d of [p.left, p.right]) if (d) { c.fillStyle = sl; c.fill(new Path2D(d)) }
    const inBody = (f: () => void) => within(c, p.body, f)
    const band = (len: number, u: number, w: number, col: string) => rect(c, col, len * u, -60, len * w, 120)
    switch (k.pattern) {
      case 'stripes': inBody(() => { for (let i = -3; i <= 3; i++) rect(c, mark, 100 + i * 31 - 7.75, 0, 15.5, VH) }); if (sl === body) sleeve(c, k, p, () => { rect(c, mark, 6, -7, 200, 13); rect(c, mark, 6, 22, 200, 13); rect(c, mark, 6, -36, 200, 13) }); break
      case 'pins': inBody(() => { for (let x = 5.5; x < VW; x += 9) rect(c, mark, x, 0, 1, VH) }); sleeve(c, k, p, () => { for (let y = -46; y < 60; y += 9) rect(c, mark, 0, y, 200, 1) }); break
      case 'hoops': for (let y = 36; y < VH; y += 36) rect(c, mark, 0, y, VW, 18); break
      case 'halves': inBody(() => rect(c, mark, front ? 100 : 0, 0, 100, VH)); if (sl === body) within(c, front ? p.right : p.left, () => rect(c, mark, 0, 0, VW, VH)); break
      case 'sash': inBody(() => poly(c, mark, front ? [150, 0, 186, 14, 52, 214, 20, 196] : [50, 0, 14, 14, 148, 214, 180, 196])); break
      case 'band': rect(c, mark, 0, 92, VW, 34); if (trim !== mark) { rect(c, trim, 0, 86, VW, 5); rect(c, trim, 0, 127, VW, 5) } break
      case 'centre': inBody(() => { const w = body === '#f8f8f6' ? 46 : 30; if (trim !== mark) rect(c, trim, 100 - w / 2 - 5, 0, w + 10, VH); rect(c, mark, 100 - w / 2, 0, w, VH) }); break
      case 'diagonal': inBody(() => poly(c, mark, front ? [40, 0, 200, 0, 200, 60, 30, 230, 0, 230, 0, 40] : [160, 0, 0, 0, 0, 60, 170, 230, 200, 230, 200, 40])); break
      case 'checks': for (let i = 0; i < 10; i++) for (let j = 0; j < 12; j++) if ((i + j) % 2) rect(c, mark, i * 20, j * 20 + 4, 20, 20); break
      case 'side': inBody(() => { for (const f of [0, 1]) { c.save(); if (f) { c.translate(VW, 0); c.scale(-1, 1) } poly(c, mark, [30, 70, 52, 88, 60, 140, 66, 224, 30, 224]); c.strokeStyle = trim; c.lineWidth = 2.6; c.beginPath(); c.moveTo(49, 84); c.quadraticCurveTo(60, 140, 66, 224); c.stroke(); c.restore() } }); break
      case 'bands':
        sleeve(c, k, p, len => { if (k.shape === 'sweater') { band(len, .5, .05, mark); band(len, .55, .16, trim); band(len, .71, .05, mark) } else { band(len, .38, .1, mark); band(len, .53, .16, trim); band(len, .74, .1, mark) } })
        if (k.shape === 'sweater') inBody(() => { rect(c, mark, 0, 172, VW, 5); rect(c, trim, 0, 177, VW, 17); rect(c, mark, 0, 194, VW, 5) })
        break
      case 'yoke': within(c, p.all, () => { c.fillStyle = mark; c.beginPath(); c.moveTo(0, 0); c.lineTo(200, 0); c.lineTo(200, 70); c.quadraticCurveTo(150, 40, 122, 62); c.lineTo(100, 66); c.lineTo(78, 62); c.quadraticCurveTo(50, 40, 0, 70); c.closePath(); c.fill(); if (trim !== mark) { c.strokeStyle = trim; c.lineWidth = 3; c.stroke() } }); break
      case 'tiger': sleeve(c, k, p, len => { for (let i = 0; i < 6; i++) poly(c, mark, [len * (.08 + i * .16), -40, len * (.17 + i * .16), -40, len * (.1 + i * .16), -4, len * (.04 + i * .16), 2]); for (let i = 0; i < 6; i++) poly(c, mark, [len * (.0 + i * .16), 44, len * (.09 + i * .16), 44, len * (.13 + i * .16), 8, len * (.1 + i * .16), 4]) }); break
      case 'piped': sleeve(c, k, p, len => { band(len, .8, .05, trim); band(len, .87, .05, mark) }); if (front) { rect(c, trim, 92.4, 30, 1.8, VH); rect(c, trim, 105.8, 30, 1.8, VH) } break
      case 'sunset': inBody(() => { ['#ffc629', '#f79a1f', '#d8361f', '#0c2340', '#d8361f', '#f79a1f', '#ffc629'].forEach((f, i) => rect(c, f, 0, 96 + i * 9.5, VW, 9.6)) }); sleeve(c, k, p, len => ['#ffc629', '#d8361f', '#0c2340'].forEach((f, i) => band(len, .55 + i * .12, .12, f))); break
      case 'suit':
        sleeve(c, k, p, () => { rect(c, mark, 0, -30, 220, 15); rect(c, trim, 0, -15, 220, 2) })
        inBody(() => { for (const f of [0, 1]) { c.save(); if (f) { c.translate(VW, 0); c.scale(-1, 1) } poly(c, mark, [40, 96, 56, 96, 66, 150, 60, 224, 40, 224]); c.restore() } rect(c, mark, 0, 186, VW, 12); rect(c, trim, 92, 184, 16, 16); if (front) for (const x of [58, 126]) { c.save(); c.globalAlpha = .9; rect(c, trim, x, 62, 16, 4); c.restore() } })
        break
    }
    // Cuffs, hems and edges.
    if (s.cuff && !['bands', 'tiger', 'suit'].includes(k.pattern)) sleeve(c, k, p, len => rect(c, trim, len * .93, -60, 40, 120))
    if (k.shape === 'singlet' || k.shape === 'tank') { c.strokeStyle = trim; c.lineWidth = 8; c.stroke(new Path2D(p.seams)) }
    if (k.shape === 'polo' || k.shape === 'rugby') if (front) { rect(c, k.shape === 'polo' ? body : trim, 94, 30, 12, 46); c.fillStyle = 'rgba(0,0,0,.16)'; c.fillRect(94, 30, .8, 46); c.fillRect(105.2, 30, .8, 46); for (const y of [52, 66]) { c.fillStyle = '#fff'; c.beginPath(); c.arc(100, y, 1.7, 0, 7); c.fill(); c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(99.4, y - .4, 1.2, .8) } }
    if (k.shape === 'button' && front) { c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(94, 40, .7, VH); for (let y = 62; y < 206; y += 27) { c.fillStyle = '#fff'; c.beginPath(); c.arc(100, y, 2, 0, 7); c.fill(); c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(99.2, y - .4, 1.6, .8) } }
    if (k.shape === 'suit' && front) { c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(99.4, 24, 1.2, 160); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(100.6, 24, .5, 160) }
    // Seams and hem stitching.
    c.strokeStyle = 'rgba(0,0,0,.22)'; c.lineWidth = .8; if (s.sleeve.length) c.stroke(new Path2D(p.seams))
    c.setLineDash([1.6, 1.2]); c.strokeStyle = 'rgba(0,0,0,.16)'; c.lineWidth = .6
    c.beginPath(); c.moveTo(38, 204); c.quadraticCurveTo(70, 210, 100, 210); c.quadraticCurveTo(130, 210, 162, 204); c.stroke(); c.setLineDash([])
    // Collar.
    if (s.collar === 'polo') { c.fillStyle = trim === body ? body : trim; const y = s.neck[1]; c.beginPath(); if (front) { c.moveTo(77, y - 4); c.quadraticCurveTo(82, 34, 100, 46); c.lineTo(88, 56); c.quadraticCurveTo(70, 42, 66, y + 2); c.closePath(); c.moveTo(123, y - 4); c.quadraticCurveTo(118, 34, 100, 46); c.lineTo(112, 56); c.quadraticCurveTo(130, 42, 134, y + 2); c.closePath() } else { c.moveTo(66, y - 2); c.quadraticCurveTo(100, 40, 134, y - 2); c.lineTo(134, y - 14); c.lineTo(66, y - 14); c.closePath() } c.fill(); c.strokeStyle = 'rgba(0,0,0,.2)'; c.lineWidth = .8; c.stroke() }
    else { c.strokeStyle = trim; c.lineWidth = s.collar === 'stand' ? 17 : k.shape === 'gridiron' ? 9 : 8; c.stroke(new Path2D(p.neckline)); c.strokeStyle = 'rgba(0,0,0,.2)'; c.lineWidth = .7; c.save(); c.setLineDash([1.6, 1.2]); c.translate(0, s.collar === 'stand' ? 9 : 5); c.stroke(new Path2D(p.neckline)); c.restore() }
    print(c, k, front, pr)
  })
}

/** Numbers and names, pressed on. An outline keeps them clear of stripes and checks. */
function print(c: Ctx, k: Kit, front: boolean, pr: Print) {
  const busy = ['stripes', 'hoops', 'checks', 'halves', 'sash', 'band', 'centre', 'diagonal', 'sunset'].includes(k.pattern)
  const edge = busy ? k.num === k.body || k.num === k.mark ? '#1b1b1f' : k.num.toLowerCase() > '#a' ? '#15151a' : '#ffffff' : null
  c.textAlign = 'center'; c.textBaseline = 'alphabetic'
  const text = (t: string, y: number, size: number, max: number, stretch: number, weight = 850) => {
    c.font = `${weight} ${size}px ${FONT}`
    ;(c as any).fontStretch = 'normal'
    c.save(); c.translate(100, y); c.scale(stretch, 1)
    const w = c.measureText(t).width; if (w * stretch > max) c.scale(max / (w * stretch), 1)
    if (edge) { c.strokeStyle = edge; c.lineWidth = size * .09; c.strokeText(t, 0, 0) }
    c.fillStyle = k.num; c.fillText(t, 0, 0); c.restore()
  }
  const n = pr.number == null || pr.number === '' ? null : String(pr.number)
  if (!front) {
    if (pr.name) text(pr.name.toUpperCase(), k.shape === 'singlet' || k.shape === 'tank' ? 66 : 63, 19, k.shape === 'singlet' || k.shape === 'tank' ? 66 : 90, .78, 800)
    if (n) text(n, pr.name ? 146 : 136, 88, 92, .7)
  } else if (n && (k.shape === 'gridiron' || k.shape === 'singlet')) text(n, k.shape === 'singlet' ? 138 : 136, k.shape === 'singlet' ? 60 : 78, 84, .72)
}
