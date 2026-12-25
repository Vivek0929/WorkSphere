import { useRef, useState } from 'react'
import { FileUp, X, FileText } from 'lucide-react'
import { formatFileSize } from '@/utils/format'
import { cn } from '@/utils/cn'

interface FileUploaderProps {
  accept?: string
  maxSizeMb?: number
  file: File | null
  onFileSelect: (file: File | null) => void
  label?: string
  hint?: string
  progress?: number
}

export function FileUploader({
  accept,
  maxSizeMb = 25,
  file,
  onFileSelect,
  label = 'Select or drop a file',
  hint,
  progress,
}: FileUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragOver, setDragOver] = useState(false)
  const [validationError, setValidationError] = useState<string | null>(null)

  const validateAndSet = (selected: File | null) => {
    setValidationError(null)
    if (!selected) {
      onFileSelect(null)
      return
    }
    if (selected.size > maxSizeMb * 1024 * 1024) {
      setValidationError(`File exceeds the ${maxSizeMb} MB size limit.`)
      return
    }
    onFileSelect(selected)
  }

  return (
    <div className="flex flex-col gap-2">
      <div
        onDragOver={(e) => {
          e.preventDefault()
          setDragOver(true)
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragOver(false)
          const dropped = e.dataTransfer.files?.[0] ?? null
          validateAndSet(dropped)
        }}
        onClick={() => inputRef.current?.click()}
        className={cn(
          'flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-8 text-center transition-colors',
          dragOver
            ? 'border-indigo-500 bg-indigo-50/50'
            : 'border-slate-200 bg-slate-50/50 hover:border-indigo-300 hover:bg-slate-50',
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          className="hidden"
          onChange={(e) => validateAndSet(e.target.files?.[0] ?? null)}
        />
        <FileUp className="mb-2 h-8 w-8 text-indigo-500" />
        <p className="text-sm font-medium text-slate-800">{label}</p>
        <p className="mt-1 text-xs text-slate-500">
          {hint || `Max file size ${maxSizeMb} MB`}
        </p>
      </div>

      {validationError && <p className="text-xs font-medium text-red-600">{validationError}</p>}

      {file && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <FileText className="h-4 w-4 shrink-0 text-indigo-600" />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-slate-800">{file.name}</p>
              <p className="text-xs text-slate-500">{formatFileSize(file.size)}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => validateAndSet(null)}
            aria-label="Remove file"
            className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {typeof progress === 'number' && progress > 0 && progress < 100 && (
        <div className="w-full overflow-hidden rounded-full bg-slate-100 h-2">
          <div
            className="h-full bg-indigo-600 transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}
    </div>
  )
}
