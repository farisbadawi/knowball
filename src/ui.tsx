import { flushSync } from 'react-dom'
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { kitOf, loadIndex, loadPlayers, SPORTS, sportKit, sportName, themeFor, useLoad, type Index, type Lite } from './data'
import type { Kit } from './kit'
import { norm } from './quiz'
import { Shirt } from './shirt'
import { getSave } from './store'

export const go = (h: string) => { location.hash = h }
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
let press: [number, number] = [0, 0]; addEventListener('pointerdown', e => { press = [e.clientX, e.clientY] }, { capture: true, passive: true }); addEventListener('keydown', () => { const r = document.activeElement?.getBoundingClientRect(); if (r?.width) press = [r.left + r.width / 2, r.top + r.height / 2] }, true)
export const pressed = () => press
/** The new page is painted over the old one, starting from where you pressed. */
function repaint(change: () => void) {
  const d = document as Document & { startViewTransition?: (f: () => void) => { finished: Promise<void>; ready: Promise<void> } }, root = document.documentElement
  if (!d.startViewTransition || calm() || document.hidden) return change()
  const [x, y] = press; root.style.setProperty('--px', x + 'px'); root.style.setProperty('--py', y + 'px'); root.style.setProperty('--pr', Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 60 + 'px'); root.classList.add('wiping')
  const t = d.startViewTransition(() => flushSync(change)); t.ready.catch(() => {}); t.finished.catch(() => {}).then(() => root.classList.remove('wiping'))
}
export function useHash() { const [h, set] = useState(location.hash.slice(1) || '/'); useEffect(() => { const f = () => repaint(() => { set(location.hash.slice(1) || '/'); scrollTo({ top: 0, behavior: 'instant' }) }); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, []); return h }
/** Paint the room in this shirt's colour. */
export function useWall(kit: Kit | null) {
  const key = kit && JSON.stringify(kit)
  useLayoutEffect(() => { if (!kit) return; const t = themeFor(kit), s = document.documentElement.style; for (const [k, v] of Object.entries(t)) s.setProperty('--' + k, v); document.querySelector('meta[name=theme-color]')?.setAttribute('content', t.wall) }, [key])
}
export const useTitle = (t: string) => useEffect(() => { document.title = t === 'Knowball' ? t : `${t}, Knowball` }, [t])

/** Words stretched to fill the width, the way a long name is squeezed onto a shirt. */
export function Fit({ children, max = 400, min = 24, className = '', as: Tag = 'div', wide = 150, vh = .5 }: { children: string; max?: number; min?: number; className?: string; as?: 'div' | 'h1' | 'h2'; wide?: number; vh?: number }) {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = ref.current!, sp = el.firstElementChild as HTMLElement; let live = true
    const size = () => {
      const W = el.clientWidth; if (!W || !live) return
      const at = (w: number) => { sp.style.fontStretch = w + '%'; return sp.getBoundingClientRect().width }
      sp.style.transform = 'none'; sp.style.fontSize = '100px'; const lo = at(50) / 100, hi = at(wide) / 100, cap = Math.min(max, innerHeight * vh)
      let fs = Math.min(cap, W / lo), t = 50 + (wide - 50) * Math.max(0, Math.min(1, (W / fs - lo) / (hi - lo))); if (fs * hi < W) t = wide
      fs = Math.max(min, fs); sp.style.fontSize = fs + 'px'; for (let i = 0; i < 3; i++) { const w = at(t); if (Math.abs(w - W) < 2) break; t = Math.max(50, Math.min(wide, t + (W - w) / (fs * (hi - lo)) * (wide - 50))) }
      sp.style.fontStretch = t + '%'
    }
    size(); document.fonts.load('850 40px "Anybody Variable"').then(size); const ro = new ResizeObserver(size); ro.observe(el); return () => { live = false; ro.disconnect() }
  }, [children, max, min, wide])
  return <Tag ref={ref as never} className={'fit ' + className}><span>{children}</span></Tag>
}

export const Link = ({ to, children, className, ...p }: { to: string; children: ReactNode; className?: string } & Record<string, unknown>) => <a href={'#' + to} className={className} {...p}>{children}</a>

