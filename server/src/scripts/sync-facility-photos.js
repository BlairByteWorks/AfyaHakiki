import 'dotenv/config'
import { connectDB, disconnectDB } from '../config/db.js'
import { Facility } from '../models/index.js'
import { FACILITIES, FACILITY_PHOTOS } from '../seed/data.js'

async function main() {
  await connectDB()
  let matched = 0
  let modified = 0

  for (const [key, facilityCode] of FACILITIES) {
    const photoUrl = FACILITY_PHOTOS[key]
    if (!photoUrl) continue
    const res = await Facility.updateOne({ facilityCode }, { $set: { photoUrl } })
    matched += res.matchedCount ?? 0
    modified += res.modifiedCount ?? 0
  }

  console.log(`Facility photo sync complete: ${matched} matched, ${modified} updated.`)
  await disconnectDB()
}

main().catch(async (err) => {
  console.error('Facility photo sync failed:', err.message)
  await disconnectDB().catch(() => {})
  process.exit(1)
})
