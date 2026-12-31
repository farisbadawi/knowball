import { useEffect, useState } from 'react'
import type { Kit, ShapeId } from './kit'
import { themeOf, type Theme } from './color'

export type Col = { k: string; n: string; u: string }
export type Row = { n: string; f?: number; t?: number; v: (number | null)[]; p?: string; c?: string; s1?: string; d?: number }
export type Board = { id: string; n: string; cols: Col[]; rows: Row[]; what?: string | number; part?: number }
export type SquadP = { n: string; no?: string | number; p?: string; c?: string; b?: number; col?: string; caps?: number; g?: number; club?: string }
export type Honour = { n: string; c: number; y?: number[]; who?: string[] }
export type Boss = { n: string; f?: number; t?: number; w?: number; s?: [number, number][]; g?: number }
export type Season = { y: string; w: number; l?: number; d?: number; pts?: number; gp?: number; p?: number; s?: number; teams?: string[]; pos?: number }
export type Fact = { q: string; a: string; o: string[]; w: string }
export type Team = {
  id: string; name: string; short: string; sport: Sport; league: string; group: string; city: string; country: string; wiki: string; kind: 'team' | 'maker' | 'person'
  info?: { founded?: number; nick?: string[]; venue?: { name: string; cap?: number; op?: number; ll?: [number, number] } }
  boards: Board[]; squad?: SquadP[]; honours: Honour[]; bosses?: Boss[]; bossTitle?: string; retired?: { no: string; n: string }[]; captains?: Boss[]; lists?: List[]
  /** World Cup squads: c is who was in charge, k the captain, p each player's name, position, shirt number and club. */
  cups?: Cup[]
  /** Tennis finals: year, tournament, won, opponent, score, surface, month. And the round reached at each major by year. */
  tour?: [number, string, 0 | 1, string, string, string, number][]; slams?: Record<string, [number, string][]>
  draft?: { n: string; y: number; r: number; k: number; p?: string; col?: string; hof?: number }[]; seasons?: Season[]; finals?: { e: string; y: number; r: string; o: string; s: string }[]
  person?: Record<string, number>; born?: string; path?: { n: string; f: number; t: number; w: number }[]; firstWin?: [number, string, string?]
  record?: { p: number; w: number; d: number; l: number; first?: string[]; big?: [number, number, string, string]; wc?: string[]; wcrec?: number[] }
  story: { intro: string[]; chapters: { h: string; p: string[] }[] }; facts: Fact[]; src?: string[]
}
/** One letter for each game that index.json vouches for. Written by pipeline/modes.ts. */
export const ARCADE = { s: 'stats', w: 'whose', c: 'curve', o: 'over', z: 'zero', b: 'bingo', y: 'spin', r: 'blind', h: 'hot', d: 'deep', f: 'fake', l: 'last', q: 'four', x: 'fifteen', v: 'draw', e: 'race', M: 'today', P: 'perfect', L: 'learn', S: 'story', T: 'timeline', A: 'pairs', N: 'names', H: 'higher', O: 'order', W: 'who', C: 'number', D: 'sudden' } as const
export type Lite = { a?: string; id: string; n: string; s: string; sp: Sport; lg: string; g: string; c: string; cc: string; kd: string; kit: string[]; pc: number; ll?: [number, number]; v?: string; cap?: number; f?: number; gs?: [seasons: number, games: number, has: string]; sq?: 1 }
export type ListRow = { k?: string; a: string; v?: number; x?: [string, string][] }
/** rank: names in order of a number. year: a name for each year. book: a record or prize (k), who holds it (a) and the figure (x). */
export type List = { id: string; t: string; kind: 'year' | 'rank' | 'book'; rows: ListRow[]; u?: string; src: string; won?: number
  /** A list can bring its own questions. ask: about the name, {k} is the row's label. val: about the number, {a} is the name. top: who comes first. fig: about one extra detail. how: what to type when filling it in. tp: the topic. */
  ask?: string; val?: string; top?: string; fig?: [string, string]; how?: string; head?: [string, string]; tp?: 'Cars' | 'Records' | 'History' | 'Awards' }
