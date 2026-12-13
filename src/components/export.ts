import { calendarCells, intensity, swatches } from './Charts'
import type { Slide } from './slides'

export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export async function exportSlide(slide: Slide, format: 'square' | 'portrait', demo: boolean,
  calendar?: { days: Record<string, number>; start: string; end: string }) {
  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = format === 'square' ? 1080 : 1920
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Image export is unavailable in this browser.')
  const dark = ['year', 'views', 'channel', 'repeat', 'daily', 'streak', 'summary'].includes(slide.id)
  const ink = dark ? '#eaf2ff' : '#102052'
  const accent = dark ? '#b9f263' : '#2453cf'
  const muted = dark ? '#b8cffd' : '#31477d'
  const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height)
  gradient.addColorStop(0, dark ? '#091337' : '#f5f8ff')
  gradient.addColorStop(1, dark ? '#193975' : '#cadbfa')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.strokeStyle = dark ? '#263c73' : '#bac9e7'
  ctx.lineWidth = 1
  for (let x = 0; x < canvas.width; x += 32) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke() }
  for (let y = 0; y < canvas.height; y += 32) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke() }
  ctx.strokeStyle = muted
  ctx.lineWidth = 2
  ctx.strokeRect(45, 45, 990, canvas.height - 90)
  const left = 84
  const width = 912
  let y = format === 'square' ? 110 : 240
  function line(text: string, size: number, color: string, maxLines = 2, maxWidth = width, font = 'Arial') {
    ctx!.font = 'bold ' + size + 'px ' + font
    ctx!.fillStyle = color
    const chunks: string[] = []
    let current = ''
    for (const char of text) {
      if (ctx!.measureText(current + char).width <= maxWidth || !current) current += char
      else { chunks.push(current); current = char }
      if (chunks.length === maxLines) break
    }
    if (chunks.length < maxLines) chunks.push(current)
    if (chunks.join('') !== text) {
      let last = chunks.at(-1) ?? ''
      while (ctx!.measureText(last + '…').width > maxWidth && last) last = last.slice(0, -1)
      chunks[chunks.length - 1] = last + '…'
    }
    for (const chunk of chunks) { y += size; ctx!.fillText(chunk.trim(), left, y); y += Math.round(size * .14) }
  }
  line(slide.title.toUpperCase(), 28, accent, 1, width, 'monospace')
  if (slide.main) { y += 20; line(slide.main, slide.main.length < 17 ? 100 : 59, ink); y += 8 }
  if (slide.sub) line(slide.sub, 31, muted)
  if (slide.rows?.length) {
    y += 26
    for (const row of slide.rows) {
      ctx.strokeStyle = muted
      ctx.beginPath(); ctx.moveTo(left, y); ctx.lineTo(left + width, y); ctx.stroke()
      const rowY = y
      line(row.label, 29, ink, 2, 550)
      if (row.extra) line(row.extra, 21, muted, 1, 550)
      ctx.textAlign = 'right'
      ctx.font = 'bold 27px monospace'
      ctx.fillStyle = accent
      ctx.fillText(row.value.length > 30 ? row.value.slice(0, 29) + '…' : row.value, left + width, rowY + 32, 342)
      ctx.textAlign = 'left'
      if (row.amount !== undefined) { ctx.fillRect(left, y + 8, row.amount * width, 5); y += 12 }
      y += 18
    }
  }
  if (slide.points?.length) {
    y += 32
    const points = slide.points
    const max = Math.max(1, ...points.map(point => point.value))
    const height = slide.plot === 'radial' ? 250 : 154
    const step = width / points.length
    ctx.strokeStyle = muted
    ctx.fillStyle = accent
    if (slide.plot === 'radial') {
      const px = 540, py = y + height / 2
      for (const radius of [35, 65, 95, 119]) { ctx.beginPath(); ctx.arc(px, py, radius, 0, 2 * Math.PI); ctx.stroke() }
      points.forEach((point, index) => {
        ctx.save(); ctx.translate(px, py); ctx.rotate(index * 2 * Math.PI / points.length)
        ctx.fillRect(-3, -36 - point.value / max * 74, 6, point.value / max * 74); ctx.restore()
      })
      ctx.font = '16px monospace'
      ctx.fillText('00', 530, y + 4); ctx.fillText('06', 670, py + 4)
      ctx.fillText('12', 530, y + height + 10); ctx.fillText('18', 390, py + 4)
    } else {
      ctx.font = '18px monospace'
      for (let tick = 0; tick <= 4; tick++) {
        const axisY = y + height - tick * height / 4
        ctx.strokeStyle = muted; ctx.beginPath(); ctx.moveTo(left, axisY); ctx.lineTo(left + width, axisY); ctx.stroke()
        ctx.fillStyle = muted; ctx.fillText(String(+(tick * max / 4).toPrecision(3)), left, axisY - 5)
      }
      if (slide.plot === 'line') {
        ctx.beginPath()
        points.forEach((point, i) => ctx.lineTo(left + (i + .5) * step, y + height - point.value / max * height))
        ctx.strokeStyle = accent; ctx.lineWidth = 4; ctx.stroke()
      }
      points.forEach((point, index) => {
        const h = height * point.value / max
        if (slide.plot !== 'line') { ctx.fillStyle = accent; ctx.fillRect(left + (index + .2) * step, y + height - h, step * .6, h) }
        if (index % Math.ceil(points.length / 9) === 0) {
          ctx.fillStyle = muted
          ctx.fillText(point.label, left + index * step, y + height + 23, Math.max(36, step * Math.ceil(points.length / 9) - 7))
        }
      })
    }
    y += height + 37
  }
  if (calendar) {
    const cells = calendarCells(calendar.days, calendar.start, calendar.end)
    const max = Math.max(1, ...cells.map(cell => cell.value))
    const step = Math.min(20, (width - 25) / ((cells.at(-1)?.x ?? 0) + 1))
    y += 28
    line(calendar.start.slice(0, 4), 22, muted)
    y += 26
    for (const [index, cell] of cells.entries()) {
      ctx.fillStyle = swatches[intensity(cell.value, max)]
      ctx.fillRect(left + 25 + cell.x * step, y + cell.y * step, step - 2, step - 2)
      if (!index || cell.date.endsWith('-01')) {
        ctx.fillStyle = muted; ctx.font = '16px monospace'
        ctx.fillText(new Date(cell.date + 'T12:00Z').toLocaleString('en', { month: 'short', timeZone: 'UTC' }), left + 25 + cell.x * step, y - 5)
      }
    }
    y += 7 * step + 10
    line('0 events  —  ' + max.toLocaleString() + ' events', 23, muted)
  }
  if (slide.note) { y += 14; line(slide.note, 22, muted, 2) }
  if (demo) {
    ctx.font = 'bold 22px monospace'
    ctx.fillStyle = muted
    ctx.fillText('Demo data', left, canvas.height - 76)
  }
  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw new Error('The image could not be generated.')
  download(blob, 'replay-' + slide.id + '-' + format + '.png')
}
