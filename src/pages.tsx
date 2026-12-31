import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { cap, fmt, kitOf, load, loadSport, nick, span, terms, SPORTS, sportKit, sportName, surname, the, themeFor, useLoad, type Board, type Cup, type Index, type Lite, type Sport, type SportData, type Team, type List } from './data'
import { Crowd, hasGL, VIEWS } from './crowd'
import { MODES, sportModes, teamModes, useCount, type ModeId } from './games'
import { Led } from './arcade'
import { decadesOf, EraScarf, useEra } from './era'
import { Jump, Trail, up } from './nav'
import { seasonFacts, Seasons } from './season'
import { dareTo, dayMode } from './link'
import { bank, hash, listYears, nameLists, norm, pick, seeded, shuffle } from './quiz'
import { calm, Live, Rail, Shirt, type LiveApi } from './shirt'
import { known, setLast, setName, streak, today, useSave, wipe } from './store'
import type { Book } from './seasons'
import { eraName, fitEra } from './stats'
import { Browse, Fit, go, league, Link, plural, useTitle, useWall, where } from './ui'

/** What hangs on the rail: one team from every sport, then a second from every sport, drawn fresh on each visit. */
const rail = (ts: Lite[]) => { const by = SPORTS.map(s => shuffle(ts.filter(t => t.sp === s.id && t.gs?.[0] !== 0))).filter(l => l.length); return [0, 1].flatMap(k => shuffle(by).flatMap(l => l[k] ?? [])) }

/** The name of the page, held up by the crowd. They have more than one sign with them. */
function Banner({ kit, name, signs }: { kit: ReturnType<typeof kitOf>; name: string; signs: string[] }) {
  const l = [...new Set(signs.filter(s => s && s.length < 19))], [i, setI] = useState(0)
  useEffect(() => { if (l.length < 2 || matchMedia('(prefers-reduced-motion: reduce)').matches) return; const t = setInterval(() => { if (scrollY < innerHeight * .5 && !document.hidden) setI(n => n + 1) }, 5200); return () => clearInterval(t) }, [l.length])
  if (!hasGL()) return <div className="in"><Fit as="h1" max={300} min={48} vh={.27} className="disp name">{name}</Fit></div>
  return <div className="banner"><h1 className="sr">{name}</h1><Crowd kit={kit} word={l[i % l.length] ?? name} view={VIEWS.name} className="full" at={[.12 + (i % 3) * .38, .9]} /></div>
}
export function Home({ search, browse }: { search: () => void; browse: () => void }) {
  const ix = useLoad<Index>('index'), s = useSave(), ts = useMemo(() => ix && ix !== 'error' ? (() => { const last = ix.teams.find(t => t.id === s.last); return [...(last ? [last] : []), ...rail(ix.teams).filter(t => t !== last)] })() : [], [ix]), [at, setAt] = useState(() => 0)
  const t = ts[at] ?? ts[0], kit = t ? kitOf(t.kit) : null; useWall(kit); useTitle('Knowball')
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.target instanceof HTMLInputElement || scrollY > innerHeight * .6 || !ts.length) return; if (e.key === 'ArrowRight') setAt(a => (a + 1) % ts.length); if (e.key === 'ArrowLeft') setAt(a => (a - 1 + ts.length) % ts.length) }; addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [ts])
  if (ix === 'error') return <main className="wide"><h1 className="q">The teams did not load.</h1><button className="go" onClick={() => location.reload()}>Try again</button></main>
  if (!ix || !t) return <main className="hero" />
  return <main><section className="hero" aria-roledescription="carousel" aria-label="Teams on the rail">
      {hasGL() ? <Crowd kit={kit!} word={t.kd === 'person' ? surname(t.n) : nick(t)} view={VIEWS.home} className="full" at={[.5, .6]} /> : <div className="behind" aria-hidden><Fit max={330} min={60} vh={.3}>{t.kd === 'person' ? surname(t.n) : nick(t)}</Fit></div>}
      <Rail teams={ts} at={at} onAt={setAt} onOpen={() => go('/t/' + t.id)} />
      <div className="lead-in"><h1>How well do you know ball?</h1><p>{ix.teams.length} teams and athletes. Pick a shirt.</p></div>
      <div className="chosen" aria-live="polite"><p><b>{t.n}</b>{where(t)}</p><div className="row"><Link to={`/t/${t.id}`} className="go">{t.kd === 'person' ? 'Open their file' : 'Open this team'}</Link><button className="tape btn" onClick={browse}>All teams</button><button className="arrow" aria-label="Previous shirt" onClick={() => setAt((at - 1 + ts.length) % ts.length)}><Arrow flip /></button><button className="arrow" aria-label="Next shirt" onClick={() => setAt((at + 1) % ts.length)}><Arrow /></button></div></div>
    </section>
    <DailyStrip />
    <Unbeaten />
    <Ways t={t} />
    <section className="paper"><div className="in"><h2 className="disp big2">Every sport</h2><SportRow ix={ix} /><p className="lead dark">Or <button className="inline" onClick={search}>search for any of 23,000 players</button> and see their record.</p></div></section>
  </main>
}
const Arrow = ({ flip }: { flip?: boolean }) => <svg viewBox="0 0 24 24" width="22" height="22" style={flip ? { transform: 'scaleX(-1)' } : undefined} aria-hidden><path d="M4 12h15M13 5.5L19.5 12 13 18.5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>

