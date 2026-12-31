import '@fontsource-variable/anybody/standard.css'
import '@fontsource-variable/hanken-grotesk/index.css'
import './styles.css'
import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { SPORTS } from './data'
import { Daily, MODES, Play, Review, type ModeId } from './games'
import { About, Games, Home, PlayerPage, SportPage, TeamPage, You } from './pages'
import { SeasonPage } from './season'
import { Dock, Top } from './nav'
import { go, Link, Search, useHash } from './ui'

function App() {
  const full = useHash(), path = full.split('?')[0], [find, setFind] = useState<false | 'type' | 'browse'>(false), [, a, b, c, d] = path.split('/')
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === '/' && !(e.target instanceof HTMLInputElement) || e.key === 'k' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); setFind('type') } }; addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [])
  const page = a === 't' && b && c ? <SeasonPage key={b + c} id={b} yr={+c} /> : a === 't' && b ? <TeamPage key={b} id={b} /> : a === 's' && SPORTS.some(s => s.id === b) ? <SportPage key={b} id={b} /> : a === 'p' && b ? <PlayerPage key={b} name={decodeURIComponent(b)} /> : a === 'play' && b in MODES && (c === 't' || c === 's') && d ? <Play key={b === 'learn' ? full : path} mode={b as ModeId} scope={c} id={d} /> : a === 'daily' ? <Daily /> : a === 'review' ? <Review /> : a === 'games' ? <Games key={path} mode={b in MODES ? b as ModeId : undefined} browse={() => setFind('browse')} /> : a === 'you' ? <You /> : a === 'about' ? <About /> : !a ? <Home search={() => setFind('type')} browse={() => setFind('browse')} /> : <main className="wide"><h1 className="q">Nothing hangs here.</h1><button className="go" onClick={() => go('/')}>Back to the rail</button></main>
  return <><a className="skip" href="#main" onClick={e => { e.preventDefault(); document.querySelector('main')?.querySelector<HTMLElement>('a,button,input')?.focus() }}>Skip to content</a><Top key={'top' + path} at={a} onTeams={() => setFind('browse')} onSearch={() => setFind('type')} />{page}{a !== 'play' && a !== 'daily' && a !== 'review' && <footer><Link to="/">Home</Link>{SPORTS.slice(0, 9).map(s => <Link key={s.id} to={`/s/${s.id}`}>{s.n}</Link>)}<Link to="/about">About the data</Link></footer>}{a !== 'play' && a !== 'daily' && a !== 'review' && <Dock at={a} onTeams={() => setFind('browse')} />}{find && <Search browse={find === 'browse'} close={() => setFind(false)} />}</>
}
createRoot(document.getElementById('root')!).render(<App />)
