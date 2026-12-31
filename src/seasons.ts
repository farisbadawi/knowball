/** Season files: every game, line-up and player line, and the questions made from them. */
import { fmt, load, surname, the, type Col, type Lite } from './data'
import { nearNumbers, norm, pick, poss, shuffle, type NameList, type Q, type Rnd, roll } from './quiz'

export type Extra = {
  l?: number[]; f?: string; k?: number; b?: number[]; s?: [number, number | string, number, number][]; t?: [number, string, number?][]; a?: number; m?: string; p?: string; pw?: 0 | 1
  r?: 'W' | 'D' | 'L' | 'O'; q?: number[]; sp?: number; ot?: number; gk?: number; gw?: number; bt?: number[]; bw?: number[]; pm?: number | string; by?: string; v?: string; d?: [number, number, number | string, number, string?][]; w?: string; wi?: number; tm?: string; nr?: 1; ti?: 1; tr?: [string, number][]
}
export type Game = [date: string, comp: number, round: string, opp: number, at: 0 | 1 | 2, us: number | string | null, them: number | string | null, x?: Extra]
export type Year = { n: string; c: string[]; o: string[]; p: [string, string?, number?][]; g: Game[]; st?: Record<string, number[][]>; st2?: Record<string, number[][]>; xi?: { n: string; l: number[]; q: string[] }[]; /** Everybody on the roster, where there is one. */ r?: number[] }
export type Sum = { y: number; n: string; w?: number; d?: number; l?: number; o?: number; gf?: number; ga?: number; pos?: number; of?: number; pts?: number; lg?: string; won?: string[]; m?: string[]; t?: [number, string, number][]; lo?: 1; h?: string; f: number }
export type Kind = 'tennis' | 'football' | 'nation' | 'basketball' | 'american-football' | 'hockey' | 'baseball' | 'cricket' | 'racing' | 'rugby'
export type Book = { k: Kind; cols: Col[]; cols2?: Col[]; n1?: string; n2?: string; s: Sum[]; src: string[] }
export const loadBook = (id: string) => load<Book>('g/' + id)
export const loadYear = (id: string, s: Sum) => load<Record<string, Year>>(`g/${id}.${s.f}`).then(f => f[String(s.y)])

export const day = (d: string, y = true) => new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', ...(y ? { year: 'numeric' } : {}), timeZone: 'UTC' })
export const ord = (n: number) => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th')
export const result = (g: Game) => { const r = g[7]?.r; if (r) return r === 'O' ? 'L' : r; const [a, b] = [g[5], g[6]]; return typeof a !== 'number' || typeof b !== 'number' ? 'D' : a > b ? 'W' : a < b ? 'L' : 'D' }
export const board = (g: Game) => g[7]?.nr ? 'No result' : g[5] == null ? '' : g[6] == null ? String(g[5]) : typeof g[5] === 'string' ? `${g[5]}, ${g[6]}` : `${g[5]}-${g[6]}`
const lower = (s: string) => /^(Matchday|Week|Group|Round|Final$|Third|Quarter|Semi|First|Second|Fourth|Fifth|Sixth|Series|Last|Intermediate|Qualif|Wild|Div|Conf)/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1).replace(/ Stage\b/, ' stage').replace(/ Round\b/, ' round') : s
/** "Champions League, round of 16, away". */
export const where = (y: Year, g: Game) => { const c = y.c[g[1]], one = y.c.length === 1; return [one || g[2] && /^(playoffs|postseason)$/i.test(c) ? '' : c, g[2] && lower(g[2]), g[4] === 1 ? 'away' : g[4] === 0 ? 'at home' : ''].filter(Boolean).join(', ') }
export const man = (y: Year, i: number) => y.p[i]?.[0] ?? ''
export const goals = (y: Year, g: Game) => {
  const by = new Map<string, string[]>(); for (const [m, w, , k] of g[7]?.s ?? []) { const n = typeof w === 'number' ? surname(man(y, w)) : `${surname(w)} (own goal)`; by.set(n, [...by.get(n) ?? [], (m ? String(m) : '') + (k === 1 ? ' pen' : '')]) }
  return [...by].map(([n, m]) => { const at = m.filter(Boolean); return at.length ? `${n} ${at.join(', ')}` : m.length > 1 ? `${n} (${m.length})` : n }).join(', ')
}
/** One line that says what happened. */
/** What happened in a game. `score` off leaves out the opening sentence, for pages that already show it. */
export const story = (t: Lite, y: Year, g: Game, score = true) => {
  const x = g[7] ?? {}, opp = y.o[g[3]], bits = [`${t.n} ${board(g)} ${opp}`.replace(/\s+/g, ' '), where(y, g), day(g[0])].filter(Boolean), s = goals(y, g)
  if (x.d) { const best = x.d.map(d => `${man(y, d[0])} ${typeof d[2] === 'number' ? ord(d[2]) : 'did not finish'}${d[1] ? ` from ${ord(d[1])} on the grid` : ''}`).join(', '); return `${opp}, ${day(g[0])}. ${best}.${x.w ? ` ${x.w.split(', ')[0]} won it.` : ''}` }
  return (score ? bits.join(', ') + '.' : '') + (x.p ? ` ${t.n} ${+x.p.split('-')[0] > +x.p.split('-')[1] ? 'won' : 'lost'} the shootout ${x.p}.` : '') + (s ? ` Scorers: ${s}.` : '') + (x.bt ? ` ${man(y, x.bt[0])} made ${x.bt[1]}.` : '') + (x.bw ? ` ${man(y, x.bw[0])} took ${x.bw[1]} for ${x.bw[2]}.` : '')
}