function DailyStrip() {
  const s = useSave(), done = s.daily[today()], n = streak(s)
  return <section className="daily"><div className="in"><div><h2>{done ? `Today: ${done.filter(Boolean).length} of ${done.length}` : 'Seven for today'}</h2><p>{done ? 'New questions at midnight.' : 'Seven questions, the same for everyone.'}{n > 1 ? ` You have played ${n} days in a row.` : ''}</p></div>{done ? <span className="pips big">{done.map((m, i) => <i key={i} className={m ? 'ok' : 'no'} />)}</span> : null}<Link to="/daily" className="go">{done ? 'See your score' : 'Play today'}</Link>{s.missed.length > 0 && <Link to="/review" className="tape btn">Fix {plural(s.missed.length, 'mistake')}</Link>}</div></section>
}
/** The list of games. Each name stretches as you reach it. */
/** The games to show first, for a team that can fill them. */
const BEST: ModeId[] = ['fifteen', 'draw', 'spin', 'blind', 'race', 'stats', 'bingo', 'over', 'lineup', 'score', 'today', 'quiz', 'names', 'higher', 'timeline', 'number', 'sudden']
function Ways({ t }: { t: Lite }) {
  const sp = t.sp, team = useMemo(() => { const l = BEST.filter(m => teamModes(t).includes(m)); return ['quiz' as ModeId, ...l.filter(m => m !== 'quiz')].slice(0, 6) }, [t]), wide = SPORTY.filter(m => m !== 'perfect' && (m === 'shirt' || m === 'map' ? !!SPORTWIDE[m]?.includes(sp) : ['football', 'basketball', 'american-football', 'baseball', 'hockey'].includes(sp)) && (m !== 'mystery' || sp !== 'baseball'))
  return <section className="ways"><div className="in two"><div><h2 className="lab">Play {the({ n: t.n, lg: t.lg })}</h2><ul>{team.map(m => <Way key={m} to={`/play/${m}/t/${t.id}`} m={m} />)}</ul><p className="row"><Link to={`/t/${t.id}`} className="tape btn">All {teamModes(t).length} games for this team</Link></p></div><div><h2 className="lab">Play all of {sportName(sp).replace(/^(?!Formula)./, c => c.toLowerCase())}</h2><ul>{(wide.length ? wide : ['quiz', 'names'] as ModeId[]).map(m => <Way key={m} to={`/play/${m}/s/${sp}`} m={m} />)}</ul></div></div></section>
}
const SEASONS: [sport: string, rec: string][] = [['american-football', '17-0'], ['baseball', '162-0'], ['basketball', '82-0'], ['football', '38-0-0'], ['hockey', '82-0-0']]
/** The big one, on the front page, with a board that runs through every sport's perfect record. */
function Unbeaten() {
  const [i, setI] = useState(0), [held, hold] = useState(false); useEffect(() => { if (held || calm()) return; const t = setInterval(() => setI(n => (n + 1) % SEASONS.length), 2200); return () => clearInterval(t) }, [held])
  return <section className="unbeaten"><div className="in"><div><h2 className="disp big2">Could your five go unbeaten?</h2><p className="lead">Spin a team and a decade, take one player, five times over. Then play a real schedule and see how far they get.</p><ul className="row" onPointerLeave={() => hold(false)}>{SEASONS.map(([sp], k) => <li key={sp} onPointerEnter={() => { hold(true); setI(k) }} onFocus={() => { hold(true); setI(k) }}><Link to={`/play/perfect/s/${sp}`} className={'tape btn' + (k === i ? ' lit' : '')}>{sportName(sp)}</Link></li>)}</ul></div><div className="fourth" aria-hidden><Led v={SEASONS[i][1]} size="big" /></div></div></section>
}
const Way = ({ to, m, best }: { to: string; m: ModeId; best?: number }) => <li><Link to={to} className="way"><b>{MODES[m].n}</b><span>{MODES[m].d}{best != null && ` Best: ${best}.`}</span></Link></li>
const SportRow = ({ ix }: { ix: Index }) => <ul className="sports">{SPORTS.map(s => { const n = ix.teams.filter(t => t.sp === s.id).length, l = ix.packs[s.id]?.length ?? 0; return <li key={s.id}><Link to={`/s/${s.id}`}><Shirt kit={sportKit(s.id)} w={132} shadow={.16} /><b>{s.n}</b><small>{n ? `${n} ${s.id === 'tennis' ? 'players' : s.id === 'f1' ? 'teams and drivers' : 'teams'}` : plural(l, 'list')}</small></Link></li> })}</ul>

export function SportPage({ id }: { id: string }) {
  const ix = useLoad<Index>('index'), [d, setD] = useState<SportData | null>(null), kit = sportKit(id), s = useSave(); useWall(kit); useTitle(sportName(id)); useEffect(() => { setD(null); loadSport(id).then(setD) }, [id])
  const groups = useMemo(() => { const m = new Map<string, Lite[]>(); if (ix && ix !== 'error') for (const t of ix.teams.filter(t => t.sp === id)) { const k = league(t); m.set(k, [...m.get(k) ?? [], t]) } return [...m] }, [ix, id])
  if (!ix || ix === 'error' || !d) return <main className="wide"><p className="lead">Getting the kit out.</p></main>
  const ms = sportModes(id, d, ix)
  return <main><section className="team-hero sport"><Banner kit={kit} name={sportName(id)} signs={[sportName(id)]} /><div className="in" id="play" data-j="Play"><Trail steps={[['Home', '/'], [sportName(id)]]} /><ul className="waylist">{ms.map(m => <Way key={m} to={`/play/${m}/s/${id}`} m={m} best={s.best[`${m}:s:${id}`]} />)}</ul></div></section>
    <Jump name={sportName(id)} dep={id} />
    {groups.length > 0 && <section className="paper" id="teams" data-j={id === 'tennis' ? 'Players' : 'Teams'}><div className="in">{groups.map(([g, l]) => <div key={g} className="rack"><h2>{g}</h2><ul>{l.map(t => <li key={t.id}><Link to={'/t/' + t.id}><Shirt kit={kitOf(t.kit)} w={104} shadow={.16} /><span>{t.n}</span></Link></li>)}</ul></div>)}</div></section>}
    {d.lists.length > 0 && <section className="paper lines" id="lists" data-j="Lists"><div className="in"><h2 className="disp big2">Lists to learn</h2><ul className="lists dark">{d.lists.map(l => <ListItem key={l.id} l={l} sp={id} best={s.best[`names:${id}:${l.id}`]} />)}</ul></div></section>}</main>
}
function ListItem({ l, sp, best }: { l: SportData['lists'][0]; sp: string; best?: number }) {
  const [open, set] = useState(false), rows = l.kind === 'year' ? l.rows.slice().reverse() : l.rows
  return <li className={open ? 'open' : ''}><div><button aria-expanded={open} onClick={() => set(!open)}><b>{l.t}</b><span>{plural(rows.length, 'row')}{best != null && `, best ${best}%`}</span></button><Link to={`/play/names/s/${sp}?list=${l.id}`} className="tape btn">Fill it in</Link></div>
    {open && <div className="tablewrap"><table><tbody>{rows.map((x, i) => <tr key={i}><td className="n">{l.kind === 'year' ? x.k : i + 1}</td><th>{x.a}</th>{x.v != null && <td className="n">{fmt(x.v, 'x')}</td>}{(x.x ?? []).map(([a, b]) => <td key={a}><small>{a}</small> {b}</td>)}</tr>)}</tbody></table><p className="src">From Wikipedia, "{l.src}".</p></div>}</li>
}

