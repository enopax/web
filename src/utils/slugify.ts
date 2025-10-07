/**
 * Slugify a string to make it URL-safe
 * Replaces special characters, converts to lowercase, and uses underscores
 */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    // Replace German umlauts
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    // Replace French accents
    .replace(/[éèêë]/g, 'e')
    .replace(/[àâãåá]/g, 'a')
    .replace(/[ìîï]/g, 'i')
    .replace(/[òôõøó]/g, 'o')
    .replace(/[ùûú]/g, 'u')
    .replace(/ç/g, 'c')
    .replace(/ñ/g, 'n')
    // Replace non-alphanumeric characters with underscores
    .replace(/[^a-z0-9]+/g, '_')
    // Remove consecutive underscores
    .replace(/_+/g, '_')
    // Remove leading/trailing underscores
    .replace(/^_|_$/g, '')
}