/** How much a game matters, so finals come up more than a wet Tuesday in October. */
export const weight = (y: Year, g: Game) => { const r = g[2], c = y.c[g[1]]; return (/^(the )?final$|super bowl|finals?,|world series|stanley cup final|nba finals/i.test(r) ? 9 : /semi|conference champ|league championship/i.test(r) ? 5 : /quarter|round of 16|last 16|divis/i.test(r) ? 3 : 1) * (/friendl|shield|super ?cup|supercopa|supercoppa|troph[ée]e|schild/i.test(c) ? .3 : /champions league$|european cup|world cup$|copa am|championship$/i.test(c) ? 1.8 : 1) }
export const draw = <T,>(l: readonly T[], w: (x: T) => number, r: Rnd = roll) => { let n = l.reduce((a, x) => a + w(x), 0) * r(); for (const x of l) if ((n -= w(x)) <= 0) return x; return l[l.length - 1] }
/** Recent years and winning years come up most. Every year can. */
export const pickYears = (b: Book, n: number, ok: (s: Sum) => boolean = () => true, r: Rnd = roll) => {
  const out: Sum[] = [], pool = b.s.filter(ok), last = pool.at(-1)?.y ?? 0
  while (out.length < n && pool.length) { const s = draw(pool, x => (x.won?.length ? 3 : 1) * (last - x.y < 15 ? 3 : last - x.y < 40 ? 2 : 1), r); out.push(s); pool.splice(pool.indexOf(s), 1) }
  return out
}

const four = (right: string, wrong: string[], r: Rnd) => { const seen = new Set([norm(right)]), w: string[] = []; for (const x of wrong) if (x && !seen.has(norm(x)) && w.length < 3) { seen.add(norm(x)); w.push(x) } if (w.length < 3) return null; const o = shuffle([right, ...w], r); return { o, a: o.indexOf(right) } }
/** Scores that could have happened. */
export function scores(g: Game, r: Rnd = roll): string[] {
  const a = g[5] as number, b = g[6] as number, right = `${a}-${b}`, out = new Set<string>(), hi = a + b > 40, mid = !hi && a + b > 14
  for (let i = 0; i < 80 && out.size < 3; i++) {
    const j = () => hi ? Math.round((r() - .5) * (a + b > 150 ? 26 : 16)) : Math.floor(r() * (mid ? 7 : 4)) - (mid ? 3 : 1), x = r() < .3 ? b : Math.max(0, a + j()), y = r() < .3 && x !== b ? a : Math.max(0, b + j()), s = `${x}-${y}`
    if (s === right || (x === y && hi) || Math.abs(x - a) + Math.abs(y - b) < (hi ? 4 : 1)) continue
    out.add(s)
  }
  return [...out]
}
const dash = (f: string) => f.split('').join('-')
const led = (k: Kind, c: Col) => k === 'football' || k === 'nation' ? c.k === 'g' ? 'top scorer' : c.k === 'a' ? 'top assister' : '' : k === 'racing' && c.k === 'w' ? '' : ''

