import { type ReturnReason, REASON_LABELS } from '@/lib/types'

// Frido chip style: blue-soft background, blue-mid text
export function ReasonBadge({ reason }: { reason: ReturnReason }) {
  return (
    <span className="inline-block bg-[#eaf2fc] text-[#4674ad] rounded-[4px] px-1.5 py-0.5 text-xs font-medium leading-tight">
      {REASON_LABELS[reason]}
    </span>
  )
}
