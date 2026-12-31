/** The stand as a piece of the page, and the noise it makes when an answer lands. */
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { themeFor } from './data'
import type { Kit } from './kit'
import { shower, toss } from './tape'
import { Stand, type Look } from './tifo'
import { pressed } from './ui'

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const stands = new Set<Stand>()
let colours: string[] = ['#ffffff'], idle = 0
const each = (f: (s: Stand) => void) => { if (!calm()) stands.forEach(f) }

type Shout = { word: string | null; up: number }
let shout: Shout = { word: null, up: 1 }, run = 0, sit = 0
const ears = new Set<() => void>(), tell = (s: Shout) => { shout = s; ears.forEach(f => f()) }
export const useShout = () => useSyncExternalStore(f => { ears.add(f); return () => ears.delete(f) }, () => shout)
/** A new game starts with a calm stand. */
export const hush = () => { run = 0; clearTimeout(idle); clearTimeout(sit); tell({ word: null, up: 1 }); each(s => { s.goalEnergy = 0; s.goalSmoke = 0 }) }
/** The crowd goes up. More right answers in a row, more noise, a sign from the third and smoke from the fifth. */
export function cheer(from?: Element | null, { sign = true, paper = 1 } = {}) {
  run++; clearTimeout(sit); const loud = Math.min(1, .5 + run * .1); each(s => { s.wave = s.now; s.goalEnergy = loud; s.goalSmoke = run >= 5 ? Math.min(1, .45 + (run - 5) * .12) : 0 })
  tell({ word: sign && run >= 3 ? `${run} in a row` : null, up: 1 })
  clearTimeout(idle); idle = window.setTimeout(() => each(s => { s.goalEnergy = run >= 3 ? .16 : 0 }), 900 + Math.min(run, 9) * 110)
  let [x, y] = pressed(); if (from) { const r = from.getBoundingClientRect(); x = r.left + Math.min(r.width * .5, 260); y = r.top + r.height * .4 } toss(x, y, Math.round(Math.min(42, 12 + run * 5) * paper), colours)
}
/** The crowd sits back down, and half of them lower their cards for a moment. */
export const groan = () => { run = 0; clearTimeout(idle); clearTimeout(sit); each(s => { s.goalEnergy = 0; s.goalSmoke = 0 }); tell({ word: null, up: .42 }); sit = window.setTimeout(() => tell({ word: null, up: 1 }), 1700) }
/** Full time. The better the score, the more paper in the air. */
export function party(share: number) {
  if (share < .35) return; each(s => { s.wave = s.now; s.goalEnergy = share; s.goalSmoke = share >= .9 ? .8 : 0 }); shower(Math.round(60 + share * 200), colours)
  clearTimeout(idle); idle = window.setTimeout(() => each(s => { s.goalEnergy = share >= .9 ? .3 : 0; s.goalSmoke = 0 }), 4200)
}
export const hasGL = (() => { let v: boolean | null = null; return () => v ??= (() => { try { const c = document.createElement('canvas').getContext('webgl2'); c?.getExtension('WEBGL_lose_context')?.loseContext(); return !!c } catch { return false } })() })()

