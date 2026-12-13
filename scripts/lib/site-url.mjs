/**
 * The site's public origin for canonical and hreflang links, sitemap.xml and
 * robots.txt: SITE_URL (e.g. https://kolibrischool.ca), else the production
 * domain Vercel sets in VERCEL_PROJECT_PRODUCTION_URL. Throws on a malformed
 * or non-https value, so a typo fails the build instead of publishing broken
 * links.
 * @param {Record<string, string | undefined>} env usually process.env
 * @returns {string | undefined} the origin without a trailing slash
 */
export function resolveSiteUrl(env) {
  const raw =
    env.SITE_URL ||
    (env.VERCEL_PROJECT_PRODUCTION_URL &&
      `https://${env.VERCEL_PROJECT_PRODUCTION_URL}`);
  if (!raw) return undefined;

  let url;
  try {
    url = new URL(raw);
  } catch {
    throw new Error(`Site address "${raw}" is not a valid URL.`);
  }
  if (url.protocol !== "https:") {
    throw new Error(`Site address "${raw}" must start with https://`);
  }
  return url.origin;
}
