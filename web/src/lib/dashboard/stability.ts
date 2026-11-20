import { patchData } from "./store"

/*
  Port de assets/stability-bucket.js (logique pure, à l'identique) et de
  assets/dashboard-stability-history.js (chargement unique de /api/stability-history).
*/

export type StabilitySnapshot = {
  date: string
  retentionRate: number
  [key: string]: unknown
}

const DAY_MS = 86400000

export function bucketStability(history: StabilitySnapshot[], rangeDays: number, bucketCount = 12): number[] | null {
  if (!history || !history.length) return null

  const sorted = history.slice().sort((a, b) => +new Date(a.date) - +new Date(b.date))
  const now = new Date()
  const oldest = new Date(sorted[0].date)
  const spanDays = (+now - +oldest) / DAY_MS
  if (spanDays < rangeDays) return null

  const windowStart = new Date(now.getTime() - rangeDays * DAY_MS)
  const inWindow = sorted.filter((h) => new Date(h.date) >= windowStart)
  if (!inWindow.length) return null

  const bucketMs = (rangeDays * DAY_MS) / bucketCount
  const sums = new Array<number>(bucketCount).fill(0)
  const counts = new Array<number>(bucketCount).fill(0)

  inWindow.forEach((h) => {
    const age = +now - +new Date(h.date)
    let idx = bucketCount - 1 - Math.floor(age / bucketMs)
    idx = Math.max(0, Math.min(bucketCount - 1, idx))
    sums[idx] += h.retentionRate
    counts[idx] += 1
  })

  const values: (number | null)[] = sums.map((s, i) => (counts[i] ? s / counts[i] : null))
  let last = inWindow[0].retentionRate
  for (let i = 0; i < values.length; i++) {
    const v = values[i]
    if (v == null) values[i] = last
    else last = v
  }
  values[bucketCount - 1] = inWindow[inWindow.length - 1].retentionRate
  return values as number[]
}

export function bucketAxisLabels(rangeDays: number, tickCount = 7): string[] {
  const now = new Date()
  const labels: string[] = []
  for (let i = 0; i < tickCount; i++) {
    if (i === tickCount - 1) {
      labels.push("Now")
      continue
    }
    const daysAgo = Math.round(rangeDays * (1 - i / (tickCount - 1)))
    const d = new Date(now.getTime() - daysAgo * DAY_MS)
    labels.push(d.getDate() + "/" + (d.getMonth() + 1))
  }
  return labels
}

export async function loadStabilityHistory() {
  let history: StabilitySnapshot[]
  try {
    const res = await fetch("/api/stability-history")
    if (!res.ok) throw new Error("HTTP " + res.status)
    const json = await res.json()
    history = Array.isArray(json) ? json : []
  } catch (err) {
    history = []
    console.warn("[Stance] Could not load stability history:", (err as Error).message)
  }
  patchData({ _stabilityHistory: history })
}
