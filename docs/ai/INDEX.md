<!-- koa-multilingual-v6-20261129:begin -->
> **Référence de développement multilingue :** [Architecture multilingue du dépôt](../MULTILINGUE_ARCHITECTURE.md). Elle décrit le fonctionnement cible achevé et prévaut sur les anciennes orientations linguistiques. Les [adaptations et vérifications du code](../CODE_A_METTRE_A_JOUR_MULTILINGUE.md) sont suivies séparément. Les états de version, preuves historiques, verrous et contrats d’exécution propriétaires restent inchangés.
<!-- koa-multilingual-v6-20261129:end -->

<!-- kOA Doc Server · Docs IA · lot 03 · projet : koali-spaces · proposition dérivée à valider -->
# Navigation IA — koali-spaces

**Objet constaté :** Système Koali Spaces : composition facultative des interfaces, contribution de routes et surfaces, contrôle et rendu de présentation.

**Frontière de responsabilité :** Les chapitres normatifs de la Surface Layer sont la source humaine; les locks générés en sont des projections. Les applications conservent leur état métier.

**Source :** `SmartDump_20261120_221507.zip` → `koali-spaces_Code_snapshot.zip` (20 novembre 2026). Le chemin Windows est une déclaration de snapshot, pas une vérification de l'état actuel.

**Statut :** Documentation de navigation dérivée de sources propriétaires, à revoir. Ce document ne vaut ni profil d'ingénierie mesuré, ni certification, ni permission d'exécution.

## Parcours d'intégration sur le checkout courant

| Tâche | Sources | Vérification |
| --- | --- | --- |
| Démarrer ou actualiser le workspace | [README](../../README.md#ecosystem-owner-contract-development), [lanceur Windows](../../START_KOALI.cmd), [scripts pnpm](../../package.json) | Choisir le démarrage complet, le shell seul ou l'actualisation de l'état. Relever le profil et les sondes dans `/ecosystem`. |
| Diagnostiquer le profil déjà démarré | [API de présentation](../15-reference/01-route-index.md#api-de-présentation), [disponibilité](../11-integrations/09-linked-snapshot-components.md#readiness) | Lire `GET /api/ecosystem/status` sur l’adresse annoncée par le lanceur. Relever `state`, `updatedAt` et les sondes requises. Pour le shell lui-même, lire `GET /api/shell-state`. |
| Modifier le catalogue ou une liaison | [Catalogue actif](../../config/ecosystem.catalog.json), [topologie](../11-integrations/09-linked-snapshot-components.md), `koali.integration.json` du propriétaire | `node --test tests-runtime/ecosystem-linked-snapshot.test.mjs tests-runtime/source-qualification.test.mjs` et `pnpm run validate` pour les contrats de surface concernés. |
| Interpréter Kor et Akor | [Topologie](../11-integrations/09-linked-snapshot-components.md), contrat et sonde `/health/orgo` de Kor, `run_akor.py --verify-tandem` d'Akor | Vérifier le JSON authentifié de Kor et la qualification hors ligne facultative `PASS_REVIEW_ONLY` d'Akor. Relever le résultat et l'environnement. Une preuve sur appareil ou en classe relève du propriétaire. |

## Sources de la capture · 20 novembre 2026

1. [`README.md`](../../README.md) — SHA-256 `ffc2668007b46cb6…` dans la capture.
2. [`docs/00-governance/00-document-authority.md`](../../docs/00-governance/00-document-authority.md) — SHA-256 `d8e9805793724e0b…` dans la capture.
3. [`docs/06-surface-layer/AI_READ_ORDER.md`](../../docs/06-surface-layer/AI_READ_ORDER.md) — SHA-256 `492a14d717deeea2…` dans la capture.
4. [`docs/06-surface-layer/README.md`](../../docs/06-surface-layer/README.md) — SHA-256 `78f842133227a7bf…` dans la capture.
5. [`contracts/koa/space-definition.schema.json`](../../contracts/koa/space-definition.schema.json) — SHA-256 `9519cfd7ab7177f5…` dans la capture.

## Parcours recommandé pour une intervention assistée par IA

1. Identifier la question, le sous-système concerné et les responsabilités du propriétaire.
2. Pour une question d'exécution, utiliser le parcours courant ci-dessus. Pour la Surface Layer, suivre son ordre de lecture et vérifier les contrats dans le checkout actif.
3. Commencer par l’ordre d’autorité et le protocole anti-dérive; suivre le parcours de contribution, les contrats et le lock de surface; vérifier les tests et refus.
4. Établir les vérifications effectivement disponibles dans la révision locale, consigner les résultats et ne conclure qu'à l'intérieur du périmètre couvert.
5. Proposer les changements; demander une décision explicite avant toute écriture à effet, déploiement, publication ou promotion de preuves.

## Risque propre à ce dépôt

Ne pas fermer une décision OPEN-KS-SURF ni modifier un LOCK-KS-SURF sans ADR, tests et mise à jour de source unique.

## Compléments

- [`AI_CONTEXT.md`](AI_CONTEXT.md) : règles de travail et frontières de confiance.
- [`AGENTS.md`](../../AGENTS.md) pour les consignes du dépôt.
- `PROFIL_INGENIERIE.md` : optionnel, uniquement après exécution réelle de RepoSurveyor sur un dépôt local et accord explicite pour sa copie.
- Le Framework Kristal v11 est un standard documentaire **facultatif** : lire le profil réellement verrouillé, sans imposer de migration.
