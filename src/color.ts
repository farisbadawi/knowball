/** Small colour helpers. A team's whole screen is painted from its shirt. */
export type RGB = [number, number, number]
export const rgb = (h: string): RGB => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) as RGB
export const hex = (c: RGB) => '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')
export const mix = (a: string, b: string, t: number) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i] - v) * t) as RGB) }
export const lum = (h: string) => { const [r, g, b] = rgb(h).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4 }); return .2126 * r + .7152 * g + .0722 * b }
export const contrast = (a: string, b: string) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05) }
const chroma = (h: string) => { const c = rgb(h); return Math.max(...c) - Math.min(...c) }

export type Theme = { wall: string; deep: string; ink: string; key: string; paper: string; line: string; text: string }

/** Push a colour toward black or white until it reads on the given ground. */
const readable = (c: string, on: string, min: number) => {
  const to = lum(on) > .35 ? '#000000' : '#ffffff'
  for (let t = 0; t <= 1; t += .04) { const m = mix(c, to, t); if (contrast(m, on) >= min) return m }
  return to
}

export function themeOf(k: { body: string; sleeve: string; trim: string; mark: string }): Theme {
  let wall = k.body
  if (lum(k.body) > .72) {
    // A white shirt hangs on a wall painted in its second colour.
    const second = [k.trim, k.mark, k.sleeve].find(c => chroma(c) > 40 && lum(c) < .72)
    wall = second ?? '#cfd2cf'
  } else if (lum(k.body) < .016) {
    const second = [k.trim, k.mark, k.sleeve].find(c => chroma(c) > 60)
    wall = second ?? '#8d9496'
  }
  wall = mix(wall, '#000000', lum(wall) > .5 ? .02 : lum(wall) < .03 ? 0 : .1)
  // Walls in the middle of the range fight both black and white text, so nudge them.
  let ink = contrast('#ffffff', wall) >= 3.9 ? '#ffffff' : readable(mix(wall, '#000000', .8), wall, 7)
  if (ink === '#ffffff') for (let i = 0; i < 12 && contrast(ink, wall) < 4.6; i++) wall = mix(wall, '#000000', .04)
  const key = readable(chroma(wall) < 24 ? '#1c2226' : wall, '#ffffff', 5.2)
  return { wall, deep: mix(wall, '#000000', .2), ink, key, paper: mix('#ffffff', wall, .045), line: mix('#ffffff', key, .17), text: mix(key, '#101214', .82) }
}
