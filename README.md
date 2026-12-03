# ALIEN Guide

A browser-based tutorial companion for [ALIEN 5](https://github.com/chrxh/alien). Its topics cover feeding and digestion, construction budgets, selection across generations, reading Stone Pond observations, all eight shape generators and all 14 cell types, cell-to-cell signal relay, editable neural networks, sensor-driven movement, genome inspection, and a native-editor walkthrough. The population model is a simplified demonstration with reproducible starting conditions.

## Run locally

Requires a recent Node.js release. From the repository root, run:

```sh
node scripts/serve.mjs
node --test scripts/*.test.mjs
```

The preview is at http://127.0.0.1:4173/. The site in `docs/` is static and has no build command or backend.

## GitHub Pages

In repository **Settings → Pages**, choose **Deploy from a branch** with **main** and **/docs**. Pushes to that directory update the site. All first-party assets use relative URLs for project Pages hosting.

## Sources

- Shape angles and additional connections were sampled from ALIEN's [ShapeGenerator.h](https://github.com/chrxh/alien/blob/dfd3ba5873cb51f768464275844d377e7edc4485/source/Data/ShapeGenerator.h). The diagrams use idealized geometry and schematic construction and signal exercises. See [upstream license](UPSTREAM-LICENSE).
- Body-plan diagrams and cell role colors follow the [Stone Pond dashboard](https://github.com/mawburn/alien-sandbox). The four bundled Stone Pond JSON genomes retain their original data and [MIT license](docs/data/LICENSE). Branching lesson is a tutorial example.
- Imported JSON genome files are read locally and stay in browser memory. The guide has no accounts or progress tracking.
