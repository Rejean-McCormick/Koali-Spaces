# Règles de codage

**Classe : Normatif**

- préférer manifest/registry à un switch par produit ;
- garder les Server Components compatibles avec Ant Design (pas de dotted subcomponents non supportés côté serveur) ;
- ne pas exposer d’état interne `_...` au browser ;
- ne pas appeler une API propriétaire directement depuis un composant global sans provider/adapter déclaré ;
- toute navigation shell passe par route IDs/paths validés ;
- erreurs visibles, pas de silent fallback ;
- pas de remote runtime asset pour le shell offline ;
- ajouter tests avec chaque nouvelle règle de resolution/filtering.

## Ressources du shell et navigation Wormhole

`node scripts/check-no-remote-assets.mjs` contrôle les URL HTTP et HTTPS littérales dans les fichiers JS, JSX, MJS, TS, TSX, CSS, JSON et HTML de `src`, `public` et `interface`. Ces dossiers sont résolus à partir du script. Un nom de fichier contenant `schema` ne dispense pas du contrôle.

Le seul lien local exempté est l’ancre Wormhole de `src/components/shell/ModuleSelector.tsx` vers `http://127.0.0.1:47653/`, ouverte sur action de l’utilisateur, avec `target="_blank"` et `rel="noopener noreferrer"`. L’exception porte sur la forme littérale actuelle de cette ancre. Un changement de destination, de balise ou d’attributs demande une revue du contrôle. Les autres références du même composant sont vérifiées, y compris les scripts et images pointant vers la même adresse.

`node --test tests-runtime/local-assets.test.mjs` exerce le script sur des fichiers temporaires, sans serveur. L’analyse statique ne couvre pas les URL construites à l’exécution et n’atteste ni la disponibilité de Wormhole ni la politique réseau du navigateur.
