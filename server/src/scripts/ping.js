import { connectDB, disconnectDB } from '../config/db.js'
import mongoose from 'mongoose'

/** Step 6 check: can this computer reach the database? */
try {
  await connectDB()
  const r = await mongoose.connection.db.admin().ping()
  console.log('Ping:', r.ok === 1 ? 'OK' : r)
  await disconnectDB()
} catch (err) {
  console.error('Could not connect:', err.message)
  console.error('Check MONGODB_URI in .env, your database user password and Atlas Network Access (IP allow list).')
  process.exit(1)
}
