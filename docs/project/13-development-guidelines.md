# 13 — Règles et conventions de développement

Ces règles sont déduites du code existant. Elles décrivent comment une nouvelle fonctionnalité peut s’intégrer sans rompre les conventions du projet.

## 1. Nommage

| Élément | Convention | Exemples |
| --- | --- | --- |
| Dossiers | kebab-case | `server/actions`, `skin`, `themes`, `project-health` |
| Fichiers de composants | kebab-case | `skin-editor.tsx`, `theme-library-card.tsx` |
| Fichiers de librairie | kebab-case ou nom de domaine | `rate-limit.ts`, `github.ts`, `schema.ts` |
| Composants React | PascalCase | `SkinEditor`, `ThemeBuilder` |
| Fonctions | camelCase | `renderReadme`, `createSkin`, `parseThemeDocument` |
| Types et schémas | PascalCase / suffixe `Schema` | `SkinConfig`, `skinConfigSchema`, `ActionResult` |
| Constantes | SCREAMING_SNAKE_CASE | `SESSION_COOKIE`, `BUILTIN_THEMES`, `README_STYLES` |
| Clés i18n | camelCase dans un namespace | `dashboard.activeSkin` |
| Routes | segments en kebab-case | `/dashboard/project-health` |
| Tables / modèles Prisma | PascalCase | `SkinVersion`, `ProfileSnapshot` |
| Variables d’environnement | SCREAMING_SNAKE_CASE | `TOKEN_ENCRYPTION_KEY` |

## 2. Organisation des fichiers

- Une page = un fichier `page.tsx` mince ; la logique interactive va dans un composant dédié sous `src/components/`.
- Une Server Action par cas d’usage, regroupée par domaine dans `src/server/actions/`.
- Les schémas de validation restent dans le domaine (`src/lib/skin/schema.ts`, `src/lib/themes/schema.ts`) ou au plus près de l’action pour les entrées spécifiques.
- Les fonctions de lecture Prisma partagées vont dans `src/lib/queries.ts` ou `src/lib/themes/queries.ts`.
- Les modules de domaine ne doivent pas importer React ni Prisma, sauf les fichiers `queries.ts` explicitement dédiés.
- Les tests unitaires vivent à côté du module testé avec le suffixe `.test.ts`.

## 3. Frontière serveur / client

- Pas de `"use client"` par défaut. Une page est un composant serveur sauf besoin d’état, d’événement ou d’API navigateur.
- Les composants clients ne lisent jamais Prisma ni les variables secrètes.
- Les Server Actions sont importées directement depuis les composants clients (`@/server/actions/...`).
- Les pages privées appellent `requireUser()` ; le layout dashboard refait aussi le contrôle.
- Ne jamais se fier uniquement au middleware pour l’autorisation : chaque action vérifie la propriété.

## 4. Typage TypeScript

- `strict` et `noUncheckedIndexedAccess` sont actifs : prévoir les valeurs `undefined`.
- Préférer `type` aux `interface` pour les props et DTO, comme dans le reste du code.
- Dériver les types des schémas Zod :
  ```ts
  export const skinConfigSchema = z.object({ ... });
  export type SkinConfig = z.infer<typeof skinConfigSchema>;
  ```
- Typer les retours des Server Actions avec `ActionResult<T>`.
- Éviter `any` ; utiliser `unknown` aux frontières (entrées d’action, JSON importé) puis valider.
- Les données JSON Prisma sont converties en types applicatifs via `parseSkinConfig`, `parseThemeDocument` ou des casts contrôlés.

## 5. Validation

- Toute entrée externe est validée avec Zod : formulaires, Server Actions, route handlers, import de thème.
- Utiliser `safeParse` lorsque l’erreur doit être retournée à l’utilisateur (`fieldErrors`), `parse` lorsque l’erreur doit interrompre le flux.
- Les schémas appliquent des bornes explicites (longueurs, plages numériques, énumérations) : les reproduire pour toute nouvelle fonctionnalité.
- Les couleurs sont validées en hexadécimal ; les URLs d’assets en HTTPS ou data URI d’image autorisée.
- Ne jamais faire confiance à un identifiant fourni par le client sans vérifier `userId`.

## 6. Server Actions

Modèle constaté :