export type View = (w: number) => Look
/** A stand holding up a word in this shirt's colours. Decoration: the same words are always on the page as text too. */
export function Crowd({ kit, word, view, className = '', up = 1, at = [.5, .8] }: { kit: Kit; word: string; view: View; className?: string; up?: number; at?: [number, number] }) {
  const ref = useRef<HTMLCanvasElement>(null), st = useRef<Stand | null>(null), [dead, die] = useState(false), kk = JSON.stringify(kit), first = useRef(true), v = useRef(view); v.current = view
  useEffect(() => {
    const cv = ref.current!, still = calm(); let s: Stand, raf = 0, last = 0, on = true, gone = false, n = 0, quiet = 0
    try { s = new Stand(cv, v.current(cv.clientWidth)) } catch (e) { console.error(e); die(true); return }
    st.current = s; stands.add(s); if (location.search.includes('dev')) (window as unknown as { stand: Stand }).stand = s
    const loop = (t: number) => {
      raf = on && !gone ? requestAnimationFrame(loop) : 0; n++; if (!s.lively && n % 2) return   // half rate while nothing much is happening
      const dt = Math.min(.05, (t - last) / 1000 || .016); last = t; s.look = v.current(cv.clientWidth); s.draw(dt)
    }
    const stop = () => { cancelAnimationFrame(raf); raf = 0 }, start = () => { if (still) { s.look = v.current(cv.clientWidth); s.now += 20; s.draw(0, true) } else if (!raf && !gone) { last = 0; raf = requestAnimationFrame(loop) } }
    let ready = false; document.fonts.load('850 40px "Anybody Variable"').then(() => { if (gone) return; ready = true; s.size(); first.current = true; cv.dispatchEvent(new Event('deal')); start() })
    const io = new IntersectionObserver(([e]) => { on = e.isIntersecting; if (ready) on ? start() : stop() }); io.observe(cv)
    const ro = still ? new ResizeObserver(() => ready && start()) : null; ro?.observe(cv)
    const move = (e: PointerEvent) => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; if (x < 0 || y < 0 || x > r.width || y > r.height) { s.goalPtr = 0; return } if (s.ptr[2] < .05) { s.ptr[0] = x; s.ptr[1] = y } s.ptr[0] += (x - s.ptr[0]) * .5; s.ptr[1] += (y - s.ptr[1]) * .5; s.goalPtr = 1; clearTimeout(quiet); quiet = window.setTimeout(() => { s.goalPtr = 0 }, 420) }
    if (!still) addEventListener('pointermove', move, { passive: true })
    const seen = () => { on = !document.hidden; if (ready) on ? start() : stop() }; document.addEventListener('visibilitychange', seen)
    return () => { gone = true; stop(); io.disconnect(); ro?.disconnect(); removeEventListener('pointermove', move); document.removeEventListener('visibilitychange', seen); clearTimeout(quiet); stands.delete(s); st.current = null; s.free() }
  }, [])
  useEffect(() => {
    const cv = ref.current!, deal = () => { const s = st.current; if (!s?.cols) return; const t = themeFor(kit); colours = [t.ink, t.ink, kit.trim, kit.body, kit.mark, '#ffffff']; s.dress(kit, t); s.show(word.toUpperCase(), { up, at: first.current ? [.5, 1.1] : at, speed: first.current ? .95 : 1.25, now: calm() }); first.current = false; if (calm()) { s.now += 20; s.draw(0, true) } }
    deal(); cv.addEventListener('deal', deal); return () => cv.removeEventListener('deal', deal)
  }, [kk, word, up])
  return dead ? null : <canvas ref={ref} className={'crowd ' + className} aria-hidden />
}

/** Where the word sits in each kind of stand. */
export const VIEWS = {
  home: (w: number): Look => w < 700 ? { cell: 4.8, bow: 8, top: 70, bottom: 150, box: { x0: .045, x1: .955, y0: .628, y1: .752 } } : { cell: 8.6, bow: 34, top: 130, bottom: 120, box: { x0: .04, x1: .96, y0: .55, y1: .84 } },
  name: (w: number): Look => w < 700 ? { cell: 5, bow: 7, top: 56, bottom: 46, box: { x0: .045, x1: .955, y0: .34, y1: .8 } } : { cell: 7.4, bow: 26, top: 90, bottom: 70, box: { x0: .04, x1: .96, y0: .26, y1: .8 } },
  score: (w: number): Look => ({ cell: w < 700 ? 5 : 7.4, bow: w < 700 ? 7 : 26, top: w < 700 ? 56 : 90, bottom: 70, box: { x0: .05, x1: .95, y0: w < 700 ? .22 : .22, y1: w < 700 ? .56 : .68 } }),
  strip: (w: number): Look => ({ cell: w < 700 ? 4.2 : 6.2, bow: w < 700 ? 4 : 14, top: w < 700 ? 16 : 26, bottom: 0, box: { x0: .06, x1: .94, y0: w < 700 ? .28 : .32, y1: .84 } }),
}