/** The referee's cards: one yellow for the first mistake, then you are off. */
export const Cards = ({ n, max = 2 }: { n: number; max?: number }) => <span className="lives"><small>{n >= max ? 'No lives left' : max - n === 1 ? '1 life left' : `${max - n} lives left`}</small><span className="cards" aria-hidden>{Array.from({ length: max }, (_, i) => <i key={i} className={i < n ? i === max - 1 ? 'red' : 'yellow' : ''} />)}</span></span>
/** A card held up for a moment after a mistake. */
export function Booked({ show, red }: { show: number; red?: boolean }) { return show ? <div key={show} className={'booked' + (red ? ' red' : '')} aria-hidden><b>{red ? 'Out' : 'Wrong'}</b></div> : null }
/** What a game says can land below the edge or behind the crowd, so bring it up, along with whatever you need next: the button, or the box you type in. On a phone the button already stays put, and the words only have to clear it. */
const useSeen = (on: boolean, key: unknown) => {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    if (!on) return
    const up = () => {
      const el = ref.current; if (!el) return
      const go = el.parentElement!.querySelector('.go'), after = el.nextElementSibling, need = go ?? (after?.matches('.guess,.namebox') ? after : null), me = el.getBoundingClientRect(), at = need?.getBoundingClientRect(), strip = document.querySelector<HTMLElement>('.strip'), cover = strip && getComputedStyle(strip).position === 'sticky' ? strip.offsetHeight : 0
      const over = need && at && getComputedStyle(need).position === 'sticky' ? me.bottom + 26 - at.top : Math.max(me.bottom, at?.bottom ?? 0) + 14 - (innerHeight - cover)
      if (over > 0) scrollBy({ top: Math.min(over, Math.max(0, me.top - 12)), behavior: calm() ? 'auto' : 'smooth' })
    }
    // Twice: the first scroll can be cut short while the page is still growing.
    const a = setTimeout(up, 60), b = setTimeout(up, 700); return () => { clearTimeout(a); clearTimeout(b) }
  }, [on, key]); return ref
}
/** What you got wrong, in words, on the card itself. It stays up until the next move, always under its own question. */
export function Slip({ ok, head, you, was, red, children }: { ok?: boolean; head?: ReactNode; you?: ReactNode; was?: ReactNode; red?: boolean; children?: ReactNode }) {
  const ref = useSeen(true, 0)
  if (ok) return <p ref={ref as never} className="okline"><b>{head ?? 'Right.'}</b> {children}</p>
  return <div ref={ref as never} className={'slip' + (red ? ' red' : '')}><b className="disp">{head ?? 'Wrong'}</b><dl>{you != null && <><dt>You said</dt><dd>{you}</dd></>}{was != null && <><dt>Right answer</dt><dd>{was}</dd></>}</dl>{children && <p>{children}</p>}</div>
}
/** The same for games that keep moving: one line that names the answer it talks about. Its place is kept, so nothing jumps. */
export function Said({ bad, n, head = 'Wrong.', children }: { bad?: boolean; n?: number | string; head?: string; children?: ReactNode }) {
  const ref = useSeen(!!bad && !!children, n)
  return <p ref={ref as never} className="saidline" role="status">{children && <span key={n} className={bad ? 'slip' : 'okline'}>{bad && head && <b>{head} </b>}{children}</span>}</p>
}

const Glass = () => <svg viewBox="0 0 20 20" width="17" height="17" aria-hidden><circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M13 13l5 5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>

