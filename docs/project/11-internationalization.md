# 11 — Internationalisation

## Langues disponibles

| Code | Nom natif | Nom anglais | Drapeau | Direction |
| --- | --- | --- | --- | --- |
| `en` | English | English | 🇬🇧 | LTR |
| `fr` | Français | French | 🇫🇷 | LTR |
| `es` | Español | Spanish | 🇪🇸 | LTR |
| `de` | Deutsch | German | 🇩🇪 | LTR |
| `it` | Italiano | Italian | 🇮🇹 | LTR |
| `pt` | Português | Portuguese | 🇵🇹 | LTR |
| `ja` | 日本語 | Japanese | 🇯🇵 | LTR |
| `zh` | 中文 | Chinese | 🇨🇳 | LTR |
| `ar` | العربية | Arabic | 🇸🇦 | **RTL** |

Source : `LOCALES` dans `src/i18n/config.ts`. L’anglais est la langue de référence et le repli.

## Architecture

| Fichier | Rôle |
| --- | --- |
| `src/i18n/config.ts` | liste des locales, direction, cookies, `localStorage`, négociation `Accept-Language` |
| `src/i18n/locales/*.json` | 9 catalogues de traduction |
| `src/i18n/resources.ts` | map statique `locale → { translation }`, bundled au build |
| `src/i18n/create.ts` | `optionsFor(locale)` et `createI18nInstance()` synchrones |
| `src/i18n/server.ts` | `resolveLocale()`, `getServerI18n()` pour les composants serveur |
| `src/i18n/provider.tsx` | `I18nProvider`, `useLocale`, `useFormatters`, `useLocaleName` |
| `src/i18n/format.ts` | formatage `Intl` |
| `src/i18n/coverage.ts` | couverture par langue pour les paramètres |
| `src/i18n/i18next.d.ts` | typage des clés via augmentation de module |
| `src/components/i18n/language-selector.tsx` | sélecteur compact et variante paramètres |
| `src/components/i18n/locale-attributes.tsx` | synchronisation `lang`/`dir` |
| `scripts/check-i18n.mjs` | vérificateur de parité |

Aucun chargement réseau : les JSON sont importés statiquement. Aucun service de traduction automatique.

## Organisation des clés

Les catalogues partagent 11 namespaces racine :

| Namespace | Usage |
| --- | --- |
| `common` | libellés génériques (connecté, jamais, aucun, etc.) |
| `nav` | navigation publique et dashboard |
| `topbar` | fil d’Ariane, synchronisation, menu utilisateur |
| `a11y` | liens d’évitement, ouverture/fermeture de navigation |
| `dashboard` | vue d’ensemble |
| `settings` | paramètres |
| `auth` | connexion |
| `errors` | erreurs OAuth et génériques |
| `notFound` | page 404 |
| `footer` | pied de page |
| `support` | bloc Buy Me a Coffee |

Les clés sont imbriquées et référencées par point : `t("dashboard.activeSkin")`, `t("footer.copyright", { year })`.

### Volumétrie constatée

| Locale | Clés feuilles | Particularité |
| --- | --- | --- |
| `en` | 196 | référence |
| `fr` | 196 | parité |
| `es` | 196 | parité |
| `de` | 196 | parité |
| `it` | 196 | parité |
| `pt` | 196 | parité |
| `ja` | 195 | formes plurielles réduites |
| `zh` | 195 | formes plurielles réduites |
| `ar` | 200 | catégories plurielles arabes supplémentaires |

Le checker compare les clés de base en supprimant les suffixes `_zero`, `_one`, `_two`, `_few`, `_many`, `_other`, ce qui explique les écarts de comptage brut sans clé manquante.

## Détection de langue

### Côté serveur

`resolveLocale()` :

1. lit le cookie `gss_locale` ;
2. si absent ou invalide, lit l’en-tête `Accept-Language` ;
3. `negotiateLocale()` respecte les facteurs `q`, accepte les tags de base (`pt-BR` → `pt`) ;
4. repli sur `en`.

`getServerI18n()` retourne `{ locale, dir, t, instance }`. `t` est fixé sur le namespace `translation`.

### Côté client

`I18nProvider` reçoit `initialLocale` du serveur, crée une instance i18next, et expose `useLocale()`.

Au montage :

- lit `localStorage["gss.locale"]` ;
- si une valeur valide diffère de la locale initiale, applique la langue et persiste ;
- met à jour `<html lang>` et `<html dir>`.

## Changement de langue

Déclencheurs :

- `LanguageSelector` sur la page de connexion, dans la sidebar, le topbar et les paramètres ;
- variante `settings` : liste de boutons radio avec nom natif et couverture.

Séquence :

```mermaid
sequenceDiagram
  participant U as Utilisateur
  participant P as LanguageSelector
  participant C as I18nProvider
  participant D as DOM
  participant S as Serveur

  U->>P: choisit une langue
  P->>C: setLocale(code)
  C->>C: instance.changeLanguage(code)
  C->>D: lang + dir
  C->>C: cookie gss_locale + localStorage
  C->>S: router.refresh()
  S-->>C: composants serveur re-rendus
```

