/**
 * If an error response body is a Blob that holds JSON (for blob downloads),
 * replace it with the parsed object so normalizeApiError can read the message.
 */
export async function parseBlobErrorBody(error: unknown): Promise<void> {
  if (typeof error !== 'object' || error === null) return
  const response = (error as { response?: { data?: unknown } }).response
  if (!response) return
  const data = response.data
  if (typeof Blob === 'undefined' || !(data instanceof Blob)) return
  // File responses are not error bodies. Only parse JSON blobs.
  if (data.type && data.type.includes('json')) {
    // continue
  } else if (data.type && data.type.startsWith('text/')) {
    // continue
  } else if (data.size === 0 || data.size > 1024 * 1024) {
    return
  }

  try {
    const text = await data.text()
    if (!text.trim()) return
    const parsed = JSON.parse(text) as unknown
    if (typeof parsed === 'object' && parsed !== null) {
      response.data = parsed
    }
  } catch {
    // Not JSON: leave the Blob as is.
  }
}