export type Career = { n: string; p?: string; c?: string; b?: number; q: number; path: [string, number, number, number | null, number | null][] }
export type Cup = { y: number; e: string; c?: string; k?: string; p: [string, string, number, string][] }
export type SportData = { lists: List[]; careers: Career[] }
export type Index = { built: string; teams: Lite[]; packs: Record<string, [string, string, string, number][]> }
export type Sport = 'football' | 'basketball' | 'american-football' | 'baseball' | 'hockey' | 'f1' | 'tennis' | 'cricket' | 'rugby' | 'golf' | 'combat' | 'olympics' | 'cycling'

/** In alphabetical order, so that no sport comes first by choice. */
export const SPORTS: { id: Sport; n: string; kit: string[] }[] = [
  { id: 'american-football', n: 'American football', kit: ['gridiron', 'bands', '#7a2233', '#7a2233', '#f0b429', '#f0b429', '#ffffff'] },
  { id: 'baseball', n: 'Baseball', kit: ['button', 'pins', '#f7f5ee', '#f7f5ee', '#1b4b8f', '#1b4b8f', '#1b4b8f'] },
  { id: 'basketball', n: 'Basketball', kit: ['singlet', 'side', '#e0661f', '#e0661f', '#1d1a18', '#1d1a18', '#ffffff'] },
  { id: 'combat', n: 'Boxing and UFC', kit: ['tank', 'plain', '#b5202a', '#b5202a', '#111111', '#111111', '#ffffff'] },
  { id: 'cricket', n: 'Cricket', kit: ['polo', 'polo', '#f6f1e2', '#f6f1e2', '#7b1e2b', '#2d5a3c', '#7b1e2b'] },
  { id: 'cycling', n: 'Cycling', kit: ['tee', 'plain', '#f6cf1c', '#f6cf1c', '#1b1b1b', '#1b1b1b', '#1b1b1b'] },
  { id: 'football', n: 'Football', kit: ['tee', 'hoops', '#16794a', '#16794a', '#ffffff', '#f5f3ea', '#111111'] },
  { id: 'f1', n: 'Formula 1', kit: ['suit', 'suit', '#d1181f', '#d1181f', '#ffffff', '#f3d21b', '#ffffff'] },
  { id: 'golf', n: 'Golf', kit: ['polo', 'polo', '#17683f', '#17683f', '#f2cf4a', '#f2cf4a', '#ffffff'] },
  { id: 'hockey', n: 'Ice hockey', kit: ['sweater', 'bands', '#0f6b84', '#0f6b84', '#ffffff', '#f4a11f', '#ffffff'] },
  { id: 'olympics', n: 'Olympics', kit: ['singlet', 'sash', '#f4f2ea', '#f4f2ea', '#c8962e', '#c8962e', '#7a5716'] },
  { id: 'rugby', n: 'Rugby', kit: ['rugby', 'hoops', '#274b9a', '#274b9a', '#ffffff', '#c93a3a', '#ffffff'] },
  { id: 'tennis', n: 'Tennis', kit: ['polo', 'polo', '#fafaf6', '#fafaf6', '#3d7a34', '#4b2a78', '#3d7a34'] },
]
export const sportName = (s: string) => SPORTS.find(x => x.id === s)?.n ?? s
export const sportKit = (s: string) => kitOf(SPORTS.find(x => x.id === s)!.kit)
export const kitOf = (k: string[]): Kit => ({ shape: k[0] as ShapeId, pattern: k[1], body: k[2], sleeve: k[3], trim: k[4], mark: k[5], num: k[6] })
const themes = new Map<string, Theme>()
export const themeFor = (k: Kit) => { const key = JSON.stringify(k); let t = themes.get(key); if (!t) themes.set(key, t = themeOf(k)); return t }

