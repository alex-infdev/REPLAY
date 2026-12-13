import { useEffect, useRef, useState } from 'react'
import { Home, Tutorial } from './components/Home'
import { Icon } from './components/Art'
import { Period } from './components/Period'
import { Wrapped } from './components/Wrapped'
import { Library } from './components/Library'
import { historyWorker, type Dataset, type Snapshot } from './data/import'
import type { Period as PeriodOptions } from './data/model'
import { browserZone } from './data/time'

const getRoute = () => location.hash.replace(/^#\/?/, '').split('/')[0]
const repository = import.meta.env.VITE_REPOSITORY_URL as string | undefined
const pagesRepository = location.hostname.endsWith('.github.io') && location.pathname.split('/')[1]
  ? 'https://github.com/' + location.hostname.split('.')[0] + '/' + location.pathname.split('/')[1] : undefined

export default function App() {
  const [route, setRoute] = useState(getRoute)
  const [dataset, setDataset] = useState<Dataset>()
  const [stats, setStats] = useState<Snapshot>()
  const [period, setPeriod] = useState<PeriodOptions>()
  const [demo, setDemo] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const worker = useRef<ReturnType<typeof historyWorker> | null>(null)
  const effective = route === 'import' ? 'import' : dataset && period
    ? (route === 'wrapped' || route === 'stats') && stats ? route : route === 'period' || route === 'wrapped' || route === 'stats' ? 'period' : ''
    : ''
  useEffect(() => {
    const changed = () => { setRoute(getRoute()); window.scrollTo(0, 0) }
    window.addEventListener('hashchange', changed)
    return () => window.removeEventListener('hashchange', changed)
  }, [])
  useEffect(() => {
    worker.current = historyWorker()
    return () => worker.current?.dispose()
  }, [])
  async function load(file?: File) {
    if (busy) return
    const client = worker.current ?? historyWorker()
    worker.current = client
    setBusy(true)
    setError('')
    setDataset(undefined)
    setStats(undefined)
    const zone = browserZone()
    try {
      const data = await client.load(zone, file)
      if (worker.current !== client) return
      setDemo(!file)
      setDataset(data)
      setPeriod({ mode: data.years[0], start: data.min, end: data.max, zone, includeMusic: true })
      location.hash = '/period'
    } catch (problem) {
      if (worker.current === client) setError(problem instanceof Error ? problem.message : 'Unable to open the file.')
    } finally { if (worker.current === client) setBusy(false) }
  }
  async function configure(options: PeriodOptions, destination: string) {
    const client = worker.current
    if (!client || busy) return
    setBusy(true)
    setError('')
    try {
      const result = await client.configure(options)
      if (worker.current !== client) return
      if (!result.stats.total) { setError('No watch events in this period. Choose another range.'); return }
      setStats(result.stats)
      setPeriod(options)
      location.hash = '/' + destination
    } catch (problem) {
      if (worker.current === client) setError(problem instanceof Error ? problem.message : 'Unable to prepare statistics.')
    } finally { if (worker.current === client) setBusy(false) }
  }
  function clear() {
    worker.current?.dispose()
    worker.current = historyWorker()
    setDataset(undefined)
    setStats(undefined)
    setPeriod(undefined)
    setDemo(false)
    setBusy(false)
    setError('')
    location.hash = '/'
  }
  if (effective === 'wrapped' && stats && period) return <Wrapped stats={stats} period={period} demo={demo}/>
  return <div className="site">
    <header className="masthead"><div className="site-width mast-inner">
      <a href="#/" className="brand" aria-label="REPLAY home"><span><Icon name="play"/></span> REPLAY</a>
      <nav aria-label="Main"><a className={effective === 'import' ? 'active' : ''} href="#/import">Import guide</a>{dataset && <button className="text-button" onClick={clear}>Clear data</button>}<a href={repository || pagesRepository || 'https://github.com/topics/youtube-wrapped'} target="_blank" rel="noreferrer"><Icon name="github"/> GitHub <Icon name="external"/></a></nav>
    </div></header>
    <div className="site-width workspace">
      {!effective && <Home load={load} busy={busy} error={error}/>}
      {effective === 'import' && <Tutorial/>}
      {effective === 'period' && dataset && period && worker.current && <Period dataset={dataset} initial={period} worker={worker.current} demo={demo} busy={busy} error={error} clear={clear} configure={configure}/>}
      {effective === 'stats' && stats && period && worker.current && <Library stats={stats} period={period} worker={worker.current} demo={demo} hasMusic={!!dataset?.hasMusic}/>}
      <footer className="site-footer"><span><Icon name="disc"/> REPLAY <b> / </b> v1.0</span><span>YOUTUBE WATCH HISTORY <b>·</b> LOCAL SESSION</span></footer>
    </div>
  </div>
}
