# Actions nécessitant une intervention humaine

Aucune de ces actions n'a été exécutée pendant l'audit. Elles nécessitent un accès externe, une décision produit ou une confirmation explicite.

## A. Accès externes à fournir

| Priorité | Action | Pourquoi | Prérequis |
|---|---|---|---|
| P1 | Connecter **Google Search Console** | suivre l'indexation réelle, soumettre le sitemap, détecter les erreurs de couverture | propriété du domaine + vérification DNS/HTML |
| P1 | Lancer **PageSpeed Insights** sur l'URL publique | obtenir les données terrain (CrUX) et l'INP réel | URL de production accessible |
| P1 | Lancer **Screaming Frog** | crawl complet des URLs, liens cassés, redirections, duplicate content | URL publique ou export HTML |
| P1 | Valider le **Schema.org** via validator.schema.org | confirmer Organization/WebSite/SoftwareApplication/FAQPage/TechArticle | URL publique |
| P2 | Vérifier le **sitemap** dans GSC | voir les URLs découvertes/indexées | GSC configuré |

## B. Décisions à confirmer avant modification

| Priorité | Action | Risque / impact | Confirmation requise |
|---|---|---|---|
| P1 | Passer `APP_URL` en HTTPS et au domaine réel | OAuth, canonicals, sitemap, cookies `Secure` | oui |
| P1 | Configurer l'OAuth callback GitHub sur le domaine | sinon login impossible en production | oui |
| P1 | Ajouter le scope GitHub `user` si la mise à jour du profil est attendue | `.env` actuel ne le contient pas ; `deploy:check` le signale | oui |
| P1 | Committer et pousser le projet | le dépôt distant ne contient qu'un README ; un déploiement Vercel ne voit que les commits poussés | oui |
| P1 | Créer/appliquer les migrations Prisma sur la base de production | opération irréversible sur les données | **oui, explicitement** |
| P2 | Modifier le schéma Prisma ou l'authentification | breaking changes, sessions, données | **oui, explicitement** |
| P2 | Rotation de `TOKEN_ENCRYPTION_KEY` | rend les jetons GitHub chiffrés existants illisibles | **oui, explicitement** |
| P2 | Rotation de `AUTH_SECRET` | actuellement sans effet observable (non consommé) ; à décider avec la refonte auth | **oui** |
| P2 | Mettre à jour Next 16 / Zod 4 / Prisma | breaking changes, régressions possibles | oui |
| P3 | Supprimer les 25 clés i18n inutilisées | peut casser des usages dynamiques non détectés | oui |

## C. Vérifications manuelles restantes

- Parcours OAuth réel avec un compte GitHub de test.
- Dashboard authentifié : navigation clavier, dialogues, formulaires, export ZIP, import de thème.
- Pages `/s/[slug]` et `/theme/[slug]` avec au moins une skin et un thème publics en base.
- Test lecteur d'écran (NVDA/VoiceOver) sur `/`, `/docs`, `/login`, dashboard.
- Vérification visuelle des contrastes hover/disabled/focus.
- Test mobile réel (iOS/Android), pas seulement l'émulation Lighthouse.

## D. Ce qui peut être fait sans confirmation

- Relancer `npm test`, `npx tsc --noEmit`, `npm run i18n:check`, `npm run build`.
- Consulter les rapports et les logs.
- Lire le code et proposer des correctifs.
- Lancer Lighthouse localement.

## E. Ce qui ne doit pas être fait sans confirmation

- Suppression de fichiers ou de données.
- Migration ou `prisma db push` sur une base non locale.
- Modification du schéma ou de l'authentification.
- Rotation de secrets.
- Déploiement, publication, `git push`.
- Toute opération irréversible.
