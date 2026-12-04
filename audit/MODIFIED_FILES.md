# Fichiers créés ou modifiés pendant l'audit

> Le dépôt ne contient qu'un `README.md` suivi ; tout le reste est non suivi. Cette liste est donc reconstituée à partir des interventions de l'audit, et non d'un diff Git complet. Les fichiers générés (`src/generated/prisma/`, `.next/`, `i18n-report.json`) ne sont pas listés.

## SEO / métadonnées / indexation

- `src/lib/seo.ts`
- `src/lib/seo.test.ts`
- `src/components/seo/json-ld.tsx`
- `src/app/layout.tsx`
- `src/app/page.tsx`
- `src/app/docs/page.tsx`
- `src/app/login/page.tsx`
- `src/app/s/[slug]/page.tsx`
- `src/app/theme/[slug]/page.tsx`
- `src/app/dashboard/layout.tsx`
- `src/app/robots.ts`
- `src/app/robots.test.ts`
- `src/app/sitemap.ts`
- `src/app/sitemap.test.ts`
- `src/lib/markdown/demote-h1.ts`
- `src/components/markdown.tsx`

## Sécurité

- `src/lib/redirects.ts`
- `src/lib/redirects.test.ts`
- `src/lib/request-ip.ts`
- `src/lib/session-cookie.ts`
- `src/lib/session.ts`
- `src/middleware.ts`
- `src/lib/rate-limit.ts`
- `src/app/api/auth/github/route.ts`
- `src/app/api/auth/github/callback/route.ts`
- `src/app/api/ai/readme/route.ts`
- `src/app/api/themes/[id]/export/route.ts`
- `src/lib/themes/io.ts`
- `src/server/actions/audit.ts`
- `src/server/actions/health.ts`
- `src/server/actions/themes.ts`
- `next.config.ts`
- `package.json`
- `package-lock.json`

## Accessibilité / styles

- `src/app/globals.css`
- `src/components/ui/button.tsx`

## Livrables d'audit

- `audit/INITIAL_AUDIT.md`
- `audit/SEO_REPORT.md`
- `audit/SECURITY_REPORT.md`
- `audit/PERFORMANCE_REPORT.md`
- `audit/CODE_QUALITY_REPORT.md`
- `audit/ACCESSIBILITY_REPORT.md`
- `audit/FINAL_REPORT.md`
- `audit/MODIFIED_FILES.md`
- `audit/VALIDATION_COMMANDS.md`
- `audit/HUMAN_ACTIONS.md`
- `audit/DEPLOYMENT_CHECKLIST.md`

## Fichiers de test temporaires

- `public/csp-test.html` : créé pour un test CSP, **supprimé** avant la build finale.
- `.lighthouse-*.json`, `.audit-audit.json` : artefacts locaux de mesure, supprimés après extraction des résultats.

## Non modifiés volontairement

- `prisma/schema.prisma` et toute migration / donnée.
- Flux d'authentification (hors validation de redirection et format de jeton).
- Design, contenus, fonctionnalités et architecture.
- `AUTH_SECRET` (voir `SECURITY_REPORT.md`).
- Aucun commit, push ou déploiement.
