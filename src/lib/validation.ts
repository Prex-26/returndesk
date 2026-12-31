import { z } from 'zod'

// ---------------------------------------------------------------------------
// Reusable enum schemas — kept in sync with the Prisma schema
// ---------------------------------------------------------------------------

export const ReturnReasonSchema = z.enum([
  'DAMAGED',
  'WRONG_ITEM',
  'SIZE_ISSUE',
  'NOT_AS_DESCRIBED',
  'CHANGED_MIND',
])

export const ReturnStatusSchema = z.enum([
  'OPEN',
  'IN_REVIEW',
  'APPROVED',
  'REJECTED',
  'COMPLETED',
])

export const ResolutionSchema = z.enum(['REFUND', 'REPLACEMENT', 'STORE_CREDIT'])

// ---------------------------------------------------------------------------
// Request schemas
// ---------------------------------------------------------------------------

export const CreateRequestSchema = z.object({
  customerName: z.string().min(1, 'Customer name is required'),
  customerEmail: z.string().email('Invalid email format').min(1, 'Email is required'),
  customerPhone: z.string().min(1, 'Phone number is required'),
  orderNumber: z.string().min(1, 'Order number is required'),
  orderItemId: z.string().min(1, 'Order item ID is required'),
  itemName: z.string().min(1, 'Item name is required'),
  quantity: z
    .number()
    .int('Quantity must be a whole number')
    .positive('Quantity must be greater than zero'),
  reason: ReturnReasonSchema,
  issueDescription: z.string().optional(),
})

export type CreateRequestInput = z.infer<typeof CreateRequestSchema>

// PATCH allows any subset of editable fields; nullable fields can be cleared.
export const UpdateRequestSchema = z
  .object({
    customerName: z.string().min(1, 'Customer name cannot be empty').optional(),
    customerEmail: z.string().email('Invalid email format').nullable().optional(),
    customerPhone: z.string().nullable().optional(),
    orderNumber: z.string().min(1, 'Order number cannot be empty').optional(),
    orderItemId: z.string().min(1, 'Order item ID cannot be empty').optional(),
    itemName: z.string().min(1, 'Item name cannot be empty').optional(),
    quantity: z
      .number()
      .int('Quantity must be a whole number')
      .positive('Quantity must be greater than zero')
      .optional(),
    reason: ReturnReasonSchema.optional(),
    issueDescription: z.string().nullable().optional(),
  })
  .refine((d) => Object.keys(d).length > 0, {
    message: 'At least one field must be provided.',
  })

export type UpdateRequestInput = z.infer<typeof UpdateRequestSchema>

// Status transition — resolution and refundAmount are only meaningful for APPROVED.
export const TransitionSchema = z.object({
  status: z.enum(['IN_REVIEW', 'APPROVED', 'REJECTED', 'COMPLETED']),
  resolution: ResolutionSchema.optional(),
  refundAmount: z
    .number()
    .positive('Refund amount must be greater than zero')
    .optional(),
})

export type TransitionInput = z.infer<typeof TransitionSchema>

export const AddNoteSchema = z.object({
  content: z.string().min(1, 'Note content is required'),
})

export type AddNoteInput = z.infer<typeof AddNoteSchema>

// ---------------------------------------------------------------------------
// List / search
// ---------------------------------------------------------------------------

// Allowlisted sortable fields — prevents SQL injection via orderBy.
const SortableField = z.enum([
  'createdAt',
  'updatedAt',
  'reference',
  'customerName',
  'orderNumber',
  'itemName',
  'status',
  'reason',
])

const ISODate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Must be YYYY-MM-DD')

export const ListRequestsSchema = z.object({
  q: z.string().optional(),
  status: ReturnStatusSchema.optional(),
  reason: ReturnReasonSchema.optional(),
  sortBy: SortableField.optional().default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
  page: z.coerce.number().int().positive().optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).optional().default(20),
  // Optional date range — used by analytics drill-through links
  createdFrom: ISODate.optional(),
  createdTo: ISODate.optional(),
})

export type ListRequestsQuery = z.infer<typeof ListRequestsSchema>

// ---------------------------------------------------------------------------
// Error helper: format the first Zod issue into a readable string
// ---------------------------------------------------------------------------

export function formatZodError(error: z.ZodError): string {
  const first = error.issues[0]
  const path = first.path.length > 0 ? `${first.path.join('.')}: ` : ''
  return `${path}${first.message}`
}
