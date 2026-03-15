const fs = require('fs');
const path = require('path');
const utils = require('./utils');

/**
 * Initialize .memory/ directory in current git repository
 */

async function initialize(options = {}) {
  // Check if we're in a git repository
  if (!utils.isGitRepo()) {
    throw new Error('Not in a git repository. Run "git init" first.');
  }

  const gitRoot = utils.getGitRoot();
  const memoryDir = path.join(gitRoot, '.memory');

  // Check if already initialized
  if (utils.isInitialized()) {
    console.log('✅ GitMemory already initialized in this repository');
    console.log(`📁 Memory directory: ${memoryDir}`);
    return;
  }

  console.log('🧠 Initializing GitMemory...');

  // Create .memory directory structure
  const dirs = [
    '.memory',
    '.memory/projects',
    '.memory/people',
    '.memory/decisions',
    '.memory/timeline',
    '.memory/products'
  ];

  for (const dir of dirs) {
    const fullPath = path.join(gitRoot, dir);
    utils.ensureDir(fullPath);
    console.log(`📁 Created ${dir}/`);
  }

  // Create .gitkeep files for empty directories
  const gitkeepDirs = ['projects', 'people', 'decisions', 'timeline', 'products'];
  for (const dir of gitkeepDirs) {
    const gitkeepPath = path.join(memoryDir, dir, '.gitkeep');
    fs.writeFileSync(gitkeepPath, '');
  }

  // Create README.md in .memory/
  const readmeContent = createReadmeContent();
  fs.writeFileSync(path.join(memoryDir, 'README.md'), readmeContent);
  console.log('📄 Created .memory/README.md');

  // Create context.json
  const contextContent = {
    active_project: null,
    active_task: null,
    started_at: utils.getCurrentDateTime(),
    git_branch: utils.getCurrentBranch()
  };
  utils.writeJsonFile(path.join(memoryDir, 'context.json'), contextContent);
  console.log('⚡ Created .memory/context.json');

  // Create products/index.json
  const productsContent = [];
  utils.writeJsonFile(path.join(memoryDir, 'products', 'index.json'), productsContent);
  console.log('🏭 Created .memory/products/index.json');

  // Create hooks.json
  const hooksContent = {
    post_commit: {
      enabled: false,
      command: "gitmemory record event \"Committed: $(git log -1 --pretty=%s)\""
    },
    post_merge: {
      enabled: false,
      command: "gitmemory sync"
    }
  };
  utils.writeJsonFile(path.join(memoryDir, 'hooks.json'), hooksContent);
  console.log('🪝 Created .memory/hooks.json');

  // Add AI-specific instructions if requested
  if (options.ai) {
    await addAIInstructions(options.ai, gitRoot);
  }

  // Add .memory/ to git (don't ignore it!)
  try {
    utils.gitCommand('add .memory/');
    console.log('✨ Added .memory/ to git staging area');
    console.log('💡 Run "git commit -m \\"Initialize GitMemory\\"" to save to version control');
  } catch (error) {
    console.warn('⚠️  Could not add .memory/ to git automatically. Please run:');
    console.warn('   git add .memory/');
    console.warn('   git commit -m "Initialize GitMemory"');
  }

  console.log('\n🎉 GitMemory initialized successfully!');
  console.log('\n📚 Quick start:');
  console.log('   gitmemory record project "My Project" --description "Project description"');
  console.log('   gitmemory record person "John Doe" --role "Developer"');
  console.log('   gitmemory record event "Started working on feature X"');
  console.log('   gitmemory context set "My Project"');
  console.log('   gitmemory search "feature"');
  console.log('\n📖 Full documentation: https://github.com/venkatesh3007/gitmemory');
}

