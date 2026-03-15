#!/usr/bin/env node

const { program } = require('commander');
const path = require('path');

// Import command modules
const init = require('../src/init');
const context = require('../src/context');
const record = require('../src/record');
const query = require('../src/query');
const timeline = require('../src/timeline');
const hooks = require('../src/hooks');
const summarize = require('../src/summarize');

program
  .name('gitmemory')
  .description('Git-native memory system for AI agents')
  .version('0.1.0');

// Init command
program
  .command('init')
  .description('Initialize .memory/ directory in current git repository')
  .option('--ai <agent>', 'Add AI agent-specific instructions (claude, cursor, codex)')
  .action(async (options) => {
    try {
      await init.initialize(options);
    } catch (error) {
      console.error('Error:', error.message);
      process.exit(1);
    }
  });

// Context commands
const contextCmd = program
  .command('context')
  .description('Manage working context');

contextCmd
  .command('show')
  .alias('')
  .description('Show current context')
  .action(async () => {
    try {
      await context.show();
    } catch (error) {
      console.error('Error:', error.message);
      process.exit(1);
    }
  });

contextCmd
  .command('set <project>')
  .description('Switch to a project context')
  .action(async (project) => {
    try {
      await context.set(project);
    } catch (error) {
      console.error('Error:', error.message);
      process.exit(1);
    }
  });

contextCmd
  .command('clear')
  .description('Clear current context')
  .action(async () => {
    try {
      await context.clear();
    } catch (error) {
      console.error('Error:', error.message);
      process.exit(1);
    }
  });

// Record commands
const recordCmd = program
  .command('record')
  .description('Record information in memory');

recordCmd
  .command('project <name>')
  .description('Create or update a project')
  .option('-d, --description <desc>', 'Project description')
  .option('-s, --status <status>', 'Project status (active, paused, completed, killed)', 'active')
  .action(async (name, options) => {
    try {
      await record.project(name, options);
    } catch (error) {
      console.error('Error:', error.message);
      process.exit(1);
    }
  });

recordCmd
  .command('person <name>')
  .description('Record a person or entity')
  .option('-r, --role <role>', 'Person\'s role')
  .option('-n, --notes <notes>', 'Additional notes')
  .option('-e, --email <email>', 'Email address')
  .action(async (name, options) => {
    try {
      await record.person(name, options);
    } catch (error) {
      console.error('Error:', error.message);
      process.exit(1);
    }
  });

recordCmd
  .command('decision <title>')
  .description('Record a decision (ADR-style)')
  .option('-c, --context <context>', 'Decision context')
  .option('-d, --decision <decision>', 'The decision made')
  .option('-o, --consequences <consequences>', 'Expected consequences')
  .action(async (title, options) => {
    try {
      await record.decision(title, options);
    } catch (error) {
      console.error('Error:', error.message);
      process.exit(1);
    }
  });

recordCmd
  .command('event <description>')
  .description('Add event to today\'s timeline')
  .action(async (description) => {
    try {
      await record.event(description);
    } catch (error) {
      console.error('Error:', error.message);
      process.exit(1);
    }
  });

recordCmd
  .command('product <name>')
  .description('Record a product')
  .option('-u, --url <url>', 'Product URL')
  .option('-s, --status <status>', 'Product status (active, killed, paused)', 'active')
  .option('-d, --description <desc>', 'Product description')
  .action(async (name, options) => {
    try {
      await record.product(name, options);
    } catch (error) {
      console.error('Error:', error.message);
      process.exit(1);
    }
  });

// Query commands
program
  .command('search <query>')
  .description('Search across all memory files')
  .option('-l, --limit <limit>', 'Limit results', '10')
  .action(async (queryText, options) => {
    try {
      await query.search(queryText, options);
    } catch (error) {
      console.error('Error:', error.message);
      process.exit(1);
    }
  });

program
  .command('projects')
  .description('List all projects')
  .option('-s, --status <status>', 'Filter by status')
  .action(async (options) => {
    try {
      await query.projects(options);
    } catch (error) {
      console.error('Error:', error.message);
      process.exit(1);
    }
  });

program
  .command('people')
  .description('List all people')
  .action(async () => {
    try {
      await query.people();
    } catch (error) {
      console.error('Error:', error.message);
      process.exit(1);
    }
  });

program
  .command('products')
  .description('List all products')
  .option('-s, --status <status>', 'Filter by status')
  .action(async (options) => {
    try {
      await query.products(options);
    } catch (error) {
      console.error('Error:', error.message);
      process.exit(1);
    }
  });

program
  .command('decisions')
  .description('List all decisions')
  .option('-d, --days <days>', 'Last N days', '30')
  .action(async (options) => {
    try {
      await query.decisions(options);
    } catch (error) {
      console.error('Error:', error.message);
      process.exit(1);
    }
  });

// Timeline commands
program
  .command('timeline')
  .description('Show timeline')
  .option('-d, --days <days>', 'Last N days', '7')
  .action(async (options) => {
    try {
      await timeline.show(options);
    } catch (error) {
      console.error('Error:', error.message);
      process.exit(1);
    }
  });

program
  .command('sync')
  .description('Generate timeline from git log')
  .option('-d, --days <days>', 'Sync last N days', '7')
  .action(async (options) => {
    try {
      await timeline.sync(options);
    } catch (error) {
      console.error('Error:', error.message);
      process.exit(1);
    }
  });

// Hooks commands
const hooksCmd = program
  .command('hooks')
  .description('Manage git hooks');

hooksCmd
  .command('install')
  .description('Install git hooks for automatic memory updates')
  .action(async () => {
    try {
      await hooks.install();
    } catch (error) {
      console.error('Error:', error.message);
      process.exit(1);
    }
  });

hooksCmd
  .command('uninstall')
  .description('Remove git hooks')
  .action(async () => {
    try {
      await hooks.uninstall();
    } catch (error) {
      console.error('Error:', error.message);
      process.exit(1);
    }
  });

// Summarize command
program
  .command('summarize')
  .description('AI-powered summarization of recent activity')
  .option('-d, --days <days>', 'Summarize last N days', '7')
  .option('-m, --model <model>', 'AI model to use (claude, gpt)', 'claude')
  .action(async (options) => {
    try {
      await summarize.generate(options);
    } catch (error) {
      console.error('Error:', error.message);
      process.exit(1);
    }
  });

// Export commands
program
  .command('export')
  .description('Export memory as structured data')
  .option('-f, --format <format>', 'Export format (json, markdown)', 'json')
  .option('-o, --output <file>', 'Output file (default: stdout)')
  .action(async (options) => {
    try {
      await query.exportMemory(options);
    } catch (error) {
      console.error('Error:', error.message);
      process.exit(1);
    }
  });

// Handle missing subcommand for context
program.hook('preSubcommand', (thisCommand, subcommand) => {
  if (thisCommand.name() === 'context' && !subcommand) {
    context.show().catch(error => {
      console.error('Error:', error.message);
      process.exit(1);
    });
  }
});

program.parse();