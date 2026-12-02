// Dates and durations the way ui-design §13 writes them.

const time = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false })
const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' })

export function formatWhen(date: Date, now: Date = new Date()): string {
  const sameDay = date.toDateString() === now.toDateString()
  return sameDay ? `Today ${time.format(date)}` : `${day.format(date)} ${time.format(date)}`
}

export function formatClock(date: Date): string {
  return new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(date)
}

export function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds} s`
  const minutes = Math.floor(seconds / 60)
  return `${minutes} m ${String(seconds % 60).padStart(2, '0')} s`
}
