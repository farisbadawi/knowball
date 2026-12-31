/** Every question in the game is made here, from data, with no screen attached so it can be tested. */
import { cap, fmt, span, terms, surname, the, type Board, type Col, type Lite, type List, type ListRow, type Row, type Sport, type Team } from './data'

export type Topic = 'Players' | 'Trophies' | 'Squad' | 'History' | 'Ground' | 'Managers' | 'Records' | 'Awards' | 'Draft' | 'Finals' | 'Majors' | 'Cars' | 'World Cups'
export type Q = { id: string; q: string; o: string[]; a: number; why: string; topic: Topic; tid?: string; sp?: string; print?: { number?: string | number; name?: string } }
export type Rnd = () => number
export const seeded = (seed: number): Rnd => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
export const hash = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0 }
let dice: Rnd = Math.random, fixed = false
/** Every game is dealt with this. Fix it with a word, and the same word deals the same game to anybody. */
export const roll: Rnd = () => dice()
export const reseed = (word: string | null) => { dice = word ? seeded(hash(word)) : Math.random; fixed = !!word }
/** What you have learned decides which questions you get, except in a game that has to be the same for two people. */
export const even = () => fixed
export const shuffle = <T,>(a: readonly T[], r: Rnd = roll) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] } return b }
export const pick = <T,>(a: readonly T[], r: Rnd = roll) => a[Math.floor(r() * a.length)]

