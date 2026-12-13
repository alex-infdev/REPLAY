import { useEffect, useMemo, useState } from 'react'
import type { Dataset, historyWorker } from '../data/import'
import type { Period as PeriodOptions } from '../data/model'
import { dateLabel, timezones } from '../data/time'
import { Icon, TinySignal } from './Art'
import { number } from './slides'

export function Period({ dataset, initial, worker, demo, busy, error, configure, clear }: {
  dataset: Dataset; initial: PeriodOptions; worker: ReturnType<typeof historyWorker>; demo: boolean; busy: boolean; error: string
  configure: (period: PeriodOptions, destination: string) => void; clear: () => void
}) {
  const [period, setPeriod] = useState(initial)
  const [limits, setLimits] = useState<Pick<Dataset, 'years' | 'min' | 'max'>>(dataset)
  const [checking, setChecking] = useState(true)
  const [limitsError, setLimitsError] = useState('')
  const zones = useMemo(timezones, [])
  useEffect(() => {
    let current = true
    setChecking(true)
    setLimitsError('')
    worker.limits(period.zone, period.includeMusic).then(result => {
      if (!current) return
      setLimits(result)
      setPeriod(value => !['all', 'custom', ...result.years].includes(value.mode)
        ? { ...value, mode: result.years[0] ?? 'all' } : value)
    }).catch(error => { if (current) setLimitsError(error.message) })
      .finally(() => { if (current) setChecking(false) })
    return () => { current = false }
  }, [period.zone, period.includeMusic, worker])
  const valid = limits.years.length > 0 && (period.mode !== 'custom' || (!!period.start && !!period.end && period.start <= period.end))
  return <main className="frame inner-page period-page">
    <div className="module-strip"><span><i/> VIEWING PERIOD</span><button className="text-button" onClick={clear}><Icon name="close"/> Clear data</button></div>
    <div className="page-heading"><h1>Select a period</h1><Icon name="disc"/></div>
    <div className="period-layout">
      <form className="window period-window" onSubmit={event => { event.preventDefault(); if (valid && !checking) configure(period, 'wrapped') }}>
        <div className="titlebar"><span><Icon name="disc"/> Playback settings</span></div>
        <div className="period-fields">
          <fieldset><legend>Period</legend>
            <div className="period-options">{[...limits.years, 'all', 'custom'].map(mode => <label key={mode} className={mode === period.mode ? 'selected' : ''}>
              <input type="radio" name="period" checked={mode === period.mode} onChange={() => setPeriod({ ...period, mode })}/>{mode === 'all' ? 'All time' : mode === 'custom' ? 'Custom range' : mode}
            </label>)}</div>
            {period.mode === 'custom' && <div className="date-inputs">
              <label>From <input type="date" value={period.start} min="0001-01-01" max="9999-12-31" required onChange={event => setPeriod({ ...period, start: event.target.value })}/></label>
              <label>Through <input type="date" value={period.end} min={period.start || '0001-01-01'} max="9999-12-31" required onChange={event => setPeriod({ ...period, end: event.target.value })}/></label>
            </div>}
          </fieldset>
          <label className="zone-label">Time zone <select value={period.zone} onChange={event => setPeriod({ ...period, zone: event.target.value })}>{zones.map(zone => <option key={zone}>{zone}</option>)}</select></label>
          {dataset.hasMusic && <label className="check"><input type="checkbox" checked={period.includeMusic} onChange={event => setPeriod({ ...period, includeMusic: event.target.checked })}/> Include identified YouTube Music events</label>}
          {(error || limitsError || (!checking && !limits.years.length)) && <p className="error" role="alert">{error || limitsError || 'No events match these sources.'}</p>}
          <div className="period-actions"><button className="button primary" disabled={!valid || busy || checking}><Icon name="play"/> {busy ? 'Preparing…' : 'Play retrospective'}</button>
            <button type="button" className="button" disabled={!valid || busy || checking} onClick={() => configure(period, 'stats')}>Detailed statistics</button>
          </div>
        </div>
      </form>
      <aside className="window dataset"><div className="titlebar"><span><Icon name="file"/> {demo ? 'Demo data' : 'Imported history'}</span><TinySignal/></div>
        <dl><div><dt>Recorded watch events</dt><dd>{number(dataset.total)}</dd></div><div><dt>Available history</dt><dd>{dateLabel(limits.min)} – {dateLabel(limits.max)}</dd></div>
          <div><dt>Skipped entries</dt><dd>{number(dataset.skipped)}</dd></div><div><dt>Ambiguous skipped entries</dt><dd>{number(dataset.ambiguous)}</dd></div>
          <div><dt>Without a video ID</dt><dd>{number(dataset.unidentified)}</dd></div><div><dt>Without a channel ID or name</dt><dd>{number(dataset.unknownChannels)}</dd></div></dl>
        <div className="window-status"><Icon name="lock"/> In memory for this session.</div>
      </aside>
    </div>
  </main>
}