/** Every question one season can give. */
export function seasonQs(t: Lite, b: Book, s: Sum, y: Year | null, r: Rnd = roll): Q[] {
  const out: Q[] = [], T = the(t), P = poss(T), N = s.n, id = (k: string) => `${t.id}:g:${s.y}:${k}`, near = b.s.filter(x => x !== s && Math.abs(x.y - s.y) < 14)
  const add = (k: string, q: string, right: string, wrong: string[], why: string, print?: Q['print']) => { const o = four(right, wrong, r); if (o) out.push({ id: id(k), q, ...o, why, topic: 'Records', tid: t.id, print }) }
  const rec = s.w == null ? '' : `${T.replace(/^the/, 'The')} won ${s.w}${s.d ? `, drew ${s.d}` : ''} and lost ${(s.l ?? 0) + (s.o ?? 0)} in ${N}.`, lg = s.lg && !/^(as the|with) /.test(s.lg) ? s.lg : ''
  if (s.pos && b.k === 'football' && lg) add('pos', `Where did ${t.n} finish in the ${N} ${lg}?`, ord(s.pos), shuffle([-4, -3, -2, -1, 1, 2, 3, 4, 5].map(d => s.pos! + d).filter(x => x > 0 && x <= (s.of ?? 20)), r).map(ord), `${ord(s.pos)} of ${s.of}. ${rec}`)
  if (s.pos && b.k === 'racing') add('pos', t.kd === 'person' ? `Where did ${t.n} finish in the ${N} World Championship?` : `Where did ${t.n} finish in the ${N} Constructors' Championship?`, ord(s.pos), shuffle([1, 2, 3, 4, 5, 6, 7, 8].filter(x => x !== s.pos), r).map(ord), `${ord(s.pos)} with ${s.pts} points.`)
  for (const [c, n, v] of s.t ?? []) { const col = b.cols[c], w = shuffle([...new Set(near.flatMap(x => (x.t ?? []).filter(z => z[0] === c).map(z => z[1])))], r), l = led(b.k, col), u = (s.lo ? 'league ' : '') + col.u; add('top' + col.k, l && !s.lo ? `Who was ${poss(t.n)} ${l} in ${N}?` : `Who had the most ${u} for ${T} in ${N}?`, n, w, `${n} had ${fmt(v, col.k)} ${u}.`, { name: surname(n) }) }
  // the best known players come first in a basketball roster
  if (y?.r && b.k === 'basketball') for (const i of y.r.filter(i => y.p[i][2]).slice(0, 4)) add('no:' + norm(man(y, i)), `Which number did ${man(y, i)} wear for ${T} in ${N}?`, String(y.p[i][2]), shuffle([...new Set(y.r.map(j => String(y.p[j][2] || '')))].filter(z => z && z !== String(y.p[i][2])), r), `${man(y, i)}${y.p[i][1] ? `, ${y.p[i][1].toLowerCase()}` : ''}, number ${y.p[i][2]}.`, { name: surname(man(y, i)), number: y.p[i][2] })
  if (y?.r) for (const pos of ['Quarterback', 'Running back', 'Kicker']) { const l = y.r.filter(i => y.p[i][1] === pos); if (l.length) { const i = pick(l, r); add('pos:' + pos[0], pos === 'Kicker' ? `Who kicked for ${T} in ${N}?` : `Which of these was a ${pos.toLowerCase()} for ${T} in ${N}?`, man(y, i), shuffle(y.r.filter(j => y.p[j][1] !== pos), r).slice(0, 6).map(j => man(y, j)), `The ${pos.toLowerCase()}s on the roster: ${l.map(j => man(y, j)).join(', ')}.`, { name: surname(man(y, i)) }) } }
  if (y?.r) for (const [pos, n] of [['Quarterback', 1], ['Running back', 1], ['Receiver', 2], ['Wide receiver', 2], ['Linebacker', 1]] as [string, number][]) for (const i of y.r.filter(i => y.p[i][1] === pos && y.p[i][2]).slice(0, n)) add('no:' + norm(man(y, i)), `Which number did ${man(y, i)} wear for ${T} in ${N}?`, String(y.p[i][2]), shuffle([...new Set(y.r.filter(j => y.p[j][1] === pos || Math.abs((y.p[j][2] ?? 0) - y.p[i][2]!) < 9).map(j => String(y.p[j][2] || '')))].filter(z => z && z !== String(y.p[i][2])), r), `${man(y, i)}, ${pos.toLowerCase()}, number ${y.p[i][2]}.`, { name: surname(man(y, i)), number: y.p[i][2] })
  if (s.m?.length === 1 && s.m[0]) add('boss', `Who was in charge of ${T} in ${N}?`, s.m[0], shuffle(near.flatMap(x => x.m ?? []).filter(m => !s.m!.includes(m)), r), `${s.m[0]}. ${rec}`, { name: surname(s.m[0]) })
  const only = (k: 'w' | 'l', v: number) => b.s.filter(x => x.lg === s.lg && x[k] === v).length
  if (s.w != null && s.l != null && s.w + s.l > 9 && b.k !== 'racing') {
    const L = s.l + (s.o ?? 0), what = b.k === 'nation' || b.k === 'cricket' ? 'matches' : b.k === 'football' ? 'league games' : 'regular season games'
    if (L < 6 || only('l', s.l) < 3) add('lost', `How many ${what} did ${T} lose in ${N}?`, String(L), nearNumbers(L, r), rec); else add('won', `How many ${what} did ${T} win in ${N}?`, String(s.w), nearNumbers(s.w, r), rec)
    const same = near.filter(x => x.lg === s.lg && x.w !== s.w).map(x => x.n); add('when', `In which ${/\//.test(N) ? 'season' : 'year'} did ${T} win ${s.w}${s.d ? `, draw ${s.d}` : ''} and lose ${L}?`, N, shuffle(same, r), rec + (s.won ? ` They won the ${s.won[0]}.` : ''), { number: N.slice(-2) })
  }
  if (!y) return out
  const M = (i: number) => man(y, i), cup = (g: Game) => `${y.c.length > 1 ? y.c[g[1]] : 'game'}${g[2] ? ` ${lower(g[2])}` : ' game'}`, vs = (g: Game) => `${y.o[g[3]]}${g[4] === 1 ? ' away' : g[4] === 0 ? ' at home' : ''} on ${day(g[0])}`, line = (g: Game) => story(t, y, g), others = [...new Set(near.flatMap(x => x.t ?? []).map(z => z[1]))], squad = y.p.map(p => p[0]), gk = /Goalkeeper|Goalie/
  // player numbers, competition by competition
  for (const [ci, rows] of Object.entries(y.st ?? {})) {
    const c = y.c[+ci], big = /champions league$|world cup$|playoffs|postseason|european cup|copa/i.test(c)
    for (const k of b.k === 'football' || b.k === 'nation' ? [1, 2] : b.k === 'racing' ? [1, 5] : b.k === 'cricket' ? [1, 4] : b.k === 'american-football' ? [1, 3, 5] : b.k === 'hockey' ? [1, 3] : b.k === 'baseball' ? [4, 3] : [1, 2, 3, 7, 8, 9]) {
      const col = b.cols[k], half = k > 6 && b.k === 'basketball' ? Math.max(...rows.map(x => x[1])) / 2 : 0, l = rows.filter(x => x[k + 1] && x[1] >= half).sort((a, z) => z[k + 1] - a[k + 1]); if (!l.length || !col) continue; const [top, sec] = l, comp = b.k === 'racing' ? '' : ` in the ${c.charAt(0) === 'P' && c !== 'Premier League' || /^(Regular|Postseason|Play)/.test(c) ? c.toLowerCase() : c}`.replace(/the (test matches|one-day|twenty20|friendlies)/i, '$1')
      if (top[k + 1] > (sec?.[k + 1] ?? 0) && l.length > 1) add(`lead${ci}${k}`, `Who had the most ${col.u} for ${T}${comp} in ${N}?`, M(top[0]), shuffle(l.slice(1, 7).map(x => M(x[0])).concat(others), r), `${M(top[0])} had ${fmt(top[k + 1], col.k)}.${sec ? ` ${M(sec[0])} was next with ${fmt(sec[k + 1], col.k)}.` : ''}`, { name: surname(M(top[0])), number: y.p[top[0]][2] || undefined })
      const x = l[Math.floor(r() * Math.min(big ? 4 : 3, l.length))]; if (x[k + 1] > 1) add(`n${ci}${k}${norm(M(x[0]))}`, `How many ${col.u} did ${M(x[0])} ${/runs|goals|points|touchdowns/.test(col.u) ? 'score' : /wickets/.test(col.u) ? 'take' : 'have'} for ${T}${comp} in ${N}?`, fmt(x[k + 1], col.k), nearNumbers(x[k + 1], r, n => fmt(n, col.k)), `${fmt(x[k + 1], col.k)}${x[1] ? ` in ${x[1]} ${b.cols[0].u}` : ''}.`, { name: surname(M(x[0])) })
    }
  }
  // the games themselves
  const gs = y.g.filter(g => g[5] != null), chosen = new Set<Game>(); for (let i = 0; i < 16 && chosen.size < Math.min(9, gs.length); i++) chosen.add(draw(gs, g => weight(y, g), r))
  for (const g of chosen) {
    const x = g[7] ?? {}, k = g[0], opp = y.o[g[3]], nums = typeof g[5] === 'number' && typeof g[6] === 'number', last = /^(the )?final$|super bowl/i.test(g[2])
    if (nums) add('s' + k, `What was the score when ${T} played ${vs(g)}?`, `${g[5]}-${g[6]}`, scores(g, r), line(g))
    if (g[2] && y.c.length > 1 && !/matchday|week|group|series|game/i.test(g[2]) && !/league$|liga$|serie a/i.test(y.c[g[1]] + (/matchday/i.test(g[2]) ? '' : ' '))) add('o' + k, `Who did ${T} play in the ${N} ${y.c[g[1]]} ${lower(g[2])}?`, opp, shuffle(y.o.filter(o => o !== opp), r), line(g))
    if (x.l && x.l.length >= 5) {
      const n = pick(x.l, r), used = new Set([...x.l, ...x.b ?? []]), out3 = y.p.map((_, i) => i).filter(i => !used.has(i) && gk.test(y.p[i][1] ?? '') === gk.test(y.p[n][1] ?? '')), rest = y.p.map((_, i) => i).filter(i => !used.has(i))
      if (!gk.test(y.p[n][1] ?? '')) add('l' + k, `Which of these started for ${T} against ${vs(g)}?`, M(n), shuffle(out3.length >= 3 ? out3 : rest, r).map(M), line(g), { name: surname(M(n)), number: y.p[n][2] || undefined })
      if (gk.test(y.p[x.l[0]]?.[1] ?? '')) { const keep = y.p.map((p, i) => gk.test(p[1] ?? '') && i !== x.l![0] ? M(i) : '').filter(Boolean); add('gk' + k, `Who was in goal for ${T} against ${vs(g)}?`, M(x.l[0]), shuffle(keep.concat(shuffle(squad.filter(n => !keep.includes(n)), r).slice(0, 3)), r), line(g), { name: surname(M(x.l[0])) }) }
      if (x.k != null) add('k' + k, `Who captained ${T} against ${vs(g)}?`, M(x.k), shuffle(x.l.filter(i => i !== x.k).map(M), r), `${M(x.k)}. ${line(g)}`, { name: surname(M(x.k)) })
      if (x.f && b.k === 'football' && x.f.length > 2) add('f' + k, `What formation did ${T} start in against ${vs(g)}?`, dash(x.f), shuffle(['433', '442', '4231', '352', '343', '532', '4141', '4312', '3421'].filter(f => f !== x.f), r).map(dash), line(g))
    }
    const sc = (x.s ?? []).filter(z => typeof z[1] === 'number') as [number, number, number, number][]
    if (sc.length && y.p.length > 6) { const names = new Set(sc.map(z => M(z[1]))), a = pick(sc, r), pool = (x.l ? x.l.map(M) : (Object.values(y.st ?? {}).flat().map(z => M(z[0])).concat(squad))).filter(n => !names.has(n)); add('g' + k, `Who scored for ${T} against ${vs(g)}?`, M(a[1]), shuffle([...new Set(pool)], r), line(g), { name: surname(M(a[1])) }); if (a[2] >= 0) add('a' + k, `Who set up ${poss(surname(M(a[1])))} goal against ${vs(g)}?`, M(a[2]), shuffle([...new Set(pool.concat([...names]))].filter(n => n !== M(a[1])), r), `${M(a[2])}. ${line(g)}`, { name: surname(M(a[2])) }) }
    if (x.q && b.k === 'basketball') add('q' + k, `Who scored the most points for ${T} against ${vs(g)}?`, M(x.q[0]), shuffle(y.p.map(p => p[0]), r), `${M(x.q[0])} had ${x.q[1]} points. ${line(g)}`, { name: surname(M(x.q[0])), number: x.q[1] })
    if (x.q && b.k === 'american-football') add('q' + k, `Who had the most rushing yards for ${T} against ${vs(g)}?`, M(x.q[2]), shuffle(y.p.filter(p => /back|receiver|quarter/i.test(p[1] ?? '')).map(p => p[0]), r), `${M(x.q[2])} had ${x.q[3]}. ${M(x.q[0])} threw for ${x.q[1]} and ${M(x.q[4])} caught ${x.q[5]}. ${line(g)}`, { name: surname(M(x.q[2])) })
    if (x.sp != null) add('p' + k, `Who was ${poss(T)} starting ${b.k === 'baseball' ? 'pitcher' : 'quarterback'} against ${vs(g)}?`, M(x.sp), shuffle(y.p.filter(p => b.k === 'baseball' ? /pitch/i.test(p[1] ?? '') : /quarterback/i.test(p[1] ?? '')).map(p => p[0]).concat(b.k === 'baseball' ? [] : near.flatMap(z => (z.t ?? []).filter(q => q[0] === 1).map(q => q[1]))), r), `${M(x.sp)}. ${line(g)}`, { name: surname(M(x.sp)) })
    if (x.gw != null) add('gw' + k, `Who scored the winner for ${T} against ${vs(g)}?`, M(x.gw), shuffle((Object.values(y.st ?? {})[0] ?? []).slice(0, 14).map(z => M(z[0])), r), `${M(x.gw)}. ${line(g)}`, { name: surname(M(x.gw)) })
    if (x.bt) add('bt' + k, `Who was ${poss(T)} top scorer against ${opp} in the match that started on ${day(k)}?`, M(x.bt[0]), shuffle((x.l ?? []).slice(0, 8).map(M), r), line(g), { name: surname(M(x.bt[0])), number: x.bt[1] })
    if (x.d) {
      const d = x.d[0]; if (t.kd === 'person') add('r' + k, `Where did ${t.n} finish in the ${s.y} ${opp}?`, typeof d[2] === 'number' ? ord(d[2]) : 'Did not finish', shuffle([1, 2, 3, 4, 5, 6, 8].map(ord).concat('Did not finish'), r), line(g))
      add('w' + k, `Who won the ${s.y} ${opp}?`, x.wi != null ? M(x.wi) : x.w!.split(', ')[0], shuffle([...new Set(y.g.flatMap(z => z[7]?.w ? [z[7].w.split(', ')[0]] : z[7]?.wi != null ? [M(z[7].wi)] : []).concat(squad))], r), line(g))
    }
    if (last && nums && x.m) add('m' + k, `Who managed ${T} in the ${N} ${cup(g)}?`, x.m, shuffle(near.flatMap(z => z.m ?? []), r), line(g))
  }
  return out
}

