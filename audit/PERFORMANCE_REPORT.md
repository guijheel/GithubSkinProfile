# Rapport performance — GitSkin

Date : 2026-12-04  
Méthode : build production locale (`APP_URL=https://gitskin.example npm run build`), serveur `next start` sur `localhost:3210`, Lighthouse 13.7.0, Chrome headless 158, réseau simulé Lighthouse par défaut.  
Note de maturité performance proposée : **93/100**.

## 1. Résultats mesurés

### Dernier passage complet (landing `/`)

| Métrique | Valeur |
|---|---|
| Performance | **96/100** |
| FCP | 1,9 s |
| LCP | 1,9 s |
| TBT | 140 ms |
| CLS | 0,000 |
| Poids total | ~576 KiB |
| First Load JS (build) | 289 KiB pour `/` |
| Shared JS | 103 KiB |
| Réponse serveur | ~48–50 ms |

Un passage précédent, même build fonctionnel, donnait 96/100 avec LCP 1,2 s et TBT 210 ms. La variance CPU/réseau du poste est réelle ; les deux passages respectent les seuils LCP ≤ 2,5 s et CLS ≤ 0,1.

### Core Web Vitals

| Métrique | Objectif | Mesuré | Statut |
|---|---|---|---|
| LCP | ≤ 2,5 s | 1,2–1,9 s | OK (labo) |
| CLS | ≤ 0,1 | 0,000–0,001 | OK |
| INP | ≤ 200 ms | non mesuré | Limite : Lighthouse labo ne fournit pas l'INP terrain |
| TBT (proxy labo) | — | 140–210 ms | Acceptable |

## 2. Diagnostics Lighthouse

- **`unused-javascript`** : ~81 KiB d'économie estimée. Le bundle de la landing embarque des composants client et `framer-motion`.
- **Images non dimensionnées** : badges README distants (`capsule-render`, `streak-stats`, `shields.io`, etc.) sans `width`/`height` complets. Le CLS reste à 0 grâce au chargement tardif et aux conteneurs, mais l'attribut `unsized-images` est signalé.
- **Travail du thread principal** : ~2,5 s cumulés lors d'un passage, avec des longues tâches de 216 ms, 143 ms et 130 ms.
- **Cache** : `cache-insight` et `image-delivery-insight` signalent des gains possibles, principalement sur les ressources distantes non contrôlées.
- **Aucune opportunité bloquante** : pas de ressource render-blocking majeure, pas de compression manquante, réponse serveur rapide.
- **Erreurs console** : 4, toutes causées par des widgets externes :
  - `github-profile-trophy.vercel.app` → 402 ;
  - `github-readme-activity-graph.vercel.app` → 402 ;
  - `github-readme-stats.vercel.app` (2 URLs) → 503.
  Ces erreurs ne viennent pas du code applicatif et ne peuvent pas être corrigées côté serveur.

## 3. Ce qui a été vérifié dans le code

### React / Next.js

- App Router et Server Components par défaut.
- Pas de `useEffect` de fetch redondant identifié dans les composants publics.
- `next/font` pour Inter avec `display: swap` (pas de requête Google Fonts au runtime).
- Images distantes déclarées dans `next.config.ts` via `remotePatterns`.
- `framer-motion` utilisé pour les animations marketing ; `prefers-reduced-motion` respecté sur les animations ciblées et le scroll global.
- Pas de hydration mismatch observé dans les erreurs console.

### Cache et assets

- `/branding/:path*` : `Cache-Control: public, max-age=31536000, immutable`.
- Assets Next : hashés et servis avec cache long par Next.
- `sitemap.xml` : revalidation 1 h.
- Headers de sécurité ajoutés sans dégrader le cache des assets.

### Corrections utiles à la performance

- Suppression d'`@octokit/rest` et `openssl` : moins de paquets installés et de surface de dépendances (impact bundle nul car non importés, mais installation plus légère).
- Pas de nouvelle dépendance ajoutée pour l'audit.
- CSP appliquée en production uniquement : pas d'impact sur le HMR.

## 4. Ce qui n'a pas été fait

- Pas de test sur URL publique, CDN ou Vercel : les chiffres sont locaux.
- Pas de données CrUX / Search Console : pas d'INP terrain.
- Pas de test de charge, pas de profiling React DevTools exhaustif.
- Pas de modification du design ni des composants pour “gagner” artificiellement des points.
- Pas de suppression des widgets externes : ils font partie du contenu de démonstration.

## 5. Recommandations classées

1. **P2** — Charger les composants lourds de la landing en `dynamic()` lorsque c'est possible sans changer le rendu initial.
2. **P2** — Ajouter des dimensions ou un `aspect-ratio` aux images Markdown distantes connues ; conserver un fallback pour les URLs arbitraires.
3. **P3** — Mettre en place un proxy/cache d'images pour les badges README, afin de maîtriser cache, disponibilité et poids.
4. **P3** — Mesurer l'INP réel via PageSpeed Insights/CrUX après déploiement.
5. **P3** — Ajouter un budget de performance CI (Lighthouse CI) avec seuils LCP/TBT/CLS.

## 6. Justification de la note 93/100

**Points forts** : LCP et CLS largement dans les seuils, serveur rapide, 96/100 Lighthouse, pas de blocking resource, cache assets correct.

**Retenues** : ~81 KiB de JS inutilisé, images distantes non dimensionnées, TBT perfectible, aucune mesure terrain, dépendance à des widgets externes parfois en 402/503.
