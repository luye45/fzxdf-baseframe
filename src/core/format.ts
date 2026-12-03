import dayjs from 'dayjs'

export function formatDateTime(value: number | string | null | undefined): string {
  if (!value) return '—'
  return dayjs(value).format('MM-DD HH:mm')
}

export function formatTime(value: number | string | null | undefined): string {
  if (!value) return '—'
  return dayjs(value).format('HH:mm')
}

export function formatBytes(size: number | null | undefined): string {
  if (!size || size <= 0) return '—'
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  let value = size
  let index = 0
  while (value >= 1024 && index < units.length - 1) {
    value /= 1024
    index += 1
  }
  return `${value.toFixed(value >= 10 || index === 0 ? 0 : 1)} ${units[index]}`
}