- Cookie : `gss_locale`, un an, `path=/`, `SameSite=Lax`, `Secure` en HTTPS.
- `localStorage` : clé `gss.locale`.
- Aucun rechargement complet ; l’état client est préservé.
- Un toast confirme l’enregistrement.

## Gestion RTL / LTR

- `getLocaleDirection()` retourne `rtl` uniquement pour `ar`.
- `<html dir>` est positionné au rendu serveur et mis à jour au changement.
- Les composants utilisent des classes logiques : `start-0`, `end-0`, `ps-`, `pe-`, `border-e`, `text-start`.
- Les icônes directionnelles (retour) ne sont pas automatiquement miroir ; le code ne contient pas de transformation `rtl:rotate-180`.
- Les aperçus GitHub et les rendus README restent en LTR par nature (contenu Markdown), mais les libellés d’interface suivent la direction.

## Formatage des dates, nombres et listes

`createFormatters(locale)` expose :

| Fonction | API | Exemple d’usage |
| --- | --- | --- |
| `date(value, options?)` | `Intl.DateTimeFormat`, `dateStyle: medium` | date d’inscription, dates de déploiement |
| `dateTime(value)` | date + heure courtes | paramètres |
| `number(value, options?)` | `Intl.NumberFormat` | compteurs |
| `percent(value, fractionDigits?)` | pourcentage localisé | couverture de traduction |
| `currency(value, currency)` | devise localisée | fonction disponible, non utilisée dans les écrans |
| `list(items)` | `Intl.ListFormat` | liste des variables manquantes |
| `relative(value)` | `Intl.RelativeTimeFormat` | « il y a 3 jours » |

Les valeurs absentes retournent `null` ; l’appelant affiche `t("common.never")` ou un tiret.

## Ce qui n’est pas traduit

- noms de dépôts, usernames, noms de skins et de thèmes ;
- contenu des README et Markdown utilisateur ;
- descriptions rédigées par les utilisateurs ;
- noms de fichiers et chemins ;
- messages techniques des Server Actions et des route handlers (anglais) ;
- pages publiques de marketing (`/`, `/docs`, `/s/[slug]`, `/theme/[slug]`) : `lang="en"` explicite sur `main` ou rendu global anglais ;
- erreurs GitHub renvoyées telles quelles.

## SEO et routes localisées

- Aucune route préfixée par la locale (`/fr/...` n’existe pas).
- Aucun `hreflang`.
- Les pages publiques sont mono-URL et indexées en anglais.
- `<html lang>` suit la locale négociée pour le rendu global, mais le contenu marketing reste anglais.
- La politique est documentée dans `I18N.md`.

## Typage des clés

`src/i18n/i18next.d.ts` déclare :

```ts
declare module "i18next" {
  interface CustomTypeOptions {
    defaultNS: "translation";
    resources: { translation: Resources };
    returnNull: false;
  }
}
```

Une clé absente de `en.json` produit une erreur TypeScript lors de l’appel `t("...")`.

## Vérification des traductions

```bash
npm run i18n:check
```

Le script :

- compare chaque locale à l’anglais ;
- détecte les clés manquantes ;
- détecte les clés en trop ;
- compare les variables `{{...}}` ;
- détecte les clés dupliquées dans un JSON ;
- calcule la couverture ;
- écrit `i18n-report.json` ;
- sort en erreur si une clé manque, si une interpolation diffère ou si un doublon existe ;
- `--allow-missing` transforme les clés manquantes en avertissements.

## Ajouter une nouvelle langue

1. Créer `src/i18n/locales/<code>.json` en copiant `en.json`.
2. Traduire toutes les valeurs en conservant les clés et les interpolations.
3. Ajouter l’import et l’entrée dans `src/i18n/resources.ts`.
4. Ajouter une entrée dans `LOCALES` (`src/i18n/config.ts`) avec `code`, `nativeName`, `englishName`, `flag`, `dir`.
5. Vérifier que le sélecteur de langue itère automatiquement sur `LOCALES`.
6. Lancer `npm run i18n:check` et `npm test`.
7. Vérifier le rendu RTL si `dir === "rtl"`.

## Modifier un texte existant

1. Modifier la valeur dans `en.json` (référence).
2. Reporter la même clé dans les 8 autres catalogues.
3. Conserver strictement les variables `{{...}}` attendues.
4. Lancer `npm run i18n:check`.
5. Si la clé est nouvelle, l’ajouter dans tous les fichiers ; le typage TypeScript la reconnaîtra après régénération.

## Ajouter une clé

- Utiliser un namespace existant si possible.
- Nommer en camelCase (`activeSkin`, `publishedCount`).
- Éviter les phrases concaténées : utiliser l’interpolation (`t("dashboard.welcome", { name })`).
- Pour les pluriels, utiliser les suffixes i18next (`_one`, `_other`, et les catégories arabes si nécessaire).
- Ne pas traduire les noms propres ni les valeurs techniques.

## Limites constatées

- Les pages publiques et de nombreux libellés du dashboard sont en anglais codé en dur ; la couverture i18next concerne principalement la navigation, les paramètres, la connexion, le footer et la vue d’ensemble.
- Les messages d’erreur des Server Actions ne passent pas par i18next.
- Aucun test visuel automatisé du RTL n’est présent.
- Aucune détection de langue par géolocalisation.
