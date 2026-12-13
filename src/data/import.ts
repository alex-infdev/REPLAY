import type { Query, Task } from './worker'
import type { ImportReport, Period, Ranked } from './model'
import type { LocalEvent, Statistics } from './stats'

export type Dataset = Omit<ImportReport, 'events'> & { total: number; hasMusic: boolean; years: string[]; min: string; max: string }
export type Snapshot = Statistics & { channelCount: number; videoCount: number }
export interface QueryResult {
  ranks?: Ranked[]
  events?: LocalEvent[]
  total: number
  size: number
  timeline?: Record<string, number>
  first?: LocalEvent
  last?: LocalEvent
}

export function historyWorker() {
  const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
  const pending = new Map<number, { resolve: (value: unknown) => void; reject: (error: Error) => void }>()
  let sequence = 0
  const fail = (message: string) => {
    for (const handler of pending.values()) handler.reject(new Error(message))
    pending.clear()
  }
  worker.onmessage = ({ data }) => {
    const handler = pending.get(data.id)
    if (!handler) return
    pending.delete(data.id)
    if (data.error) handler.reject(new Error(data.error))
    else handler.resolve(data.result)
  }
  worker.onerror = () => fail('The history worker stopped. Clear data and try again.')
  function request<T>(task: Task): Promise<T> {
    return new Promise((resolve, reject) => {
      const id = ++sequence
      pending.set(id, { resolve: value => resolve(value as T), reject })
      worker.postMessage({ ...task, id })
    })
  }
  return {
    load: (zone: string, file?: File) => request<Dataset>({ type: 'load', file, zone }),
    limits: (zone: string, includeMusic: boolean) => request<Pick<Dataset, 'years' | 'min' | 'max'>>({ type: 'limits', zone, includeMusic }),
    configure: (period: Period) => request<{ years: string[]; min: string; max: string; stats: Snapshot }>({ type: 'configure', period }),
    query: (query: Query) => request<QueryResult>({ type: 'query', query }),
    export: (format: 'json' | 'csv') => request<string>({ type: 'export', format }),
    dispose() { worker.terminate(); fail('History cleared.') },
  }
}
