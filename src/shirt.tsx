import { useEffect, useImperativeHandle, useRef, type Ref } from 'react'
import { photograph, Sheet, Studio, type Skin } from './cloth'
import { rgb } from './color'
import { kitOf, themeFor, type Lite } from './data'
import { paint, type Kit, type Print } from './kit'

export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const wall = (k: Kit) => rgb(themeFor(k).wall).map(v => v / 255) as [number, number, number]

// Small shirts are photographed for at most 9 ms a frame so scrolling never stutters.
const queue: (() => void)[] = []; let busy = false
const pump = () => { const t = performance.now(); do { const f = queue.shift(); if (!f) { busy = false; return } f() } while (performance.now() - t < 9); requestAnimationFrame(pump) }
const ask = (f: () => void) => { queue.push(f); if (!busy) { busy = true; requestAnimationFrame(pump) } }

/** A still photograph of a shirt. */
export function Shirt({ kit, w = 96, back, print, yaw = 0, label, shadow, hang }: { kit: Kit; w?: number; back?: boolean; print?: Print; yaw?: number; label?: string; shadow?: number; hang?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null), h = Math.round(w * (hang ? 1.32 : 1.12)), key = JSON.stringify([kit, w, back, print, yaw])
  useEffect(() => {
    const c = ref.current!; let live = true
    const io = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; io.disconnect(); ask(() => { if (live) { photograph(c, kit, { w, h, back, print, yaw, wall: wall(kit), shadow, hang }); c.dataset.on = '1' } }) }, { rootMargin: '300px' })
    document.fonts.load('850 40px "Anybody Variable"').then(() => live && io.observe(c)); return () => { live = false; io.disconnect() }
  }, [key])
  return <canvas ref={ref} className={hang ? 'still hang' : 'still'} style={{ width: w, height: h }} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} />
}

export type LiveApi = { show(p: Print): void; front(): void; kick(d?: number): void }
/** One shirt of real cloth. Drag it to turn it round. Answers get printed on its back. */
export function Live({ kit, api, print, units = 318, y = -118, className = '', turned = false }: { kit: Kit; api?: Ref<LiveApi>; print?: Print; units?: number; y?: number; className?: string; turned?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null), st = useRef({ goal: turned ? Math.PI : 0, yaw: turned ? Math.PI : -1.5, vy: 0, grab: 0, wind: 0, next: null as Print | null, dirty: true, back: (print ?? {}) as Print })
  const kk = JSON.stringify(kit), pk = JSON.stringify(print ?? {})
  useImperativeHandle(api, () => ({
    show(p) { const s = st.current; s.back = p; s.dirty = true; const n = Math.round(s.goal / Math.PI); s.goal = (n % 2 ? n + 2 : n + 1) * Math.PI; s.wind = 1 },
    front() { const s = st.current, n = Math.round(s.goal / Math.PI); if (n % 2) { s.goal = (n + 1) * Math.PI; s.wind = .7 } },
    kick(d = 1) { st.current.vy += 5 * d; st.current.wind = 1 },
  }), [])
  useEffect(() => { st.current.back = print ?? {}; st.current.dirty = true }, [pk])
  useEffect(() => {
    const cv = ref.current!, s = st.current; let studio: Studio, skin: Skin | null = null, raf = 0, last = 0, on = true, stopped = false
    const still = calm(), sheet = new Sheet(kit.shape), w = wall(kit)
    try { studio = new Studio(cv) } catch {
      // No 3D on this device: draw the shirt flat instead.
      const flat = () => { const c = cv.getContext('2d'); if (!c) return; cv.width = cv.clientWidth * 2; cv.height = cv.clientHeight * 2; const k = Math.min(cv.height / 250, cv.width / 210), b = Math.round(s.goal / Math.PI) % 2 !== 0; c.setTransform(k, 0, 0, k, (cv.width - 200 * k) / 2, (cv.height - 224 * k) / 2); paint(c, kit, b ? 'back' : 'front', b ? s.back : {}) }
      const t = setInterval(flat, 300); flat(); return () => clearInterval(t)
    }
    const draw = (now: number) => {
      if (stopped) return
      raf = on ? requestAnimationFrame(draw) : 0; const dt = Math.min(.033, (now - last) / 1000 || .016); last = now
      if (s.dirty) { if (skin) studio.free(skin); skin = studio.skin(kit, cv.clientWidth > 500 ? 1024 : 768, s.back); s.dirty = false; if (still) { s.yaw = s.goal; sheet.yaw = s.yaw; sheet.settle(120) } }
      if (still) s.yaw = s.goal; else if (!s.grab) { s.vy += (s.goal - s.yaw) * 34 * dt; s.vy *= Math.exp(-4.6 * dt); s.yaw += s.vy * dt }
      sheet.yaw = s.yaw; s.wind *= Math.exp(-1.6 * dt); if (!still) sheet.step(dt, .12 + s.wind * .9)
      studio.begin(units); studio.shirt(sheet, skin!, { x: 0, y, wall: w, shadow: .26, hanger: true })
    }
    let alive = true; document.fonts.load('850 40px "Anybody Variable"').then(() => { if (alive) { s.dirty = true; raf = requestAnimationFrame(draw) } })
    const io = new IntersectionObserver(([e]) => { const was = on; on = e.isIntersecting; if (on && !was && alive) { last = 0; raf = requestAnimationFrame(draw) } }); io.observe(cv)
    let px = 0
    const down = (e: PointerEvent) => { s.grab = 1; px = e.clientX; cv.setPointerCapture(e.pointerId) }
    const move = (e: PointerEvent) => { if (!s.grab) return; const d = (e.clientX - px) * .011; px = e.clientX; s.yaw += d; s.vy = d * 40; s.wind = Math.min(1, s.wind + Math.abs(d)) }
    const up = () => { if (!s.grab) return; s.grab = 0; s.goal = Math.round((s.yaw + s.vy * .12) / Math.PI) * Math.PI }
    cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up)
    return () => { alive = false; stopped = true; cancelAnimationFrame(raf); io.disconnect(); cv.removeEventListener('pointerdown', down); cv.removeEventListener('pointermove', move); cv.removeEventListener('pointerup', up); cv.removeEventListener('pointercancel', up); studio.gl.getExtension('WEBGL_lose_context')?.loseContext() }
  }, [kk])
  return <canvas key={kk} ref={ref} className={'live ' + className} aria-hidden />
}