```ts
"use server";

export async function action(input: unknown): Promise<ActionResult<T>> {
  try {
    const user = await requireUser();
    const parsed = schema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, error: "...", fieldErrors: parsed.error.flatten().fieldErrors };
    }

    const row = await db.model.findFirst({ where: { id, userId: user.id } });
    if (!row) return { ok: false, error: "Not found." };

    // mutation
    revalidatePath("/dashboard/...");
    return { ok: true, data: ... };
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHENTICATED") {
      return { ok: false, error: "Your session expired. Sign in again." };
    }
    console.error("[action]", error);
    return { ok: false, error: "Could not ..." };
  }
}
```

Règles :

- Commencer par `requireUser()` sauf action publique explicitement identifiée.
- Valider avant d’écrire.
- Vérifier l’appartenance (`userId`) pour toute ressource privée.
- Utiliser `revalidatePath()` après mutation.
- Renvoyer des messages utilisateur courts, sans détail interne.
- Journaliser l’erreur technique avec un préfixe `[nomAction]`.
- Appliquer un rate limit aux actions coûteuses ou sensibles.

## 7. Gestion des états côté client

- État local `useState`, pas de store global.
- Les objets éditables sont immuables : `setConfig({ ...config, ... })`, `setThemes([...])`.
- Le suivi des modifications se fait par comparaison de snapshots JSON (`savedSnapshot`, `syncedJson`).
- Les opérations asynchrones utilisent un booléen `pending`/`saving` et un toast `sonner`.
- Les erreurs bloquantes sont affichées inline (`role="alert"`), les erreurs ponctuelles en toast.
- Les dialogues Radix sont contrôlés (`open`, `onOpenChange`).
- Les composants de thème conservent undo/redo dans des piles `past`/`future`.

## 8. Appels API et intégrations

- Utiliser `fetch` natif, pas de SDK.
- Centraliser GitHub dans `src/lib/github.ts` (`githubRequest`, `putFile`, etc.).
- Toujours passer le jeton côté serveur ; jamais dans une requête navigateur.
- Les route handlers définissent `runtime = "nodejs"` et `dynamic = "force-dynamic"` lorsqu’ils utilisent Prisma, crypto ou session.
- Les réponses d’erreur JSON suivent `{ error, details?, code? }`.
- Les téléchargements définissent `Content-Type`, `Content-Disposition` et `Cache-Control: private, no-store`.
- Les services tiers doivent avoir un timeout (`AbortSignal.timeout`) et une erreur explicite.

## 9. Sécurité

- Secrets uniquement côté serveur ; jamais de préfixe `NEXT_PUBLIC_`.
- Jetons GitHub chiffrés AES-256-GCM ; ne jamais les logger.
- Cookies httpOnly, SameSite=Lax, Secure en production.
- Comparaisons de secrets en temps constant (`safeEqual`).
- Redirections validées (`safeNextPath`).
- Import de thème : données uniquement, refus des scripts, HTML, `javascript:` et réseaux privés.
- Markdown : `rehype-sanitize` avec schéma restrictif.
- Les rapports de santé masquent les secrets détectés.
- Les actions d’écriture GitHub vérifient les scopes et la propriété.

## 10. Styles

- Utiliser Tailwind et les tokens du design system.
- Réutiliser `cn()` pour composer les classes.
- Réutiliser les primitives `Button`, `Card`, `Badge`, `Input`, `Dialog`, `Tabs`, `Switch`, `Skeleton`.
- Les classes composites globales (`.panel`, `.input-base`, `.grid-bg`, `.markdown-body`) restent dans `globals.css`.
- Éviter les styles inline, sauf valeurs dynamiques de thème (`style={{ background: color }}`).
- Respecter les rayons, espacements et couleurs documentés dans `09-design-system.md`.
- Toute animation doit être compatible avec `prefers-reduced-motion`.

## 11. Accessibilité

Conventions présentes :

- lien d’évitement vers `#main` ;
- `aria-label` sur les boutons icône ;
- `aria-current="page"` pour la navigation active ;
- `aria-pressed` pour les bascules ;
- `aria-expanded` pour le menu mobile ;
- `role="alert"` pour les erreurs ;
- focus visible global ;
- textes alternatifs sur les images ;
- libellés de formulaire via `Label` ou `aria-label`.

Toute nouvelle interaction doit conserver ces attributs.

## 12. Internationalisation

- Les nouveaux textes d’interface passent par `t("namespace.key")`.
- Ajouter la clé dans les 9 catalogues ; l’anglais est la référence.
- Ne pas concaténer des phrases traduites ; utiliser l’interpolation.
- Utiliser `useFormatters()` ou `createFormatters(locale)` pour les dates, nombres, pourcentages et listes.
- Ne pas traduire les données utilisateur.
- Vérifier avec `npm run i18n:check`.
- Les pages publiques restent en anglais par choix documenté ; ne pas introduire de route localisée sans décision explicite.

