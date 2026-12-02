import 'dotenv/config'
import mongoose from 'mongoose'

/** Opens the MongoDB connection used by every script and, later, the Express API. */
export async function connectDB() {
  const uri = process.env.MONGODB_URI
  if (!uri) throw new Error('MONGODB_URI is not set. Copy .env.example to .env and add your connection string.')
  mongoose.set('strictQuery', true)
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 15000 })
  const { host, name } = mongoose.connection
  console.log(`Connected to MongoDB: database "${name}" on ${host}`)
  return mongoose.connection
}

export async function disconnectDB() {
  await mongoose.disconnect()
}
