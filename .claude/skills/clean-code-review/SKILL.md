---
name: clean-code-review
description: Review a diff or files against this repo's clean code standard before opening a PR or when asked for a review.
---

# Clean code review

1. Get the diff: `git diff master...HEAD` (or the files named).
2. Read `documentation/standards/clean-code.md` and the standard for each stack in the diff.
3. Check every changed hunk against every rule heading: Names, Functions, Files, Comments, Errors, Duplication, Tests, and the stack rules. Also check the `AGENTS.md` rules: shared API client only, contract field names, no business rule enforced in a client, fictional data only.
4. Report findings as `path:line — rule heading — what is wrong — the fix`, most severe first. Then fix them if you are the author. Done = every changed hunk checked against every rule, and each finding fixed or listed.
