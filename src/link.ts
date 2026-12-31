/** A link that deals a friend the very same game, and the words to send with it. No server: it is all in the address. */
import type { ModeId } from './games'
import type { Era } from './stats'
export type Dare = { seed: string; beat?: number; by?: string; e?: Era; day?: string }
/** Games that are the same list every time, or never end, have nothing to pass on. */
export const SOLO: ModeId[] = ['learn', 'story', 'last', 'names', 'sheet']
export const word = () => Math.random().toString(36).slice(2, 8)
export function readDare(q: string): Dare | null {
  const s = new URLSearchParams(q), day = s.get('day'), seed = s.get('c'); if (day && /^\d{4}-\d\d-\d\d$/.test(day)) return { seed: day, day, beat: num(s.get('b')), by: name(s.get('by')) }
  if (!seed || !/^[a-z0-9]{1,12}$/.test(seed)) return null
  return { seed, beat: num(s.get('b')), by: name(s.get('by')), e: (s.get('e') ?? '').split('.').map(Number).filter(n => n > 1800 && n < 2100 && n % 10 === 0) }
}
const num = (s: string | null) => s && /^\d{1,7}$/.test(s) ? +s : undefined, name = (s: string | null) => s?.replace(/[^\p{L}\p{N} .'-]/gu, '').trim().slice(0, 14) || undefined
export const dareTo = (mode: ModeId, scope: string, id: string, d: Dare) => { const s = new URLSearchParams(); if (d.day) s.set('day', d.day); else { s.set('c', d.seed); if (d.e?.length) s.set('e', d.e.join('.')) } if (d.beat != null) s.set('b', String(d.beat)); if (d.by) s.set('by', d.by); return `/play/${mode}/${scope}/${id}?${s}` }
/** Ten squares, or one for each question. It says how you did and gives nothing away. */
export const squares = (r: { score: number; of?: number; marks?: number[] }) => {
  if (r.marks && r.marks.length > 1 && r.marks.length <= 20) return r.marks.map(m => m >= 1 ? '🟩' : m > 0 ? '🟨' : '🟥').join('').replace(/(.{20})/u, '$1\n').trim()
  if (!r.of) return ''; const n = r.score / r.of * 10, full = Math.floor(n + .05); return '🟩'.repeat(full) + (n - full >= .4 && full < 10 ? '🟨' : '') + '⬜'.repeat(Math.max(0, 10 - full - (n - full >= .4 && full < 10 ? 1 : 0)))
}
/** The one game everybody who follows a team gets that day. */
export const dayMode = (ms: ModeId[], id: string, day: string, hash: (s: string) => number): ModeId => { const l = ms.filter(m => !SOLO.includes(m) && !['seasons', 'map', 'shirt', 'relive', 'sudden', 'chain'].includes(m)).sort(); const n = Math.floor(Date.parse(day) / 864e5); return l.length ? l[(hash(id) + n * 7) % l.length] : 'quiz' }