/** Letters and digits only, with accents removed, so "Özil" and "ozil" match. */
export const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ø/gi, 'o').replace(/ł/gi, 'l').replace(/đ/gi, 'd').replace(/ß/g, 'ss').replace(/æ/gi, 'ae').replace(/ı/g, 'i').toLowerCase().replace(/&/g, 'and').replace(/['’.`]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
const NICK: Record<string, string[]> = {
  'manchester united': ['man united', 'man utd', 'man u', 'united'], 'manchester city': ['man city', 'city'], 'tottenham hotspur': ['tottenham', 'spurs'], 'paris saint germain': ['psg', 'paris'], 'wolverhampton wanderers': ['wolves'], 'west bromwich albion': ['west brom'],
  'internazionale': ['inter', 'inter milan'], 'inter milan': ['inter', 'internazionale'], 'ac milan': ['milan'], 'milan': ['ac milan'], 'atletico madrid': ['atletico'], 'athletic bilbao': ['athletic', 'bilbao'], 'borussia dortmund': ['dortmund', 'bvb'], 'borussia monchengladbach': ['gladbach', 'monchengladbach'], 'bayern munich': ['bayern'], 'bayer leverkusen': ['leverkusen'],
  'united states': ['usa', 'us', 'america'], 'philadelphia 76ers': ['sixers', '76ers'], 'red bull': ['red bull racing'], 'soviet union': ['ussr'], 'west germany': ['germany'], 'nottingham forest': ['forest', 'nottm forest'], 'newcastle united': ['newcastle'], 'leeds united': ['leeds'], 'blackburn rovers': ['blackburn'], 'boston red sox': ['red sox'], 'chicago white sox': ['white sox'], 'toronto blue jays': ['blue jays', 'jays'], 'portland trail blazers': ['trail blazers', 'blazers'], 'toronto maple leafs': ['maple leafs', 'leafs'], 'detroit red wings': ['red wings'], 'columbus blue jackets': ['blue jackets'], 'vegas golden knights': ['golden knights'], 'real sociedad': ['sociedad'], 'benfica': ['sl benfica'],
}
const EVENT = / (grand prix|open|championships?|masters|classic|internationals?|invitational|tournament|indoors?|cup|finals|games)$/
const COMMON = new Set('united city real san new los angeles york club athletic state old fc the of and saint st west north south east county town royal bay golden kansas tampa green las vegas jr sr ii iii iv'.split(' '))
/** Every spelling that counts as naming this answer. */
export function accepts(answer: string): string[] {
  const n = norm(answer), out = new Set([n]), w = n.split(' ')
  for (const x of NICK[n] ?? []) out.add(x)
  // "Monaco Grand Prix" is Monaco and "Queen's Club Championships" is Queen's Club, but "prix" or "championships" alone names nothing
  if (EVENT.test(n)) { const short = n.replace(EVENT, '').trim(); if (short.length > 1) { out.add(short); const y = /^(\d{4}) (.+)$/.exec(short); if (y) out.add(`${y[2]} ${y[1]}`) } return [...out] }
  if (w.length > 1) {
    const s = norm(surname(answer)); if (s.length > 1 && !COMMON.has(s)) out.add(s)
    const last = w.filter(x => !/^(jr|sr|ii|iii|iv)$/.test(x)).at(-1)!; if (last.length > 2 && !COMMON.has(last)) out.add(last)
    for (const [i, x] of w.entries()) if (/^(?=.*\d)(?=.*[a-z])[a-z0-9]{3,}$/.test(x) && !/^\d/.test(w[i + 1] ?? '')) out.add(x) // a car's code
    out.delete('hybrid')
    if (w.length > 2) out.add(w.filter(x => !/^(jr|sr|ii|iii|iv)$/.test(x)).slice(-2).join(' '))
    if (/ (united|city|town|rovers|wanderers|hotspur|athletic|albion|county)$/.test(n)) out.add(w.slice(0, -1).join(' '))
  }
  return [...out].filter(Boolean)
}

/** Why a typed name did not count: it is already up, or it is not one of the answers. */
export const notIt = (rows: { a: string }[], typed: string, years?: boolean) => match(rows, typed, new Set(), years).length ? 'You already have that one.' : `"${typed.trim()}" is not on this list. Check the spelling.`
export const uniq = <X,>(a: X[]) => [...new Set(a)]
function options(right: string, wrong: string[], r: Rnd): { o: string[]; a: number } | null {
  const seen = new Set([norm(right)]), w = wrong.filter(x => x && !seen.has(norm(x)) && seen.add(norm(x))).slice(0, 3); if (w.length < 3) return null // one name spelled two ways counts once
  const o = shuffle([right, ...w], r); return { o, a: o.indexOf(right) }
}
/** Wrong numbers near enough to make you think. */
export function nearNumbers(v: number, r: Rnd, f: (n: number) => string = String): string[] {
  const out = new Set<string>(), dec = !Number.isInteger(v), step = v >= 20000 ? 1000 : v >= 2000 ? 100 : v >= 400 ? 10 : 1, right = f(v)
  for (let i = 0; i < 60 && out.size < 3; i++) {
    const mag = v < 8 ? 1 + Math.floor(r() * 4) : v * (.1 + r() * .32), s = r() < .5 ? -1 : 1
    let x = v + s * mag; x = dec ? Math.round(x * 10) / 10 : v >= 400 ? Math.round((x - v) / step) * step + v : Math.round(x)
    if (x > 0 || v < 4 && x === 0) { const t = f(x); if (t !== right) out.add(t) }
  }
  return [...out]
}
export function nearYears(y: number, r: Rnd, avoid: number[] = [], max = 2026, min = 1850): string[] {
  const out = new Set<number>(); for (let i = 0; i < 80 && out.size < 3; i++) { const x = y + Math.round((r() < .5 ? -1 : 1) * (1 + r() * (y < 1930 ? 16 : 11))); if (x !== y && x <= max && x >= min && !avoid.includes(x)) out.add(x) }
  return [...out].map(String)
}

export const poss = (n: string) => n + (/s$/.test(n) ? "'" : "'s")
/** Country names that need an article in a sentence. */
export const nation = (c: string) => /^(Netherlands|United|Dominican|Czech Republic|Philippines|Bahamas|Republic of|Gambia|DR Congo|Democratic|Ivory Coast|Central African|Soviet)/.test(c) ? 'the ' + c : c
const have = (t: Team) => t.kind === 'person' ? 'has' : 'have'
export const scope = (b: Board) => { const m = /since (\d{4})/i.exec(b.n); return m ? ` since ${m[1]}` : b.id === 'test' ? ' in Test matches' : b.id === 'odi' ? ' in one-day internationals' : '' }
/** Columns where a bigger number is simply better, so they can be ranked and asked about. */
export const rankable = (b: Board) => b.cols.map((c, i) => [c, i] as [Col, number]).filter(([c]) => !['era', 'ssn'].includes(c.k))
const phrase = (t: Team, b: Board, c: Col) => {
  if (c.k === 'avg') return `has the highest batting average for ${the(t)}`
  if (/ a game$/.test(c.u)) return `averaged the most ${c.u} for ${the(t)}`
  if (c.k === 'wcg' || c.k === 'wg') return `has scored the most World Cup goals for ${the(t)}`
  if (b.id === 'current') return `has the most ${c.u} in the current ${t.name} squad`
  if (b.id === 'mates') return `has raced alongside ${t.name} the most`
  if (b.id === 'rivals') return `has ${t.name} met most often in major singles finals`
  if (b.id === 'met') return c.k === 'w' ? `has ${t.name} beaten most often in finals` : `has ${t.name} met most often in finals`
  return `has the most ${c.u} for ${the(t)}${scope(b)}`
}
const did = (t: Team, b: Board, c: Col, x: Row) => {
  const v = fmt(x.v[b.cols.indexOf(c)]!, c.k), s = span(x)
  if (b.id === 'mates') return `${x.n} and ${t.name} started ${v} races as team-mates.`
  if (b.id === 'rivals') return `${t.name} and ${x.n} met in ${v} major singles ${v === '1' ? 'final' : 'finals'}.`
  if (b.id === 'met') return `${t.name} and ${x.n} met in ${x.v[0]} ${x.v[0] === 1 ? 'final' : 'finals'}. ${t.name} won ${x.v[1]}.`
  if (c.k === 'avg') return `${x.n} batted ${v} for ${the(t)}${s ? ' (' + s + ')' : ''}.`
  if (/ a game$/.test(c.u)) return `${x.n} averaged ${v} ${c.u} for ${the(t)}${s ? ' (' + s + ')' : ''}.`
  return `${x.n}: ${v} ${v === '1' ? c.u.replace(/s$/, '') : c.u} for ${the(t)}${scope(b)}${s && !/since/.test(scope(b)) ? ' (' + s + ')' : ''}.`
}
export const statLine = did

/** All the questions a team file can support. The ids never change, so progress sticks. */
export function bank(t: Team, all: Lite[], r: Rnd = roll): Q[] {
  const out: Q[] = [], T = the(t), H = have(t)
  const add = (id: string, topic: Topic, q: string, right: string, wrong: string[], why: string, print?: Q['print']) => { const x = options(right, wrong, r); if (x) out.push({ id: `${t.id}:${id}`, q: cap(q), ...x, why, topic, tid: t.id, print }) }
  const names = uniq(t.boards.filter(b => !b.what).flatMap(b => b.rows.slice(0, 40).map(x => x.n)))

  for (const b of t.boards) {
    if (b.rows.length < 5) continue
    if (b.what) {
      const [x, y] = b.rows, c = b.cols[0]
      if (x.v[0]! > (y.v[0] ?? 0)) add(`${b.id}:top`, 'Records', b.id === 'opp' ? `Which country ${H} ${T} played most often?` : `Which ${b.id === 'cups' ? 'tournament' : 'grand prix'} has ${t.name} won most often?`, x.n, shuffle(b.rows.slice(1, 9), r).map(z => z.n), b.id === 'opp' ? `${t.name} have played ${x.n} ${x.v[0]} times.` : `${t.name} won the ${x.n} ${x.v[0]} times.`)
      for (const z of b.rows.slice(1, 7)) add(`${b.id}:${norm(z.n)}`, 'Records', b.id === 'opp' ? `How many times have ${T} played ${z.n}?` : `How many times did ${t.name} win the ${z.n}?`, fmt(z.v[0]!), nearNumbers(z.v[0]!, r), `${b.id === 'opp' ? 'Meetings with' : 'Wins at the'} ${z.n}: ${z.v[0]} ${c.u}.`)
      continue
    }
    for (const [c, i] of rankable(b)) {
      const rows = b.rows.filter(x => x.v[i] != null).sort((p, q) => q.v[i]! - p.v[i]!); if (rows.length < 5 || !rows[0].v[i]) continue
      const solo = rows[0].v[i]! > rows[1].v[i]!
      if (solo && !b.part) add(`${b.id}:${c.k}:top`, 'Players', `${b.id === 'rivals' || b.id === 'met' ? 'Whom' : 'Who'} ${phrase(t, b, c)}?`, rows[0].n, shuffle(rows.slice(1, 7), r).map(x => x.n), did(t, b, c, rows[0]), { name: surname(rows[0].n) })
      if (rows.length >= 12) for (let g = 0; g < 2; g++) { const four = shuffle(rows.slice(g ? 5 : 1, g ? 24 : 14), r).slice(0, 4).sort((p, q) => q.v[i]! - p.v[i]!); if (four.length === 4 && four[0].v[i]! > four[1].v[i]! * 1.06) add(`${b.id}:${c.k}:of${g}`, 'Players', `Which of these ${phrase(t, b, c).replace(' the most ', ' more ').replace('the highest', 'the higher').replace(/ the most$/, ' more')}?`.replace(' more ', ' the most ').replace('the higher', 'the highest').replace(/ more\?$/, ' the most?'), four[0].n, four.slice(1).map(x => x.n), did(t, b, c, four[0]) + ' Next: ' + four[1].n + ' with ' + fmt(four[1].v[i]!, c.k) + '.', { name: surname(four[0].n) }) }
      if (i === 0) for (const x of rows.slice(0, 12)) if (x.v[i]! >= 2) add(`${b.id}:${c.k}:${norm(x.n)}`, 'Players',
        b.id === 'mates' ? `How many races did ${t.name} start alongside ${x.n}?` : b.id === 'rivals' ? `How many major singles finals did ${t.name} play against ${x.n}?` : b.id === 'met' ? `How many finals did ${t.name} play against ${x.n}?` : c.k === 'avg' ? `What did ${x.n} bat for ${T}?` : / a game$/.test(c.u) ? `How many ${c.u} did ${x.n} average for ${T}?` : b.id === 'current' ? `How many ${c.u} does ${x.n} have for ${T}?` : `How many ${c.u} in ${poss(x.n)} ${t.name} career${scope(b)}?`,
        fmt(x.v[i]!, c.k), nearNumbers(x.v[i]!, r, n => fmt(n, c.k)), did(t, b, c, x), { name: surname(x.n), number: Number.isInteger(x.v[i]) && x.v[i]! < 1000 ? x.v[i]! : undefined })
    }
    if (!/since \d{4}/i.test(b.n)) for (const x of b.rows.slice(0, 14)) if (x.f && x.t && x.t > x.f + 1) {
      const others = shuffle([-14, -9, -6, 6, 9, 13], r).slice(0, 3).map(d => [x.f! + d, x.t! + d]).filter(z => z[1] <= 2026).map(z => `${z[0]} to ${z[1]}`)
      while (others.length < 3) { const d = -(4 + Math.floor(r() * 22)); others.push(`${x.f + d} to ${x.t + d}`) }
      add(`when:${/^(test|odi)$/.test(b.id) ? b.id + ':' : ''}${norm(x.n)}`, 'Players', `When did ${x.n} play for ${T}${scope(b)}?`.replace('play for', t.kind === 'maker' ? 'drive for' : 'play for'), `${x.f} to ${x.t}`, others, did(t, b, b.cols[0], x), { name: surname(x.n) })
    }
    const home = b.rows.filter(x => x.c), abroad = home.slice(0, 30)
    if (home.length >= 12 && t.league !== 'football-nations') for (const x of abroad.slice(0, 14)) if (x.c !== 'United States' || t.sport === 'hockey') add(`from:${norm(x.n)}`, 'Players', `Which country is ${x.n} from?`, x.c!, shuffle(uniq(home.map(z => z.c!)), r).filter(c => c !== x.c), `${x.n}${x.p ? ', ' + x.p.toLowerCase() : ''}, from ${nation(x.c!)}. ${cap(did(t, b, b.cols[0], x).replace(x.n + ': ', ''))}`, { name: surname(x.n) })
  }

  for (const h of t.honours) {
    const league = h.n.replace(/^(Conference|Division|League|Western|Eastern)(.*?) (title|pennant|championship)s$/, (_, a, b, c) => `${/^(W|E)/.test(a) ? a : a.toLowerCase()}${b} ${c}`)
    const many = h.c > 1 ? 'times' : 'time'
    add(`h:${norm(h.n)}:count`, 'Trophies', /runners-up/i.test(h.n) ? `How many times ${H} ${T} finished as ${h.n}?` : `How many times ${H} ${T} won the ${league}?`, String(h.c), nearNumbers(h.c, r), `${cap(T)}: ${h.c} ${many}${h.y ? ` (${listYears(h.y)})` : ''}.`, { number: h.c })
    if (!h.y?.length || /runners-up/i.test(h.n)) continue
    const ys = uniq(h.y.map(String)).map(Number), last = ys.at(-1)!, first = ys[0]
    if (ys.length > 1) add(`h:${norm(h.n)}:first`, 'Trophies', `When did ${T} first win the ${league}?`, String(first), nearYears(first, r, ys), `First: ${first}. Most recent: ${last}. Total: ${h.c}.`, { number: String(first).slice(2) })
    add(`h:${norm(h.n)}:last`, 'Trophies', ys.length > 1 ? `When did ${T} last win the ${league}?` : `When did ${T} win the ${league}?`, String(last), nearYears(last, r, ys), `${cap(T)} won it in ${listYears(h.y)}.`, { number: String(last).slice(2) })
    if (ys.length > 4) { const y = pick(ys.slice(1, -1), r); add(`h:${norm(h.n)}:year`, 'Trophies', `In which of these years did ${T} win the ${league}?`, String(y), nearYears(y, r, ys), `They won it in ${listYears(h.y)}.`.replace('They', t.kind === 'person' ? t.name : 'They')) }
    if (h.who) for (const [i, w] of h.who.slice(-6).entries()) { const y = h.y.slice(-6)[i]; add(`h:${norm(h.n)}:${y}`, 'Trophies', `Who won the ${y} drivers' championship in a ${t.name}?`, w, shuffle(names, r).filter(n => n !== w), `${w} won the ${y} title driving for ${t.name}.`, { name: surname(w) }) }
  }
  const won = t.honours.filter(h => h.c).sort((a, b) => b.c - a.c); if (won.length >= 4 && won[0].c > won[1].c) add('h:most', 'Trophies', `Which of these ${H} ${T} won most often?`, won[0].n, won.slice(1, 4).map(h => h.n), won.slice(0, 4).map(h => `${h.n}: ${h.c}`).join('. ') + '.')

  const i = t.info
  if (i?.founded) add('founded', 'History', t.league === 'football-nations' ? `When was the ${t.name} team or its association founded?` : `When ${/s$/.test(t.name) && T !== t.name ? 'were' : 'was'} ${T} founded?`, String(i.founded), nearYears(i.founded, r), `${cap(T)}: founded in ${i.founded}.`, { number: String(i.founded).slice(2) })
  const others = all.filter(x => x.lg === t.league && x.id !== t.id)
  if (i?.venue) {
    const v = i.venue, same = shuffle(others.filter(x => x.v), r).sort((a, b) => +(b.g === t.group) - +(a.g === t.group)).slice(0, 8)
    add('venue', 'Ground', `Where do ${T} play their home games?`, v.name, shuffle(same, r).map(x => x.v!), `${v.name}${v.op ? `, opened in ${v.op}` : ''}${v.cap ? `, holds ${v.cap.toLocaleString('en-US')}` : ''}.`)
    if (v.cap) add('capacity', 'Ground', `How many people does ${v.name} hold?`, v.cap.toLocaleString('en-US'), nearNumbers(v.cap, r, n => Math.round(n).toLocaleString('en-US')), `${v.name}, home of ${T}, holds ${v.cap.toLocaleString('en-US')}.`)
    if (v.op) add('opened', 'Ground', `When did ${v.name} open?`, String(v.op), nearYears(v.op, r), `${v.name} opened in ${v.op}.`, { number: String(v.op).slice(2) })
  }
  const nicks = (i?.nick ?? []).filter(n => !norm(n).split(' ').some(w => w.length > 3 && norm(t.name).includes(w)))
  if (nicks[0]) add('nick', 'History', `What are ${T} nicknamed?`, nicks[0], shuffle(NICKPOOL[t.sport] ?? NICKPOOL.football!, r).filter(n => !nicks.some(m => norm(m).includes(norm(n).replace(/^the /, '')))), `Nicknames: ${nicks.join(', ')}.`)

  const sq = t.squad ?? []
  for (const p of sq) {
    if (p.no != null && p.no !== '' && sq.length >= 8) add(`no:${norm(p.n)}`, 'Squad', `Who wears number ${p.no} for ${T}?`, p.n, shuffle(sq.filter(x => x.n !== p.n), r).sort((a, b) => +(b.p === p.p) - +(a.p === p.p)).slice(0, 3).map(x => x.n), `${p.n} wears ${p.no}${p.p ? `, ${p.p.toLowerCase()}` : ''}${p.c ? `, from ${nation(p.c)}` : ''}.`, { number: p.no, name: surname(p.n) })
    if (p.c && t.league === 'football-clubs') add(`sqc:${norm(p.n)}`, 'Squad', `Which country is ${p.n} from?`, p.c, shuffle(uniq(sq.map(x => x.c!).filter(Boolean)), r).filter(c => c !== p.c), `${p.n}, ${p.p?.toLowerCase() ?? 'player'}, from ${nation(p.c)}.`, { number: p.no, name: surname(p.n) })
    if (p.club) add(`sqk:${norm(p.n)}`, 'Squad', `Which club does ${p.n} play for?`, p.club, shuffle(uniq(sq.map(x => x.club!).filter(Boolean)), r).filter(c => c !== p.club), `${p.n} of ${t.name} plays club football for ${p.club}.`, { number: p.no, name: surname(p.n) })
    if (p.col && sq.length >= 8) add(`sqs:${norm(p.n)}`, 'Squad', `Where did ${p.n} play college ${t.sport === 'basketball' ? 'basketball' : t.sport === 'baseball' ? 'baseball' : 'football'}?`, p.col, shuffle(uniq(sq.map(x => x.col!).filter(Boolean)), r).filter(c => c !== p.col), `${p.n}, ${p.p?.toLowerCase() ?? 'player'}, came from ${p.col}.`, { number: p.no, name: surname(p.n) })
  }
  const rt = t.retired ?? []
  if (rt.length >= 4) for (const p of rt.slice(0, 24)) add(`ret:${p.no}:${norm(p.n)}`, 'Players', `Whose number ${p.no} did ${T} retire?`, p.n, shuffle(rt.filter(x => x.no !== p.no && x.n !== p.n), r).map(x => x.n), `${cap(T)} retired number ${p.no} for ${p.n}.`, { number: p.no, name: surname(p.n) })

  const bs = (t.bosses ?? []).filter(b => b.f), one = (t.bossTitle ?? 'Managers').replace(/(ch)es$|s$/, '$1').toLowerCase()
  if (bs.length >= 6) {
    for (const b of bs.filter(b => (b.w ?? 0) > 30 || (b.t === 0) || (b.t ?? 0) - b.f! >= 2).slice(-22)) add(`boss:${norm(b.n)}:${b.f}`, 'Managers', (b.s || b.g ? `Who has been ${T}'s ${one} more than once (${terms(b)})?` : b.t === 0 ? `Who became ${T}'s ${one} in ${b.f}?` : `Who was ${T}'s ${one} from ${b.f} to ${b.t}?`).replace("s's", "s'"), b.n, shuffle(bs.filter(x => x.n !== b.n && Math.abs(x.f! - b.f!) < 40), r).map(x => x.n), `${b.n}, ${one} ${b.s || b.g ? terms(b) : span(b)}${b.w ? `, ${b.w} wins` : ''}.`, { name: surname(b.n) })
    const w = bs.filter(b => b.w).sort((a, b) => b.w! - a.w!); if (w.length > 5 && w[0].w! > w[1].w!) add('boss:most', 'Managers', `Which ${one} has won the most games with ${T}?`, w[0].n, w.slice(1, 6).map(b => b.n), `${w[0].n}: ${w[0].w} wins, ${w[0].s || w[0].g ? terms(w[0]) : span(w[0])}. Next: ${w[1].n}, ${w[1].w}.`, { name: surname(w[0].n) })
  }
  const cs = (t.captains ?? []).filter(c => c.f && c.t !== c.f); if (cs.length > 5) for (const c of cs.slice(-10)) add(`capt:${norm(c.n)}`, 'Players', c.s ? `Who has captained ${T} more than once (${terms(c)})?` : `Who captained ${T} ${c.t === 0 ? `from ${c.f}` : `from ${c.f} to ${c.t}`}?`, c.n, shuffle(cs.filter(x => x.n !== c.n), r).map(x => x.n), `${c.n} was captain ${c.s ? terms(c) : span(c)}.`, { name: surname(c.n), number: 'C' })

  const ss = (t.seasons ?? []).filter(s => s.w != null)
  if (ss.length > 8 && t.kind !== 'person') {
    const best = ss.slice().sort((a, b) => b.w - a.w); if (best[0].w > best[1].w) add('season:best', 'Records', t.sport === 'f1' ? `In which season did ${T} win the most races?` : `In which season did ${T} win the most regular season games?`, best[0].y, shuffle(best.slice(1, 9), r).map(s => s.y), `${best[0].y}: ${best[0].w} wins${best[0].l != null ? ` and ${best[0].l} losses` : ''}.`)
  }
  if (t.kind === 'person' && ss.length > 5) for (const s of ss.filter(s => s.w > 1).slice(0, 8)) add(`season:${s.y}`, 'Records', `How many races did ${t.name} win in ${s.y}?`, String(s.w), nearNumbers(s.w, r), `${s.y}: ${s.w} wins from ${s.s} starts${s.teams?.length ? ` for ${s.teams.join(' and ')}` : ''}${s.pos ? `, finishing ${ordinal(s.pos)} in the championship` : ''}.`)
  for (const [k, v] of Object.entries(t.person ?? {})) if (v > 1) add(`p:${norm(k)}`, 'Records', `How many ${k.toLowerCase()} ${t.sport === 'tennis' || t.seasons?.at(-1)?.y === '2026' ? 'does' : 'did'} ${t.name} have?`.replace(/did (.*) have/, 'did $1 finish with'), String(v), nearNumbers(v, r), `${t.name}: ${v} ${k.toLowerCase()}.`, { number: v })
  for (const p of t.path ?? []) if ((t.path?.length ?? 0) > 1) { const mk = shuffle(all.filter(x => x.lg === 'f1' && x.kd === 'maker' && !t.path!.some(z => z.n === x.n)), r).map(x => x.n); add(`path:${p.n}:${p.f}`, 'History', `Which team did ${t.name} drive for in ${p.f}?`, p.n, mk, t.path!.map(z => `${z.n} ${z.f === z.t ? z.f : z.f + ' to ' + z.t}`).join(', ') + '.') }
  if (t.firstWin) { const [y, gp, by] = t.firstWin; add('first', 'History', `Where did ${t.name} win a grand prix for the first time?`, gp, shuffle(['British', 'Italian', 'Monaco', 'Belgian', 'German', 'French', 'Spanish', 'Hungarian', 'Canadian'], r).map(x => x + ' Grand Prix').filter(x => x !== gp), `First win: the ${y} ${gp}${by ? `, with ${by}` : ''}.`, { number: String(y).slice(2) }) }
  if (t.finals && t.finals.length > 4) for (const f of t.finals.slice(-14)) { const same = t.finals.filter(z => z.e === f.e && z.y === f.y); if (same.length === 1) add(`final:${f.e}:${f.y}`, 'Trophies', `Who did ${t.name} face in the ${f.y} ${f.e} final?`, f.o, shuffle(uniq(t.finals.map(z => z.o)), r).filter(o => o !== f.o), `${t.name} ${f.r === 'Won' ? 'beat' : 'lost to'} ${f.o}, ${f.s}.`) }
  out.push(...bookQs(t, r), ...draftQs(t, r), ...tourQs(t, r), ...cupQs(t, r))
  const rec = t.record
  if (rec?.first) add('rec:first', 'History', `Who did ${t.name} play in their first ever international?`, rec.first[1] === t.name ? rec.first[2] : rec.first[1], shuffle(t.boards.find(b => b.id === 'opp')?.rows.slice(0, 14).map(x => x.n) ?? [], r), `${rec.first[1]} ${rec.first[3]}-${rec.first[4]} ${rec.first[2]}, ${rec.first[0].slice(0, 4)}.`)
  if (rec?.big) add('rec:big', 'Records', `Who did ${t.name} beat ${rec.big[0]}-${rec.big[1]} for their biggest win?`, rec.big[2], shuffle(t.boards.find(b => b.id === 'opp')?.rows.map(x => x.n) ?? [], r), `${t.name} beat ${rec.big[2]} ${rec.big[0]}-${rec.big[1]} in ${rec.big[3]}.`)
  if (rec?.wc?.length) { add('rec:wc', 'History', `When did ${t.name} first play at a World Cup?`, rec.wc[0], shuffle(['1930', '1934', '1950', '1954', '1958', '1966', '1970', '1978', '1982', '1986', '1990', '1994', '1998', '2002', '2006', '2010', '2022', '2026'], r).filter(y => y !== rec.wc![0]), `World Cups: ${rec.wc.join(', ')}.`); add('rec:wcn', 'Records', `How many World Cups have ${t.name} played in?`, String(rec.wc.length), nearNumbers(rec.wc.length, r), `World Cups: ${rec.wc.join(', ')}.`) }
  for (const f of t.facts) add(`f:${hash(f.q).toString(36)}`, 'History', f.q, f.a, shuffle(f.o, r), f.w)
  for (const e of events(t)) add(`e:${hash(e.s).toString(36)}`, 'History', `Fill in the year. ${e.blank}`, String(e.y), nearYears(e.y, r, e.others), e.s, { number: String(e.y).slice(2) })
  const seen = new Set<string>(); return out.filter(q => !seen.has(q.id) && seen.add(q.id))
}
const ordinal = (n: number) => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th')
export const listYears = (y: number[]) => y.length === 1 ? String(y[0]) : y.length > 14 ? `${y.slice(0, 3).join(', ')} ... ${y.slice(-6).join(', ')}` : y.slice(0, -1).join(', ') + ' and ' + y.at(-1)
export type Ev = { y: number; s: string; blank: string; others: number[]; h: string }
/** Sentences from the history that carry exactly one year and make sense alone. */
export function events(t: Team): Ev[] {
  const out: Ev[] = []
  for (const c of t.story.chapters) for (const p of c.p) {
    let n = 0
    for (const s of p.split(/(?<=(?:[A-Z]{3}|[a-z\d)"”]{2})\.)(?<!\b(?:vs|Jr|Sr|No|Mt|Ft|Dr|Mr|Mrs|St|Gen|Col)\.) (?=[A-Z])/)) {
      const ys = s.match(/\b(1[89]\d\d|20[0-2]\d)\b/g) ?? []
      if (ys.length !== 1 || s.length < 70 || s.length > 230 || n > 2) continue
      if (/^(He|She|They|It|This|That|These|Those|His|Her|Their|Its|However|But|And|Also|There|Both|Such|After this|At this|The (move|deal|win|loss|game|match|new|same|latter|former|next|following|two|team's|club's)|(One|Two|Three|Four|Five|Six|Seven|Ten|Several|Some|A few) (years?|months?|weeks?|days?|seasons?) |Later|Meanwhile|Although|While|Despite this|Since then|Subsequently)\b/.test(s) || /\d{4}[-/]\d/.test(s) || /\b(former|latter|above|below|aforementioned)\b/.test(s) || /["“][^"”]*$/.test(s)) continue
      if (/^(In|By|On|During) [^,]{0,24}\d{4}, (he|she|it|they|his|her|this)\b/i.test(s)) continue
      out.push({ y: +ys[0], s, blank: s.replace(ys[0], '____'), others: [], h: c.h }); n++
    }
  }
  return out.slice(0, 60)
}
const NICKPOOL: Partial<Record<Sport, string[]>> = {
  football: ['The Red Devils', 'The Toffees', 'The Hammers', 'The Magpies', 'The Foxes', 'The Villans', 'The Old Lady', 'Los Colchoneros', 'The Yellow Wall', 'The Bhoys', 'La Roja', 'The Three Lions', 'The Eagles', 'The Super Eagles', 'The Atlas Lions'],
  basketball: ['The Showtime', 'The Bad Boys', 'Lob City', 'The Dubs', 'Rip City', 'Grit and Grind'], 'american-football': ['The Purple People Eaters', 'The Steel Curtain', 'America\'s Team', 'The Monsters of the Midway', 'The Orange Crush', 'The Legion of Boom', 'The Dirty Birds', 'Big Blue', 'Gang Green'],
  baseball: ['The Bronx Bombers', 'The Amazins', 'The Halos', 'The Friars', 'The Big Red Machine', 'The Pinstripers', 'The South Siders', 'The Northsiders', 'The Boys in Blue', 'The Brew Crew'], hockey: ['The Broad Street Bullies', 'The Habs', 'The Buds', 'The Bolts', 'The Blueshirts', 'The Isles', 'The Caps'],
  cricket: ['The Black Caps', 'The Proteas', 'The Windies', 'The Tigers', 'The Lions', 'The Men in Blue', 'The Baggy Greens'], rugby: ['The All Blacks', 'The Springboks', 'The Wallabies', 'Los Pumas', 'The Red Roses', 'Les Bleus', 'Gli Azzurri', 'The Dragons'],
}

/** Questions about a whole sport, from its lists of winners and records. */
/* ---- A team's own record book: who holds what, who won what, and when. */
const bare = (s: string) => s.replace(/\s*\([^)]*\)/g, '').replace(/\s+(winners?|awards list)$/i, '').trim(), low = (s: string) => /^[A-Z][a-z]/.test(s) && !/^(Test|Gold|Silver|Cy |All|Team|Hart|Calder|Rookie|Most Valuable)/.test(s) ? s[0].toLowerCase() + s.slice(1) : s
const PRIZE = /award|trophy|\bmvp\b|valuable|player of|rookie of|glove|slugger|medal|cy young|triple crown|\bboot\b/i, MADE = /all-star|all-nba|all-defensive|first team|second team|third team|all-rookie|all-pro|pro bowl|hall of fame|team of/i
export const listAsk = (l: List, T: string): string => l.how ? l.how : l.id === 'qb' ? `Who started most games at quarterback for ${T} each season?` : l.kind === 'book' ? l.won ? `Name who won each of these for ${T}.` : `Name who holds each of these records for ${T}.` : l.kind === 'rank' ? `Name the ${l.rows.length} names on this list for ${T}.` : PRIZE.test(l.t) ? `Name who won it for ${T} each time.` : `Name who it was for ${T} each time.`
/** "NFL sacks leaders, 2019" and "Ballon d'Or, top three, 1957" are not prizes somebody won, so they are asked another way. */
const prize = (x: ListRow, T: string) => {
  const led = /^(?:NBA|NFL|NHL|MLB) (.+) leaders, (.+)$/.exec(x.k!), top = /^(.+), top three, (.+)$/.exec(x.k!), n = parseInt(x.x?.find(z => z[0] === 'Place')?.[1] ?? '')
  return led ? `Who from ${T} led the league in ${led[1]} in ${led[2]}?` : top && n ? `Who from ${T} came ${['first', 'second', 'third'][n - 1] ?? 'in the top three'} for the ${top[1].replace(/^The /, '')} in ${top[2]}?` : `Who won this for ${T}? ${x.k}`
}
export function bookQs(t: Team, r: Rnd = roll): Q[] {
  const out: Q[] = [], T = the(t), of = T.endsWith('s') ? `${T}'` : `${T}'s`
  const add = (id: string, topic: Topic, q: string, right: string, wrong: string[], why: string, print?: Q['print']) => { const x = options(right, wrong, r); if (x) out.push({ id: `${t.id}:${id}`, q: cap(q), ...x, why, topic, tid: t.id, print }) }
  for (const l of t.lists ?? []) {
    const n = bare(l.t), names = uniq(l.rows.map(x => x.a)), id = `book:${l.id}`, more = (x: ListRow) => (x.x ?? []).map(([a, b]) => ` ${a}: ${b}.`).join('')
    if (l.how) {
      const tp = l.tp ?? 'Records', seen = new Map<string, number>(); for (const x of l.rows) seen.set(x.k ?? '', (seen.get(x.k ?? '') ?? 0) + 1)
      l.rows.forEach((x, i) => {
        if (x.k && seen.get(x.k) !== 1) return; const near = shuffle(uniq([...l.rows.slice(Math.max(0, i - 9), i + 10)].map(z => z.a)), r), say = `${x.k ? x.k + ': ' : ''}${x.a}.${more(x)}`, set = (q: string) => q.replace('{k}', x.k ?? '').replace('{a}', x.a)
        if (l.ask && !(l.id === 'cars' && x.x?.some(z => z[0] === 'Also raced'))) add(`${id}:${norm(x.k!)}`, tp, set(l.ask), x.a, [...near, ...shuffle(names, r)].filter(a => a !== x.a && !(x.x ?? []).some(z => z[1].includes(a))), say, { name: surname(x.a) })
        const v = l.fig && x.x?.find(z => z[0] === l.fig![0])?.[1]; if (v) add(`${id}:f:${norm(x.k!)}`, tp, set(l.fig![1]), v, shuffle(uniq(l.rows.map(z => z.x?.find(w => w[0] === l.fig![0])?.[1] ?? '')).filter(z => z && z !== v), r), say, { name: surname(x.a) })
        if (l.val && i < 10) add(`${id}:v:${norm(x.a)}`, tp, set(l.val), fmt(x.v!, 'x'), nearNumbers(x.v!, r, z => fmt(z, 'x')), `${x.a}: ${fmt(x.v!, 'x')} ${x.v === 1 ? l.u?.replace(/s$/, '').replace(/s position$/, ' position') : l.u}.`, { number: x.v! })
      })
      if (l.top && l.rows[0].v! > l.rows[1].v!) add(`${id}:top`, tp, l.top, l.rows[0].a, shuffle(names.slice(1, 7), r), `${l.rows[0].a}: ${fmt(l.rows[0].v!, 'x')} ${l.u}. Next: ${l.rows[1].a}, ${fmt(l.rows[1].v!, 'x')}.`, { name: surname(l.rows[0].a) })
      continue
    }
    if (l.kind === 'year') {
      const per = new Map<string, number>(), won = new Map<string, string[]>(); for (const x of l.rows) { per.set(x.k!, (per.get(x.k!) ?? 0) + 1); won.set(x.a, [...won.get(x.a) ?? [], x.k!]) }
      l.rows.forEach((x, i) => {
        if (per.get(x.k!) !== 1) return; const near = uniq(shuffle(l.rows.slice(Math.max(0, i - 12), i + 12), r).map(z => z.a)).filter(a => a !== x.a), also = x.x?.find(z => z[0] === 'Also started')?.[1] ?? '', w = near.filter(a => !also.includes(a)), when = /^\d{4}-\d\d$/.test(x.k!) || l.id === 'qb' ? `in the ${x.k} season` : `in ${x.k}`
        const led = /^(NBA|NFL) (.+) leaders$/.exec(n), top = /^(.+?)(?: annual)? top scorers$/.exec(n)
        add(`${id}:${x.k}`, l.id === 'qb' ? 'Players' : 'Awards', led ? `Who from ${T} led the league in ${led[2]} ${when}?` : top ? `Who was top scorer in the ${top[1].replace(/^(La Liga|Serie A|Ligue 1)$/, 'league')} for ${T} ${when}?` : l.id === 'qb' ? `Who started most games at quarterback for ${T} ${when}?` : MADE.test(n) ? `Who from ${T} is on the list "${n}" for ${x.k}?` : PRIZE.test(n) ? `Who won the ${n} for ${T} ${when}?` : `${n}, ${x.k}. Who was it for ${T}?`, x.a, w, `${x.k}: ${x.a}.${more(x)}`, { name: surname(x.a), number: x.k!.slice(-2) })
      })
      const top = [...won].sort((a, b) => b[1].length - a[1].length); if (top.length > 4 && top[0][1].length > top[1][1].length && l.id !== 'qb') add(`${id}:most`, 'Awards', `Who from ${T} is most often on the list "${n}"?`, top[0][0], top.slice(1, 7).map(z => z[0]), `${top[0][0]}: ${top[0][1].join(', ')}.`, { name: surname(top[0][0]), number: top[0][1].length })
    } else if (l.kind === 'rank') {
      const [a, b] = l.rows; if (a.v! > b.v!) add(`${id}:top`, 'Records', `${n}. Who is first for ${T}?`, a.a, shuffle(names.slice(1, 7), r), `${a.a}: ${fmt(a.v!, 'x')} ${l.u}. Next: ${b.a}, ${fmt(b.v!, 'x')}.${more(a)}`, { name: surname(a.a) })
      for (const x of l.rows.slice(0, 4)) add(`${id}:v:${norm(x.a)}`, 'Records', `${n}, for ${T}. How many ${l.u === 'in total' ? '' : l.u + ' '}does ${x.a} have?`.replace('How many average does', 'What average does'), fmt(x.v!, 'x'), nearNumbers(x.v!, r, z => fmt(z, 'x')), `${x.a}: ${fmt(x.v!, 'x')} ${l.u}.${more(x)}`, { name: surname(x.a) })
      const four = shuffle(l.rows.slice(1, 16), r).slice(0, 4).sort((p, z) => z.v! - p.v!); if (four.length === 4 && four[0].v! > four[1].v!) add(`${id}:of`, 'Records', `${n}. Which of these is highest for ${T}?`, four[0].a, four.slice(1).map(x => x.a), four.map(x => `${x.a}: ${fmt(x.v!, 'x')}`).join('. ') + '.', { name: surname(four[0].a) })
    } else for (const x of l.rows) {
      if (l.rows.filter(z => norm(z.k!) === norm(x.k!)).length > 1) continue // a tie or a shared prize has two right answers
      const fig = x.x?.find(z => z[0] === 'Record')?.[1], others = shuffle(names.filter(a => a !== x.a), r), k = low(x.k!)
      add(`${id}:${norm(x.k!)}`, l.won ? 'Awards' : 'Records', l.won ? prize(x, T) : `Who holds this record for ${T}? ${n}: ${k}`, x.a, others, `${x.k}: ${x.a}.${more(x)}`, { name: surname(x.a) })
      const v = fig ? +fig.replace(/,/g, '') : NaN; if (v > 9 && Number.isInteger(v)) add(`${id}:v:${norm(x.k!)}`, 'Records', `${n}: ${k}. ${x.a} holds ${of} record. What is it?`, fmt(v), nearNumbers(v, r), `${x.k}: ${x.a}.${more(x)}`, { name: surname(x.a) })
    }
  }
  return out
}
const nth = (n: number) => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'), school = (s?: string) => s && !/ and |\/|,.*,/.test(s) ? s : ''
export function draftQs(t: Team, r: Rnd = roll): Q[] {
  const out: Q[] = [], T = the(t), ds = t.draft ?? [], first = ds.filter(d => d.r === 1), late = ds.filter(d => d.r > 2), per = new Map<number, number>(); for (const d of first) per.set(d.y, (per.get(d.y) ?? 0) + 1)
  const add = (id: string, q: string, right: string, wrong: string[], why: string, print?: Q['print']) => { const x = options(right, wrong, r); if (x) out.push({ id: `${t.id}:${id}`, q: cap(q), ...x, why, topic: 'Draft', tid: t.id, print }) }
  const about = (d: typeof ds[number]) => `${d.n}${d.p ? ', ' + (/[a-z]{3}/.test(d.p) ? d.p.toLowerCase() : d.p) : ''}${d.col ? ' from ' + d.col : ''}, ${d.r > 1 ? `round ${d.r}, ` : ''}pick ${d.k} in ${d.y}.`, print = (d: typeof ds[number]) => ({ name: surname(d.n), number: String(d.y).slice(2) }), cols = uniq(ds.map(d => school(d.col)).filter(Boolean))
  for (const d of first) {
    if (per.get(d.y) === 1) add(`draft:${d.y}`, `Who did ${T} draft in the first round in ${d.y}?`, d.n, shuffle(uniq(first.filter(x => x.y !== d.y && Math.abs(x.y - d.y) < 14).map(x => x.n)), r), about(d), print(d))
    if (d.k <= 5) add(`draft:k:${d.y}:${norm(d.n)}`, `Where in the ${d.y} draft did ${T} pick ${d.n}?`, nth(d.k), shuffle([1, 2, 3, 4, 5, 6, 8, 11].filter(k => k !== d.k), r).map(nth), about(d), print(d))
    if (school(d.col) && cols.length > 5) add(`draft:c:${d.y}:${norm(d.n)}`, `Which team or school did ${T} draft ${d.n} from in ${d.y}?`, d.col!, shuffle(cols.filter(c => c.split(' ')[0] !== d.col!.split(' ')[0]), r).filter((c, i, a) => a.findIndex(z => z.split(' ')[0] === c.split(' ')[0]) === i), about(d), print(d))
  }
  const rounds = Math.max(7, ...ds.map(d => d.r)); for (const d of late) add(`draft:r:${d.y}:${norm(d.n)}`, `In which round did ${T} find ${d.n} in ${d.y}?`, nth(d.r), shuffle([...Array(Math.min(rounds, d.r + 6)).keys()].map(i => i + 1).filter(k => k !== d.r && Math.abs(k - d.r) < 7), r).map(nth), about(d), print(d))
  return out
}
/* ---- World Cup squads: who went, who led them, who wore the famous numbers. */
export function cupQs(t: Team, r: Rnd = roll): Q[] {
  const out: Q[] = [], cs = t.cups ?? [], T = the(t), add = (id: string, q: string, right: string | undefined, wrong: string[], why: string, print?: Q['print']) => { if (!right) return; const x = options(right, wrong.filter(w => norm(w) !== norm(right)), r); if (x) out.push({ id: `${t.id}:${id}`, q: cap(q), ...x, why: why.replace(/\.\./g, '.'), topic: 'World Cups', tid: t.id, print }) }
  const went = new Map<string, { n: string; y: number[] }>(); for (const c of cs) for (const [n] of c.p) { const k = norm(n), w = went.get(k) ?? { n, y: [] }; if (!w.y.includes(c.y)) w.y.push(c.y); went.set(k, w) }
  const caps = uniq(cs.map(c => c.k ?? '').filter(Boolean)), bosses = uniq(cs.map(c => c.c ?? '').filter(Boolean)), seen = (n: string) => went.get(norm(n))!.y.join(', ')
  for (const c of cs) {
    const at = `${c.y} ${c.e}`, id = `cup:${c.y}${c.e[0]}`, names = c.p.map(x => x[0]), here = new Set(names.map(norm)), club = (n: string) => c.p.find(x => x[0] === n)?.[3] ?? ''
    add(`${id}:captain`, `Who was captain of ${T} at the ${at}?`, c.k, [...shuffle(caps, r), ...shuffle(names, r)], `${at}: ${c.k}${club(c.k ?? '') ? `, then at ${club(c.k!)}` : ''}.`, { name: surname(c.k ?? ''), number: c.p.find(x => x[0] === c.k)?.[2] || undefined })
    add(`${id}:boss`, `Who was in charge of ${T} at the ${at}?`, c.c, shuffle(bosses, r), `${at}: ${c.c}.${c.k ? ` The captain was ${c.k}.` : ''}`)
    if (/^World Cup$/.test(c.e)) for (const no of [1, 7, 9, 10, 11]) { const x = c.p.filter(z => z[2] === no); if (x.length === 1) add(`${id}:no${no}`, `Who wore number ${no} for ${T} at the ${at}?`, x[0][0], shuffle(names, r), `${at}, number ${no}: ${x[0][0]}${x[0][3] ? `, of ${x[0][3]}` : ''}.`, { name: surname(x[0][0]), number: no }) }
    const regular = c.p.filter(x => went.get(norm(x[0]))!.y.length > 1), away = shuffle([...went.values()].filter(w => !here.has(norm(w.n)) && w.y.length > 1).map(w => w.n), r); if (regular.length) { const x = pick(regular, r); add(`${id}:who`, `Which of these went to the ${at} with ${T}?`, x[0], away.length > 2 ? away : [], `${x[0]} went to World Cups in ${seen(x[0])}.`, { name: surname(x[0]) }) }
    for (const n of uniq([c.k ?? '', ...c.p.filter(x => x[2] === 10 || went.get(norm(x[0]))!.y.length > 2).map(x => x[0])]).slice(0, 5)) { const f = club(n); if (f) add(`${id}:club:${norm(n)}`, `Which ${/T20|Cricket/.test(c.e) ? 'team' : 'club'} was ${n} with when picked for the ${at}?`, f, shuffle(uniq(c.p.map(x => x[3]).filter(z => z && !z.includes(f) && !f.includes(z))), r), `${at}: ${n}, ${f}.`, { name: surname(n) }) }
  }
  const top = [...went.values()].sort((a, b) => b.y.length - a.y.length); if (top.length > 5 && top[0].y.length > top[1].y.length) add('cup:most', `Who has been picked for the most World Cup squads with ${T}?`, top[0].n, top.slice(1, 7).map(x => x.n), `${top[0].n}: ${top[0].y.join(', ')}.`, { name: surname(top[0].n), number: top[0].y.length })
  return out
}
/* ---- Tennis: the finals and the majors, year by year. */
const ROUNDS = ['First round', 'Second round', 'Third round', 'Fourth round', 'Quarter-final', 'Semi-final', 'Final', 'Champion']
export function tourQs(t: Team, r: Rnd = roll): Q[] {
  const out: Q[] = [], f = t.tour ?? [], N = t.name, foes = uniq(f.map(x => x[3])), times = new Map<string, number>(), won = new Map<number, number>(); for (const x of f) { { const k = x[0] + norm(x[1]); times.set(k, (times.get(k) ?? 0) + 1) }; won.set(x[0], (won.get(x[0]) ?? 0) + x[2]) }
  const add = (id: string, topic: Topic, q: string, right: string, wrong: string[], why: string, print?: Q['print']) => { const x = options(right, wrong, r); if (x) out.push({ id: `${t.id}:${id}`, q, ...x, why, topic, tid: t.id, print }) }
  for (const [y, e, w, o, s, sf] of f) {
    if (times.get(y + norm(e)) !== 1) continue; const why = `${y} ${e}: ${N} ${w ? 'beat' : 'lost to'} ${o}${s ? `, ${s}` : ''}${sf ? `, on ${sf.toLowerCase()}` : ''}.`, near = shuffle(uniq(f.filter(z => Math.abs(z[0] - y) < 6).map(z => z[3])), r).filter(z => z !== o)
    if (!(t.finals ?? []).some(z => z.y === y && z.e === e)) add(`tour:${y}:${norm(e)}`, 'Finals', w ? `Who did ${N} beat in the final at the ${y} ${e}?` : `Who beat ${N} in the final at the ${y} ${e}?`, o, [...near, ...shuffle(foes, r)], why, { name: surname(o), number: String(y).slice(2) })
  }
  const best = [...won].sort((a, b) => b[1] - a[1])
  for (const [y, n] of won) if (n > 2) add(`tourn:${y}`, 'Finals', `How many titles did ${N} win in ${y}?`, String(n), nearNumbers(n, r), `${y}: ${f.filter(x => x[0] === y && x[2]).map(x => x[1]).join(', ')}.`, { number: n })
  if (best.length > 4 && best[0][1] > best[1][1]) add('tourtop', 'Finals', `In which year did ${N} win the most titles?`, String(best[0][0]), shuffle(best.slice(1, 7), r).map(x => String(x[0])), `${best[0][1]} titles in ${best[0][0]}. Next: ${best[1][1]} in ${best[1][0]}.`)
  for (const sf of ['Hard', 'Clay', 'Grass', 'Carpet']) { const n = f.filter(x => x[2] && x[5] === sf).length; if (n > 4) add(`surface:${sf}`, 'Finals', `How many titles did ${N} win on ${sf.toLowerCase()}?`, String(n), nearNumbers(n, r), `${n} titles on ${sf.toLowerCase()}, out of ${f.filter(x => x[2]).length}.`, { number: n }) }
  for (const [e, l] of Object.entries(t.slams ?? {})) {
    for (const [y, got] of l) { const i = ROUNDS.indexOf(got); add(`slam:${norm(e)}:${y}`, 'Majors', `How far did ${N} get at ${e === 'Wimbledon' ? '' : 'the '}${e} in ${y}?`, got, shuffle(ROUNDS.filter((_, k) => k !== i), r).sort((a, b) => Math.abs(ROUNDS.indexOf(a) - i) - Math.abs(ROUNDS.indexOf(b) - i)).slice(0, 4), `${e} ${y}: ${got.toLowerCase()}. ${near4(l, y)}`) }
    const top = l.filter(x => x[1] === 'Champion').map(x => x[0]); if (top.length > 1 && l.length - top.length > 2) add(`slamodd:${norm(e)}`, 'Majors', `In which of these years did ${N} win ${e === 'Wimbledon' ? '' : 'the '}${e}?`, String(pick(top, r)), shuffle(l.filter(x => x[1] !== 'Champion').map(x => String(x[0])), r), `Won in ${top.join(', ')}.`)
  }
  return out
}
const near4 = (l: [number, string][], y: number) => { const p = l.find(x => x[0] === y - 1), n = l.find(x => x[0] === y + 1); return [p && `The year before: ${p[1].toLowerCase()}.`, n && `The year after: ${n[1].toLowerCase()}.`].filter(Boolean).join(' ') }
export function listBank(sport: Sport, lists: List[], r: Rnd = roll): Q[] {
  const out: Q[] = []
  const add = (id: string, q: string, right: string, wrong: string[], why: string, print?: Q['print'], topic: Topic = 'Trophies') => { const x = options(right, wrong, r); if (x) out.push({ id: `${sport}:${id}`, q, ...x, why, topic, sp: sport, print }) }
  for (const l of lists) {
    if (l.kind === 'year') {
      const m = winner(l.t), cnt = new Map<string, string[]>(); for (const x of l.rows) cnt.set(x.a, [...cnt.get(x.a) ?? [], x.k!])
      l.rows.forEach((x, i) => {
        if (l.rows.filter(z => z.k === x.k).length > 1) return
        const near = uniq(shuffle(l.rows.slice(Math.max(0, i - 14), i + 14), r).map(z => z.a)).filter(a => a !== x.a), ex = (x.x ?? []).map(([a, b]) => `${a}: ${b}`).join('. ')
        add(`${l.id}:${x.k}`, m(x.k!), x.a, near, `${x.k}: ${x.a}.${ex ? ' ' + ex + '.' : ''}`, { name: surname(x.a).slice(0, 14), number: x.k!.slice(-2) })
      })
      // Clubs that moved city appear under old names, so their counts would mislead.
      if (/^(nba-champs|wnba-champs|ws-winners|cup-winners|sb-winners|nhl-ross|hosts-s)$/.test(l.id)) continue
      const top = [...cnt].sort((a, b) => b[1].length - a[1].length); if (top.length > 4 && top[0][1].length > top[1][1].length) add(`${l.id}:most`, `Who appears most often in the list of ${l.t}?`, top[0][0], top.slice(1, 6).map(z => z[0]), `${top[0][0]}: ${top[0][1].length} times. Next: ${top[1][0]}, ${top[1][1].length}.`, { name: surname(top[0][0]), number: top[0][1].length })
      for (const [a, ys] of top.slice(0, 8)) if (ys.length > 2) add(`${l.id}:n:${norm(a)}`, `How many times does ${a} appear in the list of ${l.t}?`, String(ys.length), nearNumbers(ys.length, r), `${a}: ${ys.join(', ')}.`, { number: ys.length, name: surname(a) })
    } else {
      const rows = l.rows, u = l.u ?? ''
      if (rows.length < 6) continue
      if (rows[0].v! > rows[1].v!) add(`${l.id}:top`, `${l.t}. Who is number one?`, rows[0].a, shuffle(rows.slice(1, 7), r).map(x => x.a), `${rows[0].a}: ${fmt(rows[0].v!, 'x')} ${u}. Next: ${rows[1].a}, ${fmt(rows[1].v!, 'x')}.`, { name: surname(rows[0].a) }, 'Records')
      for (const x of rows.slice(0, 14)) add(`${l.id}:${norm(x.a)}`, `${l.t}. How many ${u} for ${x.a}?`.replace('How many runs an innings', 'What average'), fmt(x.v!, 'x'), nearNumbers(x.v!, r, n => fmt(n, 'x')), `${x.a}: ${fmt(x.v!, 'x')} ${u}.${(x.x ?? []).map(([a, b]) => ` ${a}: ${b}.`).join('')}`, { name: surname(x.a) }, 'Records')
      for (let g = 0; g < 3; g++) { const four = shuffle(rows.slice(g * 4, g * 4 + 16), r).slice(0, 4).sort((a, b) => b.v! - a.v!); if (four.length === 4 && four[0].v! > four[1].v!) add(`${l.id}:of${g}`, `${l.t}. Who is highest?`, four[0].a, four.slice(1).map(x => x.a), four.map(x => `${x.a}: ${fmt(x.v!, 'x')}`).join('. ') + '.', { name: surname(four[0].a) }, 'Records') }
    }
  }
  return out
}
const winner = (t: string) => {
  const s = t.replace(/ since \d+$/, '').replace(/ \(.*\)$/, m => m)
  if (/^First overall/.test(s)) return (y: string) => `Who went first in the ${y} ${s.includes('NBA') ? 'NBA' : 'NFL'} draft?`
  if (/host cities/.test(s)) return (y: string) => `Which city hosted the ${y} Summer Olympics?`
  if (/^Perfect games/.test(s)) return (y: string) => `Who threw a perfect game in ${y}?`
  if (/record holders/.test(s)) return (y: string) => `Who set a men's 100 metres world record in ${y}?`
  if (/scoring leaders/.test(s)) return (y: string) => `Who led the NBA in scoring in ${y}?`
  const c = /^(.*) champions$/.exec(s); if (c) return (y: string) => /^(English|Spanish|Italian|French)$/.test(c[1]) ? `Who were ${c[1]} champions in ${y}?` : `Who won the ${c[1]} title in ${y}?`.replace('the Masters title', 'the Masters')
  const w = /^(.*) winners(.*)$/.exec(s); if (w) return (y: string) => `Who won the ${w[1]}${w[2]} in ${y}?`
  return (y: string) => `Who was ${s} in ${y}?`
}

/** The next questions to ask: things you missed first, then things you have not seen, then old ones. */
export function choose(b: Q[], n: number, level: (id: string) => { box: number; due: number; missed: boolean }, r: Rnd = roll, now = Date.now()): Q[] {
  const pool = shuffle(b, r).map(q => { const l = level(q.id); return { q, w: l.missed ? 0 : l.box === 0 ? 1 : l.due <= now ? 2 : 3 + l.box } }).sort((a, z) => a.w - z.w)
  const out: Q[] = [], topic = new Map<string, number>(), stem = new Set<string>()
  const missed = pool.filter(x => x.w === 0).slice(0, Math.ceil(n * .4)), rest = pool.filter(x => !missed.includes(x))
  for (const pass of [0, 1, 2]) for (const { q } of [...missed, ...rest]) {
    if (out.length >= n || out.includes(q)) continue
    const s = q.id.split(':').slice(1, 3).join(':'), k = topic.get(q.topic) ?? 0
    if (pass < 2 && stem.has(s) || pass === 0 && k >= Math.ceil(n / (q.topic === 'Squad' ? 6 : 3.4))) continue
    out.push(q); topic.set(q.topic, k + 1); stem.add(s)
  }
  return shuffle(out, r)
}

export type NameList = { id: string; t: string; ask: string; rows: { a: string; hint: string; after?: string }[]; years?: boolean }
/** Lists to type out from memory. */
export function nameLists(t: Team): NameList[] {
  const out: NameList[] = [], T = the(t)
  const push = (id: string, title: string, ask: string, rows: NameList['rows'], years = false) => { if (rows.length >= 4) out.push({ id, t: title, ask, rows, years }) }
  for (const h of t.honours.filter(h => h.y && h.y.length >= 4 && !h.who)) push('y:' + norm(h.n), `${h.n}: every winning year`, `Type every year ${T} won the ${h.n}.`, [...new Set(h.y!)].map(y => ({ a: String(y), hint: '' })), true)
  for (const b of t.boards) for (const [c, i] of rankable(b).slice(0, b.id === 'players' ? 4 : 3)) {
    const seen = new Set<string>(), rows = b.rows.filter(x => x.v[i]).sort((p, q) => q.v[i]! - p.v[i]!).filter(x => !seen.has(x.n) && seen.add(x.n)); if (rows.length < 5) continue
    const n = rows.length >= 25 ? 20 : rows.length >= 10 ? 10 : rows.length
    const what = b.id === 'opp' ? 'Most played opponents' : b.id === 'races' ? 'Grands prix won' : b.id === 'mates' ? 'Team-mates' : b.id === 'rivals' ? 'Opponents in major finals' : b.id === 'met' ? c.k === 'w' ? 'Opponents beaten in finals' : 'Opponents in finals' : b.id === 'cups' ? c.k === 'm' ? 'Tournaments by finals played' : 'Tournaments won' : b.id === 'current' ? `Current squad by ${c.u}` : c.k === 'avg' ? 'Best batting averages' : b.part ? `Famous players by ${c.u}` : `Most ${c.u}`
    push(`${b.id}:${c.k}`, `${what}${scope(b)}${b.part ? '' : `: top ${n}`}`.replace(/^(Grands prix won|Team-mates|Opponents in major finals|Tournaments won): top \d+/, '$1'), b.id === 'opp' ? `Name the ${n} countries ${T} have played most.` : b.id === 'races' ? `Name every grand prix ${t.name} has won. The first word is enough.` : b.id === 'cups' ? `Name the tournaments. The first word is enough.` : b.id === 'met' ? `Name the players ${t.name} ${c.k === 'w' ? 'beat' : 'met'} in finals.` : b.id === 'mates' ? `Name ${t.name}'s team-mates.` : b.id === 'rivals' ? `Name the players ${t.name} has met in major singles finals.` : b.part ? `Name these ${n} well known ${t.name} players from their ${c.u}.` : `Name the ${n} players at the top of this list for ${T}.`,
      rows.slice(0, b.id === 'races' || b.id === 'mates' ? 30 : n).map(x => ({ a: x.n, hint: `${fmt(x.v[i]!, c.k)} ${x.v[i] === 1 ? c.u.replace(/s$/, '') : c.u}`, after: span(x) })))
  }
  const sq = t.squad ?? []; if (sq.length >= 8) push('squad', 'Current squad', `Name the current ${t.name} squad.`, sq.slice(0, 34).map(p => ({ a: p.n, hint: [p.no != null && p.no !== '' ? `${p.no}` : '', p.p ?? ''].filter(Boolean).join(', '), after: p.c })))
  const bs = (t.bosses ?? []).filter(b => b.f), big = bs.filter(b => (b.w ?? 0) >= 20 || b.t === 0 || (b.t ?? 0) - b.f! >= 2), use = big.length >= 8 ? big.slice(-20) : bs.slice(-20)
  push('bosses', t.bossTitle ?? 'Managers', `Name these ${(t.bossTitle ?? 'managers').toLowerCase()} from their years in charge.`, use.map(b => ({ a: b.n, hint: terms(b), after: b.w ? `${b.w} wins` : '' })))
  push('retired', 'Retired numbers', `Whose numbers did ${T} retire?`, (t.retired ?? []).slice(0, 30).map(p => ({ a: p.n, hint: String(p.no) })))
  push('captains', 'Captains', `Name ${T}'s captains.`.replace("s's", "s'"), (t.captains ?? []).filter(c => c.f).slice(-22).map(c => ({ a: c.n, hint: terms(c) })))
  if (t.record?.wc) push('wc', 'World Cups played', `Type every year ${t.name} played at a World Cup.`, t.record.wc.map(y => ({ a: y, hint: '' })), true)
  if (t.path) push('path', 'Teams driven for', `Name the teams ${t.name} drove for.`, t.path.map(p => ({ a: p.n, hint: `${p.f} to ${p.t}` })))
  const who = (d: NonNullable<Team['draft']>[number]) => [d.p, d.col].filter(Boolean).join(', '), first = (t.draft ?? []).filter(d => d.r === 1), late = (t.draft ?? []).filter(d => d.r > 2)
  push('draft', 'First round picks: the latest 16', `Name ${T}'s recent first round picks.`.replace("s's", "s'"), first.slice(-16).map(d => ({ a: d.n, hint: `${d.y}, pick ${d.k}`, after: who(d) })))
  for (const y of uniq(first.map(d => Math.floor(d.y / 10) * 10)).reverse()) { const ds = first.filter(d => Math.floor(d.y / 10) * 10 === y); if (ds.length >= 6) push(`draft:${y}`, `First round picks of the ${y}s`, `Name the players ${T} took in the first round in the ${y}s.`, ds.slice(0, 24).map(d => ({ a: d.n, hint: `${d.y}, pick ${d.k}${d.col ? ', ' + d.col : ''}`, after: d.p }))) }
  push('late', 'Late picks who made it', 'Taken in round three or later. Not all of them made their name here.', late.slice(-24).map(d => ({ a: d.n, hint: `${d.y}, round ${d.r}, pick ${d.k}`, after: who(d) })))
  for (const y of uniq((t.tour ?? []).map(x => x[0])).reverse()) { const f = t.tour!.filter(x => x[0] === y); if (f.length >= 5) push(`tour:${y}`, `The finals of ${y}`, `Who was across the net in each ${t.name} final of ${y}?`, f.map(x => ({ a: x[3], hint: `${x[1]}, ${x[2] ? 'won' : 'lost'}`, after: x[4] }))) }
  for (const c of [...t.cups ?? []].reverse()) push(`cup:${c.y}:${c.e[0]}`, `${c.y} ${c.e} squad`, `Name everyone ${T} took to the ${c.y} ${c.e}.`, c.p.map(x => ({ a: x[0], hint: [x[2] || '', x[1]].filter(Boolean).join('. '), after: x[3] || undefined })))
  for (const l of t.lists ?? []) { const most = l.how ? 60 : 30, rows = l.id === 'cars' ? l.rows.filter(x => !x.x?.some(z => z[0] === 'Also raced')) : l.rows; if (uniq(rows.map(x => x.a)).length >= 4) push(`book:${l.id}`, l.how && rows.length > most ? `${l.t}: the latest ${most}` : l.t, listAsk(l, T), rows.slice(l.kind === 'year' ? -most : 0).slice(0, most).map(x => ({ a: x.a, hint: l.kind === 'rank' ? `${fmt(x.v!, 'x')} ${l.u}` : l.kind === 'book' ? [x.k, x.x?.find(z => z[0] === 'Record')?.[1]].filter(Boolean).join(': ') : x.k!, after: (x.x ?? []).filter(z => l.kind !== 'book' || z[0] !== 'Record').map(z => z[1]).join(', ') || undefined }))) }
  return out
}
export const sportLists = (lists: List[]): NameList[] => lists.map(l => {
  const rows = l.kind === 'year' ? l.rows.slice(-50).reverse() : l.rows.slice(0, 25)
  return { id: l.id, t: l.t, ask: l.kind === 'year' ? 'Name the winner for every year. One right answer fills every year it fits.' : `Name the top ${rows.length}.`, rows: rows.map(x => ({ a: x.a, hint: l.kind === 'year' ? x.k! : `${fmt(x.v!, 'x')} ${l.u ?? ''}`, after: x.x?.[0]?.[1] })) }
})
/** Which rows does this typed text name? */
export function match(rows: { a: string }[], typed: string, got: Set<number>, years = false): number[] {
  const g = norm(typed); if (!g || years && g.length < 4) return []
  return rows.map((x, i) => !got.has(i) && (years ? x.a === g : accepts(x.a).includes(g)) ? i : -1).filter(i => i >= 0)
}
/** Is this exact text also the start of a longer answer that is still missing? Then wait. */
export const ambiguous = (rows: { a: string }[], typed: string, got: Set<number>) => { const g = norm(typed); return rows.some((x, i) => !got.has(i) && !accepts(x.a).includes(g) && accepts(x.a).some(a => a.startsWith(g))) }
/** Letters to add, drop, change or swap to get from one word to the other. Stops counting past 2. */
export function slips(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 2) return 3
  let p2: number[] = [], p = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const c = [i]
    for (let j = 1; j <= b.length; j++) { c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + +(a[i - 1] !== b[j - 1])); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) c[j] = Math.min(c[j], p2[j - 2] + 1) }
    p2 = p; p = c
  }
  return Math.min(3, p[b.length])
}
/** One slip in a name of six letters or more, two in a long one. */
const close = (g: string, answer: string) => g.length >= 6 && accepts(answer).some(a => a.length >= 6 && a[0] === g[0] && slips(g, a) <= (a.length >= 11 ? 2 : 1))
/**
 * Does this typing name the answer? "now" counts at once, so nobody has to press Enter. "pause" counts when the typing stops,
 * because the same letters could still be the start of someone else ("James" on the way to "James Harden") or hold a small slip.
 */
