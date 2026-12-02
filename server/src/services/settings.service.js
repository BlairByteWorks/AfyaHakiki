import { Setting } from '../models/index.js'

/** Table 4.5 initial pilot values. */
export const DEFAULT_THRESHOLDS = { dMinKm: 5, vMaxKmh: 200, radiusKm: 2, maxSites: 3, windowMin: 60 }

let cachedThresholds = null
let cachedThresholdsAt = 0
const THRESHOLD_TTL_MS = 30_000

export async function getThresholds() {
  if (cachedThresholds && Date.now() - cachedThresholdsAt < THRESHOLD_TTL_MS) return cachedThresholds
  const s = await Setting.findOne({ key: 'anomaly_thresholds' }).lean()
  cachedThresholds = { ...DEFAULT_THRESHOLDS, ...(s?.value || {}) }
  cachedThresholdsAt = Date.now()
  return cachedThresholds
}

export async function setThresholds(value, by) {
  await Setting.findOneAndUpdate({ key: 'anomaly_thresholds' }, { value, updatedBy: by }, { upsert: true, new: true })
  cachedThresholds = null
  cachedThresholdsAt = 0
  return getThresholds()
}
