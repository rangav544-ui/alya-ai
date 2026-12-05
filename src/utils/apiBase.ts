export const DEFAULT_CLOUD_BACKEND =
  'https://ais-pre-26n27oygybnxtg5bokclfy-575027447406.asia-southeast1.run.app';

export function isRunningInNativeShell(): boolean {
  if (typeof window === 'undefined') return false;
  const proto = window.location.protocol;
  const host = window.location.hostname;
  return (
    proto === 'capacitor:' ||
    proto === 'file:' ||
    (host === 'localhost' && !window.location.port)
  );
}

export function getApiUrl(apiPath: string, customServerUrl?: string): string {
  const cleanPath = apiPath.startsWith('/') ? apiPath : `/${apiPath}`;
  const trimmed = (customServerUrl || '').trim().replace(/\/+$/, '');
  if (trimmed) {
    return `${trimmed}${cleanPath}`;
  }
  if (isRunningInNativeShell()) {
    return `${DEFAULT_CLOUD_BACKEND}${cleanPath}`;
  }
  return cleanPath;
}
