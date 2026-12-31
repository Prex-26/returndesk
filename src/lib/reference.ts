// Alphanumeric characters with visually ambiguous ones removed (0/O, 1/I).
const CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

/**
 * Generates a random RTN-XXXXXXXX token.
 * Exported so the DAL can generate and attempt an INSERT directly,
 * retrying only on the astronomically rare P2002 reference collision
 * — no pre-check query needed.
 */
export function generateToken(length = 8): string {
  let token = ''
  for (let i = 0; i < length; i++) {
    token += CHARS[Math.floor(Math.random() * CHARS.length)]
  }
  return `RTN-${token}`
}