const cache = new Map<string, Promise<unknown>>()
const done = new Map<string, unknown>()
export function load<T>(path: string): Promise<T> {
  let p = cache.get(path) as Promise<T> | undefined
  if (!p) {
    p = fetch(`./data/${path}.json`).then(r => { if (!r.ok) throw new Error(`${path} ${r.status}`); return r.json() as Promise<T> }).then(d => { done.set(path, d); return d })
    p.catch(() => cache.delete(path)); cache.set(path, p)
  }
  return p
}
export const loadIndex = () => load<Index>('index')
export const loadTeam = (id: string) => load<Team>('t/' + id)
export const loadSport = (id: string) => load<SportData>('s/' + id).catch(() => ({ lists: [], careers: [] }) as SportData)
export const loadPlayers = () => load<[string, ...number[]][]>('players')
/** Load something and re-render when it lands. */
export function useLoad<T>(path: string | null): T | null | 'error' {
  const [, bump] = useState(0), [bad, setBad] = useState<string | null>(null)
  useEffect(() => { if (!path || done.has(path)) return; let on = true; load(path).then(() => on && bump(n => n + 1), () => on && setBad(path)); return () => { on = false } }, [path])
  return path && done.has(path) ? done.get(path) as T : bad && bad === path ? 'error' : null
}

/** "the Boston Celtics" but "Arsenal". */
export const the = (t: { name?: string; n?: string; league?: string; lg?: string }) => { const l = t.league ?? t.lg ?? '', n = t.name ?? t.n ?? ''; return ['nba', 'nfl', 'mlb', 'nhl'].includes(l) ? 'the ' + n : n }
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
export const fmt = (v: number, k?: string) => k === 'avg' ? v.toFixed(3).replace(/^0/, '') : k === 'era' ? v.toFixed(2) : k?.endsWith('pg') ? v.toFixed(1) : v >= 10000 || (k && v >= 1000) ? v.toLocaleString('en-US') : String(v)
/** Years in charge. Someone who came back has each spell listed, because "1994 to 2010" would be untrue. */
export const terms = (b: Boss) => {
  const one = ([f, t]: [number, number]) => t === 0 ? `${f} to now` : t === f || !t ? String(f) : `${f} to ${t}`
  if (!b.f) return ''
  if (b.g) return b.t === 0 ? `now, first in ${b.f}` : `between ${b.f} and ${b.t}`
  if (!b.s) return one([b.f, b.t ?? b.f])
  return b.s.length > 3 ? `${b.s.length} spells, ${b.f} to ${b.t || 'now'}` : b.s.map(one).join(' and ')
}
export const span = (r: { f?: number; t?: number; d?: number }) => !r.f ? "" : r.d ? `debut ${r.f}` : r.t === 0 ? `since ${r.f}` : !r.t || r.t === r.f ? `in ${r.f}` : `${r.f} to ${r.t}`
const WHOLE = new Set(['Carlos Alberto', 'Roberto Carlos', 'Zé Roberto', 'Júlio César', 'Djalma Santos', 'Nílton Santos', 'Thiago Silva', 'Son Heung-min', 'Park Ji-sung', 'Kim Min-jae'])
export const surname = (n: string) => { if (WHOLE.has(n)) return n; const w = n.replace(/ (Jr\.?|Sr\.?|II|III|IV)$/, '').split(' '); const i = w.findIndex((x, j) => j > 0 && /^(van|von|de|di|da|del|der|dos|la|le|mc|st\.?|ter|ten|el|al)$/i.test(x)); return (i > 0 ? w.slice(i) : w.slice(-1)).join(' ') }
/** The short name people chant: Arsenal, Lakers, Brazil. */
export const nick = (t: Lite) => t.lg === 'football-clubs' || t.sp === 'f1' || /^(nt|cr|ru)-/.test(t.id) ? t.n.replace(/^(Republic of|AC|FC) /, '') : t.n.startsWith(t.c) ? t.n.slice(t.c.length).trim() || t.n : t.n.split(' ').at(-1)!
