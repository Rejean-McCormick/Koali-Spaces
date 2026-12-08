# Facet integration handoff

Facet 0.8.0 is the selected kOA visual direction. This repository's integration profile is `koali-spaces`. The central owner is [kOA UI Design Definition](https://github.com/Rejean-McCormick/kOA-UI_Design-Definition); do not create a second palette or fork shared primitives.

## Source review (2026-12-07)

- Cohort: `react18-antd5-next15`.
- Entry point: `src/app/layout.tsx`.
- Declared dependencies: `antd` 5.26.2, `next` 15.5.24, `react` 18.2.0, `react-dom` 18.2.0, `typescript` 5.9.3.
- Status: source integration prepared in 0.9.4; local build and runtime qualification pending.

## Adoption

Use the central `scripts/stage-consumer.py` to produce a pinned candidate bundle outside the checkout. Review the receipt and import scoped primitives into the existing host only after qualification. Keep existing routes, application state, language, authentication, accessibility and build tooling. Do not replace existing theme providers or install a second appearance authority. Run local typecheck/build, behavioral tests and representative Light/Dark/mobile visual comparisons. Semantic graphs retain exactly declared edges.

## Documentation

The [GitHub Wiki](https://github.com/Rejean-McCormick/Koali-Spaces/wiki) remains the editorial source where present. Facet Pages is not yet activated; the central generator produces a candidate workflow once the actual immutable design commit is available. Verify public visibility, disclosure approval and Pages ownership before publishing. Do not enable a second publisher if this repository already owns a Pages site.

## 0.9.4 — workspace source integration

The central Facet Ant Design adapter and workspace styles are now imported by the existing theme provider and shell. Shared copies are generated, not independently edited. Existing routes, state and dependencies remain unchanged. Local qualification is required. Run `node scripts/check-facet-workspace.mjs` from the frontend package root.
