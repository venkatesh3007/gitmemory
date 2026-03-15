const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

/**
 * Utility functions for GitMemory
 */

/**
 * Check if current directory is inside a git repository
 */
function isGitRepo() {
  try {
    execSync('git rev-parse --git-dir', { stdio: 'ignore' });
    return true;
  } catch (error) {
    return false;
  }
}

/**
 * Get the root directory of the git repository
 */
function getGitRoot() {
  try {
    const root = execSync('git rev-parse --show-toplevel', { encoding: 'utf8' }).trim();
    return root;
  } catch (error) {
    throw new Error('Not inside a git repository');
  }
}

/**
 * Get the .memory directory path
 */
function getMemoryDir() {
  return path.join(getGitRoot(), '.memory');
}

/**
 * Check if .memory directory exists and is initialized
 */
function isInitialized() {
  const memoryDir = getMemoryDir();
  return fs.existsSync(memoryDir) && fs.existsSync(path.join(memoryDir, 'README.md'));
}

/**
 * Ensure .memory directory is initialized
 */
function ensureInitialized() {
  if (!isGitRepo()) {
    throw new Error('Not in a git repository. Run "git init" first.');
  }
  
  if (!isInitialized()) {
    throw new Error('GitMemory not initialized. Run "gitmemory init" first.');
  }
}

/**
 * Create directory if it doesn't exist
 */
function ensureDir(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

/**
 * Generate a slug from a string
 */
function slugify(text) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[\s\W-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Get current date in YYYY-MM-DD format
 */
function getCurrentDate() {
  return new Date().toISOString().split('T')[0];
}

/**
 * Get current datetime in ISO format
 */
function getCurrentDateTime() {
  return new Date().toISOString();
}

/**
 * Read JSON file safely
 */
function readJsonFile(filePath, defaultValue = {}) {
  try {
    if (fs.existsSync(filePath)) {
      const content = fs.readFileSync(filePath, 'utf8');
      return JSON.parse(content);
    }
    return defaultValue;
  } catch (error) {
    console.warn(`Warning: Could not read ${filePath}, using default value`);
    return defaultValue;
  }
}

/**
 * Write JSON file safely
 */
function writeJsonFile(filePath, data) {
  const content = JSON.stringify(data, null, 2);
  fs.writeFileSync(filePath, content, 'utf8');
}

/**
 * Read markdown file
 */
function readMarkdownFile(filePath) {
  if (fs.existsSync(filePath)) {
    return fs.readFileSync(filePath, 'utf8');
  }
  return null;
}

/**
 * Write markdown file
 */
function writeMarkdownFile(filePath, content) {
  fs.writeFileSync(filePath, content, 'utf8');
}

/**
 * Get all files in directory with extension
 */
function getFilesWithExtension(dir, ext) {
  if (!fs.existsSync(dir)) {
    return [];
  }
  
  return fs.readdirSync(dir)
    .filter(file => file.endsWith(ext))
    .map(file => path.join(dir, file));
}

/**
 * Execute git command and return output
 */
function gitCommand(command) {
  try {
    return execSync(`git ${command}`, { encoding: 'utf8', cwd: getGitRoot() }).trim();
  } catch (error) {
    throw new Error(`Git command failed: ${command}`);
  }
}

/**
 * Get git log entries for last N days
 */
function getGitLog(days = 7) {
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  try {
    const log = gitCommand(`log --oneline --since="${since}" --reverse`);
    return log ? log.split('\n').filter(line => line.trim()) : [];
  } catch (error) {
    return [];
  }
}

/**
 * Parse git log line
 */
function parseGitLogLine(line) {
  const match = line.match(/^([a-f0-9]{7,})\s+(.+)$/);
  if (match) {
    return {
      hash: match[1],
      message: match[2]
    };
  }
  return null;
}

/**
 * Get current git branch
 */
function getCurrentBranch() {
  try {
    return gitCommand('branch --show-current');
  } catch (error) {
    return 'main';
  }
}

/**
 * Format date for display
 */
function formatDate(date) {
  if (typeof date === 'string') {
    date = new Date(date);
  }
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
}

/**
 * Format datetime for display
 */
function formatDateTime(datetime) {
  if (typeof datetime === 'string') {
    datetime = new Date(datetime);
  }
  return datetime.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

/**
 * Search text in files
 */
function searchInFiles(files, query, limit = 10) {
  const results = [];
  const queryLower = query.toLowerCase();
  
  for (const file of files) {
    try {
      const content = fs.readFileSync(file, 'utf8');
      const lines = content.split('\n');
      
      lines.forEach((line, index) => {
        if (line.toLowerCase().includes(queryLower)) {
          results.push({
            file: path.relative(getMemoryDir(), file),
            line: index + 1,
            content: line.trim(),
            match: line.toLowerCase().indexOf(queryLower)
          });
        }
      });
    } catch (error) {
      // Skip files that can't be read
    }
  }
  
  // Sort by relevance (exact matches first, then by file type)
  results.sort((a, b) => {
    const aExact = a.content.toLowerCase().includes(queryLower);
    const bExact = b.content.toLowerCase().includes(queryLower);
    
    if (aExact && !bExact) return -1;
    if (!aExact && bExact) return 1;
    
    return a.match - b.match;
  });
  
  return results.slice(0, limit);
}

/**
 * Validate email format
 */
function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Truncate text to specified length
 */
function truncate(text, maxLength = 100) {
  if (text.length <= maxLength) {
    return text;
  }
  return text.substring(0, maxLength - 3) + '...';
}

/**
 * Get file modified time
 */
function getFileModTime(filePath) {
  try {
    const stats = fs.statSync(filePath);
    return stats.mtime;
  } catch (error) {
    return null;
  }
}

module.exports = {
  isGitRepo,
  getGitRoot,
  getMemoryDir,
  isInitialized,
  ensureInitialized,
  ensureDir,
  slugify,
  getCurrentDate,
  getCurrentDateTime,
  readJsonFile,
  writeJsonFile,
  readMarkdownFile,
  writeMarkdownFile,
  getFilesWithExtension,
  gitCommand,
  getGitLog,
  parseGitLogLine,
  getCurrentBranch,
  formatDate,
  formatDateTime,
  searchInFiles,
  isValidEmail,
  truncate,
  getFileModTime
};