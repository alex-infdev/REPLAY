import { test } from 'node:test'
import assert from 'node:assert/strict'
import { normalize, videoIdFromUrl } from '../src/data/normalize'
import { parseHistory } from '../src/data/schema'
import { aggregate, available, indexEvents } from '../src/data/stats'
import type { Period } from '../src/data/model'
import { calendarCells } from '../src/components/Charts'
import { makeSlides, hideNames } from '../src/components/slides'
import { demoHistory } from '../src/data/demo'

const link = 'https://www.youtube.com/watch?v=abcdefghijk'
const event = (time: string, extra: Record<string, unknown> = {}) => ({ time, title: 'Watched Example', titleUrl: link, ...extra })
const period: Period = { mode: '2024', start: '', end: '', zone: 'UTC', includeMusic: true }
const stats = (rows: unknown[], options = period) => aggregate(indexEvents(normalize(rows).events, options.zone, options.includeMusic), options)

test('calendar-year bounds use the selected timezone and include both endpoints', () => {
  const rows = [
    event('2023-12-31T23:59:59Z'), event('2024-01-01T00:00:00Z'),
    event('2024-12-31T23:59:59Z'), event('2025-01-01T00:00:00Z'),
  ]
  assert.equal(stats(rows).total, 2)
  const la = { ...period, zone: 'America/Los_Angeles' }
  const result = stats(rows, la)
  assert.equal(result.total, 2)
  assert.equal(result.days['2024-12-31'], 2)
  assert.deepEqual(available(indexEvents(normalize(rows).events, la.zone, true)).years, ['2024', '2023'])
})

test('DST gaps and repeated clock hours reflect local time without removing events', () => {
  const result = stats([
    event('2024-03-10T09:59:00Z'), event('2024-03-10T10:00:00Z'),
    event('2024-11-03T08:30:00Z'), event('2024-11-03T09:30:00Z'),
  ], { ...period, zone: 'America/Los_Angeles' })
  assert.equal(result.hours[1], 3)
  assert.equal(result.hours[2], 0)
  assert.equal(result.hours[3], 1)
  assert.equal(result.activeDays, 2)
})

test('leap days and custom dates are inclusive, and streaks run across local dates', () => {
  const rows = ['2024-02-28', '2024-02-29', '2024-03-01', '2024-03-03'].map(date => event(date + 'T23:00:00Z'))
  const result = stats(rows, { ...period, mode: 'custom', start: '2024-02-28', end: '2024-03-01' })
  assert.equal(result.span, 3)
  assert.equal(result.total, 3)
  assert.equal(result.streak, 3)
  assert.equal(result.streakEnd, '2024-03-01')
  assert.equal(stats(rows).span, 366)
  assert.equal(calendarCells(result.days, '2024-01-01', '2024-12-31').length, 366)
})

test('repeat events are preserved, and missing metadata is not merged into a fake identity', () => {
  const time = '2024-04-04T15:00:00Z'
  const result = stats([
    event(time), event(time), event(time, { title: undefined }),
    event(time, { title: 'Watched', titleUrl: undefined }), event(time, { title: '已觀看測試', titleUrl: undefined }),
  ])
  assert.equal(result.total, 5)
  assert.equal(result.identified, 3)
  assert.equal(result.repeats, 2)
  assert.equal(result.videoRanks.length, 1)
  assert.equal(result.unknownChannels, 5)
  assert.equal(result.repeatDistribution['3–5 events'], 1)
})

test('channel IDs group renames and unambiguous aliases while same-name IDs remain distinct', () => {
  const rows = normalize([
    event('2024-02-01T12:00:00Z', { subtitles: [{ name: 'Old name', url: 'https://www.youtube.com/channel/UCalpha' }] }),
    event('2024-02-02T12:00:00Z', { subtitles: [{ name: 'New Name', url: 'https://www.youtube.com/channel/UCalpha' }] }),
    event('2024-02-03T12:00:00Z', { subtitles: [{ name: 'old name' }] }),
    event('2024-02-04T12:00:00Z', { subtitles: [{ name: 'New Name', url: 'https://www.youtube.com/channel/UCbeta' }] }),
    event('2024-02-05T12:00:00Z', { subtitles: [{ name: 'new name' }] }),
  ])
  assert.deepEqual(rows.events.map(item => item.channelKey), ['id:UCalpha','id:UCalpha','id:UCalpha','id:UCbeta','name:new name'])
  assert.equal(aggregate(indexEvents(rows.events, 'UTC', true), period).channelRanks.length, 3)
})

