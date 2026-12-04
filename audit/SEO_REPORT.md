# Rapport SEO — GitSkin

Date : 2026-12-04  
Score Lighthouse SEO mesuré : **100/100** (Lighthouse 13.7.0, Chrome headless 158, build production locale).  
Note de maturité SEO proposée : **92/100** (voir justification en fin de rapport).

## 1. Synthèse

| Contrôle | Résultat | Preuve |
|---|---|---|
| Title unique | OK | `/`, `/docs`, `/login` vérifiés |
| Meta description | OK | landing + docs |
| Canonical | OK | `/` et `/docs` |
| Open Graph | OK | 9 balises `og:*` sur `/` |
| Twitter Card | OK | 4 balises `twitter:*` sur `/` |
| Robots meta | OK | `index, follow` public, `noindex, nofollow` login |
| `lang` | OK | `en` pour le rendu par défaut sans cookie |
| H1 unique | OK | 1 H1 sur `/`, `/docs`, `/login` |
| Sitemap | OK | `/` et `/docs` (aucune donnée publique en base locale) |
| robots.txt | OK | `/dashboard` et `/api` exclus |
| JSON-LD | OK | 6 blocs sur la landing, JSON valide |
| Hreflang | Non applicable | une seule URL par langue (cookie), voir §6 |
| Breadcrumbs | Non applicable | pas de fil d'Ariane visible ; aucun schema inventé |

## 2. Métadonnées par page

### `/`

- Title : `GitSkin — Your GitHub. Your Identity.`
- Description : `Design your GitHub profile visually, preview it live, and publish a polished README in one click. Open source and built for developers.`
- Canonical : `https://gitskin.example` (équivalent à `/`)
- Robots : `index, follow`
- OG/Twitter : image `1200×630`, `summary_large_image`.

### `/docs`

- Title : `Documentation — setup, OAuth and self-hosting · GitSkin`
- Canonical : `https://gitskin.example/docs`
- Robots : `index, follow`
- Contenu technique rendu côté serveur, H1 unique.

### `/login`

- Title : `Sign in to GitSkin`
- Robots : `noindex, nofollow`
- Page exclue du sitemap.
- Le middleware redirige `/dashboard` vers `/login?next=...`.

### Pages dynamiques `/s/[slug]` et `/theme/[slug]`

- Metadata générée côté serveur avec canonical et OG.
- `noindex` si la ressource n'est pas publique.
- **Non testées avec une vraie skin/thème** : la base locale contient 0 skin publique et 0 thème public.

## 3. Indexation

### robots.txt observé

```txt
User-Agent: *
Allow: /
Disallow: /dashboard
Disallow: /api

Sitemap: https://gitskin.example/sitemap.xml
```

- Previews Vercel (`VERCEL_ENV=preview`) : `X-Robots-Tag: noindex, nofollow`.
- `localhost` et previews bloqués par la logique robots.
- `/dashboard/*` et `/api/*` : `X-Robots-Tag: noindex, nofollow`.
- `/login` reste crawlable mais `noindex` (permet de lire le noindex).

### Sitemap observé

```xml
<loc>https://gitskin.example/</loc>
<loc>https://gitskin.example/docs</loc>
```

- Généré dynamiquement (`src/app/sitemap.ts`), revalidation 1 h.
- Ajoute les skins et thèmes publics lorsque la base en contient.
- `lastModified` réel pour les ressources dynamiques ; fallback si la DB est indisponible.
- Aucune route privée, aucun `/login`, aucune API.

## 4. Données structurées

Schémas émis uniquement lorsqu'ils correspondent à des faits réels :

- `Organization` + `WebSite` (graphe global) ;
- `SoftwareApplication` (landing) ;
- `FAQPage` (FAQ visible) ;
- `TechArticle` (documentation).

Aucun `Product`, `Offer` payant, `Person`, `LocalBusiness`, `AggregateRating` ou `SearchAction` inventé.

Sérialisation : `serializeJsonLd()` échappe `<`, U+2028 et U+2029 avant `dangerouslySetInnerHTML`, ce qui empêche la fermeture prématurée du script JSON-LD.

## 5. Corrections SEO réalisées

| Fichier | Problème | Correction |
|---|---|---|
| `src/app/layout.tsx` | metadata potentiellement hors `<head>` | `htmlLimitedBots: /.*/` dans `next.config.ts` |
| `src/lib/seo.ts` | URLs et JSON-LD dispersés | source unique `getSiteUrl`, `absoluteUrl`, builders JSON-LD |
| `src/components/seo/json-ld.tsx` | injection JSON-LD non échappée | composant serveur + sérialisation sûre |
| `src/app/sitemap.ts` | sitemap incomplet | pages publiques + skins/thèmes publics, revalidation |
| `src/app/robots.ts` | routes privées potentiellement crawlables | exclusion dashboard/API, previews bloquées |
| `src/app/login/page.tsx` | login indexable | `noindex, nofollow`, hors sitemap |
| `src/app/dashboard/layout.tsx` | dashboard indexable | `noindex` + header `X-Robots-Tag` |
| `src/components/markdown.tsx`, `src/lib/markdown/demote-h1.ts` | H1 multiples dans les README de démo | démotion des H1 Markdown |
| Pages publiques | canonicals/OG/Twitter manquants | metadata native Next par page |

## 6. Multilingue et hreflang

Le choix de langue est stocké dans un cookie et ne crée pas d'URL `/fr/`, `/es/`, etc. Il n'existe donc **pas une URL unique par langue** : émettre des `hreflang` serait incorrect (ils pointeraient vers les mêmes URLs avec un contenu variable). Décision documentée : pas de hreflang tant que les routes localisées n'existent pas.

Conséquence SEO : Googlebot, sans cookie, voit la version anglaise par défaut. C'est cohérent, mais les versions localisées ne sont pas indexables séparément.

## 7. Points restants

- **Google Search Console** : non exécuté (aucune propriété ni accès).
- **Screaming Frog** : non exécuté (aucune URL publique). Un crawl interne local a vérifié les liens de `/` et `/docs` : aucun lien interne cassé ; les assets `_next` répondent 200.
- **Schema Validator** : non exécuté. Les 6 blocs JSON-LD ont été parsés et les types vérifiés manuellement ; une validation externe reste à faire après déploiement.
- **PageSpeed Insights** : non exécuté (pas d'URL publique). Lighthouse local utilisé à la place.
- Pas de breadcrumbs visibles, donc pas de `BreadcrumbList`.
- Aucune donnée publique pour valider les pages dynamiques et leur `lastModified`.
- Les liens de navigation vers `/dashboard` sont normaux pour un utilisateur, mais inutiles pour un crawler non authentifié (redirection 307).

## 8. Justification de la note 92/100

**Points forts** : SEO Lighthouse 100, metadata complètes, canonicals, sitemap/robots corrects, JSON-LD factuel, H1 unique, pages privées protégées.

**Retenues** : pas de validation GSC/Schema Validator/Screaming Frog, pas de données publiques testées, pas de hreflang (choix assumé), pas de breadcrumbs, absence de surveillance d'indexation en production.
