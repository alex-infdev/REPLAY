export interface WatchEvent {
  timestamp: number
  videoId?: string
  title?: string
  url?: string
  channelKey?: string
  channelName?: string
  channelUrl?: string
  product: 'youtube' | 'music' | 'unknown'
}
export interface ImportReport {
  events: WatchEvent[]
  skipped: number
  unidentified: number
  unknownChannels: number
  ambiguous: number
}
export interface Period {
  mode: string
  start: string
  end: string
  zone: string
  includeMusic: boolean
}
export interface Ranked {
  key: string
  name: string
  count: number
  url?: string
  channel?: string
  first: number
  last: number
}
