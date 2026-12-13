import { array, object, string } from './schema'
import type { ImportReport, WatchEvent } from './model'

const videoPattern = /^[A-Za-z0-9_-]{11}$/
const watchPrefix = /^(?:watched|visto|visualizado|assistiu(?: a)?|assistido|regardé|a regardé|angesehen|wurde angesehen|angeschaut|ha guardato|guardato|bekeken|obejrzano|просмотрено|смотрел(?:а)?|تمت مشاهدة|已观看|觀看了|視聴しました|시청함)\s*[:：]?\s+/iu
const watchSuffix = /\s*(?:を視聴しました|을\s*시청했습니다|를\s*시청했습니다|を視聴|을 시청함|를 시청함| wurde angesehen| angesehen)$/iu
const compactWatchPrefix = /^(?:已观看|已觀看|觀看了|观看了|已看过|已看過)[:：]?\s*/u
const bareWatch = /^(?:watched|regardé|angesehen|visto|已观看|已觀看|視聴しました|시청함)$/iu
const isoTimestamp = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})$/i

function parseTimestamp(time?: string) {
  const match = time?.match(isoTimestamp)
  if (!match || !time) return NaN
  const [, year, month, day, hour, minute, second] = match
  const date = new Date(year + '-' + month + '-' + day + 'T00:00:00Z')
  if (Number.isNaN(date.valueOf()) || date.getUTCDate() !== Number(day) ||
      Number(year) < 2 || Number(year) > 9998 || Number(hour) > 23 ||
      Number(minute) > 59 || Number(second) > 59) return NaN
  return Date.parse(time)
}

const otherAction = /^(?:searched for|visited|liked|subscribed to|commented on|buscaste|recherché|gesucht|has buscado|pesquisou|поиск|搜索了|検索しました)\b/iu
const hosts = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtu.be', 'www.youtu.be', 'youtube-nocookie.com', 'www.youtube-nocookie.com'])
const ad = /^(?:google ads|youtube ads|youtube advertising|advertising|ad activity|advertisement|ads personaliz(?:ation|ation activity))$/i

function youtubeUrl(raw?: string): URL | undefined {
  try {
    const url = new URL(raw ?? '')
    if (['https:', 'http:'].includes(url.protocol) && hosts.has(url.hostname) &&
        !url.username && !url.password && !url.port) return url
  } catch { /* Missing or malformed URL. */ }
}

export function videoIdFromUrl(raw?: string): string | undefined {
  const url = youtubeUrl(raw)
  if (!url) return
  const parts = url.pathname.split('/').filter(Boolean)
  const id = url.hostname.endsWith('youtu.be') ? parts[0]
    : parts[0] === 'watch' ? url.searchParams.get('v')
    : ['shorts', 'live', 'embed', 'v'].includes(parts[0]) ? parts[1] : undefined
  return id && videoPattern.test(id) ? id : undefined
}

function channelInfo(raw?: string) {
  const url = youtubeUrl(raw)
  if (!url || url.hostname.endsWith('youtu.be')) return {}
  let parts: string[]
  try { parts = url.pathname.split('/').filter(Boolean).map(decodeURIComponent) }
  catch { return {} }
  const [kind, value] = parts
  if (kind === 'channel' && value && /^[A-Za-z0-9_-]+$/.test(value)) {
    return { key: 'id:' + value, url: 'https://www.youtube.com/channel/' + value }
  }
  const path = kind?.startsWith('@') && kind.length > 1 ? [kind]
    : (kind === 'c' || kind === 'user') && value ? [kind, value] : undefined
  return path ? { key: 'path:' + path.join('/').toLowerCase(), url: 'https://www.youtube.com/' + path.map(part => encodeURIComponent(part).replace(/^%40/, '@')).join('/') } : {}
}

function fold(name: string) {
  return name.normalize('NFKC').toLowerCase().replace(/\s+/gu, ' ').trim()
}

export function normalize(records: unknown[]): ImportReport {
  const report: ImportReport = { events: [], skipped: 0, unidentified: 0, unknownChannels: 0, ambiguous: 0 }
  for (const raw of records) {
    const row = object(raw)
    const time = string(row?.time)
    const timestamp = parseTimestamp(time)
    if (!row || !Number.isFinite(timestamp)) { report.skipped++; continue }

    const products = array(row.products).map(string)
    const detailLabels = array(row.details).flatMap(entry => [string(entry), string(object(entry)?.name)])
    const header = string(row.header)
    const rawTitle = string(row.title)
    const rawUrl = string(row.titleUrl)
    const watchLabel = !!rawTitle && (watchPrefix.test(rawTitle) || compactWatchPrefix.test(rawTitle) || watchSuffix.test(rawTitle) || bareWatch.test(rawTitle))
    const titleText = rawTitle?.replace(watchPrefix, '').replace(compactWatchPrefix, '').replace(watchSuffix, '').trim()
    const source = youtubeUrl(rawUrl) ?? (watchLabel ? youtubeUrl(titleText) : undefined)
    const videoId = videoIdFromUrl(source?.href)
    if ([header, ...products, ...detailLabels].some(label => label && ad.test(label)) ||
        (rawTitle && otherAction.test(rawTitle)) ||
        (source && /^\/(?:results|feed|playlist|channel|user|c|@)/.test(source.pathname) && !watchLabel) ||
        (!videoId && !watchLabel)) {
      report.skipped++
      if (!videoId && !watchLabel && !source && !(rawTitle && otherAction.test(rawTitle))) report.ambiguous++
      continue
    }

    const subtitle = array(row.subtitles).map(object).find(item => string(item?.name) || channelInfo(string(item?.url)).key)
    const channelName = string(subtitle?.name)
    const channel = channelInfo(string(subtitle?.url))
    let title = titleText
    if (title && (youtubeUrl(title) || bareWatch.test(title) || /^(?:watched|video unavailable|a deleted video|a private video|deleted video|private video|\[deleted video\]|\[private video\])$/i.test(title))) title = undefined
    const labels = [header, ...products]
    const product = source?.hostname === 'music.youtube.com' || labels.some(label => /^YouTube Music$/i.test(label ?? ''))
      ? 'music' : labels.some(label => /^YouTube$/i.test(label ?? '')) ? 'youtube' : 'unknown'
    const event: WatchEvent = {
      timestamp, title, videoId,
      url: videoId ? 'https://' + (source?.hostname === 'music.youtube.com' ? 'music.youtube.com' : 'www.youtube.com') + '/watch?v=' + videoId : undefined,
      channelName, channelUrl: channel.url,
      channelKey: channel.key ?? (channelName ? 'name:' + fold(channelName) : undefined), product,
    }
    if (!videoId) report.unidentified++
    if (!event.channelKey) report.unknownChannels++
    report.events.push(event)
  }

  // Resolve name-only rows only when the observed name maps to a single stable channel.
  const aliases = new Map<string, { key: string; url?: string } | null>()
  for (const event of report.events) {
    if (!event.channelName || !event.channelKey || event.channelKey.startsWith('name:')) continue
    const name = fold(event.channelName)
    const known = aliases.get(name)
    if (known === undefined) aliases.set(name, { key: event.channelKey, url: event.channelUrl })
    else if (known && known.key !== event.channelKey) aliases.set(name, null)
  }
  for (const event of report.events) {
    if (!event.channelKey?.startsWith('name:')) continue
    const known = aliases.get(event.channelKey.slice(5))
    if (known) { event.channelKey = known.key; event.channelUrl = known.url }
  }
  return report
}
