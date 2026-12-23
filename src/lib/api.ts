const DEFAULT_REMOTE_API_ORIGIN = 'https://coching-app-tawny.vercel.app';

interface CapacitorWindow {
  Capacitor?: {
    isNativePlatform?: () => boolean;
  };
}

/**
 * Returns the backend base URL for API requests.
 * - On web/PWA/dev server, uses same-origin relative URLs ('').
 * - Inside a Capacitor Android/iOS APK (where localhost serves only static dist/),
 *   routes /api/* requests to the live Vercel backend.
 */
export function getApiBaseUrl(): string {
  const envBase = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');
  if (envBase) return envBase;

  if (typeof window !== 'undefined') {
    const { protocol, hostname, port } = window.location;
    const isCapacitorNative =
      Boolean((window as CapacitorWindow).Capacitor?.isNativePlatform?.()) ||
      protocol === 'capacitor:' ||
      protocol === 'ionic:' ||
      protocol === 'file:';

    const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
    const isAndroid = /android/i.test(ua);
    const isAndroidWebView = isAndroid && /;\s*wv\)/i.test(ua);

    // Default Capacitor Android WebView origin is https://localhost (with no port)
    const isCapacitorLocalOrigin =
      isAndroidWebView ||
      (isAndroid &&
        (protocol === 'https:' || protocol === 'http:') &&
        hostname === 'localhost' &&
        !port);

    if (isCapacitorNative || isCapacitorLocalOrigin) {
      return DEFAULT_REMOTE_API_ORIGIN;
    }
  }

  return '';
}

export function apiUrl(path: string): string {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${getApiBaseUrl()}${cleanPath}`;
}
