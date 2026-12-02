import { ZodError } from 'zod'

/** An error with an HTTP status and a safe message for the client. */
export class AppError extends Error {
  constructor(status, message, details) {
    super(message)
    this.status = status
    this.details = details
  }
}

export const notFound = (req, res) => res.status(404).json({ error: 'Not found', path: req.originalUrl })

// Express 5 forwards rejected promises from async handlers here automatically.
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err instanceof ZodError) return res.status(400).json({ error: 'Invalid request', details: err.issues.map((i) => ({ field: i.path.join('.'), message: i.message })) })
  if (err instanceof AppError) return res.status(err.status).json({ error: err.message, ...(err.details ? { details: err.details } : {}) })
  if (err?.name === 'CastError') return res.status(400).json({ error: `Invalid ${err.path}` })
  if (err?.code === 11000) return res.status(409).json({ error: `Duplicate value for ${Object.keys(err.keyValue || {}).join(', ') || 'a unique field'}` })
  if (err?.name === 'ValidationError') return res.status(400).json({ error: 'Invalid data', details: Object.values(err.errors).map((e) => ({ field: e.path, message: e.message })) })
  if (err?.type === 'entity.too.large') return res.status(413).json({ error: 'Request body too large' })
  if (err?.type === 'entity.parse.failed') return res.status(400).json({ error: 'Malformed JSON body' })
  console.error(err)
  res.status(500).json({ error: 'Internal server error' })
}
