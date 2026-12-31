<!-- koa-multilingual-v6-20261129:begin -->
> **Référence de développement multilingue :** [Architecture multilingue du dépôt](docs/MULTILINGUE_ARCHITECTURE.md). Elle décrit le fonctionnement cible achevé et prévaut sur les anciennes orientations linguistiques. Les [adaptations et vérifications du code](docs/CODE_A_METTRE_A_JOUR_MULTILINGUE.md) sont suivies séparément. Les états de version, preuves historiques, verrous et contrats d’exécution propriétaires restent inchangés.
<!-- koa-multilingual-v6-20261129:end -->

# Consignes agents — koali-spaces

> Proposition rédigée à partir du SmartDump du 20 novembre 2026. Ce fichier ne remplace pas une décision, un contrat ni une politique du propriétaire. En cas de consigne plus récente, **la consigne propriétaire prévaut**.

- Commencer par [`docs/ai/INDEX.md`](docs/ai/INDEX.md), puis [`docs/ai/AI_CONTEXT.md`](docs/ai/AI_CONTEXT.md).
- Pour un démarrage ou une liaison propriétaire, lire le [démarrage du README](README.md#ecosystem-owner-contract-development), la [topologie active](docs/11-integrations/09-linked-snapshot-components.md) et `config/ecosystem.catalog.json` avant d'interpréter un état de `/ecosystem`.
- Pour vérifier un profil en cours, utiliser les [routes de lecture du shell](docs/15-reference/01-route-index.md#api-de-présentation) et leurs états de réponse.
- Domaine : Système Koali Spaces : composition facultative des interfaces, contribution de routes et surfaces, contrôle et rendu de présentation.
- Autorité : Les chapitres normatifs de la Surface Layer sont la source humaine; les locks générés en sont des projections. Les applications conservent leur état métier.
- Précaution principale : Ne pas fermer une décision OPEN-KS-SURF ni modifier un LOCK-KS-SURF sans ADR, tests et mise à jour de source unique.
- Avant de modifier, relire les sources propriétaire listées dans l'index, les éventuels locks et les tests du dépôt actif.
- Ne lancer ni effet distant, ni déploiement, ni publication, ni migration, ni promotion de preuves sans approbation explicite.
- Les rapports RepoSurveyor sont des **profils d'ingénierie**, pas des certificats de maturité. Ne pas les inventer.
- Le Framework Kristal v11 reste facultatif et non bloquant, sauf contrat adopté explicitement par ce propriétaire.
