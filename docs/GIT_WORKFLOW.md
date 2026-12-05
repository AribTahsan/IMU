# Git workflow

| Branch | Purpose |
| --- | --- |
| `main` | Stable, verified versions |
| `develop` | Integration branch for ongoing development |
| `feature/*` | Individual features |
| `fix/*` | Bug fixes |
| `refactor/*` | Behavior-preserving restructuring |
| `docs/*` | Documentation updates |
| `release/*` | Release preparation |
| `hotfix/*` | Urgent fixes for stable versions |

Create routine branches from `develop` and open a pull request back to it. Prepare releases from `develop` and open a pull request to `main`. Create hotfix branches from `main` and bring the merged fix back to `develop`. Use Conventional Commits, such as `feat(frontend): add sales filters`. Use an annotated tag for a verified release baseline.

Examples for future work include `feature/backend-foundation`, `feature/sales-api`, `feature/demand-forecasting`, and `feature/frontend-refinement`.

## Main branch protection

Where the GitHub plan permits, require pull requests, the **Frontend quality** CI check, resolved review conversations, and linear history. Block force pushes and branch deletion. Set required approvals to zero for the single-developer phase. Use squash or rebase merging when linear history is enforced.

Private repository enforcement depends on the account plan. Apply the same review and CI practices manually while enforcement is unavailable. See [GitHub branch protection availability](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches).