/** Lists to fill in from one season. */
export function seasonLists(t: Lite, b: Book, s: Sum, y: Year): NameList[] {
  const out: NameList[] = [], all = new Map<number, number[]>(), pl = (ps: [number, string][], id: string, title: string, ask: string, min = 3) => { if (ps.length >= min && ps.length < 70) out.push({ id: `g${s.y}:${id}`, t: title, ask, rows: ps.map(([i, h]) => ({ a: man(y, i), hint: h })) }) }
  for (const rows of Object.values(y.st ?? {})) for (const x of rows) { const a = all.get(x[0]) ?? b.cols.map(() => 0); x.slice(1).forEach((v, i) => { a[i] += v ?? 0 }); all.set(x[0], a) }
  const by = (k: number) => [...all].filter(([, v]) => v[k] > 0).sort((a, z) => z[1][k] - a[1][k]), u = (k: number, v: number[]) => `${fmt(v[k], b.cols[k].k)} ${v[k] === 1 ? b.cols[k].u.replace(/s$/, '') : b.cols[k].u}`, ap = by(0)
  if (b.k !== 'racing') pl(ap.slice(0, 45).map(([i, v]) => [i, [y.p[i][1], u(0, v)].filter(Boolean).join(', ')]), 'squad', `Players used in ${s.n}`, `Name everyone who played for ${the(t)} in ${s.n}.`, 8)
  if (y.r && y.r.length >= 20) out.push({ id: `g${s.y}:roster`, t: `The ${s.n} roster`, ask: `Name everyone on the roster of ${the(t)} in ${s.n}. Surnames are enough.`, rows: y.r.map(i => ({ a: man(y, i), hint: [y.p[i][2] || '', y.p[i][1]].filter(Boolean).join('. ') })) })
  for (const k of b.k === 'baseball' ? [4, 3] : b.k === 'american-football' ? [3, 5, 8] : [1, 2]) if (b.cols[k] && b.k !== 'racing') pl(by(k).slice(0, 25).map(([i, v]) => [i, u(k, v)]), b.cols[k].k, `${b.cols[k].n} in ${s.n}`, b.cols[k].k === 'g' ? `Name everyone who scored for ${the(t)} in ${s.n}.` : `Name the leaders in ${b.cols[k].u} for ${the(t)} in ${s.n}.`)
  if (b.k === 'basketball') for (const [ci, rows] of Object.entries(y.st ?? {})) pl(rows.filter(x => x[8] > 0).sort((a, z) => z[8] - a[8]).slice(0, 12).map(x => [x[0], `${fmt(x[8], 'ppg')} points per game`]), 'ppg' + ci, `Points per game, ${s.n}${/^Regular/.test(y.c[+ci]) ? '' : ' ' + y.c[+ci].toLowerCase()}`, `Name the leading scorers for ${the(t)} in ${s.n}.`)
  for (const [ci, rows] of Object.entries(y.st ?? {})) if (Object.keys(y.st!).length > 1 && !/^Regular/.test(y.c[+ci])) pl(rows.filter(x => x[2] > 0).slice(0, 25).map(x => [x[0], `${fmt(x[2], b.cols[1].k)} ${x[2] === 1 ? b.cols[1].u.replace(/s$/, '') : b.cols[1].u}`]), 'c' + ci, `${y.c[+ci]} ${b.cols[1].u}, ${s.n}`, `Who scored for ${the(t)} in the ${s.n} ${y.c[+ci]}?`)
  y.c.forEach((c, ci) => { const g = y.g.filter(g => g[1] === ci), seen = new Set<number>(), o = g.filter(g => !seen.has(g[3]) && seen.add(g[3])); if (o.length >= 4 && b.k !== 'racing') out.push({ id: `g${s.y}:o${ci}`, t: `${b.k === 'nation' || y.c.length === 1 ? '' : c + ' '}opponents in ${s.n}`.replace(/^o/, 'O'), ask: `Name every team ${the(t)} played in ${/^Regular/.test(c) ? 'the regular season' : c} in ${s.n}.`, rows: o.map(z => ({ a: y.o[z[3]], hint: g.filter(q => q[3] === z[3]).slice(0, 4).map(q => q[6] == null || typeof q[5] === 'string' ? result(q) : `${board(q)}${q[4] === 1 ? ' away' : ''}`).join(', ') })) }) })
  return out
}
/** Year by year lists for the whole history: the leader each season. */
export function bookLists(t: Lite, b: Book): NameList[] {
  const out: NameList[] = []
  b.cols.forEach((c, k) => { const rows = b.s.flatMap(s => (s.t ?? []).filter(z => z[0] === k).map(z => ({ a: z[1], hint: s.n, after: `${fmt(z[2], c.k)} ${s.lo ? 'league ' : ''}${c.u}` }))); if (rows.length >= 8) out.push({ id: 'gtop' + c.k, t: `Most ${c.u}, season by season`, ask: `Who had the most ${c.u} for ${the(t)} each season?`, rows: rows.slice(-60) }) })
  return out
}
