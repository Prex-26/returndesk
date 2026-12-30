import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { Client } from 'pg'

// Each test opens a transaction and rolls it back so the real database is never modified.
let client: Client

beforeEach(async () => {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set')
  client = new Client({ connectionString: process.env.DATABASE_URL })
  await client.connect()
  await client.query('BEGIN')
})

afterEach(async () => {
  await client.query('ROLLBACK')
  await client.end()
})

// Inserts a ReturnRequest row using raw SQL, returning the new id.
// All enum values are cast via ::text::"EnumType" so NULL passes through cleanly.
async function insertRequest(overrides: {
  orderNumber?: string
  orderItemId?: string
  quantity?: number
  status?: string
  resolution?: string | null
  refundAmount?: number | null
  deletedAt?: boolean // true → set deletedAt = NOW()
} = {}) {
  const {
    orderNumber = 'ORD-TEST',
    orderItemId = 'ITEM-TEST',
    quantity = 1,
    status = 'OPEN',
    resolution = null,
    refundAmount = null,
    deletedAt = false,
  } = overrides

  return client.query(
    `INSERT INTO "ReturnRequest" (
       id, reference,
       "customerName", "orderNumber", "orderItemId",
       "itemName", quantity,
       reason, status, resolution, "refundAmount",
       "createdAt", "updatedAt", "deletedAt"
     ) VALUES (
       gen_random_uuid(),
       'RTN-' || substring(gen_random_uuid()::text, 1, 8),
       'Test Customer', $1, $2,
       'Test Item', $3,
       'DAMAGED'::"ReturnReason",
       $4::text::"ReturnStatus",
       $5::text::"Resolution",
       $6,
       NOW(), NOW(),
       ${deletedAt ? 'NOW()' : 'NULL'}
     ) RETURNING id`,
    [orderNumber, orderItemId, quantity, status, resolution, refundAmount],
  )
}

// ---------------------------------------------------------------------------
// quantity constraint
// ---------------------------------------------------------------------------
describe('quantity > 0 constraint', () => {
  it('allows quantity 1', async () => {
    await expect(insertRequest({ quantity: 1 })).resolves.toBeDefined()
  })

  it('allows quantity 10', async () => {
    await expect(insertRequest({ quantity: 10 })).resolves.toBeDefined()
  })

  it('rejects quantity 0', async () => {
    await expect(insertRequest({ quantity: 0 })).rejects.toThrow()
  })

  it('rejects negative quantity', async () => {
    await expect(insertRequest({ quantity: -5 })).rejects.toThrow()
  })
})

// ---------------------------------------------------------------------------
// refundAmount positive constraint
// ---------------------------------------------------------------------------
describe('refundAmount positive-when-present constraint', () => {
  it('allows null refundAmount', async () => {
    await expect(insertRequest({ refundAmount: null })).resolves.toBeDefined()
  })

  it('allows positive refundAmount with REFUND resolution', async () => {
    await expect(
      insertRequest({ resolution: 'REFUND', refundAmount: 99.99, status: 'APPROVED' }),
    ).resolves.toBeDefined()
  })

  it('rejects zero refundAmount', async () => {
    await expect(
      insertRequest({ resolution: 'REFUND', refundAmount: 0 }),
    ).rejects.toThrow()
  })

  it('rejects negative refundAmount', async () => {
    await expect(
      insertRequest({ resolution: 'REFUND', refundAmount: -10 }),
    ).rejects.toThrow()
  })
})

