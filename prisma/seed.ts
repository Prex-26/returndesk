/**
 * Repeat-safe seed script.
 * Run with:  npm run seed
 *
 * Deletes all existing RTN-SEED* records (notes first, then requests)
 * and inserts 45 fresh, fully varied entries:
 *   – 9 per status  (OPEN × 9, IN_REVIEW × 9, APPROVED × 9, REJECTED × 9, COMPLETED × 9)
 *   – 9 per reason  (DAMAGED × 9, WRONG_ITEM × 9, SIZE_ISSUE × 9, NOT_AS_DESCRIBED × 9, CHANGED_MIND × 9)
 */
import 'dotenv/config'
import { PrismaClient } from '../src/generated/prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! })
const prisma = new PrismaClient({ adapter })

const daysAgo = (n: number) => new Date(Date.now() - n * 24 * 60 * 60 * 1000)
const hoursAfter = (base: Date, h: number) => new Date(base.getTime() + h * 60 * 60 * 1000)

// ---------------------------------------------------------------------------
// 45 seed records  — balanced 9×9 grid across status and reason
// D=DAMAGED  W=WRONG_ITEM  S=SIZE_ISSUE  N=NOT_AS_DESCRIBED  C=CHANGED_MIND
// ---------------------------------------------------------------------------
const records = [
  // ── OPEN (9) — ages 1–7, all within last 30 days ───────────────────────
  { ref:'RTN-SEED0001', customer:'Aarav Sharma',    email:'aarav.sharma@example.com',   phone:'+91 98765 00001', order:'ORD-11001', sku:'SKU-B0001', item:'Orthopaedic insoles (UK 8)',     qty:1, reason:'DAMAGED',          status:'OPEN',      resolution:null, amount:null, age:1  },
  { ref:'RTN-SEED0002', customer:'Priya Patel',     email:'priya.patel@example.com',    phone:null,             order:'ORD-11002', sku:'SKU-B0002', item:'Adjustable laptop stand',        qty:1, reason:'WRONG_ITEM',       status:'OPEN',      resolution:null, amount:null, age:2  },
  { ref:'RTN-SEED0003', customer:'Rahul Singh',     email:'rahul.singh@example.com',    phone:'+91 98765 00003', order:'ORD-11003', sku:'SKU-B0003', item:'Back support belt (M)',          qty:1, reason:'SIZE_ISSUE',       status:'OPEN',      resolution:null, amount:null, age:1  },
  { ref:'RTN-SEED0004', customer:'Sneha Joshi',     email:'sneha.joshi@example.com',    phone:null,             order:'ORD-11004', sku:'SKU-B0004', item:'Memory foam seat cushion',       qty:1, reason:'NOT_AS_DESCRIBED', status:'OPEN',      resolution:null, amount:null, age:3  },
  { ref:'RTN-SEED0005', customer:'Arjun Kumar',     email:'arjun.kumar@example.com',    phone:'+91 98765 00005', order:'ORD-11005', sku:'SKU-B0005', item:'Portable massager',              qty:1, reason:'CHANGED_MIND',    status:'OPEN',      resolution:null, amount:null, age:2  },
  { ref:'RTN-SEED0006', customer:'Anjali Verma',    email:'anjali.verma@example.com',   phone:null,             order:'ORD-11006', sku:'SKU-B0006', item:'Electric heating pad',           qty:2, reason:'DAMAGED',          status:'OPEN',      resolution:null, amount:null, age:4  },
  { ref:'RTN-SEED0007', customer:'Rohit Gupta',     email:'rohit.gupta@example.com',    phone:'+91 98765 00007', order:'ORD-11007', sku:'SKU-B0007', item:'Foldable travel pillow',        qty:1, reason:'WRONG_ITEM',       status:'OPEN',      resolution:null, amount:null, age:3  },
  { ref:'RTN-SEED0008', customer:'Nisha Mehta',     email:'nisha.mehta@example.com',    phone:null,             order:'ORD-11008', sku:'SKU-B0008', item:'Arch support slippers (UK 9)',   qty:1, reason:'SIZE_ISSUE',       status:'OPEN',      resolution:null, amount:null, age:5  },
  { ref:'RTN-SEED0009', customer:'Vikram Nair',     email:'vikram.nair@example.com',    phone:'+91 98765 00009', order:'ORD-11009', sku:'SKU-B0009', item:'Blue light glasses',            qty:1, reason:'NOT_AS_DESCRIBED', status:'OPEN',      resolution:null, amount:null, age:2  },
  // ── IN_REVIEW (9) — ages 7–14 ────────────────────────────────────────────
  { ref:'RTN-SEED0010', customer:'Pooja Reddy',     email:'pooja.reddy@example.com',    phone:null,             order:'ORD-11010', sku:'SKU-B0010', item:'Ergonomic wrist rest',           qty:1, reason:'CHANGED_MIND',    status:'IN_REVIEW', resolution:null, amount:null, age:7  },
  { ref:'RTN-SEED0011', customer:'Sanjay Iyer',     email:'sanjay.iyer@example.com',    phone:'+91 98765 00011', order:'ORD-11011', sku:'SKU-B0011', item:'Neck pillow (grey)',             qty:1, reason:'DAMAGED',          status:'IN_REVIEW', resolution:null, amount:null, age:9  },
  { ref:'RTN-SEED0012', customer:'Deepika Pillai',  email:'deepika.pillai@example.com', phone:null,             order:'ORD-11012', sku:'SKU-B0012', item:'Smart fitness band',             qty:1, reason:'WRONG_ITEM',       status:'IN_REVIEW', resolution:null, amount:null, age:7  },
  { ref:'RTN-SEED0013', customer:'Amit Khanna',     email:'amit.khanna@example.com',    phone:'+91 98765 00013', order:'ORD-11013', sku:'SKU-B0013', item:'Compression knee sleeve',       qty:2, reason:'SIZE_ISSUE',       status:'IN_REVIEW', resolution:null, amount:null, age:10 },
  { ref:'RTN-SEED0014', customer:'Ritika Rao',      email:'ritika.rao@example.com',     phone:null,             order:'ORD-11014', sku:'SKU-B0014', item:'Acupressure mat',                qty:1, reason:'NOT_AS_DESCRIBED', status:'IN_REVIEW', resolution:null, amount:null, age:8  },
  { ref:'RTN-SEED0015', customer:'Suresh Bose',     email:'suresh.bose@example.com',    phone:'+91 98765 00015', order:'ORD-11015', sku:'SKU-B0015', item:'Balance board',                 qty:1, reason:'CHANGED_MIND',    status:'IN_REVIEW', resolution:null, amount:null, age:11 },
  { ref:'RTN-SEED0016', customer:'Kavita Sharma',   email:'kavita.sharma@example.com',  phone:null,             order:'ORD-11016', sku:'SKU-B0016', item:'Foam roller (45cm)',             qty:1, reason:'DAMAGED',          status:'IN_REVIEW', resolution:null, amount:null, age:9  },
  { ref:'RTN-SEED0017', customer:'Nikhil Jain',     email:'nikhil.jain@example.com',    phone:'+91 98765 00017', order:'ORD-11017', sku:'SKU-B0017', item:'Cable management kit',          qty:1, reason:'WRONG_ITEM',       status:'IN_REVIEW', resolution:null, amount:null, age:8  },
  { ref:'RTN-SEED0018', customer:'Meera Agarwal',   email:'meera.agarwal@example.com',  phone:null,             order:'ORD-11018', sku:'SKU-B0018', item:'Walking sandals (UK 7)',         qty:1, reason:'SIZE_ISSUE',       status:'IN_REVIEW', resolution:null, amount:null, age:12 },
  // ── APPROVED (9) — ages 13–20 ────────────────────────────────────────────
  { ref:'RTN-SEED0019', customer:'Rajesh Chandra',  email:'rajesh.chandra@example.com', phone:'+91 98765 00019', order:'ORD-11019', sku:'SKU-B0019', item:'Portable air purifier',         qty:1, reason:'NOT_AS_DESCRIBED', status:'APPROVED', resolution:'REFUND',       amount:45.00, age:13 },
  { ref:'RTN-SEED0020', customer:'Sunita Das',      email:'sunita.das@example.com',     phone:null,             order:'ORD-11020', sku:'SKU-B0020', item:'Noise cancelling earbuds',       qty:1, reason:'CHANGED_MIND',    status:'APPROVED', resolution:'REPLACEMENT',  amount:null,  age:15 },
  { ref:'RTN-SEED0021', customer:'Gaurav Pandey',   email:'gaurav.pandey@example.com',  phone:'+91 98765 00021', order:'ORD-11021', sku:'SKU-B0021', item:'Lumbar support pillow',         qty:1, reason:'DAMAGED',          status:'APPROVED', resolution:'REFUND',       amount:89.50, age:14 },
  { ref:'RTN-SEED0022', customer:'Swati Malhotra',  email:'swati.malhotra@example.com', phone:null,             order:'ORD-11022', sku:'SKU-B0022', item:'Monitor stand (bamboo)',         qty:1, reason:'WRONG_ITEM',       status:'APPROVED', resolution:'REPLACEMENT',  amount:null,  age:17 },
  { ref:'RTN-SEED0023', customer:'Arun Saxena',     email:'arun.saxena@example.com',    phone:'+91 98765 00023', order:'ORD-11023', sku:'SKU-B0023', item:'Resistance band set (medium)',  qty:2, reason:'SIZE_ISSUE',       status:'APPROVED', resolution:'STORE_CREDIT', amount:null,  age:15 },
  { ref:'RTN-SEED0024', customer:'Divya Kapoor',    email:'divya.kapoor@example.com',   phone:null,             order:'ORD-11024', sku:'SKU-B0024', item:'Blood pressure monitor',        qty:1, reason:'NOT_AS_DESCRIBED', status:'APPROVED', resolution:'REFUND',       amount:35.00, age:16 },
  { ref:'RTN-SEED0025', customer:'Prakash Shetty',  email:'prakash.shetty@example.com', phone:'+91 98765 00025', order:'ORD-11025', sku:'SKU-B0025', item:'Essential oil diffuser',        qty:1, reason:'CHANGED_MIND',    status:'APPROVED', resolution:'STORE_CREDIT', amount:null,  age:18 },
  { ref:'RTN-SEED0026', customer:'Anita Kulkarni',  email:'anita.kulkarni@example.com', phone:null,             order:'ORD-11026', sku:'SKU-B0026', item:'UV sanitiser wand',             qty:1, reason:'DAMAGED',          status:'APPROVED', resolution:'REPLACEMENT',  amount:null,  age:14 },
  { ref:'RTN-SEED0027', customer:'Vinod Mishra',    email:'vinod.mishra@example.com',   phone:'+91 98765 00027', order:'ORD-11027', sku:'SKU-B0027', item:'Wireless charging pad',         qty:1, reason:'WRONG_ITEM',       status:'APPROVED', resolution:'REFUND',       amount:120.00, age:16 },
  // ── REJECTED (9) — ages 19–25 ────────────────────────────────────────────
  { ref:'RTN-SEED0028', customer:'Rekha Tiwari',    email:'rekha.tiwari@example.com',   phone:null,             order:'ORD-11028', sku:'SKU-B0028', item:'Anti-slip yoga mat',             qty:1, reason:'SIZE_ISSUE',       status:'REJECTED', resolution:null, amount:null, age:19, rejectionReason:'Item dimensions match the listed specifications exactly. Size guide was clearly available on the product page.' },
  { ref:'RTN-SEED0029', customer:'Mahesh Desai',    email:'mahesh.desai@example.com',   phone:'+91 98765 00029', order:'ORD-11029', sku:'SKU-B0029', item:'Collagen moisturiser (50ml)',   qty:1, reason:'NOT_AS_DESCRIBED', status:'REJECTED', resolution:null, amount:null, age:21, rejectionReason:'Product description and image were accurate. Ingredient list matched the packaging.' },
  { ref:'RTN-SEED0030', customer:'Geeta Bhatt',     email:'geeta.bhatt@example.com',    phone:null,             order:'ORD-11030', sku:'SKU-B0030', item:'Protein shaker bottle',         qty:1, reason:'CHANGED_MIND',    status:'REJECTED', resolution:null, amount:null, age:20, rejectionReason:'Return window of 30 days has expired. Request raised 45 days after delivery.' },
  { ref:'RTN-SEED0031', customer:'Ramesh Yadav',    email:'ramesh.yadav@example.com',   phone:'+91 98765 00031', order:'ORD-11031', sku:'SKU-B0031', item:'Standing desk mat',             qty:1, reason:'DAMAGED',          status:'REJECTED', resolution:null, amount:null, age:23, rejectionReason:'Damage appears to have occurred after delivery. No packaging damage was reported to the courier.' },
  { ref:'RTN-SEED0032', customer:'Pushpa Singh',    email:'pushpa.singh@example.com',   phone:null,             order:'ORD-11032', sku:'SKU-B0032', item:'Copper-infused pillow',          qty:1, reason:'WRONG_ITEM',       status:'REJECTED', resolution:null, amount:null, age:21, rejectionReason:'Order records confirm the correct item and size were dispatched. Photo evidence reviewed.' },
  { ref:'RTN-SEED0033', customer:'Sunil Chopra',    email:'sunil.chopra@example.com',   phone:'+91 98765 00033', order:'ORD-11033', sku:'SKU-B0033', item:'Resistance loop bands (5-pack)',qty:2, reason:'SIZE_ISSUE',       status:'REJECTED', resolution:null, amount:null, age:22, rejectionReason:'Resistance levels are clearly labelled. Customer selected the correct option at checkout.' },
  { ref:'RTN-SEED0034', customer:'Lalita Nair',     email:'lalita.nair@example.com',    phone:null,             order:'ORD-11034', sku:'SKU-B0034', item:'Digital thermometer',           qty:1, reason:'NOT_AS_DESCRIBED', status:'REJECTED', resolution:null, amount:null, age:23, rejectionReason:'Product matches all listed specifications. Readings are within calibration tolerance.' },
  { ref:'RTN-SEED0035', customer:'Hemant Bhat',     email:'hemant.bhat@example.com',    phone:'+91 98765 00035', order:'ORD-11035', sku:'SKU-B0035', item:'Sleep mask set',               qty:1, reason:'CHANGED_MIND',    status:'REJECTED', resolution:null, amount:null, age:24, rejectionReason:'Policy does not cover change-of-mind returns for personal hygiene and wellness products.' },
  { ref:'RTN-SEED0036', customer:'Kamala Rajan',    email:'kamala.rajan@example.com',   phone:null,             order:'ORD-11036', sku:'SKU-B0036', item:'Gel heel pads (pair)',           qty:1, reason:'DAMAGED',          status:'REJECTED', resolution:null, amount:null, age:20, rejectionReason:'Insufficient photographic evidence of damage provided. Request to resubmit with clearer images declined after 14 days.' },
  // ── COMPLETED (9) — ages 24–29, all within last 30 days ─────────────────
  { ref:'RTN-SEED0037', customer:'Deepak Ghosh',    email:'deepak.ghosh@example.com',   phone:'+91 98765 00037', order:'ORD-11037', sku:'SKU-B0037', item:'Shoulder support brace',        qty:1, reason:'WRONG_ITEM',       status:'COMPLETED', resolution:'REFUND',       amount:55.00, age:24 },
  { ref:'RTN-SEED0038', customer:'Mita Sen',        email:'mita.sen@example.com',       phone:null,             order:'ORD-11038', sku:'SKU-B0038', item:'Laptop cooling pad',            qty:1, reason:'SIZE_ISSUE',       status:'COMPLETED', resolution:'REPLACEMENT',  amount:null,  age:25 },
  { ref:'RTN-SEED0039', customer:'Girish Pawar',    email:'girish.pawar@example.com',   phone:'+91 98765 00039', order:'ORD-11039', sku:'SKU-B0039', item:'Pulse oximeter',               qty:1, reason:'NOT_AS_DESCRIBED', status:'COMPLETED', resolution:'STORE_CREDIT', amount:null,  age:26 },
  { ref:'RTN-SEED0040', customer:'Vandana Gupta',   email:'vandana.gupta@example.com',  phone:null,             order:'ORD-11040', sku:'SKU-B0040', item:'Vitamin C serum',               qty:2, reason:'CHANGED_MIND',    status:'COMPLETED', resolution:'REFUND',       amount:180.00, age:27 },
  { ref:'RTN-SEED0041', customer:'Santosh Kumar',   email:'santosh.kumar@example.com',  phone:'+91 98765 00041', order:'ORD-11041', sku:'SKU-B0041', item:'Phone holder (desk)',           qty:1, reason:'DAMAGED',          status:'COMPLETED', resolution:'REPLACEMENT',  amount:null,  age:25 },
  { ref:'RTN-SEED0042', customer:'Bhavna Patel',    email:'bhavna.patel@example.com',   phone:null,             order:'ORD-11042', sku:'SKU-B0042', item:'Sports water bottle (750ml)',   qty:1, reason:'WRONG_ITEM',       status:'COMPLETED', resolution:'REFUND',       amount:75.00, age:27 },
  { ref:'RTN-SEED0043', customer:'Ravi Shankar',    email:'ravi.shankar@example.com',   phone:'+91 98765 00043', order:'ORD-11043', sku:'SKU-B0043', item:'Bamboo desk organiser',         qty:1, reason:'SIZE_ISSUE',       status:'COMPLETED', resolution:'STORE_CREDIT', amount:null,  age:26 },
  { ref:'RTN-SEED0044', customer:'Madhu Rao',       email:'madhu.rao@example.com',      phone:null,             order:'ORD-11044', sku:'SKU-B0044', item:'Shoulder support brace',        qty:1, reason:'NOT_AS_DESCRIBED', status:'COMPLETED', resolution:'REFUND',       amount:25.00, age:28 },
  { ref:'RTN-SEED0045', customer:'Ashok Verma',     email:'ashok.verma@example.com',    phone:'+91 98765 00045', order:'ORD-11045', sku:'SKU-B0045', item:'Ergonomic wrist rest',         qty:1, reason:'CHANGED_MIND',    status:'COMPLETED', resolution:'REPLACEMENT',  amount:null,  age:29 },
] as const

