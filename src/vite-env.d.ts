/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_APP_TITLE: string;
  readonly VITE_APP_VERSION: string;
  readonly VITE_CONFIG: string;
  readonly VITE_CONFIG_PATH: string;
  readonly VITE_IP_API_URL: string;
  readonly VITE_DEFAULT_TIMEOUT: string;
  readonly VITE_DEBUG: string;
  readonly VITE_ENABLE_CONSOLE_LOG: string;
  readonly VITE_ENABLE_PERFORMANCE_MONITORING: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
