# Rapport sécurité — GitSkin

Date : 2026-12-04  
Périmètre : code applicatif, authentification, routes API, headers, dépendances.  
Note de maturité sécurité proposée : **84/100** (justification en fin de rapport).

## 1. Synthèse

| Domaine | État |
|---|---|
| Secrets versionnés | Aucun secret trouvé dans les fichiers suivis ; `.env` est ignoré |
| `NEXT_PUBLIC_*` | uniquement des URLs publiques (repo, sponsors, support) |
| OAuth | state + PKCE + cookie httpOnly + `no-store` |
| Sessions | jetons opaques 256 bits, cookie httpOnly/SameSite=Lax/Secure en prod |
| Autorisation | middleware + revalidation serveur dans les actions/routes sensibles |
| Open redirect | corrigé et testé |
| SSRF (import de thème) | protections HTTPS, IP privées, taille, redirections revalidées |
| Dépendances prod | 6 vulnérabilités (1 moderate, 5 high, 0 critical), correctifs majeurs uniquement |
| CSP | active en production, `unsafe-inline` résiduel documenté |
| Headers | HSTS, nosniff, Referrer-Policy, X-Frame-Options, Permissions-Policy |

## 2. Secrets et configuration

- `.env`, `.env.local` et variantes locales sont dans `.gitignore`.
- Aucun token GitHub, clé API, mot de passe ou clé privée en dur dans `src/`.
- `NEXT_PUBLIC_GITHUB_REPO_URL`, `NEXT_PUBLIC_GITHUB_SPONSORS_URL` et `NEXT_PUBLIC_BUYMEACOFFEE_URL` ne contiennent que des URLs publiques.
- `AUTH_SECRET` et `TOKEN_ENCRYPTION_KEY` sont documentés dans `.env.example` sans valeur.
- **Dette** : `AUTH_SECRET` est requis par `env.assertServerConfig` et `scripts/check-deploy.mjs`, mais n'est jamais consommé par le code de session. Une rotation de ce secret n'aurait aucun effet sur les sessions actuelles. Ne pas le supprimer sans validation ; le brancher sur une signature de cookie ou le retirer de la configuration sont deux décisions produit/sécurité distinctes.
- Aucune valeur de secret n'est affichée dans ce rapport.

## 3. Authentification et sessions

### Flux OAuth

1. `/api/auth/github` génère `state` (16 octets) et un `code_verifier` PKCE (32 octets).
2. Les valeurs sont stockées dans des cookies `httpOnly`, `SameSite=Lax`, `Secure` en production, 10 minutes.
3. Le callback compare `state` avec `safeEqual` (comparaison à temps constant).
4. Échange du code avec le `code_verifier`, puis création d'une session en base.
5. Redirection finale via `safeNextPath`, avec une base fixe `APP_URL` (pas le Host de la requête).
6. Réponses OAuth : `Cache-Control: no-store`.

### Sessions

- Cookie `gss_session` : `httpOnly`, `SameSite=Lax`, `Secure` en production, `Path=/`, expiration 30 jours.
- Jeton : 32 octets aléatoires base64url (43 caractères), non devinable.
- `isSessionToken()` rejette tout format invalide **avant** la requête DB, ce qui évite un vecteur de coût/énumération.
- Session expirée : supprimée à la lecture.
- `requireUser()` lève `UNAUTHENTICATED` ; les Server Actions doivent l'utiliser côté serveur.
- `sameSite=lax` protège la plupart des CSRF de navigation ; les mutations passent par des Server Actions Next, qui vérifient l'origine. Pas de jeton CSRF applicatif explicite : à réévaluer si des routes POST multi-origines sont ajoutées.

## 4. Vulnérabilités corrigées

