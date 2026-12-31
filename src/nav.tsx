/** Getting around: the bar that is always there, the way back up, the jump links on long pages and the bar at the bottom of a phone. */
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { sportName, type Lite } from './data'
import { streak, useSave } from './store'
import { Link } from './ui'

const I = ({ d, fill }: { d: string; fill?: boolean }) => <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden><path d={d} fill={fill ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" /></svg>
const ICON = {
  home: 'M4 11l8-7 8 7v9h-5.5v-6h-5v6H4z', teams: 'M8 4l-5 3 2 4 2-1v10h10V10l2 1 2-4-5-3c-1 2-7 2-8 0z', games: 'M4 5h16v14H4zM12 5v14M4 12h16', daily: 'M5 6h14v14H5zM5 10h14M9 3.5V7M15 3.5V7', you: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4.5 20.5c1-4 4-5.5 7.5-5.5s6.5 1.5 7.5 5.5', find: 'M10.5 17a6.5 6.5 0 100-13 6.5 6.5 0 000 13zM15.5 15.5l5 5',
}
export function Top({ at, onTeams, onSearch }: { at: string; onTeams: () => void; onSearch: () => void }) {
  const s = useSave(), n = streak(s), [pin, setPin] = useState(false)
  // Out of the way going down, back as soon as you scroll up.
  useEffect(() => { let y = scrollY; const f = () => { const d = scrollY - y; if (Math.abs(d) < 6) return; const p = d < 0 && scrollY > 160; setPin(p); document.documentElement.classList.toggle('pinned', p); y = scrollY }; addEventListener('scroll', f, { passive: true }); return () => { removeEventListener('scroll', f); document.documentElement.classList.remove('pinned') } }, [])
  const on = (k: string) => at === k ? 'page' as const : undefined
  return <header className={'top' + (pin ? ' pin' : '')}><div className="topin">
    <Link to="/" className="logo" aria-label="Knowball, home">Knowball</Link>
    <nav aria-label="Main"><button onClick={onTeams} aria-current={on('t') ?? on('s')}>Teams</button><Link to="/games" aria-current={on('games')}>Games</Link><Link to="/daily" aria-current={on('daily')}>Daily</Link><Link to="/you" aria-current={on('you')}>{s.name || 'You'}{n > 1 && <b className="run" title={`${n} days in a row`}>{n}</b>}</Link></nav>
    <button className="find" onClick={onSearch}><I d={ICON.find} /><span>Search teams and players</span></button></div>
  </header>
}
export function Dock({ at, onTeams }: { at: string; onTeams: () => void }) {
  const on = (...k: string[]) => k.includes(at) ? 'page' as const : undefined
  return <nav className="dock" aria-label="Main"><Link to="/" aria-current={on('')}><I d={ICON.home} />Home</Link><button onClick={onTeams} aria-current={on('t', 's')}><I d={ICON.teams} />Teams</button><Link to="/games" aria-current={on('games')}><I d={ICON.games} />Games</Link><Link to="/daily" aria-current={on('daily')}><I d={ICON.daily} />Daily</Link><Link to="/you" aria-current={on('you')}><I d={ICON.you} />You</Link></nav>
}
export type Step = [name: string, to?: string]
/** Where you are, and every step back up. */
export const Trail = ({ steps, children }: { steps: Step[]; children?: ReactNode }) => <div className="trailbar"><nav className="trail" aria-label="You are here"><ol>{steps.map(([n, to], i) => <li key={i}>{to ? <Link to={to}>{n}</Link> : <span aria-current="page">{n}</span>}</li>)}</ol></nav>{children}</div>
export const up = (t: Lite): Step[] => [[sportName(t.sp), `/s/${t.sp}`], [t.n, `/t/${t.id}`]]

/** Jump links for a long page. The one you are reading is underlined. */
export function Jump({ name, dep }: { name: string; dep: string }) {
  const [parts, setParts] = useState<[id: string, label: string][]>([]), [at, setAt] = useState(''), ref = useRef<HTMLElement>(null), key = parts.map(p => p[0]).join()
  useEffect(() => { setParts([...document.querySelectorAll<HTMLElement>('main [data-j]')].map(e => [e.id, e.dataset.j!])) }, [dep])
  useEffect(() => {
    let raf = 0; const f = () => { raf = 0; let now = ''; for (const [id] of parts) { const e = document.getElementById(id); if (e && e.getBoundingClientRect().top < innerHeight * .4) now = id } setAt(now) }, g = () => { raf ||= requestAnimationFrame(f) }
    f(); addEventListener('scroll', g, { passive: true }); return () => { removeEventListener('scroll', g); cancelAnimationFrame(raf) }
  }, [key])
  useEffect(() => { const b = ref.current?.querySelector<HTMLElement>('[aria-current]'), l = b?.parentElement; if (b && l) l.scrollTo({ left: b.offsetLeft - l.clientWidth / 2 + b.offsetWidth / 2, behavior: 'smooth' }) }, [at])
  if (parts.length < 2) return null
  return <nav ref={ref} className="jump" aria-label={`Parts of the ${name} page`}><div className="in"><b className="disp">{name}</b><div className="jl">{parts.map(([id, l]) => <button key={id} aria-current={at === id || undefined} onClick={() => { const e = document.getElementById(id); if (e) scrollTo({ top: e.getBoundingClientRect().top + scrollY - (id === parts[0][0] ? 90 : 64), behavior: 'smooth' }) }}>{l}</button>)}</div></div></nav>
}
