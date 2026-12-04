# Rapport accessibilité — GitSkin

Date : 2026-12-04  
Référentiel visé : WCAG 2.2 AA lorsque pertinent.  
Score Lighthouse Accessibility mesuré : **100/100** (Lighthouse 13.7.0, landing `/`, build production locale).  
Note de maturité accessibilité proposée : **94/100**.

## 1. Synthèse

| Contrôle | Résultat | Méthode |
|---|---|---|
| Contrastes texte | OK | Lighthouse + calcul des ratios |
| Navigation clavier de base | OK (landing/docs) | inspection + focus visible |
| Focus visible | OK | règle globale `:focus-visible` |
| Skip link | OK | lien “Aller au contenu” |
| Attributs ARIA | OK | Lighthouse, revue des composants Radix |
| Labels de formulaires | OK (pages publiques) | revue login/docs |
| Textes alternatifs | OK | Lighthouse, images décoratives marquées |
| Structure sémantique | OK | H1 unique, landmarks |
| Dialogues/modales | OK (composants Radix) | revue code, non testés authentifiés |
| Responsive | OK | tests Lighthouse mobile/desktop |
| Réduction des animations | OK après correction | media query + `motion-reduce` |
| Lecteur d'écran réel | **Non testé** | limite |

## 2. Corrections réalisées

### Contrastes

Les couleurs suivantes ont été ajustées sans modifier la structure ni le design :

| Usage | Avant | Après |
|---|---|---|
| Texte secondaire | `#71717A` | `#7A7A85` |
| Texte discret | `#5A5A64` | `#8E8E98` |
| Bouton primaire | `#6D4AEB` | conservé, hover `#5E3ED6` |

Objectif : atteindre le ratio 4,5:1 pour le texte normal sur les surfaces sombres, tout en conservant la hiérarchie visuelle.

### Liens Markdown

Les liens dans le contenu Markdown sont désormais **soulignés** en plus de la couleur, pour ne pas dépendre uniquement de la perception chromatique (WCAG 1.4.1).

### Réduction des animations

- Règle globale `@media (prefers-reduced-motion: reduce) { html { scroll-behavior: auto; } }`.
- Les animations ciblées utilisent `motion-reduce:transform-none` / `motion-reduce:transition-none`.
- Les thèmes générés désactivent leurs animations CSS sous `prefers-reduced-motion`.
- Le bouton “back to top” détecte la préférence avant le défilement fluide.

### Structure et navigation

- Skip link en début de page, visible au focus, cible `#main`.
- Focus visible global : contour 2 px `#7C5CFC`, offset 2 px.
- H1 unique sur les pages vérifiées ; H1 des README de démonstration rétrogradé en H2 par `demoteReadmeH1`.
- Iframe de prévisualisation avec `title` explicite et `sandbox` sans scripts.
- Boutons desktop/mobile de la prévisualisation avec `aria-pressed`.
- Langue et direction (`dir`) définies sur `<html>` à partir de la locale.
- Formulaires avec labels associés ; erreurs affichées en texte.

## 3. Vérifications effectuées

- Lighthouse Accessibility sur `/` : **100**.
- Lighthouse SEO sur `/` : **100** (structure, titres, liens).
- Inspection des pages `/`, `/docs`, `/login` : H1 unique, skip link, focus visible.
- Vérification des styles de contraste dans `globals.css`, `button.tsx`, `site-footer.tsx`.
- Vérification des attributs `aria-*` sur les composants Radix (dialog, dropdown, tabs, switch, label).
- Vérification de la présence d'`alt` sur les images publiques et les badges README.
- Vérification du respect de `prefers-reduced-motion` dans le CSS global et les composants.

## 4. Limites

- **Aucun test avec un lecteur d'écran réel** (NVDA, VoiceOver, JAWS).
- **Dashboard non testé** : nécessite une session GitHub réelle ; les composants Radix sont revus statiquement, pas parcourus au clavier en conditions réelles.
- **Pas de test automatisé axe-core en CI**.
- Les widgets GitHub externes (badges, stats) ne sont pas contrôlés par l'application ; leurs textes alternatifs dépendent des paramètres des services.
- Les pages dynamiques `/s/[slug]` et `/theme/[slug]` n'ont pas pu être testées avec de vraies données (base vide).
- Lighthouse est un contrôle automatisé partiel : il ne remplace pas une évaluation manuelle WCAG complète.

## 5. Recommandations

1. **P2** — Ajouter `@axe-core/playwright` ou `vitest-axe` sur les pages publiques et le dashboard.
2. **P2** — Tester au clavier les parcours dashboard : navigation, dialogues, menus, formulaires, toasts.
3. **P3** — Vérifier les contrastes des états hover/disabled/focus sur tous les boutons et badges.
4. **P3** — Ajouter un lien d'évitement des animations ou un réglage utilisateur si de nouvelles animations sont ajoutées.
5. **P3** — Documenter les critères WCAG 2.2 AA réellement couverts dans `ARCHITECTURE.md`.

## 6. Justification de la note 94/100

**Points forts** : Lighthouse 100, contrastes corrigés, focus visible, skip link, liens soulignés, réduction des animations, structure sémantique, iframe titrée.

**Retenues** : pas de test lecteur d'écran, dashboard non parcouru, pas d'axe-core en CI, pages dynamiques non testées avec données réelles.
