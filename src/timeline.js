const fs = require('fs');
const path = require('path');
const utils = require('./utils');

/**
 * Timeline management for GitMemory
 */

async function show(options = {}) {
  utils.ensureInitialized();
  
  const memoryDir = utils.getMemoryDir();
  const timelineDir = path.join(memoryDir, 'timeline');
  const days = parseInt(options.days) || 7;
  
  // Get timeline files for the last N days
  const timelineFiles = getRecentTimelineFiles(timelineDir, days);
  
  if (timelineFiles.length === 0) {
    console.log('📅 No timeline entries found.');
    console.log('💡 Add events: gitmemory record event "Did something important"');
    console.log('💡 Sync git log: gitmemory sync');
    return;
  }
  
  console.log(`📅 Timeline (Last ${days} days)`);
  console.log('=' .repeat(40));
  
  // Sort files by date (most recent first)
  timelineFiles.sort((a, b) => b.date.localeCompare(a.date));
  
  for (const timelineFile of timelineFiles) {
    const content = utils.readMarkdownFile(timelineFile.path);
    if (content) {
      displayTimelineDay(timelineFile.date, content);
    }
  }
  
  console.log(`\n📊 Summary: ${timelineFiles.length} days with activity`);
  console.log('💡 Use "gitmemory sync" to update from git log');
}

async function sync(options = {}) {
  utils.ensureInitialized();
  
  const memoryDir = utils.getMemoryDir();
  const timelineDir = path.join(memoryDir, 'timeline');
  const days = parseInt(options.days) || 7;
  
  console.log(`🔄 Syncing timeline from git log (${days} days)...`);
  
  // Get git log entries
  const gitLogEntries = utils.getGitLog(days);
  
  if (gitLogEntries.length === 0) {
    console.log('No git commits found in the specified period.');
    return;
  }
  
  // Group commits by date
  const commitsByDate = groupCommitsByDate(gitLogEntries);
  
  let updatedDays = 0;
  
  for (const [date, commits] of Object.entries(commitsByDate)) {
    const timelinePath = path.join(timelineDir, `${date}.md`);
    
    // Load existing timeline or create new
    let content;
    if (fs.existsSync(timelinePath)) {
      content = utils.readMarkdownFile(timelinePath);
    } else {
      content = createTimelineTemplate(date);
    }
    
    // Update commits section
    content = updateTimelineCommits(content, commits);
    
    // Update files changed section
    const filesChanged = getFilesChangedForDate(date);
    content = updateTimelineFilesChanged(content, filesChanged);
    
    utils.writeMarkdownFile(timelinePath, content);
    updatedDays++;
  }
  
  console.log(`✅ Updated ${updatedDays} timeline entries`);
  console.log(`📝 Added ${gitLogEntries.length} commits`);
  console.log('💡 Use "gitmemory timeline" to view the updated timeline');
}

function getRecentTimelineFiles(timelineDir, days) {
  if (!fs.existsSync(timelineDir)) {
    return [];
  }
  
  const cutoffDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const files = [];
  
  const timelineFiles = fs.readdirSync(timelineDir)
    .filter(file => file.endsWith('.md'))
    .filter(file => file.match(/^\d{4}-\d{2}-\d{2}\.md$/));
  
  for (const file of timelineFiles) {
    const date = file.replace('.md', '');
    const fileDate = new Date(date);
    
    if (fileDate >= cutoffDate) {
      files.push({
        date,
        path: path.join(timelineDir, file)
      });
    }
  }
  
  return files;
}

function displayTimelineDay(date, content) {
  const dateObj = new Date(date);
  const dayName = dateObj.toLocaleDateString('en-US', { weekday: 'long' });
  
  console.log(`\n📅 ${utils.formatDate(dateObj)} (${dayName})`);
  console.log('─'.repeat(30));
  
  const sections = parseTimelineContent(content);
  
  // Show events
  if (sections.events && sections.events.length > 0) {
    console.log('📋 Events:');
    sections.events.forEach(event => {
      console.log(`   ${event}`);
    });
  }
  
  // Show commits
  if (sections.commits && sections.commits.length > 0) {
    console.log('💾 Commits:');
    sections.commits.forEach(commit => {
      const parsed = utils.parseGitLogLine(commit);
      if (parsed) {
        console.log(`   ${parsed.hash.substring(0, 7)} ${utils.truncate(parsed.message, 60)}`);
      } else {
        console.log(`   ${utils.truncate(commit, 60)}`);
      }
    });
  }
  
  // Show files changed
  if (sections.filesChanged && sections.filesChanged.length > 0) {
    console.log('📁 Files Changed:');
    sections.filesChanged.slice(0, 5).forEach(file => { // Show max 5 files
      console.log(`   ${file}`);
    });
    if (sections.filesChanged.length > 5) {
      console.log(`   ... and ${sections.filesChanged.length - 5} more files`);
    }
  }
}

