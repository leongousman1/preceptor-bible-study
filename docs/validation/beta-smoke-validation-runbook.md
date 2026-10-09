# Bible Preceptor — Beta smoke validation runbook

**Status: NOT RUN.** This is an execution plan, not evidence of browser, backend, OAuth, or security validation.

## Known source baseline
Canonical `main` commit `e4ec954fb0bf67dca9e9e6452a8e9953e75ed540` passed the [manual clean-source workflow](https://github.com/leongousman1/preceptor-bible-study/actions/runs/37829009465): locked dependency install, TypeScript (zero errors), ESLint, production build, strict gate.

No browser/integration test scripts currently appear in `package.json`; source validation does not demonstrate runtime correctness.

## Environment safeguards
- Use an authorized disposable **test account** and **test data**. Record test commit SHA, browser, viewport, URL, environment, observed/expected result, and sanitized evidence.
- Per repository README, use `base44 dev` for local frontend and in-memory local backend; a previously published app is required for local frontend settings. Local entity data is erased when the backend restarts.
- **Do not use `base44 dev --remote` for mutating tests**: the README warns it writes to production data. No publishing, deployment, or live user data changes are authorized by this runbook.
- The README says OAuth login and Core integrations may be forwarded to the deployed app even during local development. OAuth testing requires explicitly authorized staging accounts/infrastructure; otherwise label BLOCKED.

## Test matrix
Track each item as `PASS / FAIL / BLOCKED / NOT RUN`, with evidence and reproduction steps.

| ID | Workflow to test | Pass criteria |
| --- | --- | --- |
| AUTH-01 | Signed out: visit `/`, `/library`, `/notes`, `/settings` | Private routes demand authentication and do not expose data |
| AUTH-02 | Test login, refresh, sign-out, browser Back | Session and access controls function correctly |
| AUTH-03 | Password recovery pages `/forgot-password` and `/reset-password` | Appropriate success/errors; no secret leakage |
| READ-01 | Open `/`, choose KJV book, chapter, verse | Correct passage and location displayed |
| READ-02 | Previous/next chapter at book boundary | Correct navigation and boundary handling |
| READ-03 | Select verse and open Inspector (desktop + mobile drawer) | Selected verse and related actions remain available |
| PRECEPT-01 | Create a personal precept from source to supporting verse | Exact verse relationship preserved |
| PRECEPT-02 | Navigate precept chain and return to starting passage | Study continuity and original context preserved |
| TRAIL-01 | Save, reopen, and resume a test study trail | The correct trail restores with expected steps |
| NOTES-01 | Add/edit personal note; refresh and re-login | Correct persisted record; no duplicate |
| LIB-01 | Open `/library`, `/cross-references`, `/notes` | Test records display and navigate correctly |
| MOBILE-01 | Repeat reading, notes, precepts and trail at phone viewport | No blocking layout; controls operable |
| DATA-01 | Two test users: attempt access to the other's notes/trails | Access blocked without data leakage |
| RECOVERY-01 | Safe test mutation that requires before-state snapshot | Expected recovery snapshot present |
| RECOVERY-02 | High-frequency edits within snapshot throttle window | Throttle does not produce unexpected duplicates |
| RECOVERY-03 | Simulated snapshot failure in isolated environment | Destructive action fails safely where required |
| OAUTH-01 | Valid/invalid or expired test consent handle | Only valid authenticated handle reveals approval controls |
| OAUTH-02 | Cookie-only and bearer-backed sessions (staging only) | Both work as intended; no bogus `Bearer null` |
| OAUTH-03 | Approve, deny, reused handle, expired session (staging only) | Proper single-use grants, redirect/reconnect outcomes |
| OAUTH-04 | Malformed return parameters (staging only) | No unsafe redirect or unintended permission grant |

## Decision gates
1. **Source gate — PASS:** `main` Run #22 verified.
2. **Core product gate — NOT RUN:** AUTH, READ, PRECEPT, TRAIL, NOTES, LIB, MOBILE; block release for critical regressions.
3. **Data protection gate — NOT RUN:** DATA and RECOVERY; use disposable/local data.
4. **OAuth integration gate — NOT RUN:** Test in staging, or explicitly hold the OAuth feature and mark BLOCKED.
5. **Release review — NOT RUN:** Summarize failures, issue references, retest evidence, device/browser coverage, and residual risks. Publishing is a separate authorization.

## Separate CI technical debt
Run #22 has a nonblocking Node.js 20 action-runtime deprecation warning from `actions/checkout@v4` and `actions/setup-node@v4`. Upgrade GitHub Actions in a separate small PR and reverify clean-source workflow; it is not a beta browser validation result.
