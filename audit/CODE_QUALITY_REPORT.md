# Rapport qualité du code — GitSkin

Date : 2026-12-04  
Périmètre : architecture, TypeScript, conventions React/Next, tests, maintenabilité.  
Note de maturité qualité proposée : **88/100**.

## 1. Synthèse

| Contrôle | Résultat |
|---|---|
| `npx tsc --noEmit` | **OK** (exit 0) |
| `npm test` | **OK** : 22 fichiers, 133 tests |
| `npm run i18n:check` | **OK** : 9 locales à 100 %, 0 clé manquante |
| `npm run build` | **OK** : build production complet |
| ESLint | **Non installé / non configuré**, aucun script `lint` |
| Tests E2E | Aucun |
| CI | Aucun workflow détecté |
| `any` explicite | Aucun usage de type `any` dans le code applicatif (hors généré) |
| `@ts-ignore` / `@ts-expect-error` | Aucun dans le code applicatif |
| `console.log` / `console.debug` | Aucun |
| TODO/FIXME applicatifs | Aucun (hors règles du scanner de santé) |

## 2. Architecture

### Points forts

- Séparation claire : `app/` (routes), `components/`, `lib/` (domaine), `server/actions/`, `i18n/`, `generated/prisma/`.
- Server Components par défaut ; composants client marqués explicitement `"use client"`.
- Validation Zod centralisée pour les thèmes et les entrées sensibles.
- Prisma comme unique couche d'accès aux données.
- Logique métier testée : schémas, rendu, compatibilité, imports, audit, santé, i18n, SEO, robots, sitemap, redirects.
- Erreurs serveur génériques côté client ; détails conservés côté serveur.
- Pas de duplication majeure identifiée dans les modules récemment audités (SEO, redirects, session).
- 162 fichiers TypeScript/TSX applicatifs, ~29 443 lignes hors client Prisma généré.

### Points de complexité

| Fichier | Lignes | Commentaire |
|---|---:|---|
| `src/components/themes/theme-builder.tsx` | 1 609 | composant très large, plusieurs responsabilités |
| `src/lib/health/scan.ts` | 1 353 | scanner avec de nombreuses règles |
| `src/lib/themes/builtin.ts` | 1 162 | catalogue de données, moins critique |
| `src/components/editor/skin-editor.tsx` | 1 056 | éditeur riche, état complexe |
| `src/lib/audit/analyze.ts` | 1 013 | analyse README/profil |
| `src/lib/themes/animations.ts` | 782 | génération CSS |

Ces fichiers ne sont pas des bugs, mais ils concentrent le risque de régression et méritent des tests supplémentaires avant tout refactor.

## 3. TypeScript et conventions React

- `tsconfig.json` en `strict`.
- Aucun `any` explicite dans le code applicatif.
- Quelques `eslint-disable-next-line` (17 occurrences, principalement `@next/next/no-img-element` et `react-hooks/exhaustive-deps`) alors qu'ESLint n'est pas installé : ces commentaires sont inertes aujourd'hui.
- Les images Markdown utilisent `<img>` plutôt que `next/image` : choix assumé pour des URLs arbitraires et des badges distants ; à documenter dans la configuration lint si elle est ajoutée.
- Les Server Actions utilisent `requireUser()` / validation d'entrée ; pas d'autorisation uniquement côté client.
- Gestion des erreurs : `try/catch` sur les appels DB critiques, messages génériques, `catch(() => undefined)` pour les suppressions non bloquantes.

## 4. Tests

- **133 tests** couvrant : schémas de skin, audit, santé, compatibilité, thèmes intégrés, animations, rendu, mixer, application, site, i18n, liens, sitemap, SEO, robots, diff, redirects, Markdown.
- Tests exécutés réellement le 2026-12-04 : `22 passed (22)`, `133 passed (133)`.
- Les tests sont rapides (~2,2 s) et ne nécessitent pas de base de données pour la majorité.
- **Non couvert** : parcours OAuth complet, dashboard authentifié, export ZIP avec session, import IA, E2E navigateur, accessibilité automatisée en CI.

## 5. Corrections de qualité réalisées

| Fichier | Problème | Correction |
|---|---|---|
| `src/lib/seo.ts` | duplication des URLs/JSON-LD | source unique + builders testés |
| `src/lib/redirects.ts` | validation naïve de `next` | helper pur, testé, réutilisé |
| `src/lib/session-cookie.ts` | format de jeton non validé | validation partagée edge/node |
| `src/lib/rate-limit.ts` | Map sans purge | purge + cap mémoire |
| `src/server/actions/*` | erreurs techniques exposées | messages génériques |
| `src/lib/themes/io.ts` | entrées de repo/branche non validées | regex, refus `..`, sanitization |
| `next.config.ts` | headers dispersés/absents | configuration centralisée |
| `src/lib/markdown/demote-h1.ts` | H1 dupliqué dans les README | plugin rehype testé |

## 6. Dettes et recommandations

1. **P2 — Installer ESLint** avec `eslint-config-next`, un script `npm run lint`, et supprimer ou justifier les commentaires `eslint-disable` inertes. Vérifier d'abord la compatibilité avec Next 15.5 et React 19.
2. **P2 — Ajouter une CI** (GitHub Actions) : `npm ci`, `typecheck`, `test`, `build`, `audit --omit=dev`. Aucun workflow n'existe aujourd'hui.
3. **P2 — Ajouter des tests E2E** Playwright pour : login mocké, protection `/dashboard`, export ZIP, import de thème invalide, parcours d'application d'un thème.
4. **P3 — Découper progressivement `theme-builder.tsx`** en sous-composants + hooks, sans changer le comportement, avec tests de non-régression.
5. **P3 — Mesurer la couverture** (`vitest --coverage`) et fixer un seuil sur les modules critiques (`seo`, `redirects`, `session`, `themes/io`).
6. **P3 — Nettoyer les clés i18n inutilisées** signalées par `i18n:check` (25 clés) après validation produit.
7. **P3 — Documenter les conventions** de Server Actions et de validation dans `ARCHITECTURE.md`.

## 7. Justification de la note 88/100

**Points forts** : TypeScript strict, 133 tests passants, build et i18n verts, architecture lisible, validation centralisée, pas de `any`/`ts-ignore` applicatif.

**Retenues** : pas d'ESLint, pas de CI, pas d'E2E, composants très volumineux, couverture non mesurée, commentaires lint inertes.
