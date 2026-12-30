/**
 * Repeat-safe seed script.
 * Run with:  npm run seed
 *
 * Uses upsert on the unique `reference` field so running it multiple times
 * is safe. Notes are only added when the request has no notes yet.
 */
import 'dotenv/config'
import { PrismaClient } from '../src/generated/prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! })
const prisma = new PrismaClient({ adapter })

const daysAgo = (n: number) => new Date(Date.now() - n * 24 * 60 * 60 * 1000)
const hoursAfter = (base: Date, h: number) => new Date(base.getTime() + h * 60 * 60 * 1000)

// ---------------------------------------------------------------------------
// Seed data
// ---------------------------------------------------------------------------

const requests = [
  // ---- OPEN (7) ----
  { ref: 'RTN-SEED0001', customer: 'Sarah Chen', email: 'sarah.chen@example.com', phone: '+44 7700 900001', order: 'ORD-10001', sku: 'SKU-A0001', item: 'Wireless Bluetooth Headphones', qty: 1, reason: 'DAMAGED', status: 'OPEN', resolution: null, amount: null, age: 3 },
  { ref: 'RTN-SEED0002', customer: 'James Okafor', email: 'james.okafor@example.com', phone: null, order: 'ORD-10002', sku: 'SKU-A0002', item: "Men's Casual Linen Shirt (M)", qty: 2, reason: 'WRONG_ITEM', status: 'OPEN', resolution: null, amount: null, age: 5 },
  { ref: 'RTN-SEED0003', customer: 'Maria Santos', email: 'maria.santos@example.com', phone: '+34 600 100 200', order: 'ORD-10003', sku: 'SKU-A0003', item: "Women's Running Trainers (UK7)", qty: 1, reason: 'SIZE_ISSUE', status: 'OPEN', resolution: null, amount: null, age: 2 },
  { ref: 'RTN-SEED0004', customer: 'David Kim', email: 'david.kim@example.com', phone: null, order: 'ORD-10004', sku: 'SKU-A0004', item: 'Smart LED Desk Lamp', qty: 1, reason: 'NOT_AS_DESCRIBED', status: 'OPEN', resolution: null, amount: null, age: 4 },
  { ref: 'RTN-SEED0005', customer: 'Emma Patel', email: 'emma.patel@example.com', phone: '+44 7700 900005', order: 'ORD-10005', sku: 'SKU-A0005', item: 'Ceramic Coffee Mug Set', qty: 1, reason: 'CHANGED_MIND', status: 'OPEN', resolution: null, amount: null, age: 1 },
  { ref: 'RTN-SEED0006', customer: 'Liam Nguyen', email: 'liam.nguyen@example.com', phone: null, order: 'ORD-10006', sku: 'SKU-A0006', item: 'Portable Phone Charger', qty: 2, reason: 'DAMAGED', status: 'OPEN', resolution: null, amount: null, age: 7 },
  { ref: 'RTN-SEED0007', customer: 'Fatima Hassan', email: 'fatima.hassan@example.com', phone: '+971 50 100 2003', order: 'ORD-10007', sku: 'SKU-A0007', item: 'Cotton Throw Blanket', qty: 1, reason: 'WRONG_ITEM', status: 'OPEN', resolution: null, amount: null, age: 6 },
  // ---- IN_REVIEW (6) ----
  { ref: 'RTN-SEED0008', customer: 'Omar Torres', email: 'omar.torres@example.com', phone: '+52 55 1234 5678', order: 'ORD-10008', sku: 'SKU-A0008', item: 'Gaming Mechanical Keyboard', qty: 1, reason: 'DAMAGED', status: 'IN_REVIEW', resolution: null, amount: null, age: 10 },
  { ref: 'RTN-SEED0009', customer: 'Priya Sharma', email: 'priya.sharma@example.com', phone: null, order: 'ORD-10009', sku: 'SKU-A0009', item: 'Bamboo Cutting Board', qty: 3, reason: 'SIZE_ISSUE', status: 'IN_REVIEW', resolution: null, amount: null, age: 12 },
  { ref: 'RTN-SEED0010', customer: 'Tom Wilson', email: 'tom.wilson@example.com', phone: '+44 7700 900010', order: 'ORD-10010', sku: 'SKU-A0010', item: 'Digital Kitchen Scale', qty: 1, reason: 'NOT_AS_DESCRIBED', status: 'IN_REVIEW', resolution: null, amount: null, age: 9 },
  { ref: 'RTN-SEED0011', customer: 'Alice Johnson', email: 'alice.johnson@example.com', phone: null, order: 'ORD-10011', sku: 'SKU-A0011', item: 'Resistance Band Set', qty: 1, reason: 'CHANGED_MIND', status: 'IN_REVIEW', resolution: null, amount: null, age: 11 },
  { ref: 'RTN-SEED0012', customer: 'Robert García', email: 'robert.garcia@example.com', phone: '+34 600 300 400', order: 'ORD-10012', sku: 'SKU-A0012', item: 'Noise-Cancelling Earbuds', qty: 1, reason: 'WRONG_ITEM', status: 'IN_REVIEW', resolution: null, amount: null, age: 8 },
  { ref: 'RTN-SEED0013', customer: 'Yuki Tanaka', email: 'yuki.tanaka@example.com', phone: null, order: 'ORD-10013', sku: 'SKU-A0013', item: 'Stainless Steel Cookware Pan', qty: 2, reason: 'DAMAGED', status: 'IN_REVIEW', resolution: null, amount: null, age: 14 },
  // ---- APPROVED (6) ----
  { ref: 'RTN-SEED0014', customer: 'Mohammed Al-Rashid', email: 'mohammed.alrashid@example.com', phone: '+971 50 200 3004', order: 'ORD-10014', sku: 'SKU-A0014', item: 'Stainless Steel Water Bottle', qty: 1, reason: 'DAMAGED', status: 'APPROVED', resolution: 'REFUND', amount: 29.99, age: 15 },
  { ref: 'RTN-SEED0015', customer: 'Clara Fischer', email: 'clara.fischer@example.com', phone: '+49 170 1234567', order: 'ORD-10015', sku: 'SKU-A0015', item: 'Linen Bedding Set (King)', qty: 1, reason: 'WRONG_ITEM', status: 'APPROVED', resolution: 'REPLACEMENT', amount: null, age: 16 },
  { ref: 'RTN-SEED0016', customer: 'Ben Murphy', email: 'ben.murphy@example.com', phone: null, order: 'ORD-10016', sku: 'SKU-A0016', item: 'Ergonomic Office Chair', qty: 1, reason: 'SIZE_ISSUE', status: 'APPROVED', resolution: 'STORE_CREDIT', amount: null, age: 18 },
  { ref: 'RTN-SEED0017', customer: 'Isabelle Lefebvre', email: 'isabelle.lefebvre@example.com', phone: '+33 6 12 34 56 78', order: 'ORD-10017', sku: 'SKU-A0017', item: 'Plant-Based Protein Powder', qty: 2, reason: 'NOT_AS_DESCRIBED', status: 'APPROVED', resolution: 'REFUND', amount: 89.50, age: 17 },
  { ref: 'RTN-SEED0018', customer: 'Alexei Volkov', email: 'alexei.volkov@example.com', phone: null, order: 'ORD-10018', sku: 'SKU-A0018', item: 'Silk Pillowcase (Pair)', qty: 1, reason: 'CHANGED_MIND', status: 'APPROVED', resolution: 'REPLACEMENT', amount: null, age: 19 },
  { ref: 'RTN-SEED0019', customer: 'Nneka Obi', email: 'nneka.obi@example.com', phone: '+234 802 345 6789', order: 'ORD-10019', sku: 'SKU-A0019', item: 'Electric Toothbrush', qty: 1, reason: 'DAMAGED', status: 'APPROVED', resolution: 'STORE_CREDIT', amount: null, age: 20 },
  // ---- REJECTED (6) ----
  { ref: 'RTN-SEED0020', customer: 'Patrick Sullivan', email: 'patrick.sullivan@example.com', phone: '+353 87 123 4567', order: 'ORD-10020', sku: 'SKU-A0020', item: 'Leather Wallet', qty: 1, reason: 'WRONG_ITEM', status: 'REJECTED', resolution: null, amount: null, age: 21 },
  { ref: 'RTN-SEED0021', customer: 'Grace Liu', email: 'grace.liu@example.com', phone: null, order: 'ORD-10021', sku: 'SKU-A0021', item: 'Yoga Mat', qty: 1, reason: 'SIZE_ISSUE', status: 'REJECTED', resolution: null, amount: null, age: 22 },
  { ref: 'RTN-SEED0022', customer: 'Ravi Kapoor', email: 'ravi.kapoor@example.com', phone: '+91 98765 43210', order: 'ORD-10022', sku: 'SKU-A0022', item: 'Reusable Shopping Bags (5-pack)', qty: 1, reason: 'NOT_AS_DESCRIBED', status: 'REJECTED', resolution: null, amount: null, age: 23 },
  { ref: 'RTN-SEED0023', customer: 'Sofia Hernandez', email: 'sofia.hernandez@example.com', phone: null, order: 'ORD-10023', sku: 'SKU-A0023', item: "Men's Leather Belt", qty: 1, reason: 'CHANGED_MIND', status: 'REJECTED', resolution: null, amount: null, age: 24 },
  { ref: 'RTN-SEED0024', customer: 'Ahmed Yusuf', email: 'ahmed.yusuf@example.com', phone: '+254 712 345 678', order: 'ORD-10024', sku: 'SKU-A0024', item: 'Smart Home Hub', qty: 1, reason: 'DAMAGED', status: 'REJECTED', resolution: null, amount: null, age: 25 },
  { ref: 'RTN-SEED0025', customer: 'Hannah Blackwood', email: 'hannah.blackwood@example.com', phone: '+44 7700 900025', order: 'ORD-10025', sku: 'SKU-A0025', item: 'Hardcover Notebook Set', qty: 2, reason: 'WRONG_ITEM', status: 'REJECTED', resolution: null, amount: null, age: 26 },
  // ---- COMPLETED (6) ----
  { ref: 'RTN-SEED0026', customer: 'Felipe Duarte', email: 'felipe.duarte@example.com', phone: '+55 11 91234-5678', order: 'ORD-10026', sku: 'SKU-A0026', item: 'Coffee Grinder', qty: 1, reason: 'DAMAGED', status: 'COMPLETED', resolution: 'REFUND', amount: 45.00, age: 27 },
  { ref: 'RTN-SEED0027', customer: 'Nina Johansson', email: 'nina.johansson@example.com', phone: null, order: 'ORD-10027', sku: 'SKU-A0027', item: 'Kids Art Supply Set', qty: 1, reason: 'WRONG_ITEM', status: 'COMPLETED', resolution: 'REPLACEMENT', amount: null, age: 28 },
  { ref: 'RTN-SEED0028', customer: 'Mark Thompson', email: 'mark.thompson@example.com', phone: '+44 7700 900028', order: 'ORD-10028', sku: 'SKU-A0028', item: "Men's Wool Sweater (L)", qty: 1, reason: 'SIZE_ISSUE', status: 'COMPLETED', resolution: 'STORE_CREDIT', amount: null, age: 29 },
  { ref: 'RTN-SEED0029', customer: 'Leila Nazari', email: 'leila.nazari@example.com', phone: '+98 912 345 6789', order: 'ORD-10029', sku: 'SKU-A0029', item: 'Glass Food Storage Containers', qty: 3, reason: 'NOT_AS_DESCRIBED', status: 'COMPLETED', resolution: 'REFUND', amount: 120.00, age: 30 },
  { ref: 'RTN-SEED0030', customer: "John O'Brien", email: 'john.obrien@example.com', phone: '+353 87 987 6543', order: 'ORD-10030', sku: 'SKU-A0030', item: 'Folding Camping Chair', qty: 1, reason: 'CHANGED_MIND', status: 'COMPLETED', resolution: 'REPLACEMENT', amount: null, age: 29 },
  { ref: 'RTN-SEED0031', customer: 'Mei Zhang', email: 'mei.zhang@example.com', phone: null, order: 'ORD-10031', sku: 'SKU-A0031', item: 'Portable Bluetooth Speaker', qty: 1, reason: 'DAMAGED', status: 'COMPLETED', resolution: 'REFUND', amount: 65.00, age: 28 },
]

