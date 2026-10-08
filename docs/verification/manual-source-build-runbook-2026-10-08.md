# Manual source verification — operator runbook

**Purpose:** Recheck the current application source in a clean GitHub-hosted environment when the earlier offline isolated build could not install npm packages.

## Safety and limits
- The workflow in `.github/workflows/manual-source-restore-check.yml` runs **only** by manual `workflow_dispatch`.
- It runs `npm ci --no-audit --no-fund`, `npm run typecheck`, `npm run lint`, and `npm run build` from a clean checkout on Node 22.
- No production credentials, whop secrets, Base44 app IDs, environment secrets, data restoration, database migrations, `base44 deploy`, or publishing are configured.
- The job has `contents: read` only and a 25-minute timeout.
- **Runner usage may incur GitHub charges.** Review available minutes and billing before clicking Run.
- Passing these commands proves install + static/build feasibility at that revision **only**. It does not prove live app behavior, Base44 entity registration, database backup, rollback, or disaster recovery.
- Package install scripts run third-party code; never treat a CI build as an absolute security sandbox. Review dependencies and GitHub policy before running.

## Owner operation
1. Review the PR's changed files. The workflow does not run automatically on PRs or pushes.
2. After owner approval and merge, navigate to the application's GitHub repository **Actions** tab.
3. Select **Clean source build verification (manual)**, click **Run workflow**, and choose `main`. Record its exact commit SHA before running.
4. Review each step and save run URL, outcome and logs. `npm ci` can fail due to package/registry constraints; report that specifically rather than as a code regression.
5. If a step fails, open a separate scoped review PR to repair that failure. Avoid broad refactors or builder credits for diagnosis.
6. Report `PASS` only if all four commands complete successfully. For an unrun or blocked workflow, retain `NOT VERIFIED`.

## Follow-up: separate restore proofs
1. Compare a fresh archived ZIP SHA-256 and archived source manifest with GitHub's recorded revision.
2. Establish an independently stored and access-controlled backup of Base44 user data, metadata, and any needed non-secret deployment configuration.
3. Use a dedicated isolated Base44 app/test environment for restore drills, using synthetic data. Never restore into production by default.
4. Verify data completeness, identity ownership, private data isolation, and recovery after hard deletion and platform outage. Existing snapshot helpers are not equivalent to off-platform disaster recovery.
5. Only then upgrade the recovery gate from `NOT VERIFIED` based on dated evidence.

**Authority:** Product specifications and release decisions live in `leongousman1/bible-preceptor-app`. This implementation-repository CI experiment does not supersede its approved release record.