function createReadmeContent() {
  return `# GitMemory Directory

This directory is managed by [GitMemory](https://github.com/venkatesh3007/gitmemory) — a git-native memory system for AI agents.

## What's Here

- \`context.json\` — Current working context (active project, task)
- \`projects/\` — One markdown file per project
- \`people/\` — People and entities you work with
- \`decisions/\` — Architecture Decision Records (ADRs)
- \`timeline/\` — Daily timeline entries (auto-generated from git + manual)
- \`products/\` — Product registry with status and URLs
- \`hooks.json\` — Git hooks configuration

## How It Works

GitMemory gives AI agents (Claude Code, Cursor, Codex, OpenClaw) persistent memory across sessions. Everything is:

- **Git-native** — Memory is version controlled alongside your code
- **Human-readable** — All files are markdown or JSON
- **Structured** — Conventions that any agent can understand
- **Searchable** — Full-text search across all memory files

## Commands

\`\`\`bash
gitmemory record project "My Project"       # Create project
gitmemory record person "John Doe"          # Record a person
gitmemory record event "Built the feature"  # Add timeline event
gitmemory context set "My Project"          # Switch context
gitmemory search "feature"                  # Search memory
gitmemory timeline                          # Show recent activity
\`\`\`

## For AI Agents

When working on this repository:

1. **Check context**: Read \`context.json\` to see what project/task is active
2. **Check project**: Read \`projects/<project-name>.md\` for current status, decisions, blockers
3. **Record decisions**: Use \`gitmemory record decision\` for architecture choices
4. **Update timeline**: Use \`gitmemory record event\` for significant progress
5. **Search memory**: Use \`gitmemory search <query>\` to find past decisions/context

This memory persists across all AI sessions. Read it. Use it. Update it.
`;
}

async function addAIInstructions(aiAgent, gitRoot) {
  const instructions = generateAIInstructions(aiAgent);
  let targetFile;

  switch (aiAgent.toLowerCase()) {
    case 'claude':
      targetFile = 'CLAUDE.md';
      break;
    case 'cursor':
      targetFile = '.cursorrules';
      break;
    case 'codex':
      targetFile = 'CODEX.md';
      break;
    default:
      targetFile = `AI_INSTRUCTIONS_${aiAgent.toUpperCase()}.md`;
  }

  const filePath = path.join(gitRoot, targetFile);
  
  // If file exists, append GitMemory section
  let content = '';
  if (fs.existsSync(filePath)) {
    content = fs.readFileSync(filePath, 'utf8');
    if (!content.includes('GitMemory')) {
      content += '\n\n' + instructions;
    }
  } else {
    content = instructions;
  }

  fs.writeFileSync(filePath, content);
  console.log(`🤖 Added GitMemory instructions to ${targetFile}`);
}

function generateAIInstructions(aiAgent) {
  const baseInstructions = `## GitMemory Integration

This repository uses GitMemory for persistent AI agent memory. Before working:

1. **Check current context**: \`cat .memory/context.json\`
2. **Load active project**: \`cat .memory/projects/<project-slug>.md\` (if set in context)
3. **Search for relevant context**: \`gitmemory search "<relevant-keywords>"\`

When making significant changes:

1. **Record decisions**: \`gitmemory record decision "Title" --context "..." --decision "..." --consequences "..."\`
2. **Update timeline**: \`gitmemory record event "Implemented feature X"\`
3. **Update project status**: Edit \`.memory/projects/<project>.md\` directly

Memory files to check:
- \`.memory/context.json\` — What are we working on?
- \`.memory/projects/\` — Project status, blockers, decisions
- \`.memory/people/\` — Team members, stakeholders, contacts
- \`.memory/timeline/\` — Recent activity and progress

Always maintain context across sessions by reading and updating GitMemory.`;

  switch (aiAgent.toLowerCase()) {
    case 'claude':
      return `# Claude Code Instructions

${baseInstructions}

## Claude-Specific Usage

Use GitMemory CLI commands when working:
\`\`\`bash
gitmemory context                    # Check what we're working on
gitmemory projects                   # List all projects
gitmemory search "authentication"    # Find relevant past work
gitmemory record event "Fixed bug"   # Log progress
\`\`\`

This memory persists across all Claude Code sessions.`;

    case 'cursor':
      return `# Cursor Rules - GitMemory Integration

${baseInstructions}

## Cursor Workflow

1. Check \`.memory/context.json\` before starting
2. Search \`.memory/\` for relevant background
3. Update memory after significant changes
4. Use GitMemory CLI for structured updates

This ensures continuity across all Cursor sessions.`;

    default:
      return baseInstructions;
  }
}

module.exports = {
  initialize
};