| Priorité | Fichier(s) | Problème | Correction | Vérification |
|---|---|---|---|---|
| P0 | `src/lib/redirects.ts`, `src/app/api/auth/github/route.ts`, `.../callback/route.ts`, `src/app/login/page.tsx` | Open redirect OAuth via `?next=//evil.example` | `safeNextPath()` : chemin absolu same-origin uniquement, rejet de `//`, `\`, contrôles et URLs absolues | Test unitaire + requête réelle : redirection vers GitHub, aucun `evil.example` |
| P0 | `package.json`, `package-lock.json` | Dépendance `openssl` inutilisée signalée critique ; `@octokit/rest` inutilisé | Suppression des deux paquets (20 paquets transitifs en moins) | `npm audit --omit=dev` : plus de critique |
| P1 | `src/app/api/auth/github/route.ts` | Origine de redirection basée sur le Host | Base fixe `env.appUrl` / `APP_URL` | Revue + test de redirection |
| P1 | Routes OAuth | Réponses OAuth cacheables | `Cache-Control: no-store` | `curl -I` |
| P1 | `src/server/actions/audit.ts`, `health.ts`, `themes.ts` | Erreurs DB/driver renvoyées au client | Messages génériques, détail uniquement côté serveur | Typecheck + revue |
| P1 | `src/lib/rate-limit.ts` | Map sans nettoyage, croissance mémoire | Purge des fenêtres expirées + cap 10 000 buckets | Revue |
| P1 | `src/app/api/ai/readme/route.ts` | Corps JSON non limité | Limite 16 Ko | Revue |
| P1 | `src/app/api/themes/[id]/export/route.ts` | Export non limité | 60 exports/min par IP | Revue |
| P1 | `src/lib/session-cookie.ts`, `session.ts`, `middleware.ts` | Jeton arbitraire envoyé à la DB | Validation de format 43 caractères base64url | Typecheck + tests |
| P1 | `src/lib/themes/io.ts` | Noms de fichiers ZIP / branches non assainis | Sanitization repo, chemin, branche ; refus `..` | Tests existants `themes/io.test.ts` |
| P2 | `next.config.ts` | Absence de CSP et headers | CSP production + HSTS + nosniff + Referrer-Policy + X-Frame-Options + Permissions-Policy | Headers observés sur serveur production |
| P2 | `src/app/api/themes/[id]/export/route.ts` | `Content-Disposition` avec nom non maîtrisé | Nom de fichier sanitisé | Revue |

## 5. Protections SSRF de l'import de thème

`fetchRemoteTheme()` :

- HTTPS uniquement, port 443 uniquement, pas d'identifiants dans l'URL ;
- refus de `localhost`, `.local`, `.internal` ;
- résolution DNS et refus des plages privées/loopback/link-local/CGNAT ;
- redirections manuelles, maximum 3, chaque destination revalidée ;
- timeout 15 s, corps limité à 200 Ko ;
- refus de `<script` et `javascript:` dans le JSON ;
- JSON validé par le schéma Zod.

**Risque résiduel** : DNS rebinding / TOCTOU. La résolution est faite pour valider l'URL, puis `fetch` résout à nouveau le nom ; un attaquant contrôlant le DNS pourrait théoriquement changer la cible entre les deux. Risque faible mais réel sur une fonction d'import. mitigation recommandée : résoudre une fois et épingler l'IP, ou passer par un proxy sortant avec allowlist.

## 6. Headers HTTP

Observés sur la build production locale :

```
Content-Security-Policy: default-src 'self'; base-uri 'self'; object-src 'none';
  frame-ancestors 'self'; form-action 'self' https://github.com;
  script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline';
  img-src 'self' data: blob: https:; font-src 'self' data:;
  connect-src 'self' https:; media-src 'self' https:; frame-src 'self'
Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()
Strict-Transport-Security: max-age=63072000; includeSubDomains
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
X-Frame-Options: SAMEORIGIN
```

- CSP appliquée **uniquement en production** pour ne pas casser le HMR.
- `frame-ancestors 'self'` protège du clickjacking ; `X-Frame-Options` reste en défense en profondeur.
- `frame-src 'self'` : l'iframe de prévisualisation utilise `srcdoc`, non soumis à `frame-src` ; aucun iframe distant n'est nécessaire.
- `img-src https:` est volontairement large pour les badges README distants.

### Risques CSP résiduels

- `script-src 'unsafe-inline'` : nécessaire au bootstrap inline de Next sans nonce. Une CSP par nonce serait plus forte mais demande une refonte du middleware et des tests de non-régression.
- `style-src 'unsafe-inline'` : utilisé par Next et les styles générés.
- `img-src https:` : si une XSS existait, elle pourrait exfiltrer des données via une image, mais l'absence de `connect-src` arbitraire et de scripts injectables limite le scénario.
- Pas de `report-uri`/`report-to` : pas de télémétrie CSP.

## 7. Dépendances

Commande : `npm audit --omit=dev --json` (après suppression d'`openssl`).

| Sévérité | Nombre |
|---|---|
| Critical | 0 |
| High | 5 |
| Moderate | 1 |
| Low | 0 |
| **Total** | **6** |

Détail :

- `effect` / `@prisma/config` / `prisma` (high) : ReDoS dans le CLI Prisma. Correctif proposé `prisma@6.12.0`, mais c'est un changement majeur par rapport à la stack 7.x ; à traiter avec tests.
- `postcss` via `next` (moderate/high) : XSS et lecture de source maps. Correctif proposé `next@16.5.0` (majeur).
- `zod` (high) : épuisement mémoire sur collections contraintes surdimensionnées. Correctif proposé `zod@4.6.7` (majeur).

**Décision** : aucune mise à jour majeure appliquée à l'aveugle. Les correctifs disponibles sont des montées majeures (Next 16, Prisma 6/7, Zod 4) avec breaking changes ; ils nécessitent une branche dédiée, les tests complets et une validation produit.

`npm audit` complet (avec dev) inclut en plus Vitest/Tinypool ; ces outils ne sont pas déployés en production.

## 8. Autres constats

- `dangerouslySetInnerHTML` n'est utilisé que dans `src/components/seo/json-ld.tsx`, avec sérialisation échappée. Le Markdown passe par `rehype-sanitize`.
- Pas de `eval` ni de `new Function` dans le code applicatif (hors règles de détection du scanner de santé).
- L'iframe de prévisualisation est `sandbox="allow-same-origin"` **sans** `allow-scripts` : le HTML généré ne peut pas exécuter de JavaScript. `allow-same-origin` reste utile au rendu ; ne pas ajouter `allow-scripts`.
- Les erreurs d'auth sont journalisées côté serveur ; pas de token dans les logs applicatifs observés.
- `npm run deploy:check` échoue volontairement en local (APP_URL localhost/http, port 5432, scopes OAuth sans `user`, working tree non commité). Ce n'est pas un échec de sécurité.

## 9. Justification de la note 84/100

**Points forts** : open redirect corrigé et testé, OAuth PKCE/state, sessions opaques, SSRF protections, erreurs génériques, headers complets, 0 vulnérabilité critique.

**Retenues** : 6 vulnérabilités transitives sans correctif non-breaking, CSP avec `unsafe-inline`, rate limit en mémoire (non distribué), `AUTH_SECRET` inutilisé, pas de revue externe ni de test d'intrusion, DNS rebinding résiduel, pas de CI de sécurité.
