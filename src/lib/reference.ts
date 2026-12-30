// Alphanumeric characters with visually ambiguous ones removed (0/O, 1/I).
const CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

function randomToken(length = 8): string {
  let token = ''
  for (let i = 0; i < length; i++) {
    token += CHARS[Math.floor(Math.random() * CHARS.length)]
  }
  return `RTN-${token}`
}

/**
 * Generates a unique human-readable reference.
 * Retries on collision (guaranteed unique by the DB index; this handles the
 * astronomically rare case of a hash clash before the INSERT reaches the DB).
 */
export async function generateReference(
  existsFn: (ref: string) => Promise<boolean>,
  maxAttempts = 10,
): Promise<string> {
  for (let i = 0; i < maxAttempts; i++) {
    const ref = randomToken()
    if (!(await existsFn(ref))) return ref
  }
  throw new Error('Failed to generate a unique reference after maximum retries.')
}