/** The clothes rail. The shirt in the middle turns to face you and the rest hang edge on. */
export function Rail({ teams, at, onAt, onOpen }: { teams: Lite[]; at: number; onAt: (i: number) => void; onOpen: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null), goal = useRef(at), cb = useRef({ onAt, onOpen }); cb.current = { onAt, onOpen }
  useEffect(() => { goal.current = nearest(goal.current, at, teams.length) }, [at, teams.length])
  useEffect(() => {
    const cv = ref.current!, n = teams.length, still = calm(); let studio: Studio; try { studio = new Studio(cv) } catch {
      // No 3D on this device: draw the chosen shirt flat instead.
      const flat = () => { const c = cv.getContext('2d'), i = ((Math.round(goal.current) % n) + n) % n; if (!c) return; const W = cv.width = cv.clientWidth * 2, H = cv.height = cv.clientHeight * 2, k = Math.min(H * .56 / 224, W * .8 / 200); c.setTransform(k, 0, 0, k, (W - 200 * k) / 2, H * .11); paint(c, kitOf(teams[i].kit), 'front', {}) }
      const t = setInterval(flat, 250); flat(); return () => clearInterval(t)
    }
    const kits = teams.map(t => kitOf(t.kit)), walls = kits.map(wall), sheets = new Map<number, Sheet>(), skins = new Map<number, Skin>(), yaws = new Map<number, number>()
    let pos = still ? goal.current : goal.current - 7, vel = 0, raf = 0, last = 0, on = true, grab = false, moved = 0, px = 0, told = at, made = 0, tick = 0, woke = 0
    const mod = (i: number) => ((i % n) + n) % n
    const layout = () => { const cw = cv.clientWidth, ch = cv.clientHeight, tall = cw < 700; return { units: Math.max(tall ? 470 : 424, 236 * ch / cw), tall } }
    const place = (d: number, tall: boolean) => { const a = Math.abs(d), g = Math.sign(d); return { x: g * (Math.min(1, a) * (tall ? 118 : 158) + Math.max(0, a - 1) * (tall ? 44 : 56)), yaw: g * Math.min(1, a) * -1.2, z: -Math.min(1, a) * 74 - Math.max(0, a - 1) * 5 } }
    const draw = (now: number) => {
      raf = on ? requestAnimationFrame(draw) : 0; const dt = Math.min(.033, (now - last) / 1000 || .016); last = now
      if (!grab) { if (still) pos = goal.current; else { vel += (goal.current - pos) * 46 * dt; vel *= Math.exp(-9.5 * dt); pos += vel * dt } }
      tick++; const idle = !grab && Math.abs(vel) < .02 && now - woke > 4000   // shirts at the back sway at a third of the rate once the rail is still
      if (!idle && (grab || Math.abs(vel) >= .02)) woke = now
      const { units, tall } = layout(); studio.begin(units); const railY = tall ? -units * .345 : -units * .365, W = studio.cam[0]
      studio.quad(1, [-W - 140, railY + 10, W * 2 + 280, 34], -120, .22); studio.quad(0, [-W - 40, railY - 5, W * 2 + 80, 10], -40, 1)
      const c = Math.round(pos), reach = Math.ceil((W + 130) / 56) + 1; made = 0
      const list: number[] = []; for (let i = c - reach; i <= c + reach; i++) list.push(i); list.sort((a, b) => Math.abs(b - pos) - Math.abs(a - pos))
      for (const i of list) {
        const d = i - pos, p = place(d, tall), id = mod(i); if (Math.abs(p.x) > W + 150) continue
        let sk = skins.get(id); if (!sk) { if (made > 1) continue; made++; sk = studio.skin(kits[id], 640); skins.set(id, sk) }
        let sh = sheets.get(i); if (!sh) { sh = new Sheet(kits[id].shape); sh.yaw = p.yaw; sheets.set(i, sh); if (still) sh.settle(60) }
        const y0 = yaws.get(i) ?? p.yaw; yaws.set(i, p.yaw); sh.yaw = p.yaw; sh.x = p.x; if (!still && (!idle || Math.abs(d) < 1.2 || (tick + i) % 3 === 0)) sh.step(dt, .1 + Math.min(1, Math.abs(p.yaw - y0) * 6))
        studio.shirt(sh, sk, { x: p.x, y: railY + 22, z: p.z, wall: walls[mod(Math.round(pos))], shadow: .24, hanger: true, detail: Math.abs(d) < 1.2 ? 1 : .4 })
      }
      for (const k of sheets.keys()) if (Math.abs(k - pos) > reach + 4) { sheets.delete(k); yaws.delete(k) }
      if (skins.size > 34) for (const [k, sk] of skins) if (!list.some(i => mod(i) === k)) { studio.free(sk); skins.delete(k); break }
      const t = mod(Math.round(pos)); if (t !== told && (grab || Math.abs(goal.current - pos) < .5)) { told = t; cb.current.onAt(t) }
    }
    document.fonts.load('850 40px "Anybody Variable"').then(() => { raf = requestAnimationFrame(draw) })
    const io = new IntersectionObserver(([e]) => { const was = on; on = e.isIntersecting; if (on && !was) { last = 0; raf = requestAnimationFrame(draw) } }); io.observe(cv)
    const per = () => (cv.clientWidth < 700 ? 118 : 158) * cv.clientHeight / layout().units
    const down = (e: PointerEvent) => { grab = true; moved = 0; px = e.clientX; vel = 0; cv.setPointerCapture(e.pointerId) }
    const move = (e: PointerEvent) => { if (!grab) return; const d = e.clientX - px; px = e.clientX; moved += Math.abs(d); pos -= d / per(); vel = -d / per() * 45 }
    const up = (e: PointerEvent) => {
      if (!grab) return; grab = false; goal.current = Math.round(pos + vel * .1)
      if (moved < 6) { const r = cv.getBoundingClientRect(), u = (e.clientX - r.left - r.width / 2) * layout().units / r.height, a = Math.abs(u), s = layout().tall ? 118 : 158, near = a < 92 ? 0 : Math.sign(u) * Math.max(1, Math.round(1 + (a - s) / 56)); if (!near) cb.current.onOpen(); goal.current = Math.round(pos) + near; vel = 0 }
    }
    let wheel = 0; const roll = (e: WheelEvent) => { if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; e.preventDefault(); wheel += e.deltaX; if (Math.abs(wheel) > 60) { goal.current += Math.sign(wheel); wheel = 0 } }
    cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('wheel', roll, { passive: false })
    return () => { on = false; cancelAnimationFrame(raf); io.disconnect(); cv.removeEventListener('pointerdown', down); cv.removeEventListener('pointermove', move); cv.removeEventListener('pointerup', up); cv.removeEventListener('pointercancel', up); cv.removeEventListener('wheel', roll); studio.gl.getExtension('WEBGL_lose_context')?.loseContext() }
  }, [teams])
  return <canvas ref={ref} className="rail" aria-hidden />
}
const nearest = (from: number, to: number, n: number) => { const base = Math.round((from - to) / n) * n + to; return [base - n, base, base + n].sort((a, b) => Math.abs(a - from) - Math.abs(b - from))[0] }