function parseTimelineContent(content) {
  const sections = {
    events: [],
    commits: [],
    filesChanged: []
  };
  
  const lines = content.split('\n');
  let currentSection = null;
  
  for (const line of lines) {
    const trimmed = line.trim();
    
    if (trimmed === '## Events') {
      currentSection = 'events';
    } else if (trimmed === '## Commits') {
      currentSection = 'commits';
    } else if (trimmed === '## Files Changed') {
      currentSection = 'filesChanged';
    } else if (trimmed.startsWith('## ')) {
      currentSection = null;
    } else if (currentSection && (trimmed.startsWith('- ') || trimmed.startsWith('* '))) {
      const item = trimmed.substring(2).trim();
      if (item) {
        sections[currentSection].push(item);
      }
    }
  }
  
  return sections;
}

function groupCommitsByDate(gitLogEntries) {
  const commitsByDate = {};
  
  for (const entry of gitLogEntries) {
    const parsed = utils.parseGitLogLine(entry);
    if (parsed) {
      // Get commit date from git
      try {
        const commitDate = utils.gitCommand(`log -1 --format=%cd --date=short ${parsed.hash}`);
        
        if (!commitsByDate[commitDate]) {
          commitsByDate[commitDate] = [];
        }
        
        commitsByDate[commitDate].push(parsed);
      } catch (error) {
        // If we can't get the date, use today
        const today = utils.getCurrentDate();
        if (!commitsByDate[today]) {
          commitsByDate[today] = [];
        }
        commitsByDate[today].push(parsed);
      }
    }
  }
  
  return commitsByDate;
}

function getFilesChangedForDate(date) {
  try {
    // Get files changed on this date
    const output = utils.gitCommand(`log --since="${date} 00:00:00" --until="${date} 23:59:59" --name-status --pretty=format:`);
    const lines = output.split('\n').filter(line => line.trim());
    
    const filesChanged = [];
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.match(/^[AMDRC]\s+/)) {
        const parts = trimmed.split(/\s+/);
        const status = parts[0];
        const file = parts.slice(1).join(' ');
        
        let statusText;
        switch (status) {
          case 'A': statusText = 'added'; break;
          case 'M': statusText = 'modified'; break;
          case 'D': statusText = 'deleted'; break;
          case 'R': statusText = 'renamed'; break;
          case 'C': statusText = 'copied'; break;
          default: statusText = 'changed';
        }
        
        filesChanged.push(`${file} (${statusText})`);
      }
    }
    
    return filesChanged;
  } catch (error) {
    return [];
  }
}

function createTimelineTemplate(date) {
  return `# ${utils.formatDate(new Date(date))}

## Events

## Commits

## Files Changed
`;
}

function updateTimelineCommits(content, commits) {
  const lines = content.split('\n');
  const commitsIndex = lines.findIndex(line => line.trim() === '## Commits');
  
  if (commitsIndex === -1) {
    // Add commits section
    lines.push('', '## Commits');
    for (const commit of commits) {
      lines.push(`- ${commit.hash} ${commit.message}`);
    }
  } else {
    // Replace existing commits section
    const nextSectionIndex = lines.findIndex((line, index) => 
      index > commitsIndex && line.trim().startsWith('## ')
    );
    
    // Remove old commits
    const endIndex = nextSectionIndex === -1 ? lines.length : nextSectionIndex;
    lines.splice(commitsIndex + 1, endIndex - commitsIndex - 1);
    
    // Add new commits
    const insertIndex = commitsIndex + 1;
    for (let i = commits.length - 1; i >= 0; i--) {
      const commit = commits[i];
      lines.splice(insertIndex, 0, `- ${commit.hash} ${commit.message}`);
    }
  }
  
  return lines.join('\n');
}

function updateTimelineFilesChanged(content, filesChanged) {
  if (filesChanged.length === 0) {
    return content;
  }
  
  const lines = content.split('\n');
  const filesIndex = lines.findIndex(line => line.trim() === '## Files Changed');
  
  if (filesIndex === -1) {
    // Add files changed section
    lines.push('', '## Files Changed');
    for (const file of filesChanged) {
      lines.push(`- ${file}`);
    }
  } else {
    // Replace existing files section
    const nextSectionIndex = lines.findIndex((line, index) => 
      index > filesIndex && line.trim().startsWith('## ')
    );
    
    // Remove old files
    const endIndex = nextSectionIndex === -1 ? lines.length : nextSectionIndex;
    lines.splice(filesIndex + 1, endIndex - filesIndex - 1);
    
    // Add new files
    const insertIndex = filesIndex + 1;
    for (let i = filesChanged.length - 1; i >= 0; i--) {
      const file = filesChanged[i];
      lines.splice(insertIndex, 0, `- ${file}`);
    }
  }
  
  return lines.join('\n');
}

module.exports = {
  show,
  sync
};