// Notes for selected requests: ref → array of note contents
const notes: Record<string, string[]> = {
  'RTN-SEED0001': [
    'Customer contacted via email confirming item arrived with cracked casing.',
  ],
  'RTN-SEED0003': [
    'Customer reports ordered size 7 but received size 8.',
  ],
  'RTN-SEED0005': [
    'Customer changed their mind within the 30-day return window. Policy confirmed.',
  ],
  'RTN-SEED0008': [
    'Photos received from customer. Keycap damage visible in multiple shots.',
    'Escalated to returns team for damage assessment.',
  ],
  'RTN-SEED0010': [
    'Customer states the product weighs 200g less than listed in the product description.',
  ],
  'RTN-SEED0014': [
    'Damage to base of bottle confirmed via photo review.',
    'Refund of £29.99 approved and queued for processing.',
  ],
  'RTN-SEED0017': [
    'Customer claims protein content is lower than stated on packaging.',
    'Lab report requested from supplier. Resolution approved pending supplier response.',
  ],
  'RTN-SEED0020': [
    'Customer received tan wallet instead of ordered black. Order details verified.',
  ],
  'RTN-SEED0025': [
    'Customer claims delivery contained lined notebooks, not unlined as ordered.',
  ],
  'RTN-SEED0026': [
    'Item arrived with shattered glass carafe.',
    'Refund of £45.00 processed on 2026-12-05.',
    'Customer confirmed receipt of refund. Case closed.',
  ],
  'RTN-SEED0028': [
    'Customer ordered size L but reports the garment fits like a size S.',
    'Store credit of £89.00 issued to customer account.',
  ],
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main() {
  console.log('🌱  Seeding ReturnDesk database…')

  for (const r of requests) {
    const createdAt = daysAgo(r.age)

    const req = await prisma.returnRequest.upsert({
      where: { reference: r.ref },
      update: {},
      create: {
        reference: r.ref,
        customerName: r.customer,
        customerEmail: r.email,
        customerPhone: r.phone,
        orderNumber: r.order,
        orderItemId: r.sku,
        itemName: r.item,
        quantity: r.qty,
        reason: r.reason as never,
        status: r.status as never,
        resolution: r.resolution as never,
        refundAmount: r.amount,
        createdAt,
        updatedAt: createdAt,
      },
    })

    const noteContents = notes[r.ref]
    if (noteContents) {
      const existingCount = await prisma.note.count({ where: { returnRequestId: req.id } })
      if (existingCount === 0) {
        for (let i = 0; i < noteContents.length; i++) {
          await prisma.note.create({
            data: {
              returnRequestId: req.id,
              content: noteContents[i],
              createdAt: hoursAfter(createdAt, (i + 1) * 2),
            },
          })
        }
      }
    }
  }

  const total = await prisma.returnRequest.count()
  console.log(`✅  Seed complete — ${total} requests in database.`)
}

main()
  .catch((e) => { console.error(e); process.exit(1) })
  .finally(() => prisma.$disconnect())
