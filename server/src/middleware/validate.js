/** Validates req.body / req.query / req.params with a zod schema; the parsed values go to req.valid. */
export const validate = (schema, part = 'body') => (req, res, next) => {
  req.valid = { ...(req.valid || {}), [part]: schema.parse(req[part] ?? {}) }
  next()
}