// What people type when they do not type the full name.
const ALSO: Record<string, string> = { 'manchester-united': 'utd', 'manchester-city': 'mcfc', 'tottenham-hotspur': 'spurs', tottenham: 'spurs', arsenal: 'gunners', juventus: 'juve', 'bayern-munich': 'fcb', 'borussia-dortmund': 'bvb', 'inter-milan': 'internazionale', wolves: 'wolverhampton', 'new-england-patriots': 'pats', 'san-francisco-49ers': 'niners', 'montreal-canadiens': 'habs', 'oakland-athletics': 'as', athletics: 'oakland', 'nt-united-states': 'usa usmnt', 'nt-netherlands': 'holland', 'nt-turkiye': 'turkey', 'nt-south-korea': 'korea', 'ru-new-zealand': 'all blacks', 'ru-south-africa': 'springboks', 'ru-australia': 'wallabies' }
/** Every team, two taps away: pick a sport, then a shirt. */
export function Browse({ ix, open, only }: { ix: Index; open: (to: string) => void; only?: (t: Lite) => boolean }) {
  const [sp, setSp] = useState(() => { const [, a, b, c, d] = location.hash.slice(1).split(/[/?]/), id = a === 't' ? b : a === 'play' && c === 't' ? d : '', s = a === 's' ? b : a === 'play' && c === 's' ? d : ix.teams.find(t => t.id === id)?.sp; const last = ix.teams.find(t => t.id === getSave().last)?.sp; return [s, last].find(x => x && SPORTS.some(z => z.id === x)) ?? SPORTS[0].id })
  const groups = useMemo(() => { const m = new Map<string, Lite[]>(); for (const t of ix.teams.filter(t => t.sp === sp && (!only || only(t)))) { const k = league(t); m.set(k, [...m.get(k) ?? [], t]) } return [...m] }, [ix, sp]), sports = SPORTS.filter(s => !only || ix.teams.some(t => t.sp === s.id && only(t)))
  return <div className="browse"><div className="sps" role="tablist" aria-label="Sports">{sports.map(s => <button key={s.id} role="tab" aria-selected={s.id === sp} onClick={() => setSp(s.id)}><Shirt kit={sportKit(s.id)} w={38} /><span>{s.n}</span></button>)}</div>
    <div className="lgs" key={sp}>{!only && <p><button className="inline" onClick={() => open(`/s/${sp}`)}>Everything in {sportName(sp).toLowerCase().replace('formula', 'Formula').replace('ufc', 'UFC')}</button></p>}{groups.map(([g, l]) => <section key={g}><h3>{g}</h3><ul>{l.map(t => <li key={t.id}><button onClick={() => open('/t/' + t.id)}><Shirt kit={kitOf(t.kit)} w={40} /><span>{t.n}</span></button></li>)}</ul></section>)}</div></div>
}
export const league = (t: Lite) => ['nba', 'nfl', 'mlb', 'nhl'].includes(t.lg) ? `${t.lg.toUpperCase()} ${t.g.replace(/^(NBA|NFL|MLB|NHL) /, '')}` : t.lg === 'football-nations' ? `National teams, ${t.g}` : t.g
export function Search({ close, browse }: { close: () => void; browse?: boolean }) {
  const [q, setQ] = useState(''), [at, setAt] = useState(0), ix = useLoad<Index>('index'), pl = useLoad<[string, ...number[]][]>('players'), box = useRef<HTMLInputElement>(null)
  useEffect(() => { loadIndex(); loadPlayers().catch(() => {}); if (!browse || matchMedia('(hover: hover)').matches) box.current?.focus(); const o = document.body.style.overflow; document.body.style.overflow = 'hidden'; addEventListener('hashchange', close); return () => { document.body.style.overflow = o; removeEventListener('hashchange', close) } }, [])
  const keys = useMemo(() => pl && pl !== 'error' ? pl.map(p => ' ' + norm(p[0])) : [], [pl])
  const hits = useMemo(() => {
    if (!ix || ix === 'error') return []; const g = norm(q), out: { to: string; n: string; d: string; t: Lite }[] = []
    if (!g) return []
    const ws = g.split(' '), fits = (k: string) => ws.every(w => k.includes(' ' + w)), rank = (n: string) => n === g ? -1 : n.startsWith(g) ? 0 : n.includes(' ' + g) ? 1 : 2
    for (const t of ix.teams.filter(t => fits(' ' + norm(t.n + ' ' + t.s + ' ' + (ALSO[t.id] ?? ''))) || norm(t.c).startsWith(g)).sort((a, b) => rank(norm(a.n)) - rank(norm(b.n))).slice(0, 6)) out.push({ to: '/t/' + t.id, n: t.n, d: where(t), t })
    if (pl && pl !== 'error' && g.length > 1) for (const i of [...keys.keys()].filter(i => fits(keys[i])).sort((a, b) => +(keys[b] === ' ' + g) - +(keys[a] === ' ' + g)).slice(0, 14)) if (out.length < 14) { const [n, ...ts] = pl[i], t = ix.teams[ts[0]]; if (t && !out.some(o => o.n === n)) out.push({ to: '/p/' + encodeURIComponent(n), n, d: ts.slice(0, 3).map(j => ix.teams[j].n).join(', ') + (ts.length > 3 ? ` and ${ts.length - 3} more` : ''), t }) }
    return out
  }, [q, ix, pl, keys])
  useEffect(() => setAt(0), [q]); const open = (h: { to: string }) => { close(); go(h.to) }
  return <div className="search" role="dialog" aria-modal="true" aria-label={browse ? "All teams" : "Search"} onClick={e => e.target === e.currentTarget && close()} onKeyDown={e => { if (e.key === 'Escape') close(); if (e.key === 'ArrowDown') { e.preventDefault(); setAt(a => Math.min(hits.length - 1, a + 1)) } if (e.key === 'ArrowUp') { e.preventDefault(); setAt(a => Math.max(0, a - 1)) } if (e.key === 'Enter' && hits[at]) open(hits[at]) }}>
    <div className={'sbox' + (q ? '' : ' roomy')}><div className="sin"><Glass /><input ref={box} value={q} onChange={e => setQ(e.target.value)} placeholder="Any team or player" aria-label="Search any team or player" autoComplete="off" spellCheck={false} /><button onClick={close}>Close</button></div>
      {!q && ix && ix !== 'error' && <Browse ix={ix} open={to => { close(); go(to) }} />}<ul className="hits">{hits.map((h, i) => <li key={h.to}><button className={i === at ? 'on' : ''} onMouseEnter={() => setAt(i)} onClick={() => open(h)}><Shirt kit={kitOf(h.t.kit)} w={44} back={h.to.startsWith('/p/')} /><span><b>{h.n}</b><small>{h.d}</small></span></button></li>)}</ul>
      {q && !hits.length && <p className="none">{pl ? 'Nobody by that name here yet. Try a surname or a city.' : 'Loading players.'}</p>}</div>
  </div>
}
export const where = (t: Lite) => t.kd === 'person' ? `${sportName(t.sp)}, ${t.cc}` : t.lg === 'football-nations' || t.sp === 'cricket' || t.sp === 'rugby' ? `${sportName(t.sp)}, ${t.g}` : t.lg === 'football-clubs' ? `Football, ${t.cc}` : t.sp === 'f1' ? 'Formula 1' : `${t.lg.toUpperCase()}, ${t.c}`

