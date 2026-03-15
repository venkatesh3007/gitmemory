# 🧠 GitMemory

**Git-native memory for AI coding agents.**

Your AI forgets everything between sessions. GitMemory gives it structured, persistent, version-controlled memory — using nothing but files and git.

[![NPM Version](https://img.shields.io/npm/v/gitmemory)](https://www.npmjs.com/package/gitmemory)
[![GitHub License](https://img.shields.io/github/license/aikaara/gitmemory)](https://github.com/aikaara/gitmemory/blob/main/LICENSE)
[![GitHub Stars](https://img.shields.io/github/stars/aikaara/gitmemory)](https://github.com/aikaara/gitmemory/stargazers)

---

## 🚀 Quick Start

```bash
npx gitmemory init
```

That's it. Your repo now has a `.memory/` directory that any AI agent can read and write to.

```bash
$ npx gitmemory init
✓ Created .memory/
✓ Ready. Your AI will remember everything.
```

## 🤔 The Problem

**Day 15 of your sprint.** Your AI agent doesn't remember what happened on day 1.

- 🤯 **Memory resets every session** — Critical context vanishes
- 🔄 **Context switching chaos** — 5 projects, zero continuity  
- 🧠 **Lost institutional knowledge** — Important decisions forgotten

**GitMemory fixes this.**

## ✨ What It Creates

```
.memory/
├── context.json        → What you're working on RIGHT NOW
├── projects/           → One file per project
│   ├── my-app.json
│   └── api-service.json
├── people/             → Key contacts and stakeholders  
│   ├── john-doe.json
│   └── team-leads.json
├── decisions/          → ADR-style decision records
│   ├── 001-use-react.json
│   └── 002-database-choice.json
├── timeline/           → Auto-generated daily activity
│   ├── 2026-03-15.json
│   └── 2026-03-14.json
└── products/           → Product registry with status
    ├── web-app.json
    └── mobile-app.json
```

## 🔧 Commands

### Initialize Memory
```bash
gitmemory init
# Creates .memory/ directory structure
```

### Record Information
```bash
gitmemory record project "My App" --description "React SPA with Node.js backend"
gitmemory record person "John Doe" --role "Tech Lead" --email "john@company.com"
gitmemory record decision "Use React" --reason "Better component reusability"
```

### Set Current Context
```bash
gitmemory context set "My App"
# Updates context.json with current working project
```

### Search Memory
```bash
gitmemory search "deployment"
gitmemory search "database" --type decision
gitmemory search "John" --type person
```

### Generate Timeline
```bash
gitmemory timeline --days 7
gitmemory timeline --since "2026-03-01"
```

### Git Integration
```bash
gitmemory hooks install
# Installs git hooks for automatic memory updates
```

## 🤖 Works With

GitMemory is **agent-agnostic**. If it can read files, it works.

- **Claude Code** — Anthropic's official CLI
- **Cursor** — AI-powered code editor
- **GitHub Copilot** — AI pair programmer
- **Codex** — OpenAI's code model
- **OpenClaw** — AI development platform
- **Windsurf** — Codeium's agentic IDE
- **Any AI agent** that reads files

## 💡 How It Works

### 1. Convention Over Configuration
GitMemory creates a structured `.memory/` directory using established conventions. No databases, no cloud services — just files your AI can read and write.

### 2. Git-Native Storage
Everything is stored in plain JSON files that git can version. Your memory evolves with your project and has full history.

### 3. Agent-Agnostic Design
Any AI agent that can read files can use GitMemory. No special APIs or integrations required.

## 📊 Why Not Just MEMORY.md?

| Feature | MEMORY.md | GitMemory |
|---------|-----------|-----------|
| **Structured** | ❌ Flat file | ✅ Convention-driven |
| **Queryable** | ❌ Manual grep | ✅ Built-in search |
| **Multi-project** | ❌ Everything mixed | ✅ Project-scoped |
| **Auto-recording** | ❌ Manual writes | ✅ Git hooks |
| **Timeline** | ❌ None | ✅ Auto from git log |
| **Context switching** | ❌ Manual | ✅ One command |

## 📁 The Convention

### `context.json`
Current working context for your AI:

```json
{
  "currentProject": "my-app",
  "workingOn": "User authentication system",
  "priority": "high",
  "blockers": ["Need API keys from DevOps"],
  "nextSteps": ["Implement JWT validation", "Add password reset flow"],
  "lastUpdated": "2026-03-15T10:30:00Z"
}
```

### `projects/`
One file per project:

```json
{
  "name": "My App",
  "description": "React SPA with Node.js backend",
  "status": "active",
  "repository": "https://github.com/company/my-app",
  "techStack": ["React", "Node.js", "PostgreSQL"],
  "team": ["john-doe", "jane-smith"],
  "deployUrl": "https://my-app.company.com",
  "createdAt": "2026-03-01T00:00:00Z",
  "lastActive": "2026-03-15T10:30:00Z"
}
```

### `people/`
Key contacts and stakeholders:

```json
{
  "name": "John Doe",
  "role": "Tech Lead",
  "email": "john@company.com",
  "expertise": ["React", "System Design", "DevOps"],
  "projects": ["my-app", "api-service"],
  "preferredContact": "Slack",
  "timezone": "PST"
}
```

### `decisions/`
Architecture Decision Records (ADR):

```json
{
  "id": "001",
  "title": "Use React for Frontend",
  "status": "accepted",
  "date": "2026-03-01",
  "context": "Need to choose frontend framework for new web app",
  "decision": "Use React with TypeScript",
  "reasoning": [
    "Large ecosystem and community support",
    "Team has existing React expertise",
    "Good TypeScript integration"
  ],
  "consequences": [
    "Need to handle state management",
    "Larger bundle size than vanilla JS"
  ],
  "tags": ["frontend", "architecture"]
}
```

### `timeline/`
Auto-generated daily activity:

```json
{
  "date": "2026-03-15",
  "commits": [
    {
      "hash": "abc123",
      "message": "Add user authentication",
      "author": "John Doe",
      "time": "10:30:00"
    }
  ],
  "memoryUpdates": [
    "Updated context: working on auth system",
    "Recorded decision: use JWT tokens"
  ],
  "summary": "Implemented user authentication with JWT tokens"
}
```

### `products/`
Product registry with status:

```json
{
  "name": "My App",
  "type": "web-application",
  "status": "development",
  "version": "0.2.0",
  "repository": "my-app",
  "deployments": {
    "staging": "https://staging.my-app.com",
    "production": "https://my-app.com"
  },
  "metrics": {
    "users": 1250,
    "uptime": "99.9%",
    "lastDeployed": "2026-03-14T15:00:00Z"
  }
}
```

## ⚙️ Configuration

Create `.gitmemoryrc.json` in your repo root for custom configuration:

```json
{
  "memoryDir": ".memory",
  "autoCommit": true,
  "searchIndexes": ["projects", "decisions", "people"],
  "timelineFormat": "daily",
  "hooks": {
    "preCommit": true,
    "postCommit": true
  }
}
```

## 🔗 Git Hooks Integration

GitMemory can automatically update memory when you commit:

```bash
gitmemory hooks install
```

This installs hooks that:
- Update timeline with commit information
- Auto-record project activity
- Maintain memory consistency

## 📚 API Reference

### CLI Commands

#### `gitmemory init [directory]`
Initialize memory structure in current directory or specified directory.

**Options:**
- `--force` — Overwrite existing .memory/ directory
- `--template <name>` — Use specific template (default, minimal, enterprise)

#### `gitmemory record <type> <name> [options]`
Record information in memory.

**Types:** `project`, `person`, `decision`, `product`

**Options:**
- `--description <text>` — Add description
- `--status <status>` — Set status
- `--tags <tag1,tag2>` — Add tags

#### `gitmemory context [action]`
Manage current working context.

**Actions:**
- `set <project>` — Set current project
- `get` — Show current context
- `clear` — Clear context

#### `gitmemory search <query> [options]`
Search through memory files.

**Options:**
- `--type <type>` — Limit to specific type
- `--tags <tag1,tag2>` — Filter by tags
- `--json` — Output as JSON

#### `gitmemory timeline [options]`
Generate timeline from git and memory.

**Options:**
- `--days <n>` — Show last n days
- `--since <date>` — Show since date
- `--format <format>` — Output format (json, markdown)

## 🧪 Examples

### Basic Workflow
```bash
# Initialize memory
npx gitmemory init

# Set up a project
gitmemory record project "E-commerce API" \
  --description "REST API for online store" \
  --status "active"

# Set current context
gitmemory context set "E-commerce API"

# Record a decision
gitmemory record decision "Use PostgreSQL" \
  --reason "Better ACID compliance than NoSQL"

# Search for database-related decisions
gitmemory search "database" --type decision

# Generate weekly timeline
gitmemory timeline --days 7
```

### Team Collaboration
```bash
# Record team members
gitmemory record person "Alice Johnson" \
  --role "Product Manager" \
  --email "alice@company.com"

gitmemory record person "Bob Smith" \
  --role "Backend Developer" \
  --email "bob@company.com"

# Record product information
gitmemory record product "Mobile App" \
  --status "planning" \
  --description "iOS and Android app for e-commerce platform"

# Search for team information
gitmemory search "Alice" --type person
```

## 🤝 Contributing

We welcome contributions! Here's how to get started:

1. **Fork the repository**
2. **Create a feature branch**: `git checkout -b feature/amazing-feature`
3. **Make your changes** and add tests
4. **Commit your changes**: `git commit -m 'Add amazing feature'`
5. **Push to the branch**: `git push origin feature/amazing-feature`
6. **Open a Pull Request**

### Development Setup

```bash
# Clone the repository
git clone https://github.com/aikaara/gitmemory.git
cd gitmemory

# Install dependencies
npm install

# Run tests
npm test

# Build the project
npm run build

# Test CLI locally
npm link
gitmemory --help
```

### Code Style

- Use TypeScript for all new code
- Follow ESLint configuration
- Add JSDoc comments for public APIs
- Include unit tests for new features

## 📋 Roadmap

- [ ] **VS Code Extension** — Native GitMemory support in VS Code
- [ ] **Memory Visualization** — Web dashboard for exploring memory
- [ ] **Smart Suggestions** — AI-powered memory recommendations
- [ ] **Team Memory** — Shared memory across team repositories
- [ ] **Memory Analytics** — Insights into memory usage patterns
- [ ] **Plugin System** — Custom memory types and processors

## 🐛 Known Issues

- Windows path handling needs improvement
- Large repositories may have slow timeline generation
- Git hooks don't work with some Git GUIs

See [Issues](https://github.com/aikaara/gitmemory/issues) for current bug reports and feature requests.

## 📖 Related Projects

- **[MEMORY.md](https://github.com/openclaw/openclaw)** — Simple flat-file memory approach
- **[AI Memory Tools](https://github.com/ai-memory)** — Database-driven AI memory
- **[Git-based Knowledge](https://github.com/git-knowledge)** — Git repository documentation

## 📄 License

MIT License © 2026 [Aikaara Technologies](https://aikaara.com)

See [LICENSE](LICENSE) file for details.

## 🏗️ Built By

**GitMemory** is built by [Aikaara Technologies](https://aikaara.com) as part of the AI-Native Book project.

- **Website**: [gitmemory.dev](https://gitmemory.dev)
- **Documentation**: [docs.gitmemory.dev](https://docs.gitmemory.dev)
- **Support**: [GitHub Issues](https://github.com/aikaara/gitmemory/issues)
- **Community**: [Discord](https://discord.gg/aikaara)

---

<div align="center">

**⭐ Star GitMemory if it helps your AI remember!**

[🧠 GitMemory](https://gitmemory.dev) · [📚 Docs](https://docs.gitmemory.dev) · [🐛 Issues](https://github.com/aikaara/gitmemory/issues) · [💬 Discord](https://discord.gg/aikaara)

</div>