// Issue descriptions — provided at the time the request was raised
const issueDescriptions: Record<string, string> = {
  'RTN-SEED0001': 'Item arrived with a cracked sole. Customer has shared unboxing photos confirming the damage was present before use.',
  'RTN-SEED0002': 'Customer received a blue carrying bag instead of the grey adjustable stand ordered. Packing slip in the box is for a different order entirely.',
  'RTN-SEED0003': 'Ordered size M as per the size chart. Received size L. The stitched label inside clearly reads "L".',
  'RTN-SEED0004': 'Product listing states "High-resilience memory foam — 8 cm thickness." The delivered cushion is hollow-core and measures 4 cm. It does not match the description.',
  'RTN-SEED0005': 'Customer no longer needs the product. Purchased in error. Item is unused and still in original packaging.',
  'RTN-SEED0006': 'Two heating pads ordered; both arrived with cracked outer casings. Customer has photos of the damage on both units.',
  'RTN-SEED0007': 'Received a neck pillow (grey) instead of the foldable travel pillow. Order number on the packing slip matches but item is incorrect.',
  'RTN-SEED0008': 'Customer ordered UK size 9; received UK size 7. Inner insole confirms size 7.',
  'RTN-SEED0009': 'Glasses arrived with a yellow tint instead of the clear blue-light filter shown in product images. The description says "clear lens".',
  'RTN-SEED0010': 'Customer changed mind within return window. Product unused, still sealed.',
  'RTN-SEED0011': 'Neck pillow has a 5 cm tear in the outer seam. Foam is protruding. Customer noticed immediately after opening.',
  'RTN-SEED0012': 'Band arrived pre-paired to another user\'s account. Factory reset does not remove the pairing. Device is essentially non-functional.',
  'RTN-SEED0013': 'Two sleeves received — one is size M, one is size XL. Customer ordered two size L. Manufacturing defect in packaging.',
  'RTN-SEED0014': 'Listing states "5 mm non-slip surface." Delivered mat is smooth and slides on hardwood. Surface is inconsistent with the description.',
  'RTN-SEED0015': 'Customer bought the board but found no use case for it at home. Unused, fully intact.',
  'RTN-SEED0016': 'Surface crumbles and leaves residue on skin after first use. Customer reports mild irritation. Photos of foam degradation attached.',
  'RTN-SEED0017': 'Kit arrived with one cable missing (USB-C to USB-A) and the velcro strip is non-adhesive. Incomplete and partially defective.',
  'RTN-SEED0018': 'Customer sized up based on the in-store chart; sandals arrived one full size too large. Measurement on sole confirms mismatch.',
  'RTN-SEED0019': 'Purifier makes a continuous rattle at all speed settings. The listing says "whisper-quiet." Customer has video evidence.',
  'RTN-SEED0020': 'Customer tried the earbuds for a week and found them uncomfortable for extended use. Prefers a refund.',
  'RTN-SEED0021': 'Arrived with torn cover and visibly compressed foam. Cushion does not expand after removal from packaging. Unusable.',
  'RTN-SEED0022': 'Received a black plastic stand. Customer ordered the bamboo finish as shown in the main product image. The wood-grain finish is a separate SKU.',
  'RTN-SEED0023': 'Bands are labelled "M/H" but resistance is consistent with light bands. Customer tested against a calibrated set. Likely mislabelled.',
  'RTN-SEED0024': 'Systolic readings are consistently 20–25 mmHg higher than a clinically validated monitor. Customer has parallel readings from both devices.',
  'RTN-SEED0025': 'Customer purchased on impulse. Unused. Requesting store credit to use on a different product.',
  'RTN-SEED0026': 'Arrived with a cracked plastic housing around the UV lamp. The crack was present on delivery — box shows no external damage (internal packaging failure).',
  'RTN-SEED0027': 'Item received is a 5W wireless stand, not the 15W pad listed. Output label on underside confirms 5W. Incorrect item dispatched.',
  'RTN-SEED0028': 'Customer ordered 60 cm mat; received a 45 cm mat. Length difference is visible and confirmed by measurement.',
  'RTN-SEED0029': 'Ingredient list on the tube differs from the listing — the listing claims hyaluronic acid as a key ingredient, the tube does not list it.',
  'RTN-SEED0030': 'Customer realised they already own the same product. Wants to return but contacted us after the standard return window.',
  'RTN-SEED0031': 'Standing mat has a 3 cm gash on the top surface. Customer photographed the damage on delivery day alongside a dated newspaper.',
  'RTN-SEED0032': 'Received a grey pillow instead of the navy blue one ordered. Dispatch label on the outer box matches the customer\'s order number.',
  'RTN-SEED0033': 'Five bands received: two light, two medium, one heavy — customer ordered the standard set of one each. Missing one and duplicates present.',
  'RTN-SEED0034': 'Digital thermometer gives readings 1.8°C above a certified thermometer in controlled conditions. Outside acceptable clinical tolerance.',
  'RTN-SEED0035': 'Customer bought the sleep mask as a gift but the recipient already owns one. Item is unopened.',
  'RTN-SEED0036': 'Both pads arrived with cracked gel cavities. Gel is leaking inside the packaging. Photos provided show the damage clearly.',
  'RTN-SEED0037': 'Received a medium-sized brace; customer ordered large. Order confirmation email and packing slip both show "L". Incorrect item dispatched.',
  'RTN-SEED0038': 'USB cooling fan attachment is incompatible with the customer\'s laptop model. The compatibility list in the listing omits their model.',
  'RTN-SEED0039': 'SpO2 readings are consistently 2–4% lower than the hospital-grade oximeter used for reference. Device is unreliable for the customer\'s medical needs.',
  'RTN-SEED0040': 'Customer purchased for a friend who already received the same item as a gift. Sealed, unused.',
  'RTN-SEED0041': 'Phone holder arrived shattered — both the base and arm are broken. The outer box shows a large impact dent consistent with the internal damage.',
  'RTN-SEED0042': 'Received an 1L bottle instead of the 750ml model ordered. Volume marking on the bottle confirms 1L.',
  'RTN-SEED0043': 'Item is 30 cm × 20 cm but listing states 40 cm × 30 cm. Measurement confirmed by customer. Product does not fit the desk configuration.',
  'RTN-SEED0044': 'Product image on the listing shows adjustable shoulder straps; the delivered brace has fixed velcro only. The listing is misleading.',
  'RTN-SEED0045': 'Customer tried the wrist rest for two weeks and found it aggravated their condition. Physician recommended a firmer support. Preference change.',
}

