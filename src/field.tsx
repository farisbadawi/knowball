/** A pitch, court, rink or diamond painted on the wall in perspective, with real shirts standing on it. */
import { useMemo, type CSSProperties } from 'react'
import type { Kit } from './kit'
import { Shirt } from './shirt'
import { surname } from './data'
import type { Kind } from './seasons'

type UV = [number, number]
const W = 1000, F = 1.75, near = .97
/** Across and up the field, as a place on the page. Things further away are smaller. */
const depth = (v: number) => F / (F + v)
const at = ([u, v]: UV, H: number): [number, number, number] => { const s = depth(v), far = depth(1), y = (s - far) / (1 - far); return [W / 2 + (u - .5) * W * near * s, H * (.07 + .9 * y), s] }
const arc = (cx: number, cy: number, rx: number, ry: number, a: number, b: number, n = 40): UV[] => Array.from({ length: n + 1 }, (_, i) => { const t = (a + (b - a) * i / n) * Math.PI / 180; return [cx + rx * Math.cos(t), cy + ry * Math.sin(t)] })
const box = (a: number, b: number, c: number, d: number): UV[] => [[a, b], [c, b], [c, d], [a, d], [a, b]]
const FOOT: UV[][] = [box(0, 0, 1, 1), [[0, .5], [1, .5]], arc(.5, .5, .135, .087, 0, 360), box(.2035, 0, .7965, .157), box(.3655, 0, .6345, .052), box(.2035, .843, .7965, 1), box(.3655, .948, .6345, 1), arc(.5, .105, .135, .087, 38, 142), arc(.5, .895, .135, .087, 218, 322)]
const LINES: Record<string, UV[][]> = {
  football: FOOT, nation: FOOT, rugby: [box(0, 0, 1, 1), [[0, .5], [1, .5]], [[0, .08], [1, .08]], [[0, .92], [1, .92]], [[0, .28], [1, .28]], [[0, .72], [1, .72]]],
  basketball: [box(0, 0, 1, 1), box(.34, .6, .66, 1), arc(.5, .6, .12, .128, 180, 360), [[.06, 1], [.06, .7], ...arc(.5, .888, .475, .505, 202, 338).map(([u, v]) => [Math.max(.06, Math.min(.94, u)), v] as UV), [.94, .7], [.94, 1]], arc(.5, 0, .12, .128, 0, 180), arc(.5, .888, .016, .017, 0, 360), [[.44, .915], [.56, .915]]],
  baseball: [[[.5, .06], [0, .56]], [[.5, .06], [1, .56]], arc(.5, .5, .5, .5, 7, 173), [[.5, .06], [.71, .27], [.5, .48], [.29, .27], [.5, .06]], arc(.5, .27, .33, .3, -10, 190), arc(.5, .27, .035, .03, 0, 360)],
  'american-football': [box(0, 0, 1, 1), ...Array.from({ length: 9 }, (_, i) => [[0, (i + 1) / 10], [1, (i + 1) / 10]] as UV[]), ...Array.from({ length: 19 }, (_, i) => [[.37, (i + 1) / 20], [.39, (i + 1) / 20]] as UV[]), ...Array.from({ length: 19 }, (_, i) => [[.61, (i + 1) / 20], [.63, (i + 1) / 20]] as UV[])],
  hockey: [[...arc(.2, .14, .2, .14, 180, 270, 10), ...arc(.8, .14, .2, .14, 270, 360, 10), ...arc(.8, .86, .2, .14, 0, 90, 10), ...arc(.2, .86, .2, .14, 90, 180, 10), [0, .14]], [[0, .5], [1, .5]], [[0, .37], [1, .37]], [[0, .63], [1, .63]], [[.03, .07], [.97, .07]], [[.03, .93], [.97, .93]], arc(.5, .5, .17, .075, 0, 360), arc(.24, .2, .15, .07, 0, 360), arc(.76, .2, .15, .07, 0, 360), arc(.24, .8, .15, .07, 0, 360), arc(.76, .8, .15, .07, 0, 360), arc(.5, .07, .06, .035, 0, 180)],
  racing: [[[.16, 0], [.16, 1]], [[.84, 0], [.84, 1]], [[.16, .93], [.84, .93]], [[.16, .97], [.84, .97]], ...Array.from({ length: 12 }, (_, i) => [[.16 + (i + .5) * .0567, .93], [.16 + (i + .5) * .0567, .97]] as UV[]), ...([[.24, .74], [.56, .56], [.24, .38], [.56, .2], [.24, .02]] as UV[]).map(([u, v]) => [[u, v], [u, v + .1], [u + .2, v + .1], [u + .2, v]] as UV[])],
  cricket: [arc(.5, .5, .5, .5, 0, 360, 70), arc(.5, .5, .27, .29, 0, 360, 60), box(.475, .39, .525, .61)],
}
const spread = (n: number, w = .8): number[] => n === 1 ? [.5] : Array.from({ length: n }, (_, i) => .5 - w / 2 + w * i / (n - 1))
const BASE: Record<string, UV> = { 1: [.5, .27], 2: [.5, .03], 3: [.8, .3], 4: [.655, .5], 5: [.2, .3], 6: [.345, .5], 7: [.13, .68], 8: [.5, .9], 9: [.87, .68], D: [.9, .05], P: [.5, .27] }
const NFL: Record<string, UV[]> = { LT: [[.2, .47]], LG: [[.35, .5]], C: [[.5, .51]], RG: [[.65, .5]], RT: [[.8, .47]], TE: [[.95, .44]], QB: [[.5, .25]], RB: [[.5, .03]], WR: [[.03, .72], [.97, .72], [.1, .27]] }
/** Where each man stands, in the order the file lists them. */
export function places(kind: Kind, n: number, form?: string, tags?: string[]): UV[] {
  if (kind === 'racing') return [[.34, .77], [.66, .59], [.34, .41], [.66, .23], [.34, .05]].slice(0, n) as UV[]
  if (n <= 5 && kind !== 'basketball' && kind !== 'baseball' && kind !== 'american-football') return [[.5, .74], [.2, .55], [.8, .55], [.32, .2], [.68, .2]].slice(0, n) as UV[]
  if (kind === 'basketball') return [[.5, .14], [.13, .36], [.87, .42], [.27, .66], [.66, .8]].slice(0, n) as UV[]
  if (kind === 'baseball' && form) return [...form].map(c => BASE[c] ?? BASE.D)
  if (kind === 'american-football' && tags) {
    if (tags.some(t => t in NFL)) { const k: Record<string, number> = {}; return tags.map(t => { const l = NFL[t] ?? [[.5, .4]], i = k[t] = (k[t] ?? -1) + 1; return l[Math.min(i, l.length - 1)] }) }
    const rows = ['0', '1', '2'].map(r => tags.filter(t => t === r).length), seen = [0, 0, 0]; return tags.map(t => { const r = +t; return [spread(rows[r], [.42, .72, .84][r])[seen[r]++], [.08, .4, .76][r]] })
  }
  if (kind === 'hockey') return [[.5, .04], [.26, .3], [.74, .3], [.2, .66], [.5, .72], [.8, .66]].slice(0, n) as UV[]
  if (kind === 'football' || kind === 'nation') { const d = [...(form ?? '')].map(Number); if (d.reduce((a, b) => a + b, 0) === n - 1) { const out: UV[] = [[.5, .025]]; d.forEach((k, i) => { const v = .22 + (i / Math.max(1, d.length - 1)) * .64; for (const u of spread(k, k > 4 ? .88 : k > 3 ? .84 : k > 2 ? .64 : .36)) out.push([u, v - (k > 3 ? (.5 - Math.abs(u - .5)) * .07 : 0)]) }); return out } }
  const rows = n > 8 ? [Math.floor(n / 3), Math.ceil(n / 3), n - Math.floor(n / 3) - Math.ceil(n / 3)] : [n]; const out: UV[] = []; rows.forEach((k, i) => spread(k, .8).forEach(u => out.push([u, .08 + i * .36]))); return out
}
/** no is a real shirt number and nothing else. A figure such as points goes in sub, under the name. */
export type Man = { n: string; no?: number; sub?: string; on?: boolean; hint?: string; just?: boolean; missed?: boolean; c?: boolean }
export function Field({ kit, kind, men, form, tags, label, onPick }: { kit: Kit; kind: Kind; men: Man[]; form?: string; tags?: string[]; label?: string; onPick?: (i: number) => void }) {
  const tall = matchMedia('(max-width: 860px)').matches ? 1.42 : 1, H = (kind === 'basketball' || kind === 'racing' ? 760 : kind === 'hockey' ? 860 : 900) * tall, spots = useMemo(() => places(kind, men.length, form, tags), [kind, men.length, form, tags?.join()]), size = kind === 'basketball' || kind === 'racing' ? 21 : kind === 'hockey' ? 18 : kind === 'baseball' ? 14.5 : 14
  const path = (l: UV[]) => l.flatMap(([u, v], i) => { const n = i ? Math.max(1, Math.round(Math.abs(v - l[i - 1][1]) * 12)) : 1; return Array.from({ length: n }, (_, k) => { const t = (k + 1) / n, p = i ? l[i - 1] : [u, v]; return at([p[0] + (u - p[0]) * t, p[1] + (v - p[1]) * t], H) }) }).map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('')
  const lines = useMemo(() => (LINES[kind] ?? FOOT).map(path), [kind, H]), mown = useMemo(() => kind === 'basketball' || kind === 'hockey' ? [path(kind === 'hockey' ? LINES.hockey[0] : box(0, 0, 1, 1))] : kind === 'racing' ? [path(box(.16, 0, .84, 1))] : kind === 'cricket' ? [path(LINES.cricket[0])] : kind === 'baseball' ? [path([[.5, .02], ...arc(.5, .5, .5, .5, 7, 173), [.5, .02]])] : Array.from({ length: 5 }, (_, i) => path(box(0, i / 5, 1, i / 5 + .1))), [kind, H])
  // names go in a layer of their own above every shirt, and a long name shrinks before it runs into the one beside it
  const spot = men.map((_, i) => at(spots[i] ?? [.5, .5], H)), tag = (m: Man) => m.on !== false ? surname(m.n) + (m.c ? ' (c)' : '') : m.hint || ' ', big = tall > 1 && !['basketball', 'hockey', 'racing'].includes(kind) ? 1.36 : 1
  const look = (m: Man) => 'man' + (m.on !== false ? ' on' : ' blank') + (m.just ? ' just' : '') + (m.missed ? ' missed' : '')
  const stand = (i: number) => { const [x, y, s] = spot[i], room = Math.min(400, ...spot.filter((z, k) => k !== i && Math.abs(z[1] - y) < 52).map(z => Math.abs(z[0] - x))); return { left: x / 10 + '%', top: y / H * 100 + '%', width: size * s + '%', zIndex: Math.round(y), '--d': (H - y) / H * 420 + i * 28 + 'ms', '--fs': ((room / 10 - 1.2) / ((Math.max(tag(men[i]).length, (men[i].sub?.length ?? 0) * .86) * .58 + .8) * big)).toFixed(2) + 'cqi' } as CSSProperties }
  return <div className={'field3 ' + kind} role="group" aria-label={label} style={{ aspectRatio: `${W}/${H}` }}>
    <svg viewBox={`0 0 ${W} ${H}`} aria-hidden>{mown.map((d, i) => <path key={i} d={d + 'Z'} className="mow" />)}{lines.map((d, i) => <path key={i} d={d} className="ln" style={{ '--i': i } as CSSProperties} pathLength={1} />)}</svg>
    {men.map((m, i) => { const T = onPick ? 'button' : 'div', show = m.on !== false; return <T key={i} className={look(m)} onClick={onPick ? () => onPick(i) : undefined} style={stand(i)} aria-label={show ? onPick ? m.n : undefined : `Empty shirt, ${m.hint ?? 'unknown'}`}>
      <Shirt kit={kit} w={130} back print={{ number: m.no || undefined, name: show ? surname(m.n) : '' }} shadow={.3} /><span className="tag" aria-hidden>{tag(m)}{m.sub && <small>{m.sub}</small>}</span></T> })}
    {men.map((m, i) => <div key={'n' + i} className={look(m) + ' nameon'} style={{ ...stand(i), zIndex: 2000 }} aria-hidden={!!onPick}><i className="gap" /><span className="tag">{tag(m)}{m.sub && <small>{m.sub}</small>}</span></div>)}
  </div>
}
