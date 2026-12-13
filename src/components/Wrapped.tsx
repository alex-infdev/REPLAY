import { useEffect, useMemo, useRef, useState } from 'react'
import type { Snapshot } from '../data/import'
import type { Period } from '../data/model'
import { Icon, DiscArt, TinySignal } from './Art'
import { activityYears, Heatmap, Plot } from './Charts'
import { exportSlide } from './export'
import { hideNames, makeSlides, number } from './slides'

function Counter({ value }: { value: number }) {
  const [shown, setShown] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches ? value : 0)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let frame = 0
    const start = performance.now()
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / 650)
      setShown(Math.round(value * (1 - (1 - progress) ** 3)))
      if (progress < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [value])
  return <><span className="sr-only">{number(value)}</span><span aria-hidden="true">{number(shown)}</span></>
}

export function Wrapped({ stats, period, demo }: { stats: Snapshot; period: Period; demo: boolean }) {
  const slides = useMemo(() => makeSlides(stats, period), [stats, period])
  const [active, setActive] = useState(0)
  const [auto, setAuto] = useState(false)
  const [hide, setHide] = useState(false)
  const [share, setShare] = useState(false)
  const [format, setFormat] = useState<'portrait' | 'square'>('portrait')
  const [exporting, setExporting] = useState(false)
  const [status, setStatus] = useState('')
  const years = useMemo(() => activityYears(stats.start, stats.end), [stats.start, stats.end])
  const [year, setYear] = useState(years.at(-1) ?? '')
  const touch = useRef<{ x: number; y: number } | null>(null)
  const slide = hide ? hideNames(slides[active]) : slides[active]
  const calendar = { days: stats.days, start: year + '-01-01', end: year + '-12-31' }
  const move = (offset: number) => setActive(index => Math.max(0, Math.min(slides.length - 1, index + offset)))
  useEffect(() => {
    function keyboard(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        if (share) setShare(false)
        else location.hash = '/period'
      }
      if ((event.target as HTMLElement)?.closest('input, select, textarea') || share) return
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault()
        setActive(index => Math.max(0, Math.min(slides.length - 1, index + (event.key === 'ArrowLeft' ? -1 : 1))))
      }
    }
    window.addEventListener('keydown', keyboard)
    return () => window.removeEventListener('keydown', keyboard)
  }, [slides.length, share])
  useEffect(() => {
    if (!auto || share || active === slides.length - 1) return
    const timer = setTimeout(() => setActive(active + 1), 8500)
    return () => clearTimeout(timer)
  }, [auto, active, share, slides.length])
  async function save() {
    setExporting(true)
    setStatus('')
    try {
      await exportSlide(slide, format, demo, slide.calendar ? calendar : undefined)
      setStatus('Image downloaded.')
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Image export failed.')
    } finally { setExporting(false) }
  }
  return <main className="player" aria-label="Retrospective">
    <div className="player-top">
      <a href="#/period" className="button small"><Icon name="close"/> Exit</a>
      <span className="player-counter"><Icon name="disc"/> {String(active + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}{demo && ' · Demo data'}</span>
      <button className="button small" onClick={() => { setShare(!share); setStatus('') }} aria-expanded={share}><Icon name="download"/> Share</button>
    </div>
    <div className="progress" aria-label="Slide progress">{slides.map((item, index) => <button key={item.id} className={index <= active ? 'filled' : ''} aria-current={index === active ? 'step' : undefined} aria-label={item.title} onClick={() => setActive(index)}/>)}</div>
    {share && <div className="share-panel window"><div className="titlebar"><span><Icon name="download"/> Export slide</span><button aria-label="Close export panel" className="square-button" onClick={() => setShare(false)}>×</button></div><div className="share-body">
      <label>Image size <select value={format} onChange={event => setFormat(event.target.value as typeof format)}><option value="portrait">Portrait · 1080 × 1920</option><option value="square">Square · 1080 × 1080</option></select></label>
      <label className="check"><input type="checkbox" checked={hide} onChange={event => setHide(event.target.checked)}/> Hide video and channel names</label>
      <button className="button primary" disabled={exporting} onClick={save}><Icon name="download"/> Download PNG</button>
      {status && <span role="status">{status}</span>}
    </div></div>}
    <section key={slide.id} className={'screen slide-' + slide.id} onTouchStart={event => {
      touch.current = { x: event.touches[0].clientX, y: event.touches[0].clientY }
    }} onTouchEnd={event => {
      if (!touch.current) return
      const dx = event.changedTouches[0].clientX - touch.current.x
      const dy = event.changedTouches[0].clientY - touch.current.y
      touch.current = null
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) move(dx < 0 ? 1 : -1)
    }}>
      {slide.id === 'year' && <DiscArt playback/>}
      <div className="slide-content">
        <h1>{slide.title}</h1>
        {slide.main && <div className="slide-main">{slide.id === 'views' ? <Counter value={stats.total}/> : slide.main}</div>}
        {slide.sub && <div className="slide-sub">{slide.sub}</div>}
        {slide.rows && <div className="slide-rows">{slide.rows.map((row, i) => <div key={i} className="slide-line">
          <div className="slide-label">{['channels','videos'].includes(slide.id) && <span className="rank-n">{String(i + 1).padStart(2, '0')}</span>}<div><span className="rank-label" title={row.privateLabel ? row.label : undefined}>{row.label}</span>{row.extra && <small>{row.extra}</small>}</div></div>
          <strong>{row.value}</strong>{row.amount !== undefined && <div className="meter"><i style={{ width: row.amount * 100 + '%' }}/></div>}
        </div>)}</div>}
        {slide.points && <Plot points={slide.points} mode={slide.plot} label={slide.title + ' chart'}/>}
        {slide.calendar && <div className="slide-calendar">{years.length > 1 && <label>Calendar year <select value={year} onChange={event => setYear(event.target.value)}>{years.slice().reverse().map(value => <option key={value}>{value}</option>)}</select></label>}<Heatmap {...calendar}/></div>}
        {slide.note && <p className="slide-note">{slide.note}</p>}
        {slide.id === 'summary' && <div className="summary-actions"><button className="button primary" onClick={() => setShare(true)}><Icon name="download"/> Download PNG</button><a className="button" href="#/stats">Detailed statistics</a><button className="button" onClick={() => { setActive(0); setAuto(false) }}><Icon name="replay"/> Replay</button></div>}
      </div>
    </section>
    <div className="player-deck">
      <div><button className="button" onClick={() => move(-1)} disabled={!active}><Icon name="prev"/> Previous</button><button className="button primary" onClick={() => move(1)} disabled={active === slides.length - 1}>Next <Icon name="next"/></button></div>
      <TinySignal/>
      <button className="button small" aria-pressed={auto && active < slides.length - 1} disabled={active === slides.length - 1} onClick={() => setAuto(!auto)}><Icon name={auto && active < slides.length - 1 ? 'pause' : 'play'}/>{auto && active < slides.length - 1 ? 'Pause' : 'Autoplay'}</button>
    </div>
  </main>
}
