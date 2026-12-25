import { getInitials } from '@/utils/format'
import { cn } from '@/utils/cn'

interface UserAvatarProps {
  name?: string
  src?: string
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

const SIZE_CLASSES = {
  sm: 'h-7 w-7 text-xs',
  md: 'h-9 w-9 text-xs',
  lg: 'h-12 w-12 text-sm',
}

export function UserAvatar({ name, src, size = 'md', className }: UserAvatarProps) {
  if (src) {
    return (
      <img
        src={src}
        alt={name || 'User avatar'}
        className={cn('rounded-full object-cover ring-1 ring-slate-200', SIZE_CLASSES[size], className)}
      />
    )
  }

  return (
    <div
      aria-label={name || 'User'}
      className={cn(
        'flex shrink-0 items-center justify-center rounded-full bg-indigo-100 font-semibold text-indigo-700',
        SIZE_CLASSES[size],
        className,
      )}
    >
      {getInitials(name)}
    </div>
  )
}
