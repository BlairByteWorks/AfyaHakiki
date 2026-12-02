import { Setting } from '../models/index.js'

/** Table 4.5 initial pilot values. */
export const DEFAULT_THRESHOLDS = { dMinKm: 5, vMaxKmh: 200, radiusKm: 2, maxSites: 3, windowMin: 60 }

export async function getThresholds() {
  const s = await Setting.findOne({ key: 'anomaly_thresholds' }).lean()
  return { ...DEFAULT_THRESHOLDS, ...(s?.value || {}) }
}

export async function setThresholds(value, by) {
  await Setting.findOneAndUpdate({ key: 'anomaly_thresholds' }, { value, updatedBy: by }, { upsert: true, new: true })
  return getThresholds()
}