test('schema errors, malformed records, explicit ads, and unrelated activities are reported', () => {
  assert.throws(() => parseHistory('{'))
  assert.throws(() => parseHistory('{"data":[]}'))
  assert.deepEqual(parseHistory('\uFEFF[]'), [])
  const valid = '2024-06-03T12:00:00Z'
  const result = normalize([null, event('bad'), event('2024-02-30T12:00:00Z'),
    event(valid, { details: [{ name: 'Google Ads' }] }),
    event(valid, { title: 'Searched for Example' }),
    event(valid, { title: 'Unknown activity', titleUrl: 'https://example.com' }),
    event(valid, { title: 'Example を視聴しました' })])
  assert.equal(result.skipped, 6)
  assert.equal(result.events.length, 1)
  assert.equal(result.events[0].title, 'Example')
})

test('common YouTube links identify videos and unsafe links never survive normalization', () => {
  for (const url of [link, 'https://youtu.be/abcdefghijk?t=30', 'https://music.youtube.com/watch?v=abcdefghijk', 'https://www.youtube.com/shorts/abcdefghijk', 'https://youtube.com/live/abcdefghijk', 'https://www.youtube-nocookie.com/embed/abcdefghijk']) assert.equal(videoIdFromUrl(url), 'abcdefghijk')
  for (const url of ['javascript:alert(1)', 'https://youtube.com.attacker.test/watch?v=abcdefghijk', 'https://youtube.com@attacker.test/watch?v=abcdefghijk', 'https://user@youtube.com/watch?v=abcdefghijk']) assert.equal(videoIdFromUrl(url), undefined)
  const result = normalize([event('2024-04-04T12:00:00Z', { titleUrl: 'javascript:alert(1)', subtitles: [{ name: 'Sample', url: 'javascript:alert(1)' }] })])
  assert.equal(result.events[0].url, undefined)
  assert.equal(result.events[0].channelUrl, undefined)
  const unavailable = normalize([event('2024-04-04T12:00:00Z', { title: 'Watched ' + link, titleUrl: undefined })])
  assert.equal(unavailable.events[0].videoId, 'abcdefghijk')
  assert.equal(unavailable.events[0].title, undefined)
})

test('empty data and inactive days use well-defined totals and medians', () => {
  assert.equal(stats([]).streak, 0)
  assert.equal(stats([]).median, 0)
  assert.deepEqual(available([]), { years: [], min: '', max: '' })
  const result = stats([event('2024-02-01T10:00:00Z'), event('2024-02-01T12:00:00Z')], { ...period, mode: 'custom', start: '2024-02-01', end: '2024-02-02' })
  assert.equal(result.average, 1)
  assert.equal(result.median, 1)
})

test('discovery and prior-year comparisons use the same product and timezone filters', () => {
  const channel = [{ name: 'Archive', url: 'https://www.youtube.com/channel/UCArchive' }]
  const rows = [event('2023-12-31T14:00:00Z', { header: 'YouTube Music', subtitles: channel }), event('2024-01-01T15:00:00Z', { subtitles: channel })]
  assert.equal(stats(rows).discovered, 0)
  assert.deepEqual(stats(rows).previous, { total: 1, activeDays: 1, channels: 1 })
  const filtered = stats(rows, { ...period, includeMusic: false })
  assert.equal(filtered.discovered, 1)
  assert.equal(filtered.previous, undefined)
})

test('demo reaches all 17 slides and privacy mode removes the identifying names', () => {
  const rows = demoHistory()
  const demoPeriod = { ...period, mode: '2025' }
  const result = stats(rows, demoPeriod)
  const slides = makeSlides({ ...result, channelCount: result.channelRanks.length, videoCount: result.videoRanks.length }, demoPeriod)
  assert.equal(slides.length, 17)
  assert.ok(result.videoRanks.length > 200)
  assert.ok(Object.values(result.repeatDistribution).every(count => count > 0))
  assert.ok(result.frequent < result.total - result.unknownChannels)
  const top = slides.find(slide => slide.id === 'channel')!
  assert.equal(hideNames(top).main, 'Channel hidden')
  const videos = hideNames(slides.find(slide => slide.id === 'videos')!)
  assert.equal(videos.rows?.[0].label, 'Video 1')
  assert.equal(videos.rows?.[0].extra, 'Channel hidden')
})
