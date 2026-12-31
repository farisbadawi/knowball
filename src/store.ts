/** Everything you have learned, kept in this browser only. */
import { useSyncExternalStore } from 'react'
import type { Q } from './quiz'
type F = [box: number, due: number, missed: 0 | 1]
export type Save = { v: 1; name: string; facts: Record<string, F>; best: Record<string, number>; plays: number; right: number; asked: number; days: string[]; daily: Record<string, number[]>; missed: Q[]; last?: string }
const KEY = 'knowball', DAY = 864e5, GAP = [0, 1, 3, 7, 21, 60]
const blank = (): Save => ({ v: 1, name: '', facts: {}, best: {}, plays: 0, right: 0, asked: 0, days: [], daily: {}, missed: [] })
let save: Save = (() => { try { return { ...blank(), ...JSON.parse(localStorage.getItem(KEY) ?? '{}') } } catch { return blank() } })()
const subs = new Set<() => void>()
const put = (s: Save) => { save = s; try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* private window: play on without saving */ } subs.forEach(f => f()) }
export const getSave = () => save
export const useSave = () => useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f) }, () => save)
export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const level = (id: string) => { const f = save.facts[id]; return { box: f?.[0] ?? 0, due: f?.[1] ?? 0, missed: f?.[2] === 1 } }
const played = (s: Save) => s.days.at(-1) === today() ? s.days : [...s.days, today()].slice(-400)
/** One answer. Right moves a fact further apart in time, wrong brings it straight back. */
export function record(q: Pick<Q, 'id'> & Partial<Q>, ok: boolean) {
  const old = save.facts[q.id], box = ok ? Math.min(5, (old?.[0] ?? 0) + 1) : 0
  const missed = ok ? save.missed.filter(m => m.id !== q.id) : q.o ? [q as Q, ...save.missed.filter(m => m.id !== q.id)].slice(0, 150) : save.missed
  put({ ...save, facts: { ...save.facts, [q.id]: [box, Date.now() + GAP[box] * DAY, ok ? 0 : 1] }, missed, asked: save.asked + 1, right: save.right + (ok ? 1 : 0), days: played(save) })
}
export const finish = (key: string, score: number) => { const old = save.best[key]; put({ ...save, best: { ...save.best, [key]: Math.max(old ?? 0, score) }, plays: save.plays + 1, days: played(save) }); return old == null ? null : score > old }
/** Fastest clean run at a list, in seconds. */
export const fastest = (key: string, sec: number) => { const old = save.best['t:' + key]; if (old == null || sec < old) put({ ...save, best: { ...save.best, ['t:' + key]: Math.round(sec) } }); return old }
const CLOCK = 'knowball-clock'
export const clockOn = () => { try { return localStorage.getItem(CLOCK) !== '0' } catch { return true } }
export const setClockOn = (on: boolean) => { try { localStorage.setItem(CLOCK, on ? '1' : '0') } catch { /* private window */ } }
export const finishDaily = (d: string, marks: number[]) => put({ ...save, daily: { ...save.daily, [d]: marks }, days: played(save) })
export const setName = (name: string) => put({ ...save, name: name.slice(0, 14) })
export const setLast = (last: string) => { if (save.last !== last) put({ ...save, last }) }
export const wipe = () => put(blank())
export const known = (s: Save, prefix: string) => { let n = 0; for (const k in s.facts) if (k.startsWith(prefix + ':') && !k.startsWith(prefix + ':g:') && s.facts[k][0] > 0) n++; return n }
export const streak = (s: Save) => { let n = 0, d = new Date(); if (s.days.at(-1) !== today(d)) d = new Date(+d - DAY); for (let i = s.days.length - 1; i >= 0 && s.days[i] === today(d); i--) { n++; d = new Date(+d - DAY) } return n }
