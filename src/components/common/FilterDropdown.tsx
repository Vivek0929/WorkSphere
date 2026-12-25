import type { SelectOption } from '@/types/common'
import { cn } from '@/utils/cn'

interface FilterDropdownProps {
  label?: string
  value: string
  onChange: (value: string) => void
  options: SelectOption[]
  allLabel?: string
  className?: string
}

export function FilterDropdown({
  label,
  value,
  onChange,
  options,
  allLabel = 'All',
  className,
}: FilterDropdownProps) {
  return (
    <div className={cn('flex items-center gap-2', className)}>
      {label && <span className="text-xs font-medium text-slate-500 whitespace-nowrap">{label}</span>}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={label || 'Filter'}
        className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
      >
        <option value="">{allLabel}</option>
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  )
}