/** The games, in the order people look for them. */
const SETS: [string, ModeId[]][] = [['Learn the team', ['learn', 'story', 'timeline', 'pairs', 'seasons']], ['Know the numbers', ['stats', 'draw', 'race', 'whose', 'over', 'curve', 'blind', 'higher', 'order', 'number']], ['Know the names', ['names', 'hot', 'deep', 'who', 'chain', 'four', 'impostor', 'sheet']], ['Play for a score', ['perfect', 'fifteen', 'spin', 'bingo', 'zero', 'fake', 'last', 'quiz', 'sudden']], ['Real games', ['today', 'lineup', 'score', 'relive', 'when']]]
const SPORTY: ModeId[] = ['perfect', 'path', 'mystery', 'grid', 'groups', 'shirt', 'map'], TEAMY = SETS.flatMap(s => s[1])
/** Which teams can play a game, from the index alone. */
const fits = (m: ModeId) => (t: Lite) => teamModes(t).includes(m)
const SPORTWIDE: Partial<Record<ModeId, string[]>> = { path: ['football', 'basketball', 'american-football', 'baseball', 'hockey'], grid: ['football', 'basketball', 'american-football', 'baseball', 'hockey'], groups: ['football', 'basketball', 'american-football', 'baseball', 'hockey'], mystery: ['football', 'basketball', 'american-football', 'hockey'], shirt: ['football', 'basketball', 'american-football', 'baseball', 'hockey', 'f1', 'cricket', 'rugby'], map: ['football', 'basketball', 'american-football', 'baseball', 'hockey'] }
/** Every game in one place. Pick a game first, then who to play it with. */
export function Games({ mode }: { mode?: ModeId; browse: () => void }) {
  const ix = useLoad<Index>('index'), s = useSave(), I = ix && ix !== 'error' ? ix : null, mine = useMemo(() => I?.teams.find(t => t.id === s.last) ?? (I ? rail(I.teams)[0] : undefined), [I]), kit = mine ? kitOf(mine.kit) : null, live = useRef<LiveApi>(null), [at, setAt] = useState<ModeId>(mode ?? 'lineup'); useWall(kit); useTitle(mode ? MODES[mode].n : 'Games')
  useEffect(() => { const w = MODES[at].n.replace(/\?/g, '').split(' '); live.current?.show({ name: w.length > 2 ? w.slice(-1)[0].replace(/^./, c => c.toUpperCase()) : w.join(' ').slice(0, 13), number: ALL.indexOf(at) + 1 }) }, [at, kit])
  if (!I || !kit || !mine) return <main className="wide"><p className="lead">Getting the kit out.</p></main>
  if (mode) { const wide = SPORTWIDE[mode], ok = fits(mode); return <main className="wide gamepick"><Trail steps={[['Games', '/games'], [MODES[mode].n]]} /><h1 className="disp verdict">{MODES[mode].n}</h1><p className="facts">{MODES[mode].d} {wide ? 'Pick a sport.' : 'Pick a team.'}</p>{wide ? <ul className="sports wallsports">{SPORTS.filter(x => wide.includes(x.id)).map(x => <li key={x.id}><Link to={`/play/${mode}/s/${x.id}`}><Shirt kit={sportKit(x.id)} w={140} shadow={.2} /><b>{x.n}</b></Link></li>)}</ul> : <>{ok(mine) && <p className="row"><Link to={`/play/${mode}/t/${mine.id}`} className="go">Play it with {the({ n: mine.n, lg: mine.lg })}</Link></p>}<div className="sbox roomy inpage"><Browse ix={I} only={ok} open={to => go(to.startsWith('/t/') ? `/play/${mode}${to}` : to)} /></div></>}</main> }
  return <main className="gamespage"><section className="team-hero"><div className="in"><Trail steps={[['Home', '/'], ['Games']]} /><div className="th"><div className="stage"><Live kit={kit} api={live} turned /></div><div className="tplay"><h1 className="disp verdict">{ALL.length} ways to play</h1>
    {([...SETS, ['Across a whole sport', SPORTY]] as [string, ModeId[]][]).map(([h, ms]) => <div key={h} className="wayset" onPointerOver={e => { const m = (e.target as HTMLElement).closest('a')?.hash.split('/').pop() as ModeId; if (m && m in MODES) setAt(m) }} onFocus={e => { const m = (e.target as HTMLElement).closest('a')?.hash.split('/').pop() as ModeId; if (m && m in MODES) setAt(m) }}><h2 className="lab">{h}</h2><ul className="waylist">{ms.map(m => <Way key={m} to={`/games/${m}`} m={m} />)}</ul></div>)}</div></div></div></section></main>
}
const end = (s: string) => /[?.!]$/.test(s) ? s : s + '.'
/** One game a day for each team, the same for everybody who follows it. */
function DayCard({ id, lite, ms }: { id: string; lite: Lite; ms: ModeId[] }) {
  const d = today(), m = dayMode(ms, id, d, hash), s = useSave(), done = s.best[`day:${id}:${d}`], now = new Date()
  return <Link to={dareTo(m, 't', id, { seed: d, day: d })} className="daycard"><time dateTime={d}>{now.getDate()}<small>{now.toLocaleDateString('en-GB', { month: 'short' })}</small></time><span><b>Today's {nick(lite)} game</b>{done == null ? `${end(MODES[m].n)} Everyone gets the same one, until midnight.` : `${end(MODES[m].n)} A new game at midnight.`}</span>{done != null && <em>{done}{done <= 100 ? '%' : ''}</em>}</Link>
}
const ALL: ModeId[] = [...new Set([...TEAMY, ...SPORTY])]

