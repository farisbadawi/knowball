/** The eras you play. One choice, kept for next time, that nearly every game listens to. */
import { Component, createContext, useContext, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react'
import { useLoad, type Team } from './data'
import type { Mates } from './learn'
import type { Book } from './seasons'
import { decade, eraBook, eraMates, eraName, eraStats, type Era, type Stats } from './stats'
import { go } from './ui'

const KEY = 'knowball-era', subs = new Set<() => void>()
let era: Era = (() => { try { const x = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return Array.isArray(x) ? x.filter(n => Number.isInteger(n)) : [] } catch { return [] } })()
export const setEra = (e: Era) => { era = [...e].sort((a, b) => a - b); try { localStorage.setItem(KEY, JSON.stringify(era)) } catch { /* private window */ } subs.forEach(f => f()) }
export const useEra = () => useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f) }, () => era)
/** The era in force for the game on screen, already cut to what the team has. */
export const EraCtx = createContext<Era>([])
const cut = <T,>(x: T | null | 'error', f: (x: T) => T) => x && x !== 'error' ? f(x) : x
export const useBook = (id: string | null) => { const b = useLoad<Book>(id ? 'g/' + id : null), e = useContext(EraCtx); return useMemo(() => cut(b, x => eraBook(x, e)), [b, e]) }
export const useMates = (id: string) => { const m = useLoad<Mates>('m/' + id), e = useContext(EraCtx); return useMemo(() => cut(m, x => eraMates(x, e)), [m, e]) }
export const useStats = (id: string) => { const s = useLoad<Stats>('p/' + id), e = useContext(EraCtx); return useMemo(() => cut(s, x => eraStats(x, e)), [s, e]) }
export const decadesOf = (t: Team | null, b: Book | null) => { const s = new Set<number>(); if (b) for (const x of b.s) s.add(decade(x.y)); else for (const x of t?.boards.flatMap(z => z.rows) ?? []) if (x.f) for (let y = decade(x.f); y <= (x.t || (x.t === 0 ? 2026 : x.f)); y += 10) s.add(y); return [...s].sort((a, z) => a - z) }

/** A striped scarf with one band for each decade. Tap as many as you like. */
export function EraScarf({ has, on }: { has: number[]; on: Era }) {
  const all = !on.length, tap = (d: number) => setEra(all ? [d] : on.includes(d) ? on.filter(x => x !== d) : [...on, d])
  return <div className="eras" role="group" aria-label="Eras to play"><button aria-pressed={all} className="alleras" onClick={() => setEra([])}>All eras</button><div className="bands">{has.map((d, i) => <button key={d} aria-pressed={all || on.includes(d)} className={(i % 2 ? 'odd' : '') + (!all && on.includes(d) ? ' on' : all ? ' whole' : '')} onClick={() => tap(d)}><span>{d}s</span></button>)}</div></div>
}
/** The same choice inside a game, folded away until you want it. */
export function EraBar({ has, on, again }: { has: number[]; on: Era; again: boolean }) {
  const [open, setOpen] = useState(false); if (has.length < 2) return null
  return <div className="erabar"><button className="erabtn" aria-expanded={open} onClick={() => setOpen(!open)}><i aria-hidden />{on.length ? `Playing ${eraName(on)}` : 'Playing all eras'}<small>{open ? 'Close' : 'Change'}</small></button>{open && <><EraScarf has={has} on={on} />{again && <p className="eranote">Changing this deals a new game.</p>}</>}</div>
}
/** Shown when the years picked are too thin for a game. */
export function TooFew({ id, sport }: { id: string; sport?: boolean }) {
  const e = useContext(EraCtx), home = () => go(sport ? `/s/${id}` : `/t/${id}`)
  return <section className="wide toofew"><h2 className="q">{e.length ? `There is not enough from ${eraName(e)} for this game.` : 'There is not enough on file for this one.'}</h2><p className="row">{e.length > 0 && <button className="go" autoFocus onClick={() => setEra([])}>Play all eras</button>}<button className={e.length ? 'tape btn' : 'go'} onClick={home}>{sport ? 'Back to the sport' : 'Back to the team'}</button></p></section>
}
/** A game that cannot be dealt from the years picked says so, rather than falling over. */
export class Net extends Component<{ children: ReactNode; id: string; sport?: boolean }, { bad: boolean }> { state = { bad: false }; static getDerivedStateFromError() { return { bad: true } } render() { return this.state.bad ? <TooFew id={this.props.id} sport={this.props.sport} /> : this.props.children } }