/** Type a name, pick from the matches. */
export function Guess({ names, onPick, label, used, hit }: { names: string[]; onPick: (n: string) => void; label: string; used?: string[]; hit?: (typed: string) => { n: string; when: 'now' | 'pause' } | null }) {
  const [q, setQ] = useState(''), [at, setAt] = useState(0), ref = useRef<HTMLInputElement>(null), wait = useRef(0)
  const ks = useMemo(() => names.map(n => ' ' + norm(n)), [names]), g = norm(q)
  const hits = useMemo(() => { if (g.length < 2) return []; const o: string[] = []; for (let i = 0; i < names.length && o.length < 7; i++) if (ks[i].includes(' ' + g) && !used?.includes(names[i])) o.push(names[i]); return o }, [g, names, ks, used])
  useEffect(() => { if (matchMedia('(hover: hover)').matches) ref.current?.focus({ preventScroll: true }) }, [names])
  useEffect(() => () => clearTimeout(wait.current), [])
  const choose = (n: string) => { clearTimeout(wait.current); setQ(''); setAt(0); onPick(n) }
  // The right name counts as soon as it is spelled. A wrong one never sends itself: it still needs a tap or Enter.
  const type = (x: string) => { clearTimeout(wait.current); setQ(x); setAt(0); const h = hit?.(x); if (!h) return; if (h.when === 'now') choose(h.n); else wait.current = window.setTimeout(() => choose(h.n), 750) }
  return <div className="guess"><input ref={ref} value={q} onChange={e => type(e.target.value)} placeholder={label} aria-label={label} autoComplete="off" autoCorrect="off" spellCheck={false} role="combobox" aria-expanded={hits.length > 0} aria-controls="ghits"
    onKeyDown={e => { if (e.key === 'ArrowDown') { e.preventDefault(); clearTimeout(wait.current); setAt(a => Math.min(hits.length - 1, a + 1)) } if (e.key === 'ArrowUp') { e.preventDefault(); clearTimeout(wait.current); setAt(a => Math.max(0, a - 1)) } if (e.key === 'Enter' && hits[at]) { e.preventDefault(); e.stopPropagation(); choose(hits[at]) } }} />
    {hits.length > 0 && <ul id="ghits" role="listbox">{hits.map((n, i) => <li key={n} role="option" aria-selected={i === at}><button tabIndex={-1} className={i === at ? 'on' : ''} onMouseEnter={() => setAt(i)} onClick={() => choose(n)}>{n}</button></li>)}</ul>}
    {g.length > 2 && !hits.length && <p className="none">No match. Check the spelling.</p>}</div>
}
export const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`