// Notes for selected requests
const notes: Record<string, string[]> = {
  'RTN-SEED0003': ['Customer reports ordered size M but received size L.'],
  'RTN-SEED0006': ['Customer sent photos — visible crack on the heating element casing.'],
  'RTN-SEED0011': ['Neck pillow arrived with the stitching partially undone on one side.'],
  'RTN-SEED0014': ['Customer states the mat is significantly thinner than listed (8mm vs 15mm advertised).'],
  'RTN-SEED0019': [
    'Air purifier makes an audible rattling noise not mentioned in the listing.',
    'Customer confirmed noise present on both low and high speed settings.',
  ],
  'RTN-SEED0021': [
    'Lumbar pillow arrived with a torn cover and compressed foam.',
    'Replacement cover sent but customer prefers a full refund.',
  ],
  'RTN-SEED0024': [
    'Blood pressure readings consistently 20% higher than a clinically validated device.',
    'Requested calibration certificate — none provided by supplier.',
    'Refund approved pending return of unit.',
  ],
  'RTN-SEED0028': ['Customer insisted size was wrong despite guide confirmation. Case reviewed.'],
  'RTN-SEED0031': ['Damage photos reviewed — clearly post-delivery impact. No courier claim raised.'],
  'RTN-SEED0037': [
    'Wrong size brace dispatched despite correct order records — warehouse error confirmed.',
    'Full refund processed. Correct item reshipped at no charge.',
  ],
  'RTN-SEED0040': [
    'Customer changed mind within 7 days. Within return window.',
    'Refund of £180.00 processed.',
    'Customer confirmed receipt of refund. Case closed.',
  ],
  'RTN-SEED0043': ['Store credit of £32.00 issued to customer account.'],
}

