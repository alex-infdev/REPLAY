import { isoDay, ordinal, weekday } from '../data/time'

export interface Point { label: string; value: number }
export interface CalendarCell { date: string; value: number; x: number; y: number }
export function calendarCells(days: Record<string, number>, start: string, end: string) {
  const offset = weekday(start)
  const first = ordinal(start)
  const length = ordinal(end) - first + 1
  const cells: CalendarCell[] = []
  for (let i = 0; i < length; i++) {
    const date = isoDay(first + i)
    cells.push({ date, value: days[date] ?? 0, x: Math.floor((i + offset) / 7), y: (i + offset) % 7 })
  }
  return cells
}
export function activityYears(start: string, end: string) {
  if (!start || !end || start > end) return []
  const first = Number(start.slice(0, 4))
  const last = Number(end.slice(0, 4))
  return Array.from({ length: last - first + 1 }, (_, index) => String(first + index).padStart(4, '0'))
}
export const swatches = ['#dbe6f8', '#a8c1f3', '#648eed', '#345bce', '#19348f']
export function intensity(value: number, max: number) {
  return value ? Math.min(4, Math.ceil(value / max * 4)) : 0
}

export function Heatmap({ days, start, end }: { days: Record<string, number>; start: string; end: string }) {
  const cells = calendarCells(days, start, end)
  const width = Math.max(12, ((cells.at(-1)?.x ?? 0) + 1) * 11)
  const max = Math.max(1, ...cells.map(cell => cell.value))
  const monthMarkers = cells.filter((cell, index) => index === 0 || cell.date.endsWith('-01'))
  return <figure className="heatmap">
    <svg viewBox={`0 0 ${width + 35} 102`} role="img" aria-label="Viewing calendar. Columns are weeks, rows are Monday through Sunday. Darker cells represent more events." shapeRendering="crispEdges">
      {monthMarkers.map(cell => <text key={cell.date} x={cell.x * 11 + 27} y="12">{new Date(cell.date + 'T12:00Z').toLocaleString('en', { month: 'short', timeZone: 'UTC' })}</text>)}
      {['M','W','F','S'].map((day, i) => <text key={i} x="2" y={29 + i * 22}>{day}</text>)}
      {cells.map(cell => <rect key={cell.date} x={cell.x * 11 + 27} y={20 + cell.y * 11} width="9" height="9" fill={swatches[intensity(cell.value, max)]}><title>{cell.date}: {cell.value} events</title></rect>)}
    </svg>
    <figcaption className="legend">0 events {swatches.map(color => <i key={color} style={{ background: color }}/>) } {max.toLocaleString()} events</figcaption>
    <details className="chart-data"><summary>Calendar values</summary><ul>{cells.filter(cell => cell.value).map(cell => <li key={cell.date}>{cell.date} · {cell.value.toLocaleString()}</li>)}</ul></details>
  </figure>
}

export function Plot({ points, mode = 'bars', label }: { points: Point[]; mode?: 'bars' | 'line' | 'radial'; label: string }) {
  if (!points.length) return null
  const peak = points.reduce((top, point) => Math.max(top, point.value), 1)
  if (mode === 'radial') return <figure className="radial-figure">
    <svg viewBox="0 0 300 300" role="img" aria-label={label}>
      {[45, 70, 95, 120].map(r => <circle key={r} cx="150" cy="150" r={r} fill="none" stroke="currentColor" opacity=".22"/>)}
      <path d="M22 150h256M150 22v256" stroke="currentColor" opacity=".22"/>
      {points.map((point, i) => <g key={point.label} transform={`rotate(${i * 360 / points.length} 150 150)`}>
        <rect x="146" y={105 - point.value / peak * 72} width="8" height={point.value / peak * 72} className="data-ink"><title>{point.label}: {point.value.toLocaleString()}</title></rect>
      </g>)}
      {[['00',150,15],['06',287,154],['12',150,293],['18',13,154]].map(([text,x,y]) => <text key={text} x={x} y={y} textAnchor="middle">{text}</text>)}
    </svg><PlotValues points={points}/></figure>

  const step = 560 / points.length
  const at = (point: Point, index: number) => [28 + (index + .5) * step, 153 - point.value / peak * 128]
  return <figure className={'plot ' + mode}>
    <svg viewBox="0 0 620 184" role="img" aria-label={label}>
      {[0, 1, 2, 3, 4].map(tick => <g key={tick}><path d={`M28 ${153 - tick * 32}h560`} stroke="currentColor" opacity=".2"/><text x="24" y={156 - tick * 32} textAnchor="end">{+(peak * tick / 4).toPrecision(3)}</text></g>)}
      {mode === 'line' && <polyline className="plot-trace" pathLength="1" points={points.map((point, i) => at(point, i).join(',')).join(' ')} fill="none" stroke="currentColor" strokeWidth="2.5"/>}
      {points.map((point, i) => {
        const [x, y] = at(point, i)
        return <g key={point.label}>
          {mode === 'bars' ? <rect x={x - step * .34} y={y} width={step * .68} height={153 - y} className="data-ink"><title>{point.label}: {point.value.toLocaleString()}</title></rect> : <circle cx={x} cy={y} r={Math.min(3, step * .25)} className="data-ink"><title>{point.label}: {point.value.toLocaleString()}</title></circle>}
          {i % Math.ceil(points.length / 12) === 0 && <text x={x} y="172" textAnchor="middle">{point.label}</text>}
        </g>
      })}
    </svg>
    <PlotValues points={points}/>
  </figure>
}

function PlotValues({ points }: { points: Point[] }) {
  return <details className="chart-data"><summary>Chart values</summary><ul>{points.map(point => <li key={point.label}>{point.label} · {point.value.toLocaleString()}</li>)}</ul></details>
}

export function monthPoints(counts: Record<string, number>, start: string, end: string): Point[] {
  if (!start || !end || start > end) return []
  const points: Point[] = []
  const cursor = new Date(start.slice(0, 7) + '-01T12:00:00Z')
  const last = end.slice(0, 7)
  const oneYear = start.slice(0, 4) === end.slice(0, 4)
  while (cursor.toISOString().slice(0, 7) <= last) {
    const key = cursor.toISOString().slice(0, 7)
    points.push({ label: oneYear ? cursor.toLocaleString('en', { month: 'short', timeZone: 'UTC' }) : key, value: counts[key] ?? 0 })
    if (key === last) break
    cursor.setUTCMonth(cursor.getUTCMonth() + 1)
  }
  return points
}
