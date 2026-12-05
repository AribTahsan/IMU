# Contributing to IMU

Run `npm ci` and `npm run dev` from the project root. Open the local site and enter the sample workspace from the landing page. Node.js 24 and npm match the CI setup.

1. Branch from `develop` for routine work and review the [Git workflow](docs/GIT_WORKFLOW.md) for releases and hotfixes.
2. Use the existing types, shared calculations, and demo service boundaries. Check related screens when a change affects inventory, finance, or waste.
3. Run `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build`. Install Chromium with `npx playwright install chromium` if needed, then run `npm run test:e2e`.
4. Use a Conventional Commit message and open a pull request. Describe test results, meaningful limitations, and any user-visible changes. Include screenshots for relevant UI changes.

Use fictional records in screenshots and tests. Report suspected vulnerabilities through the process in [SECURITY.md](SECURITY.md).
