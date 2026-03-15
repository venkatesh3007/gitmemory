# GitMemory Directory

This directory is managed by [GitMemory](https://github.com/venkatesh3007/gitmemory) — a git-native memory system for AI agents.

## What's Here

- `context.json` — Current working context (active project, task)
- `projects/` — One markdown file per project
- `people/` — People and entities you work with
- `decisions/` — Architecture Decision Records (ADRs)
- `timeline/` — Daily timeline entries (auto-generated from git + manual)
- `products/` — Product registry with status and URLs
- `hooks.json` — Git hooks configuration

## How It Works

GitMemory gives AI agents (Claude Code, Cursor, Codex, OpenClaw) persistent memory across sessions. Everything is:

- **Git-native** — Memory is version controlled alongside your code
- **Human-readable** — All files are markdown or JSON
- **Structured** — Conventions that any agent can understand
- **Searchable** — Full-text search across all memory files

## Commands

```bash
gitmemory record project "My Project"       # Create project
gitmemory record person "John Doe"          # Record a person
gitmemory record event "Built the feature"  # Add timeline event
gitmemory context set "My Project"          # Switch context
gitmemory search "feature"                  # Search memory
gitmemory timeline                          # Show recent activity
```

## For AI Agents

When working on this repository:

1. **Check context**: Read `context.json` to see what project/task is active
2. **Check project**: Read `projects/<project-name>.md` for current status, decisions, blockers
3. **Record decisions**: Use `gitmemory record decision` for architecture choices
4. **Update timeline**: Use `gitmemory record event` for significant progress
5. **Search memory**: Use `gitmemory search <query>` to find past decisions/context

This memory persists across all AI sessions. Read it. Use it. Update it.
