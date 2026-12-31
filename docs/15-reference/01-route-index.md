# Routes Koali Spaces

**Classe : Référence**

Pages globales : `/`, `/ecosystem`, `/search`, `/tasks`, `/offline`, `/health`, `/settings`.

## API de présentation

Ces routes JSON se lisent sur l’adresse locale annoncée par le [lanceur Koali](../../README.md#ecosystem-owner-contract-development).

| Route | Réponse et interprétation |
| --- | --- |
| `GET /api/ecosystem/status` | Projection du profil courant avec `state`, `updatedAt`, `products` et `sources`. HTTP 200 dans les deux cas, donc vérifier `state`. `unavailable` indique une projection indisponible. Avec `available`, vérifier la fraîcheur et les sondes requises de chaque produit. |
| `GET /api/shell-state` | État projeté du shell. HTTP 200 pour `ready` ou `degraded` et 503 pour `unavailable`. |
| `GET /api/global/search?q=texte` | `query` et `results` des fournisseurs actifs. Une requête vide renvoie des résultats vides. Une requête de plus de 200 caractères après suppression des espaces aux extrémités renvoie 400. Une recherche non vide renvoie 503 si le shell est indisponible. |
| `GET /api/global/tasks` | `tasks` projetées par les fournisseurs actifs. HTTP 503 avec une liste vide si le shell est indisponible. |

Pour un diagnostic de démarrage, examiner `products[].runtime.state`, les résultats et motifs de `products[].runtime.probes` et l’état des sources requises dans le [catalogue du profil](../../config/ecosystem.catalog.json). Une projection disponible ou une page accessible ne valide pas à elle seule la [disponibilité des produits](../11-integrations/09-linked-snapshot-components.md#readiness).

## Hôte et contrôle

Host dynamique : `/apps/[moduleId]/[[...route]]`.

Le [serveur de contrôle](../08-runtime/02-control-server.md) utilise un socket distinct sous Linux. Le lanceur Windows actuel le désactive.

Les routes internes d’une child app restent hors de cet index sauf entry/deep links explicitement déclarés.
