import { Facility, Practitioner } from '../models/index.js'
import { REG_PREFIX, REG_START_SERIAL } from '../config/registry.js'
import { COUNTY_ABBR, facilityStartSerial } from '../config/counties.js'

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * Returns the next sequential registration number (for a practitioner category)
 * or facility code (for a county), incrementing by +1 after the highest existing
 * record in that category/county without burning numbers when previewed.
 */
export async function allocateNumber(type, category, county) {
  if (type === 'P') {
    const prefix = REG_PREFIX[category]
    const start = REG_START_SERIAL[category] ?? 10001
    const rx = new RegExp(`^${escape(prefix)}\\/(\\d+)$`, 'i')
    const docs = await Practitioner.find({ regNo: new RegExp(`^${escape(prefix)}\\/`, 'i') }, 'regNo').lean()
    let max = start - 1
    for (const d of docs) {
      const m = rx.exec(d.regNo)
      if (m) {
        const n = Number(m[1])
        if (n > max) max = n
      }
    }
    return `${prefix}/${max + 1}`
  }

  const abbr = COUNTY_ABBR[county]
  const prefix = `FAC-${abbr}`
  const start = facilityStartSerial(county)
  const rx = new RegExp(`^${escape(prefix)}-(\\d+)$`, 'i')
  const docs = await Facility.find({ facilityCode: new RegExp(`^${escape(prefix)}-`, 'i') }, 'facilityCode').lean()
  let max = start - 1
  for (const d of docs) {
    const m = rx.exec(d.facilityCode)
    if (m) {
      const n = Number(m[1])
      if (n > max) max = n
    }
  }
  return `${prefix}-${max + 1}`
}