export function TeamPage({ id }: { id: string }) {
  const ix = useLoad<Index>('index'), t = useLoad<Team>('t/' + id), s = useSave(), lite = ix && ix !== 'error' ? ix.teams.find(x => x.id === id) : undefined, kit = lite ? kitOf(lite.kit) : null; useWall(kit); useTitle(lite?.n ?? 'Team')
  useEffect(() => { if (lite) setLast(lite.id) }, [lite?.id])
  const more = seasonFacts(id)
  const info = useMemo(() => t && t !== 'error' && ix && ix !== 'error' ? { ms: teamModes(lite!), n: bank(t, ix.teams, seeded(1)).length } : null, [t, ix])
  const any = useMemo(() => lite ? pick(teamModes(lite).filter(m => !['learn', 'seasons', 'names', 'story'].includes(m))) : 'quiz', [lite]), bk = useLoad<Book>(lite?.gs ? 'g/' + id : null), has = useMemo(() => !lite || lite.gs && !bk ? [] : decadesOf(t && t !== 'error' ? t : null, bk && bk !== 'error' ? bk : null), [t, bk, lite]), chosen = useEra(), era = useMemo(() => fitEra(chosen, has), [chosen, has])
  if (t === 'error' || ix && !lite) return <main className="wide"><h1 className="q">There is no file for that team.</h1><button className="go" onClick={() => go('/')}>Back to the rail</button></main>
  if (!lite || !kit) return <main className="wide"><p className="lead">Getting the kit out.</p></main>
  const have = known(s, id), tt = t as Team | null, top = tt?.honours.slice(0, 2) ?? []
  return <main><section className="team-hero"><Banner kit={kit} name={lite.n} signs={[nick(lite), tt?.info?.founded ? `since ${tt.info.founded}` : '', lite.kd === 'person' ? '' : tt?.info?.nick?.[0] ?? '']} /><div className="in">
      <div className="th"><div className="stage"><Live kit={kit} print={{ name: lite.kd === 'person' ? surname(lite.n) : lite.s, number: tt?.info?.founded ? String(tt.info.founded).slice(2) : 1 }} /></div>
        <div className="tplay" id="play" data-j="Play"><Trail steps={[up(lite)[0], [lite.n]]} />{info && tt && <><p className="facts">{sum(tt, lite)}</p><p className="row start">{info.ms.includes('learn') && <Link to={`/play/learn/t/${id}`} className="go">{have ? 'Carry on the course' : 'Learn it from the start'}</Link>}<Link to={`/play/quiz/t/${id}`} className={info.ms.includes('learn') ? 'tape btn' : 'go'}>Quick quiz</Link><Link to={`/play/${any}/t/${id}`} className="tape btn">Surprise me</Link><button className="plain" onClick={() => document.getElementById(lite.gs ? 'seasons' : 'story')?.scrollIntoView({ behavior: 'smooth' })}>{lite.gs ? 'Look through the seasons' : 'Read the story'}</button></p>
          <div className="know"><p><b>{have}</b> of {info.n} facts learned{more > 0 && <>, and <b>{more}</b> from the match records</>}</p><span><i style={{ width: `${Math.min(100, have / info.n * 100)}%` }} /></span></div>
          <DayCard id={id} lite={lite} ms={info.ms} />
          {has.length > 1 && <div className="erapick"><h2 className="lab">Your eras</h2><p>{era.length ? `Every game below sticks to ${eraName(era)}.` : 'Tap the decades you know. Every game below sticks to them.'}</p><EraScarf has={has} on={era} /></div>}
          {SETS.map(([h, l]) => [h, l.filter(m => info.ms.includes(m) && m !== 'learn' && m !== 'quiz')] as const).map(([h, ms]) => ms.length > 0 && <div key={h as string} className="wayset"><h2 className="lab">{h as string}</h2><ul className="waylist">{(ms as ModeId[]).map(m => <Way key={m} to={`/play/${m}/t/${id}`} m={m} best={s.best[`${m}:t:${id}`]} />)}</ul></div>)}</>}</div></div></div></section>
    <Jump name={nick(lite)} dep={tt ? id : ''} />{lite.gs && <Seasons id={id} lite={lite} />}{tt && <File t={tt} kit={kit} lite={lite} top={top} />}</main>
}
// The trophies people ask about first. Anything else keeps the order of the source article.
const BIG = [/^(FIFA |Rugby |Cricket |ICC )?(ODI )?World Cup$/, /^(World Series|Super Bowl|Stanley Cup|NBA championship|Constructors' championship|Drivers' championship)$/, /^(First Division( \/ Premier League.*)?|Premier League|La Liga|Serie A|Ligue 1|Eredivisie|Primeira Liga|German Champions \/ Bundesliga|Bundesliga|Süper Lig|MLS Cup|Scottish League Championship|Saudi Pro(fessional)? League)$/, /^(European Cup( \/ UEFA Champions League)?|UEFA Champions League|Copa Libertadores|AFC Champions League.*|CAF Champions League)$/, /(Copa América|European Championship|Africa(n)? Cup of Nations|AFC Asian Cup|Gold Cup)$/, /^(FA Cup|Copa del Rey|Coppa Italia|DFB-Pokal|Coupe de France|T20 World Cup|Champions Trophy)$/]
const weight = (n: string) => { const i = BIG.findIndex(r => r.test(n)); return i < 0 ? 99 : i }
// Old and new names of one trophy share a count, so the newer name alone would be wrong.
const label = (n: string) => /^First Division|^German Champions/.test(n) ? 'league title' : /^European Cup \//.test(n) ? 'European Cup' : /Copa América$/.test(n) ? 'Copa América' : n.replace(/^CAF /, '').replace(/^CONCACAF Championship \/ /, '')
const times = (n: number) => n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`
const sum = (t: Team, l: Lite) => {
  const i = t.info, all = t.honours.filter(h => h.c && !/runners-up|qualif|second|segunda|^2\.|serie b|ligue 2|third|pennant|conference|before the/i.test(h.n)).map((h, k) => ({ h, k, w: weight(h.n) })).sort((a, b) => a.w - b.w || a.k - b.k), top = all.filter(x => x.w < 99), h = (top.length ? top.slice(0, 3) : all.slice(0, 2)).map(({ h }) => `${label(h.n)} ${times(h.c)}`)
  return [t.kind === 'person' ? Object.entries(t.person ?? {}).slice(0, 3).map(([k, v]) => `${v} ${k.toLowerCase()}`).join(', ') : i?.founded ? `Founded in ${i.founded}.` : '', i?.venue ? `Home: ${i.venue.name}${l.c && !i.venue.name.includes(l.c) ? ', ' + l.c : ''}.` : '', h.length ? `Won: ${h.join(', ')}.` : ''].filter(Boolean).map(x => /[.]$/.test(x) ? x : x + '.').join(' ')
}

const SHORT: Record<string, string> = { story: 'Story', trophies: 'Trophies', players: 'Players', squad: 'Squad', bosses: 'Managers', captains: 'Captains', retired: 'Numbers', finals: 'Finals', seasons2: 'Best years', draft: 'Draft', books: 'Records', cups: 'World Cups', majors: 'Majors', tour: 'Every final', ground: 'Ground', record: 'Record' }
const Sec = ({ id, h, children, play }: { id: string; h: string; children: ReactNode; play?: ReactNode }) => <section id={id} data-j={id === 'bosses' ? h : SHORT[id]} className="sec"><header><h2>{h}</h2>{play}</header><div>{children}</div></section>
function File({ t, kit, lite }: { t: Team; kit: ReturnType<typeof kitOf>; lite: Lite; top?: unknown }) {
  const lists = useMemo(() => nameLists(t), [t]), fill = (p: string) => { const l = lists.find(l => l.id.startsWith(p)); return l ? <Link to={`/play/names/t/${t.id}?list=${encodeURIComponent(l.id)}`} className="tape btn">Name them from memory</Link> : null }
  const best = (t.seasons ?? []).filter(s => s.w).sort((a, b) => b.w - a.w).slice(0, 8), h = t.honours.filter(h => h.c)
  return <div className="paper file"><div className="in">
    {t.story.intro.length > 0 && <Sec id="story" h="The story"><Story t={t} /></Sec>}
    {h.length > 0 && <Sec id="trophies" h="Trophies" play={fill('y:')}><ul className="cups">{h.map(x => <li key={x.n}><b>{x.c}</b><div><h3>{x.n}</h3>{x.y && <p>{x.who ? x.y.map((y, i) => `${y} ${x.who![i]}`).join(', ') : listAll(x.y)}</p>}</div></li>)}</ul></Sec>}
    {t.boards.length > 0 && <Sec id="players" h={t.kind === 'person' ? 'Records' : 'Players and numbers'} play={t.kind === 'person' ? null : fill(t.boards[0].id)}><Boards bs={t.boards} /></Sec>}
    {!!t.squad?.length && t.squad.some(p => p.no != null && p.no !== '') && <Sec id="squad" h={t.sport === 'f1' ? 'Drivers' : 'The squad'} play={fill('squad')}><ul className="squadwall">{t.squad.filter(p => p.no != null && p.no !== '').sort((a, b) => +a.no! - +b.no!).map(p => <li key={p.n + p.no}><Link to={'/p/' + encodeURIComponent(p.n)}><Shirt kit={kit} w={118} back print={{ number: p.no, name: surname(p.n) }} shadow={.16} /><b>{p.n}</b><small>{[p.p, p.c ?? p.club ?? p.col].filter(Boolean).join(', ')}</small></Link></li>)}</ul></Sec>}
    {!!t.bosses?.length && <Sec id="bosses" h={t.bossTitle ?? 'Managers'} play={fill('bosses')}><Rows head={['Name', 'Years', ...(t.bosses.some(b => b.w) ? ['Wins'] : [])]} rows={t.bosses.slice().reverse().map(b => [b.n, years(b), ...(t.bosses!.some(z => z.w) ? [b.w ?? ''] : [])])} /></Sec>}
    {!!t.captains?.length && <Sec id="captains" h="Captains" play={fill('captains')}><Rows head={['Name', 'Years']} rows={t.captains.slice().reverse().map(b => [b.n, years(b)])} /></Sec>}
    {!!t.retired?.length && <Sec id="retired" h="Retired numbers" play={fill('retired')}><ul className="squadwall">{t.retired.map(p => <li key={p.no + p.n}><Shirt kit={kit} w={96} back print={{ number: p.no, name: surname(p.n) }} shadow={.16} /><b>{p.n}</b></li>)}</ul></Sec>}
    {!!t.finals?.length && !t.tour?.length && <Sec id="finals" h="Major finals"><Rows head={['Year', 'Tournament', 'Result', 'Opponent', 'Score']} rows={t.finals.slice().reverse().map(f => [f.y, f.e, f.r, f.o, f.s])} /></Sec>}
    {!!t.cups?.length && <Sec id="cups" h="World Cup squads" play={fill('cup:')}><Squads cs={t.cups} /></Sec>}
    {t.slams && <Sec id="majors" h="At the majors"><Rows head={['Year', ...Object.keys(t.slams)]} rows={[...new Set(Object.values(t.slams).flatMap(l => l.map(x => x[0])))].sort((a, b) => b - a).map(y => [y, ...Object.values(t.slams!).map(l => l.find(x => x[0] === y)?.[1] ?? '')])} /></Sec>}
    {!!t.tour?.length && <Sec id="tour" h="Every final" play={fill('tour:')}><Rows head={['Year', 'Tournament', 'Result', 'Opponent', 'Score', 'Surface']} rows={t.tour.slice().reverse().map(x => [x[0], x[1], x[2] ? 'Won' : 'Lost', x[3], x[4], x[5]])} /></Sec>}
    {best.length > 3 && <Sec id="seasons2" h={t.sport === 'f1' ? 'Best seasons' : 'Best regular seasons'}><Rows head={['Season', 'Wins', ...(best[0].l != null ? ['Losses'] : [])]} rows={best.map(s => [s.y, s.w, ...(best[0].l != null ? [s.l ?? ''] : [])])} /></Sec>}
    {!!t.lists?.length && <Sec id="books" h="Records and awards" play={fill('book:')}><Shelf ls={t.lists} /></Sec>}
    {!!t.draft?.length && <Sec id="draft" h="First round picks" play={fill('draft')}><Rows head={['Year', 'Pick', 'Player', 'Position', 'From']} rows={t.draft.filter(d => d.r === 1).sort((a, b) => b.y - a.y || a.k - b.k).map(d => [d.y, d.k, d.n, d.p ?? '', d.col ?? ''])} />
      {t.draft.some(d => d.r > 2) && <><h3 className="late">Late picks who made it</h3><p>Taken in round three or later. Not all of them made their name here.</p><Rows head={['Year', 'Round', 'Pick', 'Player', 'Position', 'From']} rows={t.draft.filter(d => d.r > 2).sort((a, b) => b.y - a.y || a.k - b.k).map(d => [d.y, d.r, d.k, d.n, d.p ?? '', d.col ?? ''])} /></>}</Sec>}
    {t.info?.venue && <Sec id="ground" h="Home ground" play={lite.ll && lite.kd === 'team' ? <Link to={`/play/map/s/${t.sport}`} className="tape btn">Find it on the map</Link> : null}><p className="big3">{t.info.venue.name}</p><p>{[t.info.venue.cap && `Holds ${t.info.venue.cap.toLocaleString('en-US')}.`, t.info.venue.op && `Opened in ${t.info.venue.op}.`, t.info.nick?.length && `Nicknames for the team: ${t.info.nick.join(', ')}.`].filter(Boolean).join(' ')}</p></Sec>}
    {t.record && <Sec id="record" h="All-time record"><p>{t.name} have played {t.record.p.toLocaleString('en-US')} internationals: {t.record.w} wins, {t.record.d} draws and {t.record.l} defeats.{t.record.big ? ` The biggest win was ${t.record.big[0]}-${t.record.big[1]} against ${t.record.big[2]} in ${t.record.big[3]}.` : ''}{t.record.wc?.length ? ` World Cups played: ${listYears(t.record.wc.map(Number))}.` : ''}</p></Sec>}
    <p className="src">Text adapted from the Wikipedia article <a href={`https://en.wikipedia.org/wiki/${encodeURIComponent(t.wiki.replace(/ /g, '_'))}`}>{t.wiki}</a>, under <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>. Numbers: {(t.src ?? []).join(', ')}. <Link to="/about">About the data</Link></p>
  </div></div>
}
const years = terms
const listAll = (y: number[]) => y.join(', ')
function Story({ t }: { t: Team }) {
  const [all, set] = useState(false), ch = t.story.chapters, show = all ? ch : ch.slice(0, 2)
  return <div className="story"><p className="first">{t.story.intro[0]}</p>{t.story.intro.slice(1).map((p, i) => <p key={i}>{p}</p>)}{show.map(c => <section key={c.h}><h3>{c.h}</h3>{c.p.map((p, i) => <p key={i}>{p}</p>)}</section>)}{ch.length > 2 && <button className="tape btn" onClick={() => set(!all)}>{all ? 'Show less' : `Read the other ${ch.length - 2} chapters`}</button>}</div>
}
function Rows({ head, rows }: { head: string[]; rows: (string | number)[][] }) { const [all, set] = useState(false); return <><div className="tablewrap"><table><thead><tr>{head.map(h => <th key={h}>{h}</th>)}</tr></thead><tbody>{(all ? rows : rows.slice(0, 12)).map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} className={typeof c === 'number' ? 'n' : ''}>{c}</td>)}</tr>)}</tbody></table></div>{rows.length > 12 && <button className="tape btn" onClick={() => set(!all)}>{all ? 'Show fewer' : `Show all ${rows.length}`}</button>}</> }
/** Every list in the team's record book, one open at a time. */
function Shelf({ ls }: { ls: List[] }) {
  const [k, set] = useState(0), l = ls[k] ?? ls[0], ex = [...new Set(l.rows.flatMap(x => (x.x ?? []).map(z => z[0])))], rows = l.kind === 'year' ? l.rows.slice().reverse() : l.rows
  return <><label className="shelfpick"><span>Show</span><select value={k} onChange={e => set(+e.target.value)}>{ls.map((x, i) => <option key={x.id} value={i}>{x.t}</option>)}</select></label>
    <Rows key={l.id} head={l.kind === 'rank' ? ['', l.head?.[1] ?? 'Name', cap(l.u === 'in total' ? 'Total' : l.u ?? ''), ...ex] : [l.head?.[0] ?? (l.kind === 'year' ? 'Year' : l.won ? 'Award' : 'Record'), l.head?.[1] ?? 'Name', ...ex.map(e => e === 'Record' ? 'Figure' : e)]} rows={rows.map((x, i) => [...(l.kind === 'rank' ? [i + 1, x.a, x.v == null ? '' : fmt(x.v, 'x')] : [x.k ?? '', x.a]), ...ex.map(e => x.x?.find(z => z[0] === e)?.[1] ?? '')])} />
    <p className="dim">{l.src}</p></>
}
function Squads({ cs }: { cs: Cup[] }) {
  const [k, set] = useState(0), l = [...cs].reverse(), c = l[k] ?? l[0], no = c.p.some(x => x[2]), pos = c.p.some(x => x[1]), club = c.p.some(x => x[3])
  return <><label className="shelfpick"><span>Show</span><select value={k} onChange={e => set(+e.target.value)}>{l.map((x, i) => <option key={x.y + x.e} value={i}>{x.y} {x.e}</option>)}</select></label>
    {(c.c || c.k) && <p>{[c.k && `Captain: ${c.k}.`, c.c && `In charge: ${c.c}.`].filter(Boolean).join(' ')}</p>}
    <Rows key={c.y + c.e} head={[...(no ? ['Number'] : []), 'Name', ...(pos ? ['Position'] : []), ...(club ? ['Club'] : [])]} rows={c.p.map(x => [...(no ? [x[2] || ''] : []), x[0], ...(pos ? [x[1]] : []), ...(club ? [x[3]] : [])])} /></>
}
function Boards({ bs }: { bs: Board[] }) {
  const [k, setK] = useState(0), [col, setCol] = useState(0), [q, setQ] = useState(''), [all, setAll] = useState(false), b = bs[k] ?? bs[0], low = b.cols[col]?.k === 'era'
  const rows = useMemo(() => b.rows.filter(r => !q || norm(r.n).includes(norm(q))).slice().sort((x, y) => { const a = x.v[col], z = y.v[col]; return a == null ? 1 : z == null ? -1 : low ? a - z : z - a }), [b, col, q]), when = b.rows.some(r => r.f), link = !b.what
  return <><div className="tabs">{bs.length > 1 && bs.map((x, i) => <button key={x.id} aria-pressed={i === k} onClick={() => { setK(i); setCol(0); setAll(false) }}>{x.n}</button>)}{b.rows.length > 12 && <input value={q} onChange={e => setQ(e.target.value)} placeholder="Find a name" aria-label="Find a name in this table" />}</div>
    <div className="tablewrap"><table><thead><tr><th className="n" /><th>Name</th>{b.cols.map((c, i) => <th key={c.k} className="n" aria-sort={i === col ? low ? 'ascending' : 'descending' : undefined}><button onClick={() => setCol(i)}>{c.n}</button></th>)}{when && <th>Years</th>}</tr></thead><tbody>{(all || q ? rows : rows.slice(0, 15)).map((r, i) => <tr key={r.n + i}><td className="n dim">{i + 1}</td><th>{link ? <Link to={'/p/' + encodeURIComponent(r.n)}>{r.n}</Link> : r.n}</th>{b.cols.map((c, j) => <td key={c.k} className={'n' + (j === col ? ' on' : '')}>{r.v[j] == null ? '' : fmt(r.v[j]!, c.k)}</td>)}{when && <td>{r.s1 ?? years(r)}</td>}</tr>)}</tbody></table></div>
    {!q && rows.length > 15 && <button className="tape btn" onClick={() => setAll(!all)}>{all ? 'Show the top 15' : `Show all ${rows.length}`}</button>}{q && !rows.length && <p>Nobody by that name in this table.</p>}{b.part && <p className="dim">Well known players only. This is not a complete list, so it does not show club records.</p>}</>
}

