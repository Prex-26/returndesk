import { type ReturnStatus, STATUS_LABELS } from '@/lib/types'
import { Circle, AlertCircle, CheckCircle2, XCircle, CheckCircle } from 'lucide-react'
import { type LucideIcon } from 'lucide-react'

const config: Record<ReturnStatus, { icon: LucideIcon; cls: string }> = {
  OPEN:       { icon: Circle,        cls: 'bg-[#eaf2fc] text-[#307fe2]'           },
  IN_REVIEW:  { icon: AlertCircle,   cls: 'bg-[#fbeedd] text-[#b35f14]'           },
  APPROVED:   { icon: CheckCircle2,  cls: 'bg-[#d8ffd9] text-[#075b08]'           },
  REJECTED:   { icon: XCircle,       cls: 'bg-[#ffe9e8] text-[#9f130b]'           },
  COMPLETED:  { icon: CheckCircle,   cls: 'bg-[#f0f0f0] text-[#636363]'           },
}

export function StatusBadge({ status }: { status: ReturnStatus }) {
  const { icon: Icon, cls } = config[status]
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${cls}`}>
      <Icon className="h-3 w-3 flex-shrink-0" />
      {STATUS_LABELS[status]}
    </span>
  )
}
