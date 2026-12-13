export function object(value: unknown): Record<string, unknown> | undefined {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? value as Record<string, unknown> : undefined
}

export function string(value: unknown): string | undefined {
  return typeof value === 'string' ? value.trim() || undefined : undefined
}

export function array(value: unknown): unknown[] {
  return Array.isArray(value) ? value : []
}

export function parseHistory(text: string): unknown[] {
  let records: unknown
  try {
    records = JSON.parse(text.replace(/^\uFEFF/, ''))
  } catch {
    throw new Error('Invalid JSON. Extract the ZIP and choose watch-history.json.')
  }
  if (!Array.isArray(records)) throw new Error('Choose a Google Takeout watch history JSON array.')
  return records
}