// ---------------------------------------------------------------------------
// resolution / refundAmount consistency constraint
// ---------------------------------------------------------------------------
describe('resolution / refundAmount consistency constraint', () => {
  it('allows null resolution with null refundAmount (no decision yet)', async () => {
    await expect(insertRequest({ resolution: null, refundAmount: null })).resolves.toBeDefined()
  })

  it('allows REFUND with positive refundAmount', async () => {
    await expect(
      insertRequest({ resolution: 'REFUND', refundAmount: 50, status: 'APPROVED' }),
    ).resolves.toBeDefined()
  })

  it('rejects REFUND with null refundAmount', async () => {
    await expect(
      insertRequest({ resolution: 'REFUND', refundAmount: null }),
    ).rejects.toThrow()
  })

  it('allows REPLACEMENT with null refundAmount', async () => {
    await expect(
      insertRequest({ resolution: 'REPLACEMENT', refundAmount: null, status: 'APPROVED' }),
    ).resolves.toBeDefined()
  })

  it('rejects REPLACEMENT with a refundAmount', async () => {
    await expect(
      insertRequest({ resolution: 'REPLACEMENT', refundAmount: 50 }),
    ).rejects.toThrow()
  })

  it('allows STORE_CREDIT with null refundAmount', async () => {
    await expect(
      insertRequest({ resolution: 'STORE_CREDIT', refundAmount: null, status: 'APPROVED' }),
    ).resolves.toBeDefined()
  })

  it('rejects STORE_CREDIT with a refundAmount', async () => {
    await expect(
      insertRequest({ resolution: 'STORE_CREDIT', refundAmount: 50 }),
    ).rejects.toThrow()
  })

  it('rejects null resolution with a refundAmount present', async () => {
    await expect(
      insertRequest({ resolution: null, refundAmount: 50 }),
    ).rejects.toThrow()
  })
})

// ---------------------------------------------------------------------------
// partial unique index — one live request per (orderNumber, orderItemId)
// ---------------------------------------------------------------------------
describe('partial unique index — one live request per order item', () => {
  it('prevents a second OPEN request for the same order item', async () => {
    await insertRequest({ orderNumber: 'ORD-A', orderItemId: 'ITEM-1', status: 'OPEN' })
    await expect(
      insertRequest({ orderNumber: 'ORD-A', orderItemId: 'ITEM-1', status: 'OPEN' }),
    ).rejects.toThrow()
  })

  it('prevents a duplicate when the first is IN_REVIEW (still live)', async () => {
    await insertRequest({ orderNumber: 'ORD-B', orderItemId: 'ITEM-2', status: 'IN_REVIEW' })
    await expect(
      insertRequest({ orderNumber: 'ORD-B', orderItemId: 'ITEM-2', status: 'OPEN' }),
    ).rejects.toThrow()
  })

  it('prevents a duplicate when the first is APPROVED (still live)', async () => {
    await insertRequest({
      orderNumber: 'ORD-C',
      orderItemId: 'ITEM-3',
      status: 'APPROVED',
      resolution: 'REFUND',
      refundAmount: 20,
    })
    await expect(
      insertRequest({ orderNumber: 'ORD-C', orderItemId: 'ITEM-3', status: 'OPEN' }),
    ).rejects.toThrow()
  })

  it('allows a new request once the previous one is REJECTED', async () => {
    await insertRequest({ orderNumber: 'ORD-D', orderItemId: 'ITEM-4', status: 'REJECTED' })
    await expect(
      insertRequest({ orderNumber: 'ORD-D', orderItemId: 'ITEM-4', status: 'OPEN' }),
    ).resolves.toBeDefined()
  })

  it('allows a new request once the previous one is COMPLETED', async () => {
    await insertRequest({
      orderNumber: 'ORD-E',
      orderItemId: 'ITEM-5',
      status: 'COMPLETED',
      resolution: 'REPLACEMENT',
      refundAmount: null,
    })
    await expect(
      insertRequest({ orderNumber: 'ORD-E', orderItemId: 'ITEM-5', status: 'OPEN' }),
    ).resolves.toBeDefined()
  })

  it('allows a new request once the previous one is soft-deleted', async () => {
    await insertRequest({ orderNumber: 'ORD-F', orderItemId: 'ITEM-6', deletedAt: true })
    await expect(
      insertRequest({ orderNumber: 'ORD-F', orderItemId: 'ITEM-6', status: 'OPEN' }),
    ).resolves.toBeDefined()
  })

  it('does not block requests for a different orderItemId on the same order', async () => {
    await insertRequest({ orderNumber: 'ORD-G', orderItemId: 'ITEM-7', status: 'OPEN' })
    await expect(
      insertRequest({ orderNumber: 'ORD-G', orderItemId: 'ITEM-8', status: 'OPEN' }),
    ).resolves.toBeDefined()
  })

  it('does not block requests for the same orderItemId on a different order', async () => {
    await insertRequest({ orderNumber: 'ORD-H', orderItemId: 'ITEM-9', status: 'OPEN' })
    await expect(
      insertRequest({ orderNumber: 'ORD-I', orderItemId: 'ITEM-9', status: 'OPEN' }),
    ).resolves.toBeDefined()
  })
})
