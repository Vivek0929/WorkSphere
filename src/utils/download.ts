export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}

export function extractFilenameFromDisposition(
  headerValue?: string | null,
  fallback = 'download',
): string {
  if (!headerValue) return fallback
  const match = /filename\*?=(?:UTF-8'')?"?([^";\n]+)"?/i.exec(headerValue)
  if (match?.[1]) {
    try {
      return decodeURIComponent(match[1].trim())
    } catch {
      return match[1].trim()
    }
  }
  return fallback
}
