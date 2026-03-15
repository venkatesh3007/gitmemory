#!/usr/bin/env node

/**
 * Simple test runner for GitMemory
 * Run with: npm test
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('🧪 Running GitMemory tests...\n');

const testDir = path.join(__dirname, 'temp-test-repo');

// Cleanup function
function cleanup() {
  if (fs.existsSync(testDir)) {
    execSync(`rm -rf "${testDir}"`);
  }
}

// Setup test repository
function setup() {
  cleanup();
  fs.mkdirSync(testDir, { recursive: true });
  process.chdir(testDir);
  
  // Initialize git repo
  execSync('git init', { stdio: 'ignore' });
  execSync('git config user.email "test@example.com"', { stdio: 'ignore' });
  execSync('git config user.name "Test User"', { stdio: 'ignore' });
  
  // Create initial commit
  fs.writeFileSync('README.md', '# Test Repo');
  execSync('git add README.md', { stdio: 'ignore' });
  execSync('git commit -m "Initial commit"', { stdio: 'ignore' });
}

// Test functions
function test(description, testFn) {
  try {
    testFn();
    console.log(`✅ ${description}`);
  } catch (error) {
    console.log(`❌ ${description}`);
    console.log(`   Error: ${error.message}`);
    process.exit(1);
  }
}

// Get the gitmemory command
const gitMemoryCmd = path.join(__dirname, '..', 'bin', 'gitmemory.js');

function runGitMemory(command) {
  return execSync(`node "${gitMemoryCmd}" ${command}`, { encoding: 'utf8' });
}

// Run tests
try {
  setup();
  
  // Test 1: Initialize
  test('Initialize GitMemory', () => {
    const output = runGitMemory('init');
    if (!output.includes('GitMemory initialized successfully')) {
      throw new Error('Initialization failed');
    }
    
    if (!fs.existsSync('.memory')) {
      throw new Error('.memory directory not created');
    }
    
    if (!fs.existsSync('.memory/README.md')) {
      throw new Error('.memory/README.md not created');
    }
  });
  
  // Test 2: Record project
  test('Record project', () => {
    const output = runGitMemory('record project "Test Project" --description "A test project"');
    if (!output.includes('Created project: Test Project')) {
      throw new Error('Project creation failed');
    }
    
    if (!fs.existsSync('.memory/projects/test-project.md')) {
      throw new Error('Project file not created');
    }
  });
  
  // Test 3: Record person
  test('Record person', () => {
    const output = runGitMemory('record person "John Doe" --role "Developer"');
    if (!output.includes('Recorded person: John Doe')) {
      throw new Error('Person recording failed');
    }
    
    if (!fs.existsSync('.memory/people/john-doe.md')) {
      throw new Error('Person file not created');
    }
  });
  
  // Test 4: Record event
  test('Record event', () => {
    const output = runGitMemory('record event "Started testing"');
    if (!output.includes('Recorded event: Started testing')) {
      throw new Error('Event recording failed');
    }
  });
  
  // Test 5: Set context
  test('Set context', () => {
    const output = runGitMemory('context set "Test Project"');
    if (!output.includes('Context switched to: Test Project')) {
      throw new Error('Context switching failed');
    }
  });
  
  // Test 6: List projects
  test('List projects', () => {
    const output = runGitMemory('projects');
    if (!output.includes('Test Project')) {
      throw new Error('Project listing failed');
    }
  });
  
  // Test 7: Search
  test('Search memory', () => {
    const output = runGitMemory('search "test"');
    if (!output.includes('Search results')) {
      throw new Error('Search failed');
    }
  });
  
  // Test 8: Timeline sync
  test('Timeline sync', () => {
    const output = runGitMemory('sync');
    if (!output.includes('Updated') && !output.includes('commits')) {
      throw new Error('Timeline sync failed');
    }
  });
  
  console.log('\n🎉 All tests passed!');
  
} catch (error) {
  console.log(`\n💥 Test execution failed: ${error.message}`);
  process.exit(1);
} finally {
  cleanup();
}