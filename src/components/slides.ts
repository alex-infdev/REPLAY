import type { Snapshot } from '../data/import'
import type { Period } from '../data/model'
import { dateLabel, hourLabel, weekdays } from '../data/time'
import { monthPoints, type Point } from './Charts'

export const number = (value: number) => value.toLocaleString('en')
export const percent = (value: number, total: number) => (total ? 100 * value / total : 0).toFixed(1).replace(/\.0$/, '') + '%'
export const decimal = (value: number) => value.toLocaleString('en', { maximumFractionDigits: 2 })
export const change = (a: number, b: number) => b ? (a >= b ? '+' : '−') + percent(Math.abs(a - b), b) : '—'
export const titleOf = (value?: string) => value || 'Unavailable title'
export const channelOf = (value?: string) => value || 'Unknown channel'

export type Line = { label: string; value: string; extra?: string; amount?: number; privateLabel?: string; privateExtra?: string }
export interface Slide {
  id: string
  title: string
  main?: string
  privateMain?: string
  sub?: string
  rows?: Line[]
  note?: string
  points?: Point[]
  plot?: 'bars' | 'line' | 'radial'
  calendar?: boolean
}

export function makeSlides(s: Snapshot, period: Period): Slide[] {
  const periodName = period.mode === 'all' ? 'All time' : period.mode === 'custom' ? 'Custom period' : period.mode
  const top = s.channelRanks[0]
  const video = s.videoRanks[0]
  const peak = s.peaks[0]
  const months = monthPoints(s.monthly, s.start, s.end)
  const best = Object.entries(s.monthly).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]
  const hour = s.hours.indexOf(Math.max(...s.hours))
  const day = s.week.indexOf(Math.max(...s.week))
  const row = (label: string, value: string | number): Line => ({ label, value: typeof value === 'number' ? number(value) : value })
  const slides: Slide[] = [
    { id: 'year', title: 'Viewing period', main: periodName, sub: dateLabel(s.start) + ' – ' + dateLabel(s.end), note: period.zone },
    { id: 'views', title: 'Total views', main: number(s.total), sub: 'Recorded watch events', rows: [row('Unique identified videos', s.videoCount), row('Without a video ID', s.total - s.identified)] },
  ]
  if (top) slides.push(
    { id: 'channel', title: 'Top channel', main: channelOf(top.name), privateMain: 'Channel hidden', rows: [row('Recorded watch events', top.count), row('Share of all events', percent(top.count, s.total))] },
    { id: 'channels', title: 'Top 5 channels', rows: s.channelRanks.slice(0, 5).map((item, i) => ({ label: channelOf(item.name), privateLabel: 'Channel ' + (i + 1), value: number(item.count), extra: percent(item.count, s.total), amount: item.count / top.count })) },
  )
  if (video) slides.push({ id: 'videos', title: 'Top 5 videos', rows: s.videoRanks.slice(0, 5).map((item, i) => ({ label: titleOf(item.name), privateLabel: 'Video ' + (i + 1), extra: channelOf(item.channel), privateExtra: 'Channel hidden', value: number(item.count) })) })
  if (video && s.repeats) slides.push({
    id: 'repeat', title: 'Repeat views', main: titleOf(video.name), privateMain: 'Video hidden',
    rows: [row('Repeat events for this video', video.count - 1), row('Repeat events across all videos', s.repeats), row('Share of identified video events', percent(s.repeats, s.identified))],
    note: 'Each video’s first recorded event in this period counts as its initial view.',
  })
  if (best) slides.push({ id: 'activity', title: 'Viewing activity', main: new Date(best[0] + '-01T12:00:00Z').toLocaleString('en', { month: 'long', year: 'numeric', timeZone: 'UTC' }), sub: number(best[1]) + ' events in the most active month', points: months, plot: 'line' })
  if (peak) slides.push({
    id: 'peak', title: 'Peak day', main: dateLabel(peak), sub: number(s.days[peak]) + ' recorded watch events',
    rows: [row('Average per active day', decimal(s.activeAverage)), row('Compared with an active day', decimal(s.days[peak] / s.activeAverage) + '×')],
  }, {
    id: 'daily', title: 'Daily rhythm', main: hourLabel(hour), sub: 'Most active local hour',
    points: s.hours.map((value, i) => ({ label: hourLabel(i), value })), plot: 'radial',
    rows: ['Morning · 06–11', 'Afternoon · 12–17', 'Evening · 18–23', 'Night · 00–05'].map((label, i) => {
      const start = [6, 12, 18, 0][i]
      return row(label, percent(s.hours.slice(start, start + 6).reduce((a, b) => a + b, 0), s.total))
    }),
  }, { id: 'weekly', title: 'Weekly rhythm', main: ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'][day], sub: 'Most active weekday', points: weekdays.map((label, i) => ({ label, value: s.week[i] })) },
  { id: 'streak', title: 'Viewing streak', main: number(s.streak), sub: 'Consecutive active days', rows: [row('Active days in this period', s.activeDays)], note: dateLabel(s.streakStart) + ' – ' + dateLabel(s.streakEnd) })
  if (top) slides.push({ id: 'discovery', title: 'Channel discovery', main: number(s.discovered), sub: 'Channels first seen in this period', rows: [row('Unique identifiable channels watched', s.channelCount)], note: 'First seen within the available history.' })
  if (s.first && s.last) slides.push({
    id: 'firstlast', title: 'First and last video',
    rows: [s.first, s.last].map((item, i) => ({ label: titleOf(item.title), privateLabel: 'Video hidden', extra: channelOf(item.channelName), privateExtra: 'Channel hidden', value: (i ? 'Last · ' : 'First · ') + dateLabel(item.date) })),
  })
  if (top) slides.push({
    id: 'loyalty', title: 'Channel loyalty',
    rows: s.concentration.map((count, i) => ({ label: 'Top ' + [1, 5, 10][i] + (i ? ' channels' : ' channel'), value: percent(count, s.total), amount: count / s.total })),
    points: [{ label: 'Multiple events', value: s.frequent }, { label: 'One event', value: s.total - s.unknownChannels - s.frequent }, { label: 'Unidentified', value: s.unknownChannels }],
    note: 'Shares use all recorded watch events.',
  })
  if (s.activeDays) slides.push({ id: 'calendar', title: 'Activity calendar', main: number(s.activeDays), sub: 'Active days', calendar: true })
  if (s.previous) slides.push({
    id: 'comparison', title: 'Year over year', main: s.previousYear + ' → ' + period.mode,
    rows: ([['Watch events', s.total, s.previous.total], ['Active days', s.activeDays, s.previous.activeDays], ['Unique channels', s.channelCount, s.previous.channels]] as const).map(([label, current, previous]) => ({ label, value: change(current, previous), extra: number(previous) + ' → ' + number(current) })),
    note: 'Comparison uses recorded activity in the available history.',
  })
  slides.push({
    id: 'summary', title: 'Summary', main: periodName,
    rows: [row('Watch events', s.total), row('Unique identified videos', s.videoCount), row('Active days', s.activeDays), row('Longest streak', s.streak + ' days'),
      ...(top ? [{ label: 'Top channel', value: channelOf(top.name), privateExtra: 'Channel hidden' }] : [])],
  })
  return slides
}

export function hideNames(slide: Slide): Slide {
  return {
    ...slide, main: slide.privateMain ?? slide.main,
    rows: slide.rows?.map(row => ({
      ...row, label: row.privateLabel ?? row.label,
      extra: row.privateExtra && row.extra ? row.privateExtra : row.extra,
      value: row.privateExtra && !row.extra ? row.privateExtra : row.value,
    })),
  }
}