/** Everything the files say about one player, team by team. */
export function PlayerPage({ name }: { name: string }) {
  const ix = useLoad<Index>('index'), pl = useLoad<[string, ...number[]][]>('players'), [ts, setTs] = useState<Team[] | null>(null), [car, setCar] = useState<SportData['careers'][0] | null>(null); useTitle(name)
  const ids = useMemo(() => ix && ix !== 'error' && pl && pl !== 'error' ? (pl.find(p => p[0] === name)?.slice(1) as number[] | undefined)?.map(i => ix.teams[i]) ?? [] : null, [ix, pl, name])
  useEffect(() => { if (!ids) return; let on = true; Promise.all(ids.map(t => load<Team>('t/' + t.id))).then(x => on && setTs(x)); if (ids[0]) loadSport(ids[0].sp).then(d => on && setCar(d.careers.find(c => c.n === name) ?? null)); return () => { on = false } }, [ids])
  const lite = ids?.[0], kit = lite ? kitOf(lite.kit) : null; useWall(kit)
  if (ids && !ids.length) return <main className="wide"><h1 className="q">{name} is not in the files yet.</h1><button className="go" onClick={() => go('/')}>Back to the rail</button></main>
  if (!ts || !ids || !kit) return <main className="wide"><p className="lead">Finding their shirt.</p></main>
  const no = ts.map(t => t.squad?.find(p => p.n === name)?.no ?? t.retired?.find(p => p.n === name)?.no).find(x => x != null && x !== ''), bio = ts.map(t => t.squad?.find(p => p.n === name)).find(Boolean), row = ts.flatMap(t => t.boards.flatMap(b => b.rows)).find(r => r.n === name && (r.p || r.c))
  return <main><section className="team-hero"><Banner kit={kit} name={name} signs={[surname(name), no != null && no !== '' ? `number ${no}` : '', name]} /><div className="in"><div className="th"><div className="stage"><Live kit={kit} turned print={{ name: surname(name), number: no }} /></div><div className="tplay">
    <p className="facts">{[row?.p ?? bio?.p ?? car?.p, (row?.c ?? bio?.c ?? car?.c) && `from ${row?.c ?? bio?.c ?? car?.c}`, (bio?.b ?? car?.b) && `born in ${bio?.b ?? car?.b}`].filter(Boolean).join(', ').replace(/^./, c => c.toUpperCase())}</p>
    {ts.map((t, i) => { const th = themeFor(kitOf(ids[i].kit)), bs = t.boards.filter(b => !b.what).flatMap(b => { const rs = b.cols.map((c, j) => { const r = b.rows.find(r => r.n === name); if (!r || r.v[j] == null) return null; const rank = 1 + b.rows.filter(z => c.k === 'era' ? false : (z.v[j] ?? -1) > r.v[j]!).length; return { c, v: r.v[j]!, rank: c.k === 'era' || b.part ? 0 : rank, s: r.s1 ?? span(r) } }).filter(Boolean) as { c: Board['cols'][0]; v: number; rank: number; s: string }[]; return rs.length ? [{ b, rs }] : [] }), boss = t.bosses?.filter(b => b.n === name) ?? []
      return <article key={t.id} className="stint" style={{ background: th.paper, color: th.text }}><Shirt kit={kitOf(ids[i].kit)} w={86} shadow={.16} /><div><h2><Link to={'/t/' + t.id}>{t.name}</Link></h2>{bs[0]?.rs[0]?.s && <p>{cap(bs[0].rs[0].s)}</p>}{bs.map(({ b, rs }) => <div key={b.id}>{bs.length > 1 && <h3>{b.n}</h3>}<dl>{rs.map(x => <div key={x.c.k}><dt>{x.c.n}</dt><dd>{fmt(x.v, x.c.k)}{x.rank > 0 && x.rank <= 10 && <small>{x.rank === 1 ? 'the most on the list' : `number ${x.rank} on the list`}</small>}</dd></div>)}</dl></div>)}{boss.map((b, j) => <p key={j}>{(t.bossTitle ?? 'Managers').replace(/(ch)es$|s$/, '$1')}, {years(b)}{b.w ? `, ${b.w} wins` : ''}.</p>)}</div></article> })}
    {car && <article className="stint line"><div><h2>Whole career</h2><Rows head={['Team', 'Years', 'Games', ...(car.path.some(p => p[4]) ? ['Goals'] : [])]} rows={car.path.map(p => [p[0], p[2] ? p[1] === p[2] ? String(p[1]) : `${p[1]} to ${p[2]}` : `${p[1]} to now`, p[3] ?? '', ...(car.path.some(z => z[4]) ? [p[4] ?? ''] : [])])} /></div></article>}
  </div></div></div></section></main>
}

