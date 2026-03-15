# 🧠 GitMemory

[![MIT License](https://img.shields.io/badge/License-MIT-green.svg)](https://choosealicense.com/licenses/mit/)
[![Node.js Version](https://img.shields.io/badge/node-%3E%3D18.0.0-brightgreen.svg)](https://nodejs.org/)
[![npm](https://img.shields.io/badge/npm-gitmemory-red.svg)](https://npmjs.com/package/gitmemory)

**Git-native memory system for AI agents**

GitMemory gives AI agents (Claude Code, Cursor, Codex, OpenClaw, etc.) structured, persistent, git-versioned memory across sessions and projects. No database. No cloud. Just files + conventions.

## The Problem

- 🔄 **AI agents forget everything** between sessions
- 📄 **Flat files** like CLAUDE.md/MEMORY.md have no structure
- 🗂️ **Multiple projects** lose context constantly
- 🤝 **Team handoffs** lose institutional knowledge
- 🔍 **Context switching** is manual and error-prone

## The Solution

`npx gitmemory init` creates a `.memory/` directory with conventions that any AI agent can read and write to. Git tracks all changes. Memory travels with your code.

## ⚡ Quick Start (30 seconds)

```bash
# In any git repository
npx gitmemory init

# Record your first project
npx gitmemory record project "My App" --description "Building an awesome app"

# Set it as active context
npx gitmemory context set "My App"

# Record some progress
npx gitmemory record event "Set up initial architecture"

# View your memory
npx gitmemory timeline
```

## 🏗️ How It Works

GitMemory creates a `.memory/` directory in your git repo:

```
.memory/
├── README.md              # "This is managed by GitMemory"
├── context.json           # Current working context
├── projects/              # One file per project
│   └── my-app.md
├── people/                # People and entities  
│   └── john-doe.md
├── decisions/             # Architecture Decision Records
│   └── 2026-03-15-use-postgresql.md
├── timeline/              # Daily timeline entries
│   └── 2026-03-15.md
└── products/              # Product registry
    └── index.json
```

Every file is **human-readable** markdown or JSON. AI agents can understand the structure instantly.

## 📚 CLI Reference

### Initialize
```bash
gitmemory init                    # Create .memory/ in current repo
gitmemory init --ai claude        # Add Claude-specific instructions
```

### Context Management
```bash
gitmemory context                 # Show current context
gitmemory context set <project>   # Switch active project
gitmemory context clear           # Clear context
```

### Record Information
```bash
# Projects
gitmemory record project "My App" --description "Description"

# People
gitmemory record person "John Doe" --role "Developer" --email "john@example.com"

# Decisions (ADR-style)
gitmemory record decision "Use PostgreSQL" \
  --context "Need reliable database" \
  --decision "PostgreSQL for main database" \
  --consequences "Better consistency, requires more setup"

# Events (timeline)
gitmemory record event "Deployed to production"

# Products
gitmemory record product "My App" --url "https://myapp.com" --status "active"
```

### Query & Search
```bash
gitmemory search "authentication"  # Full-text search across memory
gitmemory projects                # List all projects
gitmemory people                  # List all people
gitmemory products                # List all products
gitmemory decisions               # List recent decisions
gitmemory timeline                # Show timeline
```

### Git Integration
```bash
gitmemory sync                    # Generate timeline from git log
gitmemory hooks install           # Auto-record commits
gitmemory hooks uninstall         # Remove auto-recording
```

### AI Summarization
```bash
gitmemory summarize               # AI summary of recent activity
gitmemory summarize --days 14     # Last 14 days
gitmemory summarize --model gpt   # Use GPT instead of Claude
```

### Export
```bash
gitmemory export                  # Export as JSON
gitmemory export --format markdown # Export as single markdown file
gitmemory export --output memory.json # Save to file
```

## 🤖 AI Agent Integration

### Claude Code
GitMemory works seamlessly with Claude Code. After `init`, Claude automatically understands your project context, decisions, and progress.

```markdown
# In your prompts:
"Check my GitMemory for context on this project"
"Record this decision in GitMemory"
"What were we working on last week?"
```

### Cursor
```bash
gitmemory init --ai cursor
```
Creates `.cursorrules` with GitMemory integration instructions.

### Any Agent
The `.memory/` directory is self-documenting. Any AI agent can:
1. Read `context.json` for current focus
2. Read `projects/<project>.md` for project details
3. Search memory with `gitmemory search <query>`
4. Record new information with CLI commands

## 🎯 Key Features

### ✅ **Git-Native**
- Memory is version controlled alongside code
- Branch-specific contexts
- Merge conflicts are handled by git
- Full history of memory changes

### ✅ **Zero Dependencies**
- Only requires Node.js 18+ and git
- No database setup
- No cloud services
- Works offline

### ✅ **Agent-Agnostic**
- Works with Claude, Cursor, Codex, OpenClaw
- Human-readable format
- Simple conventions
- Self-documenting structure

### ✅ **Structured Memory**
- Projects with status, blockers, next steps
- People with roles and contact info
- Architecture Decision Records (ADRs)
- Daily timeline with git integration
- Product registry with status tracking

### ✅ **Smart Search**
- Full-text search across all memory
- Context-aware results
- File and line number references
- Relevance ranking

## 🏢 Enterprise Features

### Team Memory
```bash
# Multiple people working on same project
git pull    # Get latest memory updates
gitmemory context set "Shared Project"
gitmemory record person "New Team Member" --role "Designer"
git commit -am "Added new team member to memory"
git push    # Share with team
```

### Knowledge Handoffs
```bash
# Leaving team member documents their knowledge
gitmemory record decision "API Rate Limiting Strategy" \
  --context "High traffic causing issues" \
  --decision "Implement Redis-based rate limiting" \
  --consequences "Reduces server load, adds Redis dependency"

gitmemory record event "Documented rate limiting implementation for handoff"
```

### Cross-Project Context
```bash
# Work on multiple projects
gitmemory context set "Project A"
# ... work on Project A ...
gitmemory context set "Project B" 
# ... work on Project B ...
gitmemory search "authentication"  # Finds relevant info across all projects
```

## 📊 Examples

### Project Memory Structure
```markdown
# My Mobile App

## Status
Active

## Description
React Native app for task management with offline sync

## Key Decisions
- 2026-03-15: Use SQLite for local storage
- 2026-03-14: Implement Redux for state management

## Current Blockers
- Push notifications not working on iOS
- Offline sync conflicts with server data

## Next Steps
- Fix iOS push notification certificates
- Implement conflict resolution for offline sync
- Add user authentication flow

## History
- 2026-03-15: Started offline sync feature
- 2026-03-10: Project created
```

### Daily Timeline
```markdown
# March 15, 2026

## Events
- 09:30: Started working on offline sync
- 11:45: Fixed SQLite schema migration bug
- 14:20: Deployed v1.2.0 to staging
- 16:10: Code review session with team

## Commits
- a1b2c3d Fixed SQLite migration issue
- e4f5g6h Added offline sync for tasks
- h7i8j9k Updated user authentication flow

## Files Changed
- src/database/migrations.js (modified)
- src/sync/offline.js (added)
- package.json (modified)
```

## 🚀 Installation & Setup

### Global Installation
```bash
npm install -g gitmemory
gitmemory init
```

### One-time Use
```bash
npx gitmemory init
```

### Requirements
- Node.js 18+
- Git repository
- macOS, Linux, or Windows

## 🔧 Advanced Usage

### Git Hooks
Auto-record commits and merges:
```bash
gitmemory hooks install
# Now every commit is automatically recorded in timeline
```

### AI Summarization
Requires API keys:
```bash
export ANTHROPIC_API_KEY="sk-..."
gitmemory summarize --model claude

export OPENAI_API_KEY="sk-..."
gitmemory summarize --model gpt
```

### Custom Context
Edit `.memory/context.json` directly:
```json
{
  "active_project": "My App",
  "active_task": "Implement authentication",
  "deadline": "2026-03-20",
  "git_branch": "auth-feature"
}
```

## 📖 Best Practices

### 1. **Record Decisions**
Document why you chose specific approaches:
```bash
gitmemory record decision "Use WebSocket for real-time updates" \
  --context "Users need instant notifications" \
  --decision "WebSocket connection for live updates" \
  --consequences "More complex deployment, better UX"
```

### 2. **Context Switching**
Always set context when switching projects:
```bash
gitmemory context set "Project Name"
```

### 3. **Regular Timeline Updates**
Record significant progress:
```bash
gitmemory record event "Completed user authentication module"
gitmemory record event "Fixed critical security vulnerability"
```

### 4. **Team Coordination**
Document people and their roles:
```bash
gitmemory record person "Sarah Chen" --role "Product Manager" --email "sarah@company.com"
gitmemory record person "API Team" --role "External Dependency"
```

### 5. **Product Tracking**
Track what you're building:
```bash
gitmemory record product "Admin Dashboard" --url "https://admin.app.com" --status "active"
gitmemory record product "Old Mobile App" --status "killed"
```

## 🤝 Contributing

We welcome contributions! See our [Contributing Guide](CONTRIBUTING.md) for details.

### Development Setup
```bash
git clone https://github.com/venkatesh3007/gitmemory.git
cd gitmemory
npm install
npm test
```

### Run Tests
```bash
npm test                    # Run all tests
node tests/run.js          # Run test suite directly
```

## 🐛 Troubleshooting

### Common Issues

**"Not in a git repository"**
```bash
git init                   # Initialize git first
gitmemory init            # Then initialize GitMemory
```

**"GitMemory not initialized"**
```bash
gitmemory init            # Run this in the git repo root
```

**"Permission denied" on hooks**
```bash
chmod +x .git/hooks/*     # Fix hook permissions
```

### Debug Mode
```bash
DEBUG=gitmemory gitmemory <command>
```

## 📝 License

MIT License - see [LICENSE](LICENSE) file.

## 🌟 Why GitMemory?

### For Individuals
- **Never lose context** when switching between projects
- **Track decisions** and their reasoning over time
- **Remember conversations** and important people
- **Measure progress** with automatic timeline generation

### For Teams
- **Shared knowledge base** version controlled with code
- **Onboarding** new team members with full project history
- **Handoffs** with complete context preservation
- **Decision auditing** with full rationale and consequences

### For AI Agents
- **Persistent memory** across all sessions
- **Structured context** that's easy to parse
- **Human-readable** format for transparency
- **Git integration** for automatic updates

---

**Built by [Aikaara Technologies](https://aikaara.com) • Follow us [@AikaaraTech](https://twitter.com/AikaaraTech)**