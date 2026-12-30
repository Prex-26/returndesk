import { type ReturnStatus, STATUS_LABELS } from '@/lib/types'

// Colours match Frido's status palette exactly
const styles: Record<ReturnStatus, string> = {
  OPEN:       'bg-[#eaf2fc] text-[#307fe2] ring-[#307fe2]/20',
  IN_REVIEW:  'bg-[#fbeedd] text-[#b35f14] ring-[#e07a1f]/20',
  APPROVED:   'bg-[#d8ffd9] text-[#075b08] ring-[#159616]/20',
  REJECTED:   'bg-[#ffe9e8] text-[#9f130b] ring-[#dc3634]/20',
  COMPLETED:  'bg-[#f0f0f0] text-[#636363] ring-[#9d9d9d]/20',
}

export function StatusBadge({ status }: { status: ReturnStatus }) {
  return (
    <span className={`inline-flex items-center rounded-[4px] px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${styles[status]}`}>
      {STATUS_LABELS[status]}
    </span>
  )
}