export function You() {
  const s = useSave(), ix = useLoad<Index>('index'), kit = ix && ix !== 'error' ? kitOf((ix.teams.find(t => t.id === s.last) ?? ix.teams[0]).kit) : null, [n, setN] = useState(s.name), [sure, setSure] = useState(false), sub = useRef<HTMLInputElement>(null); useWall(kit); useTitle('You')
  if (!ix || ix === 'error' || !kit) return <main className="wide"><p className="lead">Getting the kit out.</p></main>
  const by = new Map<string, number>(); for (const k in s.facts) if (s.facts[k][0] > 0) { const id = k.split(':')[0]; by.set(id, (by.get(id) ?? 0) + 1) }
  const room = ix.teams.filter(t => by.has(t.id)).sort((a, b) => by.get(b.id)! - by.get(a.id)!), run = streak(s), total = Object.values(s.facts).filter(f => f[0] > 0).length
  return <main><section className="team-hero you"><div className="in"><div className="th"><div className="stage"><Live kit={kit} turned print={{ name: n || 'You', number: Math.min(999, total) }} /></div><div className="tplay"><h1 className="disp verdict">{total ? `${plural(total, 'fact')} learned` : 'Your shirt is waiting'}</h1>
    <label className="field">Name on the back<input ref={sub} value={n} maxLength={14} onChange={e => { setN(e.target.value); setName(e.target.value) }} placeholder="Your name" autoComplete="off" /></label>
    <p className="facts">{s.asked ? `You got ${s.right} of ${s.asked} questions right (${Math.round(s.right / s.asked * 100)}%) over ${plural(s.days.length, 'day')}.${run > 1 ? ` Current run: ${run} days.` : ''}` : 'Answer a question and it counts here.'}</p>
    <p className="row">{s.missed.length ? <Link to="/review" className="go">Fix {plural(s.missed.length, 'mistake')}</Link> : <Link to="/" className="go">Pick a team</Link>}<Link to="/daily" className="tape btn">Today's seven</Link></p></div></div></div></section>
    <section className="paper"><div className="in"><h2 className="disp big2">Your kit room</h2>{room.length ? <ul className="squadwall">{room.map(t => <li key={t.id}><Link to={'/t/' + t.id}><Shirt kit={kitOf(t.kit)} w={118} shadow={.16} /><b>{t.n}</b><small>{plural(by.get(t.id)!, 'fact')} learned</small></Link></li>)}</ul> : <p>Every team you learn something about hangs here.</p>}
      <p className="src">Your progress is saved in this browser only. {sure ? <><button className="inline" onClick={() => { wipe(); setN(''); setSure(false) }}>Yes, erase everything</button> or <button className="inline" onClick={() => setSure(false)}>keep it</button></> : <button className="inline" onClick={() => setSure(true)}>Erase my progress</button>}</p></div></section></main>
}

