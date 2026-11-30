const bundledExtractedImages: Record<string, string> =
  typeof import.meta.glob === 'function'
    ? import.meta.glob<string>('./extracted/*.png', { eager: true, import: 'default' })
    : {};

const ALIAS_TO_FILENAME: Record<string, string> = {
  'image_7e6b7fab.png': 'banner-hero-brainrot.png',
};

/**
 * Resolves root-relative local asset paths (e.g. "/assets/extracted/mkt-01-headless.png"
 * or legacy "/assets/aistudio/image_7e6b7fab.png") to Vite-bundled asset URLs in production
 * so all images work reliably on static hosts like Vercel without missing files.
 * External URLs (e.g. https://tr.rbxcdn.com/...) pass through untouched.
 */
export function resolveBundledAsset(src?: string): string | undefined {
  if (!src) return src;
  if (src.startsWith('http://') || src.startsWith('https://') || src.startsWith('data:') || src.startsWith('blob:')) {
    return src;
  }

  const cleanPath = src.split('?')[0].split('#')[0];
  const segments = cleanPath.split('/').filter(Boolean);
  const rawFilename = segments[segments.length - 1];
  if (!rawFilename) return src;

  const mappedFilename = ALIAS_TO_FILENAME[rawFilename] ?? rawFilename;
  const directHit = bundledExtractedImages[`./extracted/${mappedFilename}`];
  if (directHit) return directHit;

  const lower = mappedFilename.toLowerCase();
  for (const [key, value] of Object.entries(bundledExtractedImages)) {
    if (key.toLowerCase().endsWith(`/${lower}`)) {
      return value;
    }
  }

  return src;
}
