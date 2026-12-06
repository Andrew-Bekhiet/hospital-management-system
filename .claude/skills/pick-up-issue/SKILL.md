---
name: pick-up-issue
description: Start, build and hand in a Linear issue (HOS-12 etc.) as one branch and one PR. Use when told to work on, implement or fix an issue, or when starting any change in this repo.
---

# Pick up an issue

1. **Read it.** Fetch the issue (Linear MCP, or ask the user to paste it): description, acceptance criteria, blocked-by issues. If a blocker is not Done, say so and ask whether to build against mocks.
2. **Branch.** From an up-to-date `master`, create the branch Linear suggests (`git checkout -b <gitBranchName>`). Move the issue to In Progress.
3. **Read the standard** for each stack you will touch (listed in `AGENTS.md`) and the matching section of `documentation/api-contract.md` once it exists.
4. **Build** the smallest change that meets every acceptance criterion. Frontend: against mock JSON until the endpoint exists. Use the `add-flutter-feature` or `add-website-page` skill for new screens.
5. **Verify.** Run the checks in `AGENTS.md` for every stack touched, then see it working: run the app or open the page and walk each acceptance criterion. Done = all checks pass and every criterion was observed.
6. **Self-review** with the `clean-code-review` skill and fix what it finds.
7. **Hand in.** Commit with a conventional message (`feat(mobile): ...`), push, open a PR whose title ends with the issue ID and whose body ticks the acceptance criteria. Move the issue to In Review.
