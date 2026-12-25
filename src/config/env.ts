export const env = {
  apiBaseUrl:
    import.meta.env.VITE_API_BASE_URL?.replace(/\/+$/, '') ||
    'http://localhost:3000/api/v1',
  authMode: (import.meta.env.VITE_AUTH_MODE as 'auto' | 'cookie' | 'bearer') || 'auto',
  uploadFieldName: import.meta.env.VITE_UPLOAD_FIELD_NAME || 'file',
} as const
