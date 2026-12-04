# Recommandations de déploiement

Aucun déploiement n'a été effectué. Cette checklist doit être validée avant une mise en production.

## 1. Avant le déploiement

### Code et build

- [ ] Arbre Git propre ; tous les fichiers du projet sont suivis et poussés (le dépôt distant ne contient actuellement qu'un README).
- [ ] `npm ci` sur la version Node 22.x.
- [ ] `npx tsc --noEmit` → exit 0.
- [ ] `npm test` → 22 fichiers / 133 tests passants.
- [ ] `npm run i18n:check` → 100 %.
- [ ] `APP_URL=https://<domaine> npm run build` → succès.
- [ ] Vérifier les assets `_next/static` en 200 après `next start`.
- [ ] `npm run deploy:check` avec les variables de production → 0 erreur.

### Variables d'environnement

- [ ] `APP_URL=https://<domaine>` sans slash final, même hôte que l'OAuth callback.
- [ ] `DATABASE_URL` PostgreSQL de production ; utiliser le pooler (port 6543 / pgbouncer) pour les fonctions serverless si nécessaire.
- [ ] `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` de l'application OAuth de production.
- [ ] `GITHUB_OAUTH_SCOPES` : inclure `user` si la mise à jour de la bio est attendue ; sinon documenter le mode lecture seule.
- [ ] `AUTH_SECRET` généré (même s'il n'est pas consommé aujourd'hui).
- [ ] `TOKEN_ENCRYPTION_KEY` : 32 octets base64, **stable** (une rotation rend les jetons existants illisibles).
- [ ] `ZAI_API_KEY` optionnelle ; fonctionnalité désactivée proprement si absente.
- [ ] Ne jamais exposer `GITHUB_CLIENT_SECRET`, `AUTH_SECRET`, `TOKEN_ENCRYPTION_KEY` côté client.

### Base de données

- [ ] Sauvegarde avant toute migration.
- [ ] Migrations Prisma relues et validées.
- [ ] Index et contraintes vérifiés sur les requêtes publiques (`slug`, `isPublic`, `createdAt`).
- [ ] Plan de rollback des migrations.

### OAuth GitHub

- [ ] Authorization callback URL : `https://<domaine>/api/auth/github/callback`.
- [ ] Un seul domaine canonique (`www` redirigé en 308 si nécessaire).
- [ ] Tester le login, le logout, l'expiration de session et le retour `next=/dashboard`.

## 2. Après le déploiement

### Vérifications techniques

- [ ] `/` et `/docs` → 200.
- [ ] `/login` → 200 avec `noindex, nofollow`.
- [ ] `/dashboard` sans session → 307 vers `/login`.
- [ ] `/robots.txt` et `/sitemap.xml` → 200, URLs en HTTPS.
- [ ] Headers CSP/HSTS/nosniff/Referrer-Policy présents.
- [ ] Aucun secret visible dans le HTML ou les bundles.
- [ ] Assets CSS/JS → 200, pas de 400/404.
- [ ] Logs serveur : pas d'erreur CSP, pas de stack trace exposée.

### SEO

- [ ] Google Search Console : propriété vérifiée, sitemap soumis.
- [ ] Demander l'indexation de `/` et `/docs`.
- [ ] Contrôler les canonical et OG via l'inspecteur d'URL.
- [ ] Valider les données structurées avec le Schema Validator.
- [ ] Crawl Screaming Frog : statuts, titres, descriptions, H1, liens internes.
- [ ] Vérifier les pages `/s/[slug]` et `/theme/[slug]` avec des données publiques réelles.
- [ ] Vérifier que les previews Vercel renvoient `X-Robots-Tag: noindex`.

### Performance

- [ ] PageSpeed Insights mobile + desktop sur l'URL publique.
- [ ] Relever LCP/INP/CLS terrain après quelques jours.
- [ ] Vérifier le cache CDN des assets et des images.
- [ ] Surveiller les widgets externes (402/503) et prévoir un fallback.

### Sécurité

- [ ] `npm audit --omit=dev` : suivre les 6 vulnérabilités, planifier les montées majeures.
- [ ] Vérifier `Cache-Control: no-store` sur OAuth.
- [ ] Tester l'open redirect : `/api/auth/github?next=//evil.example` ne doit jamais rediriger vers `evil.example`.
- [ ] Vérifier que `TOKEN_ENCRYPTION_KEY` est sauvegardé dans un gestionnaire de secrets.
- [ ] Mettre en place une alerte sur les erreurs 5xx et les tentatives de rate limit.

## 3. Rollback

- [ ] Conserver la version précédente du déploiement (Vercel : promote previous deployment).
- [ ] Sauvegarde DB avant migration ; restauration testée.
- [ ] En cas de régression CSP, retirer la CSP ou passer en `Content-Security-Policy-Report-Only` **temporairement**, puis corriger.
- [ ] En cas de régression OAuth, restaurer `APP_URL` et le callback précédents.

## 4. Recommandations de suivi

1. CI GitHub Actions : typecheck, tests, build, audit.
2. Lighthouse CI avec budgets LCP/TBT/CLS.
3. Monitoring uptime + erreurs 5xx.
4. Revue trimestrielle des dépendances majeures.
5. Test d'intrusion léger avant lancement public.
6. Politique de rotation des secrets et sauvegarde de `TOKEN_ENCRYPTION_KEY`.
