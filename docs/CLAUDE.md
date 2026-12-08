> Snapshot from 2026-12-02, copied from `CLAUDE.md` in the parent folder of `Ikey-Task-Recovered`. The original is the live version.

# Ikey-Task Recovery

## Project

Ikey-Task is a task manager with an Angular frontend and a NestJS + Prisma backend.
The latest source code was lost. We are rebuilding it from four sources of evidence:

| Folder | What it is | Role |
|---|---|---|
| `Ikey-Task-Old/` | Older version of the source (`backend-prisma/`, `frontend-angular/`) | Starting point |
| `Ikey-Task-Server/` | Compiled production build (`backend/dist/`, `frontend/`) | Source of truth for behavior |
| Screenshots of the live app (`Ikey-Task-Recovered/reference-images/`) | What production looks like | Source of truth for UI |
| `ikey-task-flutter/` | Latest Flutter client (no backend code in this repo) | Read-only evidence for the API contract and feature behavior. If it disagrees with `Ikey-Task-Server/`, Server wins |
| `Ikey-Task-Recovered/` | The rebuilt source | **The only folder we edit** |

Recovery status and open items live in `RECOVERY_NOTES.md`.

## Rules

- **Never modify `Ikey-Task-Old/`, `Ikey-Task-Server/` or `ikey-task-flutter/`.** They are read-only evidence.
- **Only modify `Ikey-Task-Recovered/`.**
- **Recover one module at a time.** Finish and review a module before starting the next.
- **Never guess when evidence is missing.** If Old, Server and the screenshots don't settle a question, stop and ask, or leave a stub.
- **Flag anything unverified with a comment** in the code, saying what could not be confirmed and why (for example `// STUB — deferred, not reconstructed from Server logic.` or `// ...could not be verified against Server`).

## Convention: Server is the source of truth

Where `Ikey-Task-Server` shows the production behavior, match it exactly, even when it looks wrong.
Do not quietly fix bugs that production has. If a Server behavior looks like a bug or a security problem,
keep it and mark it with a `KNOWN GAP` comment that explains:

- what Server does and how it differs from Old
- that it matches Server on purpose and is not a recovery bug
- that it is flagged for a deliberate fix decision later

Example:

```ts
// KNOWN GAP (matches Server behavior, not a recovery bug): <what and why>.
// Preserved to match production; flagged for a deliberate fix decision later.
```

Find all of them with `grep -rn "KNOWN GAP" Ikey-Task-Recovered`.

## Build state

`npm install` has **not** been run yet in `Ikey-Task-Recovered/backend-prisma` or `Ikey-Task-Recovered/frontend-angular`.
No build or compile has been attempted, so expect compile errors on the first build.
