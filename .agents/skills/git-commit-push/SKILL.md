---
name: git-commit-push
description: Stage, commit, and push only the current task's changes, and create a pull request when requested.
---

# Git Commit, Push, and Pull Request

Follow the workflow through the requested outcome:

1. **Scope task changes:** Inspect branch, status, staged/unstaged diffs, and untracked files; use recorded starting state to separate current-task edits from pre-existing work.
2. **Prepare PR branch (if opening a PR):** Resolve target repo and base branch; if currently on base, create a task branch before committing.
3. **Stage and verify diff:** Stage full task paths or selectively stage mixed files. Review the exact diff to commit—verify zero secrets, credentials, `.env` files, or temp artifacts, and honor repo commit conventions and hooks (never `--no-verify` unless explicitly requested).
4. **Isolate unrelated staged work:** Preserve pre-existing staged edits. Use `git commit --only -- <paths>` only when each named path belongs entirely to the task (it commits the full working-tree diff of named paths; stage new files first); for mixed files, commit via a verified task-only index. Stop and report if edits cannot be safely isolated.
5. **Confirm and push:** Verify the commit matches reviewed changes. Resolve destination remote/branch, verify outgoing commits against the current remote (and the PR head's commits and diff against the current base for a new branch/PR), and stop if ambiguous or unrelated work would publish. Push with explicit refspec and `--no-follow-tags` (never `--force`/`--force-with-lease` unless requested), then confirm receipt; report local commit and blocker on failure.

## Create the pull request

- Use the repo host's tool; reuse an open PR for the same head and base (including repos).
- Use the repo's PR template if present, summarizing task changes and checks actually run; pass head/base explicitly, use structured fields or a body file for multiline text, and honor draft status.
- Before retrying a failed creation, check whether the PR already exists.
- Report commit hash, branch, and PR URL (or pushed branch + blocker on failure).
