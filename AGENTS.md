# AGENTS.md

## Project

Hexlet educational project: a call-booking service.

- `backend/` — Spring Boot, Java 25, Maven, H2.
- `frontend/` — Vite, React 19, TypeScript, Mantine.
- `contract/` — TypeSpec API contract and generation scripts.
- `README.md` — task description.

Versions live in `mise.toml`, `backend/pom.xml`, `frontend/package.json` and
`contract/package.json`.

## Commands

Run them from the repository root.

```bash
mise install      # Install the pinned tools
mise run setup    # Install the Git hooks
mise run backend  # Start the backend on http://localhost:8080
mise run frontend # Start the frontend on http://localhost:5173
mise run lint     # Lint the backend and the frontend
mise run test     # Run the backend and frontend tests
mise run browser-install # Install Chromium for the real-app browser scenario
mise run test-e2e # Run the browser scenario against real backend and frontend
mise run generate # Compile TypeSpec into OpenAPI and the frontend client SDK
mise run check-contract # Verify generated artifacts and frontend SDK usage
mise run check    # Run every gate; this is what CI runs
mise run fix      # Apply safe automatic fixes
```

`mise run check` is the source of truth. Treat a failure as blocking.

## Commit format

Use Conventional Commits, for example `feat: add booking form` or
`fix(api): reject past dates`. When the commit belongs to an issue, put its number in
the scope: `feat(#1): add landing page`. The `commit-msg` hook rejects other messages.

## Pull requests

- Open pull requests with `.github/pull_request_template.md` and fill in the
  checks, risks and rollback sections.
- Always link the original request ticket, even when the work came through a
  specification. For example, a ticket derived from #7 must include
  `Source: #7`; also link the specification and dependency tickets and use
  `Closes #N` for delivered tickets.
- Link the human approval comment or decision that agrees the scope. Do not
  describe approval in prose without a link.
- For `implement-spec`, report the result for each related ticket, keep fixes
  in the same branch, and make follow-up commits after review comments so the
  changes are visible in history.
- Resolve every review finding or explain why it is not applicable; turn at
  least one recurring finding into a test, a lint rule or an instruction
  update. Read and follow `REVIEW.md`; update it when the agreed rules change.

## Repository rules

- Never edit, delete or rename `.github/workflows/hexlet-check.yml`. Hexlet
  runs it automatically, and the repository name must not change.
- Keep exceptions narrow. A jactionlint exception must name the rule, the file
  or `uses` it covers, a reason, and an expiry date.
- Add a check in the same change as the artifact it validates, not before.
- Fix the standard or the code; do not weaken a gate to get a green build.

## API contract and generated artifacts

- TypeSpec source: `contract/main.tsp`, emitter config in `contract/tspconfig.yaml`.
- Generated OpenAPI document: `contract/openapi/meetme.openapi.yaml`.
- Generated client SDK: every file under `frontend/src/api/generated/`, including
  `frontend/src/api/generated/package.json`,
  `frontend/src/api/generated/tsconfig.json` and
  `frontend/src/api/generated/src/**`.
- Edit the TypeSpec contract, then run `mise run generate`. Never edit any
  generated OpenAPI or SDK file by hand.
- `mise run check` fails when regeneration changes or adds any file in the
  generated paths, when the OpenAPI document is invalid, or when production
  frontend code calls the API without the generated SDK. Test files may mock
  `fetch` beneath the SDK.
- There is no suitable TypeSpec server generator for Java/Spring Boot, so the
  Spring backend is hand-written against the same contract. See
  `docs/typespec-contract.md` for details.

## Tooling layout

- `mise.toml`/`mise.lock` pin tools and define tasks
- `hk.pkl` defines hooks
- `.github/workflows/quality.yml` runs `mise run check` in CI on pushes to
  `main` and on pull requests, and uploads the browser scenario result with the
  head SHA
- `.github/workflows/opencode.yml` responds to `/oc` and `/opencode` issue comments
- `.github/workflows/opencode-triage.yml` triages newly opened trusted issues with the `triage` skill

## GitHub agent commands

In a GitHub issue comment, trusted participants can ask the CI agent to work:

- `/oc explain this issue` — explain the issue;
- `/oc fix this issue` — implement a fix in a branch and open a pull request;
- `/opencode <request>` — same, using the `/opencode` prefix.

The agent uses `opencode/deepseek-v4.1-flash`, the pinned OpenCode CLI, project
skills restored from `skills-lock.json` into `.agents/skills/`, and the GitHub
Issues settings in `docs/agents/`.

## Agent skills

### Issue tracker

Issues and specs live as GitHub issues in `miterial/ai-for-developers-project-387`,
managed with the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Default five-role vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`,
`ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See
`docs/agents/domain.md`.
