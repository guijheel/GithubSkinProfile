# Commandes de validation et résultats

Date d'exécution : 2026-12-04. Toutes les commandes ont été lancées dans `D:\claude\GithubSkin`, avec Node.js 22.22.0.

## 1. Build production

```bash
APP_URL=https://gitskin.example npm run build
```

Résultat : **succès** (`✓ Compiled successfully`, `✓ Generating static pages (9/9)`).

Points observés :

- Next 15.5.29, App Router ;
- 9 pages statiques générées ;
- landing : 289 KiB First Load JS ;
- middleware : 34 kB ;
- warning non bloquant `sslmode` de `pg` (comportement futur de `pg-connection-string`).

## 2. TypeScript

```bash
npx tsc --noEmit
```

Résultat : **exit 0**.

## 3. Tests unitaires

```bash
npm test
```

Résultat :

```text
Test Files  22 passed (22)
     Tests  133 passed (133)
  Duration  2.20s
```

## 4. i18n

```bash
npm run i18n:check
```

Résultat : **succès**.

- 9 locales : `ar`, `de`, `en`, `es`, `fr`, `it`, `ja`, `pt`, `zh` ;
- couverture 100 % ;
- 0 clé manquante, 0 erreur d'interpolation ;
- avertissements : 25 clés inutilisées (non bloquant).

## 5. Lighthouse

Serveur :

```bash
APP_URL=https://gitskin.example PORT=3210 npm run start
```

Puis :

```bash
npx lighthouse http://localhost:3210/ \
  --quiet \
  --chrome-flags="--headless=new --no-sandbox" \
  --only-categories=performance,accessibility,best-practices,seo \
  --output=json --output-path=.lighthouse-final.json
```

Résultat final :

| Catégorie | Score |
|---|---:|
| Performance | 96 |
| Accessibilité | 100 |
| Best Practices | 96 |
| SEO | 100 |

Métriques : FCP 1,9 s ; LCP 1,9 s ; TBT 140 ms ; CLS 0,000.

Erreurs console : 4, toutes des widgets GitHub externes (402/503), aucune erreur applicative ou CSP.

## 6. Vérification HTTP des routes

```bash
for p in / /docs /login /dashboard /s/does-not-exist /theme/does-not-exist \
         /robots.txt /sitemap.xml /manifest.webmanifest /theme.schema.json \
         /api/auth/github /api/themes/nope/export; do
  code=$(curl -s -o /dev/null -w '%{http_code}' "http://localhost:3210$p")
  echo "$code $p"
done
```

Résultat observé :

```text
200 /
200 /docs
200 /login
307 /dashboard
404 /s/does-not-exist
404 /theme/does-not-exist
200 /robots.txt
200 /sitemap.xml
200 /manifest.webmanifest
200 /theme.schema.json
307 /api/auth/github
404 /api/themes/nope/export
```

Vérification des assets : CSS `/_next/static/css/14a04cbabd4b16d9.css` → **200**.

## 7. Open redirect OAuth

```bash
curl -si 'http://localhost:3210/api/auth/github?next=//evil.example/pwn' \
  | grep -iE '^HTTP/|^location:|^cache-control:'
```

Résultat :

- `HTTP/1.1 307` ;
- `cache-control: no-store` ;
- `location: https://github.com/login/oauth/authorize?...` ;
- **aucune occurrence de `evil.example`** dans la redirection.

## 8. Headers

```bash
curl -sI http://localhost:3210/ | grep -iE \
  'HTTP/|content-security-policy|permissions-policy|strict-transport|x-content-type|referrer-policy|x-frame'
```

Headers observés : CSP, HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`.

## 9. Dépendances

```bash
npm audit --omit=dev
```

Résultat :

```text
1 moderate, 5 high, 0 critical, 0 low — total 6
```

Les correctifs proposés sont des montées majeures (`next@16.5.0`, `prisma@6.12.0`, `zod@4.6.7`) ; aucun n'a été appliqué sans tests de régression.

## 10. Pré-déploiement

```bash
npm run deploy:check
```

Résultat : **échec attendu en local**.

```text
✖ APP_URL must use https://.
✖ APP_URL still points to localhost.
⚠ Port 5432 may be a direct connection...
⚠ GITHUB_OAUTH_SCOPES lacks `user`...
⚠ Working tree has uncommitted changes...
2 error(s), 3 warning(s). Nothing was deployed.
```

Ce script doit être relancé avec les variables de production et un arbre Git propre avant tout déploiement.

## 11. Nettoyage

```bash
rm -f public/csp-test.html .lighthouse-csp.json .lighthouse-a11y.json \
      .lighthouse-final.json .lighthouse-a11y-final.json .audit-audit.json
```

Ces artefacts ne doivent pas être versionnés.
