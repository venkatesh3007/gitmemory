const path = require('path');
const utils = require('./utils');

/**
 * Context management for GitMemory
 */

async function show() {
  utils.ensureInitialized();
  
  const memoryDir = utils.getMemoryDir();
  const contextPath = path.join(memoryDir, 'context.json');
  const context = utils.readJsonFile(contextPath, {});
  
  console.log('🧠 Current Context');
  console.log('==================');
  
  if (context.active_project) {
    console.log(`📁 Active Project: ${context.active_project}`);
    
    // Try to load project details
    const projectSlug = utils.slugify(context.active_project);
    const projectPath = path.join(memoryDir, 'projects', `${projectSlug}.md`);
    const projectContent = utils.readMarkdownFile(projectPath);
    
    if (projectContent) {
      console.log('\n📄 Project Details:');
      console.log('-------------------');
      
      // Extract key sections from project markdown
      const sections = parseProjectSections(projectContent);
      
      if (sections.status) {
        console.log(`📊 Status: ${sections.status}`);
      }
      
      if (sections.description) {
        console.log(`📝 Description: ${utils.truncate(sections.description, 100)}`);
      }
      
      if (sections.blockers && sections.blockers.length > 0) {
        console.log('🚫 Current Blockers:');
        sections.blockers.forEach(blocker => {
          console.log(`   • ${blocker}`);
        });
      }
      
      if (sections.nextSteps && sections.nextSteps.length > 0) {
        console.log('🎯 Next Steps:');
        sections.nextSteps.slice(0, 3).forEach(step => {
          console.log(`   • ${step}`);
        });
      }
    } else {
      console.log(`   ❌ Project file not found: ${projectPath}`);
    }
  } else {
    console.log('📁 Active Project: None');
    console.log('💡 Use "gitmemory context set <project>" to set active project');
  }
  
  if (context.active_task) {
    console.log(`🎯 Active Task: ${context.active_task}`);
  } else {
    console.log('🎯 Active Task: None');
  }
  
  if (context.started_at) {
    console.log(`⏰ Session Started: ${utils.formatDateTime(context.started_at)}`);
  }
  
  if (context.git_branch) {
    console.log(`🌿 Git Branch: ${context.git_branch}`);
  }
  
  console.log('\n📚 Quick Actions:');
  console.log('  gitmemory projects           # List all projects');
  console.log('  gitmemory timeline           # Show recent activity');
  console.log('  gitmemory search "<query>"   # Search memory');
}

async function set(projectName, options = {}) {
  utils.ensureInitialized();
  
  const memoryDir = utils.getMemoryDir();
  const contextPath = path.join(memoryDir, 'context.json');
  const context = utils.readJsonFile(contextPath, {});
  
  // Check if project exists
  const projectSlug = utils.slugify(projectName);
  const projectPath = path.join(memoryDir, 'projects', `${projectSlug}.md`);
  
  if (!utils.readMarkdownFile(projectPath)) {
    console.log(`⚠️  Project "${projectName}" not found.`);
    console.log(`💡 Create it first: gitmemory record project "${projectName}"`);
    return;
  }
  
  // Update context
  const oldProject = context.active_project;
  context.active_project = projectName;
  context.last_switched = utils.getCurrentDateTime();
  context.git_branch = utils.getCurrentBranch();
  
  utils.writeJsonFile(contextPath, context);
  
  // Record the context switch
  const record = require('./record');
  await record.event(`Switched context: ${oldProject || 'None'} → ${projectName}`);
  
  console.log(`✅ Context switched to: ${projectName}`);
  
  // Show project details
  console.log('\n📄 Project Overview:');
  console.log('--------------------');
  
  const projectContent = utils.readMarkdownFile(projectPath);
  const sections = parseProjectSections(projectContent);
  
  if (sections.status) {
    console.log(`📊 Status: ${sections.status}`);
  }
  
  if (sections.description) {
    console.log(`📝 ${sections.description}`);
  }
  
  if (sections.blockers && sections.blockers.length > 0) {
    console.log('\n🚫 Current Blockers:');
    sections.blockers.forEach(blocker => {
      console.log(`   • ${blocker}`);
    });
  }
  
  if (sections.nextSteps && sections.nextSteps.length > 0) {
    console.log('\n🎯 Next Steps:');
    sections.nextSteps.forEach(step => {
      console.log(`   • ${step}`);
    });
  }
}

async function clear() {
  utils.ensureInitialized();
  
  const memoryDir = utils.getMemoryDir();
  const contextPath = path.join(memoryDir, 'context.json');
  const context = utils.readJsonFile(contextPath, {});
  
  const oldProject = context.active_project;
  
  context.active_project = null;
  context.active_task = null;
  context.cleared_at = utils.getCurrentDateTime();
  context.git_branch = utils.getCurrentBranch();
  
  utils.writeJsonFile(contextPath, context);
  
  // Record the context clear
  if (oldProject) {
    const record = require('./record');
    await record.event(`Cleared context: ${oldProject} → None`);
  }
  
  console.log('✅ Context cleared');
  console.log('💡 Use "gitmemory context set <project>" to set new context');
}

function parseProjectSections(content) {
  const sections = {};
  const lines = content.split('\n');
  
  let currentSection = null;
  let currentList = [];
  
  for (const line of lines) {
    const trimmed = line.trim();
    
    // Detect section headers
    if (trimmed.startsWith('## ')) {
      // Save previous section
      if (currentSection && currentList.length > 0) {
        sections[currentSection] = currentList;
      }
      
      const sectionName = trimmed.replace('## ', '').toLowerCase().replace(/\s+/g, '');
      currentSection = sectionName;
      currentList = [];
    }
    // Handle status section specially
    else if (currentSection === 'status' && trimmed && !trimmed.startsWith('#')) {
      sections.status = trimmed;
      currentSection = null;
    }
    // Handle description section specially
    else if (currentSection === 'description' && trimmed && !trimmed.startsWith('#')) {
      if (!sections.description) {
        sections.description = trimmed;
      } else {
        sections.description += ' ' + trimmed;
      }
    }
    // Handle list items
    else if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      const item = trimmed.substring(2).trim();
      if (item && item !== 'None') {
        currentList.push(item);
      }
    }
  }
  
  // Save last section
  if (currentSection && currentList.length > 0) {
    sections[currentSection] = currentList;
  }
  
  return sections;
}

module.exports = {
  show,
  set,
  clear
};