async function main() {
  console.log('🌱  Seeding ReturnDesk database…')

  // 1. Delete existing RTN-SEED* records (notes first to satisfy FK constraint)
  const existing = await prisma.returnRequest.findMany({
    where: { reference: { startsWith: 'RTN-SEED' } },
    select: { id: true },
  })
  if (existing.length > 0) {
    const ids = existing.map(r => r.id)
    await prisma.note.deleteMany({ where: { returnRequestId: { in: ids } } })
    await prisma.returnRequest.deleteMany({ where: { id: { in: ids } } })
    console.log(`🗑️   Removed ${existing.length} old seed records.`)
  }

  // 2. Insert all 45 new records
  for (const r of records) {
    const createdAt = daysAgo(r.age)

    const req = await prisma.returnRequest.create({
      data: {
        reference: r.ref,
        customerName: r.customer,
        customerEmail: r.email,
        customerPhone: r.phone ?? null,
        orderNumber: r.order,
        orderItemId: r.sku,
        itemName: r.item,
        quantity: r.qty,
        reason: r.reason as never,
        status: r.status as never,
        resolution: r.resolution as never,
        refundAmount: r.amount,
        rejectionReason: 'rejectionReason' in r ? (r as never as { rejectionReason: string }).rejectionReason : null,
        issueDescription: issueDescriptions[r.ref] ?? null,
        createdAt,
        updatedAt: createdAt,
      },
    })

    const noteContents = notes[r.ref]
    if (noteContents) {
      for (let i = 0; i < noteContents.length; i++) {
        await prisma.note.create({
          data: {
            returnRequestId: req.id,
            content: noteContents[i],
            createdAt: hoursAfter(createdAt, (i + 1) * 2),
            statusAtCreation: r.status as never,
          },
        })
      }
    }
  }

  // 3. Summary
  const counts = await prisma.returnRequest.groupBy({
    by: ['reason'],
    where: { reference: { startsWith: 'RTN-SEED' } },
    _count: { id: true },
  })
  console.log('✅  Seed complete — reason distribution:')
  counts.forEach(c => console.log(`     ${c.reason}: ${c._count.id}`))

  const statusCounts = await prisma.returnRequest.groupBy({
    by: ['status'],
    where: { reference: { startsWith: 'RTN-SEED' } },
    _count: { id: true },
  })
  console.log('   Status distribution:')
  statusCounts.forEach(c => console.log(`     ${c.status}: ${c._count.id}`))
}

main()
  .catch((e) => { console.error(e); process.exit(1) })
  .finally(() => prisma.$disconnect())
