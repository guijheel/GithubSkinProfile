/**
 * Content Security Policy for application pages (contract 2.A).
 *
 * The policy is nonce based, per request, and produced in the middleware so a
 * fresh nonce is available to Next's inline bootstrap scripts. Theme sites are
 * a separate document (contract 2.B) and carry their own meta policy.
 */
export type CspOptions = {
  /** React needs eval in development; production must never allow it. */
  isDev?: boolean;
  /** Optional collector, enabled with `CSP_REPORT_URI`. */
  reportUri?: string;
};

export function buildCsp(nonce: string, options: CspOptions = {}) {
  const directives = [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "frame-ancestors 'self'",
    "form-action 'self' https://github.com",
    [
      "script-src 'self'",
      `'nonce-${nonce}'`,
      // Lets Next load its own chunks without listing every hash; a strict
      // nonce stays the only way to run an inline script.
      "'strict-dynamic'",
      options.isDev ? "'unsafe-eval'" : "",
    ]
      .filter(Boolean)
      .join(" "),
    // Required by the theme preview: srcdoc documents inherit this policy and
    // style themselves with inline <style> blocks.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    "connect-src 'self'",
    "media-src 'self' https:",
    "frame-src 'self'",
    "upgrade-insecure-requests",
  ];

  if (options.reportUri) directives.push(`report-uri ${options.reportUri}`);

  return directives.join("; ");
}

export const CSP_HEADER = "Content-Security-Policy";
export const CSP_REPORT_ONLY_HEADER = "Content-Security-Policy-Report-Only";

/** Report-only mode keeps the policy observable before it is enforced. */
export function cspHeaderName(reportOnly: boolean) {
  return reportOnly ? CSP_REPORT_ONLY_HEADER : CSP_HEADER;
}

/**
 * Theme previews are self-contained documents: no script, no network beyond
 * https images, no forms and no base tag.
 */
export const THEME_SITE_CSP =
  "default-src 'none'; style-src 'unsafe-inline'; img-src data: https:; font-src data:; base-uri 'none'; form-action 'none'";