## 13. Tests

- Framework : Vitest, environnement Node.
- Emplacement : `src/**/*.test.ts`, à côté du module.
- Couvrir en priorité : schémas Zod, migrations, rendu Markdown, scoring, parsing, diff, i18n, SEO, compatibilité.
- Les tests n’instancient pas de base réelle ni de navigateur.
- Les composants React ne sont pas testés en DOM actuellement.
- Lancer `npm test` avant de considérer une évolution terminée.

## 14. Erreurs et messages

- Messages d’action en anglais, courts, sans fuite d’information.
- Messages techniques dans `console.error` avec préfixe.
- Les erreurs GitHub sont converties en `GithubApiError` avec un message lisible.
- Les pages doivent rester rendables en cas d’échec d’une intégration (ex. Intégration affiche l’erreur sans planter).
- Ne pas avaler silencieusement une erreur d’écriture ; les suppressions de session utilisent `.catch(() => undefined)` uniquement pour ne pas bloquer la déconnexion.

## 15. Base de données

- Utiliser le client `db` de `src/lib/db.ts`.
- Toute évolution du schéma doit être ajoutée à `prisma/schema.prisma` puis accompagnée d’une migration versionnée (`npm run db:migrate`), commitée avec le schéma.
- Ajouter les index nécessaires aux recherches par `userId`, `slug`, `isPublic` ou date.
- Utiliser `onDelete: Cascade` pour les données possédées, `SetNull` pour les références historiques.
- Ne pas exposer le client Prisma aux composants clients.
- Les JSON stockés doivent avoir un schéma de validation et une fonction de parse tolérante.

## 16. Ajouter une page dashboard

1. Créer `src/app/dashboard/<segment>/page.tsx`.
2. Ajouter `metadata` (titre) et `dynamic = "force-dynamic"` si la page lit la session ou la base.
3. Appeler `requireUser()`.
4. Lire les données via `queries.ts` ou Prisma.
5. Extraire l’interactivité dans `src/components/<domaine>/`.
6. Ajouter l’entrée dans `NAV` (`src/components/dashboard/sidebar.tsx`) avec une clé i18n.
7. Ajouter la clé dans les 9 catalogues.
8. Ajouter un squelette dans `loading.tsx` si nécessaire.

## 17. Ajouter une Server Action

1. Choisir le fichier de domaine dans `src/server/actions/`.
2. Définir un schéma Zod local si l’entrée est spécifique.
3. `requireUser()` puis contrôle de propriété.
4. Mutation Prisma.
5. `revalidatePath()` des pages affectées.
6. Retour `ActionResult`.
7. Gérer `UNAUTHENTICATED` et journaliser.
8. Ajouter un rate limit si l’action est coûteuse.

## 18. Ajouter un composant de thème ou de skin

- Un thème est une **présentation** : ne jamais y stocker de contenu de profil.
- Une skin est un **contenu** : elle peut référencer un thème, mais le rendu reste `renderReadme(SkinConfig)`.
- Pour une nouvelle propriété de thème : l’ajouter au schéma Zod, aux valeurs par défaut, au JSON Schema public, aux migrations si nécessaire, au builder, au site statique et aux tests.
- Pour une nouvelle propriété de skin : l’ajouter au schéma, aux défauts, au renderer, à l’éditeur et aux tests.
- Maintenir la compatibilité des documents existants : champs optionnels avec défauts.

## 19. Ajouter une intégration externe

1. Créer un module dans `src/lib/` avec des fonctions typées.
2. Lire les secrets via `process.env` uniquement côté serveur.
3. Ajouter un timeout et une gestion d’erreur explicite.
4. Documenter la variable dans `12-configuration-and-deployment.md`.
5. Valider les réponses avant de les stocker.
6. Ajouter le domaine d’image dans `next.config.ts` si nécessaire.
7. Ne pas exposer la clé au client.

## 20. Definition of done locale

Pour une évolution cohérente avec le projet :

- `npm run typecheck` passe ;
- `npm test` passe ;
- `npm run i18n:check` passe si des clés ont changé ;
- `npm run build` passe pour un changement de route ou de configuration ;
- aucun secret ni valeur `.env` n’apparaît dans le code, les logs ou la documentation ;
- les textes ajoutés existent dans les 9 langues ;
- les nouveaux composants réutilisent les primitives et tokens existants ;
- la frontière serveur/client et les contrôles de propriété sont respectés.
