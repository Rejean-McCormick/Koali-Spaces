# Composants intégrés du snapshot

**Classe : Boundary d'intégration**

Koali intègre les composants fournis par **contrats propriétaires, supervision locale et qualification explicite**, sans copier leur état métier ni transférer leur autorité interne au shell.

## Exclusions

Les composants de diagnostic autonomes (`LevelUpDiag-*`, `KorDiag` et autres produits `*Diag*`) ne sont pas onboardés. Le **Kristal Framework** est `reference_only` : ses diagrammes et sa théorie ne sont pas importés dans Koali et sa présence n'est pas une condition de bootstrap.

## Topologie retenue

| Composant | Rôle Koali | Mode final |
|---|---|---|
| Konnaxion | application propriétaire de gouvernance | surface web supervisée et sondes Konnaxion/Konvergence |
| Orgo | application propriétaire principale | surface web supervisée + API/worker + PGlite local |
| Orgo Worlds | contexte Worlds présenté dans Orgo | service propriétaire supervisé avec API, sans surface Koali indépendante |
| SemantiK Architect | capacité sémantique | service headless supervisé |
| Médiathèque kOA | application propriétaire média | surface web supervisée, moteur et instance de données distincts |
| Konfid | plan de contrôle sécurité | API + worker headless supervisés |
| Kor | interface humaine et mobile | service supervisé et liaison Orgo vérifiée en lecture seule selon le contrat Kor |
| Akor | revue pédagogique locale | contrôle hors ligne facultatif de la remise simulée vers Orgo Worlds et Orgo |
| Interaction Kernel | protocole d'interopérabilité | runtime Python + runtime TypeScript + adaptateur Orgo qualifiés |
| SemantiK Runtime Orchestrator | release/activation de RuntimeSets | CLI qualifié, pas de faux serveur |
| kOA-Linux | autorité plateforme | CLI qualifié |
| kOA Digital Ecosystem | carte système / inventaire | source opérationnelle qualifiée |
| Koali Control Panel | orchestration de développement | self-test qualifié |
| Kristal Framework | référence | référence seulement, non requise |

## Readiness

Le shell démarre après la qualification des sources requises et les sondes de disponibilité des applications et services supervisés. La revue hors ligne d’Akor s’affiche dans les sources de l’écosystème. Elle s’exécute avec `python -X utf8 -B run_akor.py --verify-tandem` depuis son dépôt. Akor et Kristal sont facultatifs au démarrage.

## Invariants

- Une source sans UI officielle n'est pas transformée artificiellement en module browser.
- La [configuration Koali](../../config/ecosystem.catalog.json) associe le contexte Orgo Worlds à la surface propriétaire Orgo avec `presentationRole=world_context`.
- Kor se lie à Orgo local au démarrage via le profil IK épinglé par Kor. La sonde du contrat Koali vérifie la session auprès d’Orgo et le contexte d’organisation. La réception de notifications sur appareil reste une vérification distincte.
- Interaction Kernel conserve son autorité de protocole et ses locks propres.
- Les chemins locaux, tokens et commandes de processus ne sont pas projetés vers le navigateur.
- Les composants diagnostiques ne deviennent pas des produits Koali.
- La théorie Kristal ne devient ni logique métier, ni modèle d'autorité, ni dépendance de démarrage de Koali.
