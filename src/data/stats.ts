import type { Period, Ranked, WatchEvent } from './model'
import { isoDay, localizer, ordinal, weekday } from './time'

export function indexEvents(events: WatchEvent[], zone: string, includeMusic: boolean) {
  const local = localizer(zone)
  return events.filter(event => includeMusic || event.product !== 'music')
    .map(event => ({ ...event, ...local(event.timestamp) }))
    .sort((a, b) => a.timestamp - b.timestamp)
}
export type LocalEvent = ReturnType<typeof indexEvents>[number]
export function available(events: LocalEvent[]) {
  const years = new Set<string>()
  let min = '', max = ''
  for (const { date } of events) {
    years.add(date.slice(0, 4))
    if (!min || date < min) min = date
    if (date > max) max = date
  }
  return { years: [...years].sort().reverse(), min, max }
}

export function bounds(events: LocalEvent[], period: Period, limits = available(events)) {
  return period.mode === 'all' ? [limits.min, limits.max]
    : period.mode === 'custom' ? [period.start, period.end]
    : [period.mode + '-01-01', period.mode + '-12-31']
}

function add(map: Map<string, Ranked>, key: string, name: string | undefined, event: LocalEvent, url?: string, channel?: string) {
  const existing = map.get(key)
  if (existing) {
    existing.count++
    existing.last = event.timestamp
    if (name) existing.name = name
    if (url) existing.url = url
    if (channel) existing.channel = channel
  } else {
    map.set(key, { key, name: name ?? '', count: 1, url, channel, first: event.timestamp, last: event.timestamp })
  }
}
function ranks(map: Map<string, Ranked>) {
  return [...map.values()].sort((a, b) => b.count - a.count || a.first - b.first || a.key.localeCompare(b.key))
}
function increment(map: Record<string, number>, key: string) { map[key] = (map[key] ?? 0) + 1 }

export function aggregate(events: LocalEvent[], period: Period) {
  const limits = available(events)
  const [start, end] = bounds(events, period, limits)
  const selected = events.filter(event => event.date >= start && event.date <= end)
  const channels = new Map<string, Ranked>()
  const videos = new Map<string, Ranked>()
  const days: Record<string, number> = {}
  const monthly: Record<string, number> = {}
  const yearly: Record<string, number> = {}
  const annualCoverage = new Map<string, { days: Set<string>; channels: Set<string> }>()
  const hours = Array<number>(24).fill(0)
  const week = Array<number>(7).fill(0)
  const products = { youtube: 0, music: 0, unknown: 0 }
  const firstSeen = new Map<string, string>()
  const calendarYear = /^\d{4}$/.test(period.mode) ? Number(period.mode) : undefined
  const previousYear = calendarYear ? String(calendarYear - 1) : ''
  let unknownChannels = 0
  for (const event of events) {
    if (event.channelKey && !firstSeen.has(event.channelKey)) firstSeen.set(event.channelKey, event.date)
    const year = event.date.slice(0, 4)
    increment(yearly, year)
    let coverage = annualCoverage.get(year)
    if (!coverage) {
      coverage = { days: new Set(), channels: new Set() }
      annualCoverage.set(year, coverage)
    }
    coverage.days.add(event.date)
    if (event.channelKey) coverage.channels.add(event.channelKey)
  }
  const prior = annualCoverage.get(previousYear)
  const previous = prior ? { total: yearly[previousYear], activeDays: prior.days.size, channels: prior.channels.size } : undefined
  for (const event of selected) {
    increment(days, event.date)
    increment(monthly, event.date.slice(0, 7))
    hours[event.hour]++
    week[weekday(event.date)]++
    products[event.product]++
    if (event.channelKey) add(channels, event.channelKey, event.channelName, event, event.channelUrl)
    else unknownChannels++
    if (event.videoId) add(videos, event.videoId, event.title, event, event.url, event.channelName)
  }
  const channelRanks = ranks(channels)
  const videoRanks = ranks(videos)
  const active = Object.keys(days).sort()
  let streak = 0, running = 0, last = -Infinity, streakStart = '', streakEnd = ''
  for (const date of active) {
    const current = ordinal(date)
    running = current === last + 1 ? running + 1 : 1
    if (running > streak) {
      streak = running
      streakStart = isoDay(current - running + 1)
      streakEnd = date
    }
    last = current
  }
  const total = selected.length
  const span = start && end ? Math.max(0, ordinal(end) - ordinal(start) + 1) : 0
  const dailyCounts = Object.values(days).sort((a, b) => a - b)
  const zeros = span - active.length
  const dailyAt = (i: number) => i < zeros ? 0 : (dailyCounts[i - zeros] ?? 0)
  const median = span ? (dailyAt(Math.floor((span - 1) / 2)) + dailyAt(Math.floor(span / 2))) / 2 : 0
  const identified = videoRanks.reduce((sum, item) => sum + item.count, 0)
  const repeats = identified - videoRanks.length
  const repeatDistribution = { '1 event': 0, '2 events': 0, '3–5 events': 0, '6–10 events': 0, '11+ events': 0 }
  for (const video of videoRanks) {
    const key = video.count === 1 ? '1 event' : video.count === 2 ? '2 events'
      : video.count <= 5 ? '3–5 events' : video.count <= 10 ? '6–10 events' : '11+ events'
    repeatDistribution[key]++
  }
  const concentration = [1, 5, 10].map(limit => channelRanks.slice(0, limit).reduce((sum, item) => sum + item.count, 0))
  const frequent = channelRanks.reduce((sum, item) => sum + (item.count > 1 ? item.count : 0), 0)
  return {
    start, end, total, identified, repeats, unknownChannels, span,
    activeDays: active.length, average: span ? total / span : 0, median,
    activeAverage: active.length ? total / active.length : 0,
    annual: [...annualCoverage.entries()].sort(([a],[b]) => a.localeCompare(b))
      .map(([year, coverage]) => ({ year, total: yearly[year], days: coverage.days.size, channels: coverage.channels.size })),
    days, monthly, yearly, hours, week, products, repeatDistribution, streak, streakStart, streakEnd,
    channelRanks, videoRanks, concentration, frequent,
    discovered: channelRanks.filter(channel => (firstSeen.get(channel.key) ?? '') >= start).length,
    peaks: active.sort((a, b) => days[b] - days[a] || a.localeCompare(b)).slice(0, 25),
    first: selected[0], last: selected.at(-1), previous,
    previousYear,
  }
}
export type Statistics = ReturnType<typeof aggregate>