export function spelled(typed: string, answer: string, others: string[]): 'now' | 'pause' | null {
  const g = norm(typed); if (g.length < 2) return null
  const more = (n: string) => { const k = ' ' + norm(n), i = k.indexOf(' ' + g); return i >= 0 && k.length > i + 1 + g.length }
  if (accepts(answer).includes(g)) return g === norm(answer) ? others.some(n => norm(n).startsWith(g) && norm(n) !== g) ? 'pause' : 'now' : others.some(n => n !== answer && more(n)) ? 'pause' : 'now'
  return close(g, answer) && !others.some(n => n !== answer && accepts(n).includes(g)) ? 'pause' : null
}
/** The same for a list with many answers: which missing ones does this name, allowing for a slip? */
export const nearly = (rows: { a: string }[], typed: string, got: Set<number>) => { const g = norm(typed), m = rows.map((x, i) => !got.has(i) && close(g, x.a) ? i : -1).filter(i => i >= 0); return new Set(m.map(i => rows[i].a)).size === 1 && !rows.some((x, i) => got.has(i) && accepts(x.a).includes(g)) ? m : [] }
export const km = (a: [number, number], b: [number, number]) => { const R = Math.PI / 180, x = Math.sin((b[0] - a[0]) * R / 2) ** 2 + Math.cos(a[0] * R) * Math.cos(b[0] * R) * Math.sin((b[1] - a[1]) * R / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)) }

