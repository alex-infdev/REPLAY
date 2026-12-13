import { demoHistory } from './demo'
import type { ImportReport, Period } from './model'
import { normalize } from './normalize'
import { parseHistory } from './schema'
import { aggregate, available, bounds, indexEvents } from './stats'

export type Query = {
  kind: 'channels' | 'videos' | 'history'
  search: string
  page: number
  sort: 'count' | 'name' | 'recent' | 'oldest'
  product: 'all' | 'youtube' | 'music' | 'unknown'
  channel?: string
}
export type Task =
  | { type: 'load'; file?: File; zone: string }
  | { type: 'configure'; period: Period }
  | { type: 'limits'; zone: string; includeMusic: boolean }
  | { type: 'query'; query: Query }
  | { type: 'export'; format: 'json' | 'csv' }
let report: ImportReport | undefined
let index: ReturnType<typeof indexEvents> = []
let cached = ''
let stats: ReturnType<typeof aggregate> | undefined
let scoped: typeof index = []
let committed: typeof index = []
const sizes = 30

self.onmessage = async (message: MessageEvent<Task & { id: number }>) => {
  const { id } = message.data
  const task: Task = message.data
  try {
    let result: unknown
    if (task.type === 'load') {
      report = undefined
      index = []
      scoped = []
      committed = []
      stats = undefined
      cached = ''
      report = normalize(task.file ? parseHistory(await task.file.text()) : demoHistory())
      if (!report.events.length) throw new Error(report.skipped ? 'No recognizable watch events were found. Choose watch-history.json from Google Takeout.' : 'This history is empty.')
      const { events, ...counts } = report
      index = indexEvents(events, task.zone, true)
      cached = task.zone + '/true'
      result = { ...counts, ...available(index), total: events.length, hasMusic: events.some(event => event.product === 'music') }
    }
    if ((task.type === 'configure' || task.type === 'limits') && report) {
      const period = task.type === 'configure' ? task.period : task
      const key = period.zone + '/' + period.includeMusic
      if (key !== cached) {
        index = indexEvents(report.events, period.zone, period.includeMusic)
        cached = key
      }
      const limits = available(index)
      result = limits
      if (task.type === 'configure') {
        const next = aggregate(index, task.period)
        if (next.total > 0) {
          const [start, end] = bounds(index, task.period, limits)
          scoped = index.filter(event => event.date >= start && event.date <= end)
          committed = index
          stats = next
        }
        const { channelRanks, videoRanks, ...data } = next
        result = { ...limits, stats: {
          ...data, channelRanks: channelRanks.slice(0, 10), videoRanks: videoRanks.slice(0, 10),
          channelCount: channelRanks.length, videoCount: videoRanks.length,
        } }
      }
    }
    if (task.type === 'query' && stats) {
      const { kind, search, product, sort, channel, page } = task.query
      const needle = search.toLocaleLowerCase().trim()
      const matches = (str: string) => !needle || str.toLocaleLowerCase().includes(needle)
      const timeline: Record<string, number> = {}
      if (kind === 'history') {
        const channelEvents = scoped.filter(event => !channel || event.channelKey === channel)
        const filtered = channelEvents.filter(event => (product === 'all' || event.product === product) &&
          matches([event.title, event.channelName, event.videoId, event.date].join(' ')))
        if (sort === 'recent') filtered.reverse()
        if (sort === 'name') filtered.sort((a, b) => (a.title ?? '').localeCompare(b.title ?? ''))
        const channelHistory = channel ? committed.filter(event => event.channelKey === channel) : []
        if (channel) {
          for (const event of channelEvents) {
            const month = event.date.slice(0, 7)
            timeline[month] = (timeline[month] ?? 0) + 1
          }
        }
        result = { events: filtered.slice(page * sizes, (page + 1) * sizes), total: filtered.length, size: sizes, timeline, first: channelHistory[0], last: channelHistory.at(-1) }
      } else {
        const filtered = (kind === 'channels' ? stats.channelRanks : stats.videoRanks)
          .filter(row => matches([row.name, row.channel, row.key].join(' ')))
        if (sort === 'name') filtered.sort((a, b) => a.name.localeCompare(b.name) || b.count - a.count)
        if (sort === 'recent') filtered.sort((a, b) => b.last - a.last)
        if (sort === 'oldest') filtered.sort((a, b) => a.first - b.first)
        result = { ranks: filtered.slice(page * sizes, (page + 1) * sizes), total: filtered.length, size: sizes }
      }
    }
    if (task.type === 'export' && stats) {
      if (task.format === 'json') result = JSON.stringify(stats, null, 2)
      else {
        const safe = (value: string | number) => {
          const text = String(value)
          return '"' + (/^[\s]*[=+\-@\t\r\n]/.test(text) ? "'" : '') + text.replaceAll('"', '""') + '"'
        }
        const { channelRanks, videoRanks, monthly, yearly, days, hours, week, products, repeatDistribution } = stats
        const rows: (string | number)[][] = [['group', 'label', 'value'], ...(['total','identified','repeats','activeDays','average','median','streak','unknownChannels','discovered'] as const).map(key => ['summary', key, stats![key]])]
        for (const [group, values] of Object.entries({ days, monthly, yearly, hours, week, products, repeatDistribution })) {
          for (const [label, value] of Object.entries(values)) rows.push([group, label, value])
        }
        for (const year of stats.annual) {
          rows.push(['annualActiveDays', year.year, year.days], ['annualChannels', year.year, year.channels])
        }
        for (const [group, ranking] of [['channel', channelRanks], ['video', videoRanks]] as const) {
          for (const item of ranking) rows.push([group, item.name || item.key, item.count])
        }
        result = rows.map(row => row.map(safe).join(',')).join('\r\n')
      }
    }
    self.postMessage({ id, result })
  } catch (error) {
    self.postMessage({ id, error: error instanceof Error ? error.message : 'Unable to read this history.' })
  }
}