export function About() {
  const ix = useLoad<Index>('index'), kit = useMemo(() => sportKit(pick(SPORTS).id), []); useWall(kit); useTitle('About')
  return <main><section className="paper about"><div className="in"><h1 className="disp big2">About the data</h1><div className="story">
    <p className="first">Every question is built from public records{ix && ix !== 'error' ? `, last gathered on ${new Date(ix.built).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}` : ''}. Shirts are drawn from plain colours. There are no club badges, sponsors or photos here, and no team or league is connected with this site.</p>
    <h3>Where it comes from</h3><ul><li>Histories, trophies, squads, record books, awards, drafts, World Cup squads, tennis results, NBA, cricket and rugby player records, rugby results, and sport-wide lists: <a href="https://en.wikipedia.org">Wikipedia</a>, under <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>. The history text on this site is available under the same licence.</li><li>Grounds, founding years and football careers: <a href="https://www.wikidata.org">Wikidata</a>, public domain.</li><li>NFL: <a href="https://github.com/nflverse/nflverse-data">nflverse</a>, CC BY 4.0.</li><li>Formula 1: <a href="https://github.com/f1db/f1db">F1DB</a>, CC BY 4.0.</li><li>International football results: <a href="https://github.com/martj42/international_results">Mart Jürisoo</a>, public domain.</li><li>Football since 2012: the open <a href="https://github.com/dcaribou/transfermarkt-datasets">transfermarkt-datasets</a> project, public domain.</li><li>Older league and cup results: <a href="https://github.com/jalapic/engsoccerdata">engsoccerdata</a> by James Curley, and <a href="https://github.com/openfootball">openfootball</a>, public domain.</li><li>World Cup line-ups and goals since 1970: the <a href="https://github.com/jfjelstul/worldcup">Fjelstul World Cup Database</a>, © 2023 Joshua C. Fjelstul, <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>, rearranged for this site.</li><li>Older NBA and NFL results: <a href="https://github.com/fivethirtyeight/data">FiveThirtyEight</a>, CC BY 4.0. NBA box scores: <a href="https://github.com/sportsdataverse/sportsdataverse-data">sportsdataverse</a>, CC BY 4.0.</li><li>Baseball line-ups: the information used here was obtained free of charge from and is copyrighted by Retrosheet. Interested parties may contact Retrosheet at <a href="https://www.retrosheet.org">www.retrosheet.org</a>.</li><li>Cricket scorecards: <a href="https://cricsheet.org">Cricsheet</a>, <a href="https://opendatacommons.org/licenses/by/1-0/">ODC-BY 1.0</a>.</li><li>Baseball season records: the <a href="https://sabr.org/lahman-database/">Lahman database</a>, and the public feeds of the MLB and NHL.</li><li>Maps: Natural Earth, public domain.</li></ul>
    <h3>What to know about the numbers</h3><ul><li>Football club line-ups cover every game from 2012. Before that they cover finals only. Scorers and player totals for older seasons depend on what volunteers have written up, so some clubs have far more than others.</li><li>NBA starting fives begin in 1993, NFL line-ups in 2001 and cricket scorecards around 2001. Baseball batting orders go back more than a century, with gaps.</li><li>Rugby tests are complete for New Zealand, Australia and Wales. For the others, tours before 1996 are mostly missing, so older years show the championship record or none.</li><li>Pass it on and Spot the impostor go by who is on file in a season. A squad player from long ago can be missing.</li><li>Tennis, golf, boxing, UFC and cycling have records and lists, not game by game results.</li><li>NFL player totals start in 1999, when the open play records begin. Older greats appear in the sport-wide lists instead.</li><li>Football tables marked "since 2012" cover the competitions in that dataset, so a total can differ a little from the club's own count.</li><li>American team records follow the franchise, so a Minneapolis Lakers season counts for Los Angeles.</li><li>NFL careers that began before 1999 are left out of the career games unless the draft shows where they started.</li><li>Football careers come from volunteers and can miss a loan or a short spell.</li><li>Tables called "Famous players" hold well known names only, so the game never uses them to ask who holds a club record.</li></ul>
    <h3>Found a mistake?</h3><p>Records change and volunteers slip. <a href="https://github.com/farisbadawi/knowball/issues">Report it on GitHub</a> and say which question it was.</p></div></div></section></main>
}
export type { Sport }