// ---------------------------------------------------------------- the story behind an answer
const DANGLING = /^(this|these|those|that|however|but|and|also|he|his|she|her|it|its|they|their|both|another|as a result|instead|meanwhile|there|such|here|later|then|afterwards|in response|despite this|the (?:following|same|next|latter|former))\b/i
/** Split prose into sentences without breaking at initials, "St." or "No.". */
export const sentences = (p: string) => { const out: string[] = []; for (const s of p.split(/(?<=[.!?]["')]?)\s+(?=["'(]?[A-Z0-9])/)) { const l = out[out.length - 1]; if (l && /(?:\b[A-Z]|\b(?:St|Mr|Mrs|Dr|Jr|Sr|No|vs|v|Sgt|Capt|Mt|Ft|Co|Inc|Ltd|U\.S))\.$/.test(l)) out[out.length - 1] = `${l} ${s}`; else out.push(s) } return out }
const lines = new WeakMap<Team, { s: string; k: string }[]>()
/** One sentence from the team's history that puts this answer in its place, if there is one. */
export function tell(t: Team, q: Q): string | null {
  let all = lines.get(t)
  if (!all) { all = [...t.story.chapters.flatMap(c => c.p), ...t.story.intro].flatMap(sentences).filter(s => s.length > 45 && s.length < 290 && !DANGLING.test(s) && /[.!?]["')]?$/.test(s)).map(s => ({ s, k: ` ${norm(s)} ` })); lines.set(t, all) }
  if (q.q.startsWith('Fill in the year')) return null
  const right = q.o[q.a], ask = ` ${norm(q.q)} `, year = /^(1[89]|20)\d\d$/.test(right) ? right : null, fresh = (s: { s: string }) => !q.why.includes(s.s)
  if (year) {
    // The year alone is not enough: the sentence must be about the same trophy or event.
    const own = new Set(norm(`${t.name} ${t.short} ${t.city}`).split(' ')), keys = ask.trim().split(' ').filter(w => w.length > 3 && !own.has(w) && !/^(when|which|what|these|years?|last|first|win|won|winner|their|were|with|from|have|into|many|team|club|time)$/.test(w)); if (!keys.length) return null
    const hit = all.filter(x => x.k.includes(` ${year} `) && fresh(x)).map(x => ({ x, n: keys.filter(w => x.k.includes(` ${w}`)).length })).sort((a, b) => b.n - a.n)[0]
    return hit && hit.n >= Math.min(2, keys.length) ? hit.x.s : null
  }
  const names = [...new Set([...(t.bosses ?? []).map(b => b.n), ...(t.squad ?? []).map(p => p.n), ...t.boards.filter(b => !b.what).flatMap(b => b.rows.map(r => r.n))])].filter(n => n.includes(' ') && (right === n || ask.includes(` ${norm(n)} `)))
  for (const n of names) { const x = all.find(x => x.k.includes(` ${norm(n)} `) && fresh(x)); if (x) return x.s }
  return null
}
