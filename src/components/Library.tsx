import { useEffect, useMemo, useState } from 'react'
import type { QueryResult, Snapshot, historyWorker } from '../data/import'
import type { Period } from '../data/model'
import type { Query } from '../data/worker'
import { dateLabel, hourLabel, weekdays } from '../data/time'
import { Icon, TinySignal } from './Art'
import { activityYears, Heatmap, monthPoints, Plot } from './Charts'
import { download } from './export'
import { change, channelOf, decimal, number, percent, titleOf } from './slides'

const tabs = ['Overview', 'Activity', 'Channels', 'Videos', 'Watch history'] as const
type Tab = typeof tabs[number]
const groups = (values: Record<string, number>) => Object.entries(values).map(([label, value]) => ({ label, value }))
function Links({ url, children }: { url?: string; children: React.ReactNode }) {
  return url ? <a href={url} target="_blank" rel="noreferrer">{children}<Icon name="external"/></a> : <>{children}</>
}
function DataList({ rows }: { rows: [string, string | number][] }) {
  return <dl className="data-list">{rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{typeof value === 'number' ? number(value) : value}</dd></div>)}</dl>
}
function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="library-panel"><h2>{title}</h2><div>{children}</div></section>
}
export function Library({ stats: s, worker, period, demo, hasMusic }: {
  stats: Snapshot; worker: ReturnType<typeof historyWorker>; period: Period; demo: boolean; hasMusic: boolean
}) {
  const [tab, setTab] = useState<Tab>('Overview')
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState<Query['sort']>('count')
  const [product, setProduct] = useState<Query['product']>('all')
  const [channel, setChannel] = useState<{ key: string; name: string }>()
  const [page, setPage] = useState(0)
  const [result, setResult] = useState<QueryResult>()
  const [error, setError] = useState('')
  const years = useMemo(() => activityYears(s.start, s.end), [s.start, s.end])
  const [calendarYear, setCalendarYear] = useState(years.at(-1) ?? '')
  const [exporting, setExporting] = useState(false)
  const kind = tab === 'Channels' ? 'channels' : tab === 'Videos' ? 'videos' : tab === 'Watch history' ? 'history' : undefined
  const timestamps = useMemo(() => new Intl.DateTimeFormat('en', { timeZone: period.zone, dateStyle: 'medium', timeStyle: 'short' }), [period.zone])
  useEffect(() => {
    if (!kind) return
    let current = true
    setResult(undefined)
    setError('')
    const debounce = setTimeout(() => {
      worker.query({ kind, search, product, sort, channel: channel?.key, page })
        .then(data => { if (current) setResult(data) })
        .catch(error => { if (current) setError(error.message) })
    }, search ? 150 : 0)
    return () => { current = false; clearTimeout(debounce) }
  }, [worker, kind, search, product, sort, channel, page])
  function choose(next: Tab, selected?: typeof channel) {
    setTab(next); setChannel(selected); setSearch(''); setPage(0); setResult(undefined); setError('')
    setSort(next === 'Watch history' ? 'recent' : 'count'); setProduct('all')
  }
  async function save(format: 'csv' | 'json') {
    setExporting(true)
    setError('')
    try {
      const content = await worker.export(format)
      download(new Blob([content], { type: format === 'csv' ? 'text/csv;charset=utf-8' : 'application/json' }), 'replay-statistics.' + format)
    } catch (error) { setError(error instanceof Error ? error.message : 'Export failed.') }
    finally { setExporting(false) }
  }
  const dated = (time: number) => timestamps.format(time)
  const lastPage = result ? Math.max(0, Math.ceil(result.total / result.size) - 1) : 0
  const timeline = result?.timeline && Object.keys(result.timeline)
  return <main className="frame inner-page library">
    <div className="module-strip"><span><i/> MEDIA LIBRARY {demo && ' / DEMO DATA'}</span><a href="#/period"><Icon name="back"/> Change period</a></div>
    <div className="page-heading library-heading"><div><h1>Detailed statistics</h1><p>{dateLabel(s.start)} – {dateLabel(s.end)} <span> / {period.zone}</span></p></div><a className="button primary" href="#/wrapped"><Icon name="play"/> Retrospective</a></div>
    <div className="library-window window">
      <div className="titlebar"><span><Icon name="disc"/> Replay Media Library</span><TinySignal/></div>
      <nav className="library-tabs" aria-label="Statistics sections">{tabs.map(item => <button key={item} onClick={() => choose(item)} aria-pressed={tab === item}>{item}</button>)}</nav>
      <div className="library-body">
        {tab === 'Overview' && <div className="library-columns">
          <Panel title="Recording summary"><DataList rows={[
            ['Recorded watch events', s.total], ['Unique identified videos', s.videoCount], ['Unique identifiable channels', s.channelCount],
            ['Daily average', decimal(s.average)], ['Daily median', decimal(s.median)], ['Active days', s.activeDays],
            ['Longest viewing streak', s.streak + ' days'], ['Channels first seen in available history during period', s.discovered],
          ]}/><p className="annotation">Daily figures include inactive days in the selected period.</p></Panel>
          <Panel title="Repeat-view distribution"><Plot points={groups(s.repeatDistribution)} label="Identified videos by recorded watch event count"/><DataList rows={[
            ['Repeat events', s.repeats], ['Share of identified video events', percent(s.repeats, s.identified)], ['Events without a video ID', s.total - s.identified],
          ]}/></Panel>
          <Panel title="Channel concentration"><DataList rows={[
            ...s.concentration.map((value, i): [string, string] => ['Top ' + [1,5,10][i] + (i ? ' channels' : ' channel'), percent(value, s.total)]),
            ['Events for channels watched multiple times', s.frequent], ['Events for channels watched once', s.total - s.unknownChannels - s.frequent], ['Events without a channel identity', s.unknownChannels],
          ]}/></Panel>
          {hasMusic && <Panel title="YouTube Music breakdown"><DataList rows={[
            ['YouTube Music', s.products.music], ['YouTube', s.products.youtube], ['Unspecified product', s.products.unknown],
          ]}/></Panel>}
          {s.previous && <Panel title={'Year over year · ' + s.previousYear + ' → ' + period.mode}><DataList rows={[
            ['Events', number(s.previous.total) + ' → ' + number(s.total) + ' (' + change(s.total, s.previous.total) + ')'],
            ['Active days', number(s.previous.activeDays) + ' → ' + number(s.activeDays) + ' (' + change(s.activeDays, s.previous.activeDays) + ')'],
            ['Unique channels', number(s.previous.channels) + ' → ' + number(s.channelCount) + ' (' + change(s.channelCount, s.previous.channels) + ')'],
          ]}/></Panel>}
        </div>}
        {tab === 'Activity' && <div className="library-columns activity-library">
          <Panel title="Monthly activity"><Plot points={monthPoints(s.monthly, s.start, s.end)} mode="line" label="Monthly watch activity"/></Panel>
          <Panel title="Yearly activity · available history"><Plot points={groups(s.yearly)} label="Yearly watch activity"/></Panel>
          <Panel title="Hourly activity"><Plot points={s.hours.map((value, index) => ({ label: hourLabel(index), value }))} label="Watch activity by local hour"/></Panel>
          <Panel title="Weekday activity"><Plot points={weekdays.map((label, index) => ({ label, value: s.week[index] }))} label="Watch activity by local weekday"/></Panel>
          <Panel title="Viewing calendar">{years.length > 1 && <label>Calendar year <select value={calendarYear} onChange={event => setCalendarYear(event.target.value)}>{years.slice().reverse().map(year => <option key={year}>{year}</option>)}</select></label>}<Heatmap days={s.days} start={calendarYear + '-01-01'} end={calendarYear + '-12-31'}/></Panel>
          {s.annual.length > 1 && <Panel title="Annual comparison · available history"><div className="table-box"><table>
            <thead><tr><th>Year</th><th>Events</th><th>Active days</th><th>Channels</th></tr></thead>
            <tbody>{s.annual.map((year, index) => {
              const previous = s.annual[index - 1]
              const comparable = previous && Number(year.year) - Number(previous.year) === 1
              return <tr key={year.year}><td>{year.year}</td>{(['total','days','channels'] as const).map(metric => <td key={metric}>{number(year[metric])}{comparable && <small>{change(year[metric], previous[metric])}</small>}</td>)}</tr>
            })}</tbody>
          </table></div></Panel>}
          <Panel title="Most active dates"><DataList rows={s.peaks.slice(0, 15).map(date => [dateLabel(date), s.days[date]])}/></Panel>
        </div>}
        {kind && <>
          {channel && <Panel title={channel.name}><button className="button small" onClick={() => choose('Channels')}><Icon name="back"/> Channel rankings</button>
            {timeline && timeline.length > 0 && <Plot points={monthPoints(result.timeline!, timeline.slice().sort()[0] + '-01', timeline.slice().sort().at(-1)! + '-01')} mode="line" label="Channel activity by month"/>}
            {result?.first && result.last && <DataList rows={ [['First recorded in available history', dated(result.first.timestamp)], ['Last recorded in available history', dated(result.last.timestamp)]] }/>}
          </Panel>}
          <div className="library-filters">
            <label>Search <input type="search" value={search} onChange={event => { setSearch(event.target.value); setPage(0) }} placeholder={kind === 'history' ? 'Video, channel or date' : 'Title or identifier'}/></label>
            <label>Sort <select value={sort} onChange={event => { setSort(event.target.value as Query['sort']); setPage(0) }}>
              {kind !== 'history' && <option value="count">Most views</option>}<option value="name">Name</option><option value="recent">Newest first</option><option value="oldest">Oldest first</option>
            </select></label>
            {kind === 'history' && <label>Source <select value={product} onChange={event => { setProduct(event.target.value as Query['product']); setPage(0) }}><option value="all">All products</option><option value="youtube">YouTube</option>{hasMusic && <option value="music">YouTube Music</option>}<option value="unknown">Unspecified</option></select></label>}
          </div>
          {!result && !error && <p role="status">Reading index…</p>}
          {result && <><div className="table-box"><table>
            <thead>{kind === 'history' ? <tr><th>Video</th><th>Channel</th><th>Recorded</th><th>Source</th></tr>
              : <tr><th>{kind === 'channels' ? 'Channel' : 'Video'}</th><th>Events</th><th>First in period</th><th>Last in period</th></tr>}</thead>
            <tbody>{result.ranks?.map(row => <tr key={row.key}><td><Links url={row.url}>{kind === 'channels' ? channelOf(row.name) : titleOf(row.name)}</Links>
              {kind === 'channels' ? <button className="text-button timeline-link" onClick={() => choose('Watch history', { key: row.key, name: channelOf(row.name) })}>Activity timeline ›</button> : <small>{channelOf(row.channel)}</small>}</td><td>{number(row.count)}</td><td>{dated(row.first)}</td><td>{dated(row.last)}</td></tr>)}
              {result.events?.map((row, i) => <tr key={i}><td><Links url={row.url}>{titleOf(row.title)}</Links></td><td><Links url={row.channelUrl}>{channelOf(row.channelName)}</Links></td><td>{dated(row.timestamp)}</td><td>{row.product === 'music' ? 'YouTube Music' : row.product === 'youtube' ? 'YouTube' : 'Unspecified'}</td></tr>)}
            </tbody>
          </table></div>
          <div className="pager"><button className="button small" disabled={!page} onClick={() => setPage(page - 1)}><Icon name="prev"/> Previous page</button><span aria-live="polite">{result.total ? number(page * result.size + 1) + '–' + number(Math.min(result.total, (page + 1) * result.size)) + ' of ' + number(result.total) : 'No matches'}</span><button className="button small" disabled={page >= lastPage} onClick={() => setPage(page + 1)}>Next page <Icon name="next"/></button></div></>}
        </>}
        {error && <p className="error" role="alert">{error}</p>}
      </div>
      <div className="library-footer"><span>{number(s.total)} watch events</span><div><button className="button small" disabled={exporting} onClick={() => save('csv')}><Icon name="download"/> CSV</button><button className="button small" disabled={exporting} onClick={() => save('json')}><Icon name="download"/> JSON</button></div></div>
    </div>
  </main>
}
