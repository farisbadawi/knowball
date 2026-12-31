/** Your result as a picture you can post: the kit's own colours, a stitched hem and the number, big. Drawn here, sent nowhere. */
import { themeFor } from './data'
import { FONT, paint, type Kit } from './kit'
export type Card = { big: string; rows?: [string, string][]; note?: string }
export async function poster(kit: Kit, top: string, game: string, c: Card, squares: string, host: string): Promise<Blob | null> {
  const W = 1080, H = 1350, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d')!, t = themeFor(kit)
  await Promise.all([document.fonts.load('850 80px "Anybody Variable"'), document.fonts.load('600 40px "Hanken Grotesk Variable"')]).catch(() => [])
  const say = (s: string, px: number, y: number, o: { x?: number; w?: number; right?: boolean; body?: boolean; col?: string; wt?: number } = {}) => { const w = o.w ?? W - 160; let z = px; const set = () => { x.font = `${o.wt ?? (o.body ? 650 : 850)} ${z}px ${o.body ? '"Hanken Grotesk Variable", sans-serif' : FONT}` }; set(); while (x.measureText(s).width > w && z > 18) { z -= 2; set() } x.fillStyle = o.col ?? t.ink; x.textAlign = o.right ? 'right' : 'left'; x.fillText(s, o.x ?? 80, y); return z }
  x.fillStyle = t.wall; x.fillRect(0, 0, W, H)
  // cloth: a fine weave, and the shirt's own stripes if it has them
  if (/stripe|hoop|sash|half|pin/.test(kit.pattern)) { x.globalAlpha = .1; x.fillStyle = t.ink; for (let i = 0; i < 14; i++) /hoop/.test(kit.pattern) ? x.fillRect(0, i * 120, W, 60) : x.fillRect(i * 120, 0, 60, H); x.globalAlpha = 1 }
  x.globalAlpha = .07; x.fillStyle = '#000'; for (let i = 0; i < H; i += 6) x.fillRect(0, i, W, 2); for (let i = 0; i < W; i += 6) x.fillRect(i, 0, 2, H); x.globalAlpha = 1
  x.strokeStyle = t.ink; x.globalAlpha = .8; x.lineWidth = 5; x.setLineDash([22, 14]); x.strokeRect(36, 36, W - 72, H - 72); x.setLineDash([]); x.globalAlpha = 1
  say(top, 62, 142); say(game, 40, 200, { body: true })
  const rows = c.rows ?? [], big = rows.length > 6 ? 230 : 300, y0 = 250 + big * .82; x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowOffsetY = 10; say(c.big, big, y0); x.shadowColor = 'transparent'; x.shadowOffsetY = 0
  let y = y0 + 74; if (c.note) { say(c.note, 38, y, { body: true }); y += 40 } if (squares) { x.font = '46px sans-serif'; x.fillStyle = t.ink; x.textAlign = 'left'; for (const l of squares.split('\n')) { x.fillText(l, 76, y + 30); y += 62 } }
  // nothing to list: the shirt fills the space instead, with the score on its back
  if (!rows.length) { const n = /\d+/.exec(c.big)?.[0], k = Math.min(760, H - y - 60) / 236; x.save(); x.beginPath(); x.rect(39, 39, W - 78, H - 170); x.clip(); x.translate(W * .56, y + 20); x.rotate(-.09); x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 40; x.shadowOffsetY = 18; const s = document.createElement('canvas'); s.width = 220 * k; s.height = 250 * k; const z = s.getContext('2d')!; z.setTransform(k, 0, 0, k, 10 * k, 6 * k); paint(z, kit, 'back', { number: n ? +n : undefined, name: top.split(' ').pop() }); x.drawImage(s, -s.width / 2, 0); x.restore() }
  const room = H - 150 - y - 30, h = Math.min(92, room / Math.max(1, rows.length)); rows.forEach(([a, b], i) => { const at = y + 30 + i * h; x.globalAlpha = .35; x.fillStyle = t.ink; x.fillRect(80, at, W - 160, 3); x.globalAlpha = 1; say(a, Math.min(40, h * .5), at + h * .64, { body: true, w: 330, wt: 550 }); say(b, Math.min(46, h * .56), at + h * .66, { x: W - 80, right: true, w: 570 }) })
  say('Knowball', 46, H - 84); say(host, 30, H - 86, { body: true, x: W - 80, right: true, w: 560 })
  return new Promise(ok => cv.toBlob(ok, 'image/png'))
}
