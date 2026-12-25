/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string
  readonly VITE_AUTH_MODE?: 'auto' | 'cookie' | 'bearer'
  readonly VITE_UPLOAD_FIELD_NAME?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
