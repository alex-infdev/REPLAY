export const DAY = 86_400_000
export const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
export const browserZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
export function timezones() {
  const supported = typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('timeZone') : []
  return [...new Set([browserZone(), 'UTC', ...supported])].sort()
}
export function localizer(zone: string) {
  const formatter = new Intl.DateTimeFormat('sv-SE', {
    timeZone: zone, calendar: 'gregory', numberingSystem: 'latn',
    year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23',
  })
  return (timestamp: number) => {
    const value = formatter.format(timestamp)
    return { date: value.slice(0, 10), hour: Number(value.slice(11, 13)) }
  }
}
export function ordinal(date: string) { return Math.round(Date.parse(date + 'T00:00:00Z') / DAY) }
export function isoDay(day: number) { return new Date(day * DAY).toISOString().slice(0, 10) }
export function weekday(date: string) { return ((ordinal(date) + 3) % 7 + 7) % 7 }
export function dateLabel(date: string) {
  if (!date) return '—'
  return new Intl.DateTimeFormat('en', { timeZone: 'UTC', dateStyle: 'medium' }).format(new Date(date + 'T00:00:00Z'))
}
export const hourLabel = (hour: number) => String(hour).padStart(2, '0') + ':00'
