const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const { logAction } = require('../../utils');

/**
 * Bump Version Action
 * Automatically handles semantic versioning and changelog generation
 */

async function execute(state, config, bumpType = 'patch') {
  try {
    const gitmemoryDir = path.join(__dirname, '..', '..', '..', '..');
    const packagePath = path.join(gitmemoryDir, 'package.json');
    
    if (!fs.existsSync(packagePath)) {
      return {
        success: false,
        error: 'package.json not found',
        details: { path: packagePath }
      };
    }
    
    // Read current package.json
    const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
    const currentVersion = packageJson.version;
    
    // Calculate new version
    const newVersion = calculateNewVersion(currentVersion, bumpType);
    
    // Check what changes warrant this bump
    const changesSinceLastVersion = getChangesSinceLastVersion(gitmemoryDir, currentVersion);
    const suggestedBumpType = suggestBumpType(changesSinceLastVersion);
    
    // Use suggested bump type if no specific type requested
    const actualBumpType = bumpType === 'auto' ? suggestedBumpType : bumpType;
    const finalNewVersion = calculateNewVersion(currentVersion, actualBumpType);
    
    // Update package.json
    packageJson.version = finalNewVersion;
    fs.writeFileSync(packagePath, JSON.stringify(packageJson, null, 2) + '\\n');
    
    // Generate changelog entry
    const changelogEntry = generateChangelogEntry(finalNewVersion, changesSinceLastVersion);
    updateChangelog(gitmemoryDir, changelogEntry);
    
    // Update state
    state.development.current_version = finalNewVersion;
    state.development.last_release = {
      version: finalNewVersion,
      date: new Date().toISOString(),
      type: actualBumpType,
      changes: changesSinceLastVersion.length
    };
    
    return {
      success: true,
      message: `Version bumped from ${currentVersion} to ${finalNewVersion}`,
      data: {
        previous_version: currentVersion,
        new_version: finalNewVersion,
        bump_type: actualBumpType,
        changes_count: changesSinceLastVersion.length,
        changelog_updated: true
      }
    };
    
  } catch (error) {
    return {
      success: false,
      error: 'Failed to bump version',
      details: { error: error.message }
    };
  }
}

function calculateNewVersion(currentVersion, bumpType) {
  const [major, minor, patch] = currentVersion.split('.').map(Number);
  
  switch (bumpType) {
    case 'major':
      return `${major + 1}.0.0`;
    case 'minor':
      return `${major}.${minor + 1}.0`;
    case 'patch':
    default:
      return `${major}.${minor}.${patch + 1}`;
  }
}

function getChangesSinceLastVersion(gitmemoryDir, currentVersion) {
  try {
    // Get git log since last version tag or all commits if no tags
    let gitCommand = 'git log --oneline --reverse';
    
    try {
      // Check if there are any version tags
      const tags = execSync('git tag -l "v*"', { cwd: gitmemoryDir, encoding: 'utf8' }).trim();
      if (tags) {
        const lastTag = `v${currentVersion}`;
        gitCommand = `git log ${lastTag}..HEAD --oneline`;
      }
    } catch (error) {
      // No tags found, use all commits
    }
    
    const commits = execSync(gitCommand, { cwd: gitmemoryDir, encoding: 'utf8' }).trim();
    
    if (!commits) return [];
    
    return commits.split('\\n').map(line => {
      const [hash, ...messageParts] = line.split(' ');
      const message = messageParts.join(' ');
      
      return {
        hash: hash,
        message: message,
        type: classifyCommit(message)
      };
    });
    
  } catch (error) {
    logAction('WARN', `Could not get git log: ${error.message}`);
    return [];
  }
}

function classifyCommit(message) {
  const msg = message.toLowerCase();
  
  if (msg.includes('breaking') || msg.includes('major')) return 'breaking';
  if (msg.startsWith('feat') || msg.includes('feature') || msg.includes('add')) return 'feature';
  if (msg.startsWith('fix') || msg.includes('bug') || msg.includes('repair')) return 'fix';
  if (msg.includes('docs') || msg.includes('documentation')) return 'docs';
  if (msg.includes('test') || msg.includes('spec')) return 'test';
  if (msg.includes('refactor') || msg.includes('cleanup')) return 'refactor';
  if (msg.includes('style') || msg.includes('format')) return 'style';
  if (msg.includes('chore') || msg.includes('build') || msg.includes('ci')) return 'chore';
  
  return 'other';
}

function suggestBumpType(changes) {
  const hasBreaking = changes.some(change => change.type === 'breaking');
  const hasFeature = changes.some(change => change.type === 'feature');
  const hasFix = changes.some(change => change.type === 'fix');
  
  if (hasBreaking) return 'major';
  if (hasFeature) return 'minor';
  if (hasFix || changes.length > 0) return 'patch';
  
  return 'patch'; // Default
}

function generateChangelogEntry(version, changes) {
  const date = new Date().toISOString().split('T')[0];
  let entry = `\\n## [${version}] - ${date}\\n\\n`;
  
  if (changes.length === 0) {
    entry += '### Changed\\n- Initial release\\n';
    return entry;
  }
  
  // Group changes by type
  const groupedChanges = {
    breaking: [],
    feature: [],
    fix: [],
    docs: [],
    refactor: [],
    other: []
  };
  
  changes.forEach(change => {
    const group = groupedChanges[change.type] || groupedChanges.other;
    group.push(change.message);
  });
  
  // Add sections in order
  if (groupedChanges.breaking.length > 0) {
    entry += '### ⚠️ BREAKING CHANGES\\n';
    groupedChanges.breaking.forEach(msg => entry += `- ${msg}\\n`);
    entry += '\\n';
  }
  
  if (groupedChanges.feature.length > 0) {
    entry += '### ✨ Added\\n';
    groupedChanges.feature.forEach(msg => entry += `- ${msg}\\n`);
    entry += '\\n';
  }
  
  if (groupedChanges.fix.length > 0) {
    entry += '### 🐛 Fixed\\n';
    groupedChanges.fix.forEach(msg => entry += `- ${msg}\\n`);
    entry += '\\n';
  }
  
  if (groupedChanges.docs.length > 0) {
    entry += '### 📖 Documentation\\n';
    groupedChanges.docs.forEach(msg => entry += `- ${msg}\\n`);
    entry += '\\n';
  }
  
  if (groupedChanges.refactor.length > 0) {
    entry += '### 🔧 Changed\\n';
    groupedChanges.refactor.forEach(msg => entry += `- ${msg}\\n`);
    entry += '\\n';
  }
  
  // Other changes
  const otherChanges = [...groupedChanges.other];
  if (otherChanges.length > 0) {
    entry += '### Other\\n';
    otherChanges.forEach(msg => entry += `- ${msg}\\n`);
    entry += '\\n';
  }
  
  return entry;
}

function updateChangelog(gitmemoryDir, newEntry) {
  const changelogPath = path.join(gitmemoryDir, 'CHANGELOG.md');
  
  let content = '';
  if (fs.existsSync(changelogPath)) {
    content = fs.readFileSync(changelogPath, 'utf8');
  } else {
    content = '# Changelog\\n\\nAll notable changes to this project will be documented in this file.\\n\\n';
  }
  
  // Insert new entry after the header
  const lines = content.split('\\n');
  const headerEnd = lines.findIndex(line => line.trim() === '');
  if (headerEnd >= 0) {
    lines.splice(headerEnd + 1, 0, newEntry);
  } else {
    lines.push(newEntry);
  }
  
  fs.writeFileSync(changelogPath, lines.join('\\n'));
}

module.exports = { execute };