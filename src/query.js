const fs = require('fs');
const path = require('path');
const utils = require('./utils');

/**
 * Query and search GitMemory
 */

async function search(query, options = {}) {
  utils.ensureInitialized();
  
  const memoryDir = utils.getMemoryDir();
  const limit = parseInt(options.limit) || 10;
  
  // Get all markdown and JSON files
  const directories = ['projects', 'people', 'decisions', 'timeline'];
  let allFiles = [];
  
  for (const dir of directories) {
    const dirPath = path.join(memoryDir, dir);
    allFiles = allFiles.concat(utils.getFilesWithExtension(dirPath, '.md'));
    allFiles = allFiles.concat(utils.getFilesWithExtension(dirPath, '.json'));
  }
  
  // Also search in main config files
  allFiles.push(path.join(memoryDir, 'context.json'));
  const productsIndex = path.join(memoryDir, 'products', 'index.json');
  if (fs.existsSync(productsIndex)) {
    allFiles.push(productsIndex);
  }
  
  // Search in files
  const results = utils.searchInFiles(allFiles, query, limit);
  
  console.log(`🔍 Search results for: "${query}"`);
  console.log('=' .repeat(40));
  
  if (results.length === 0) {
    console.log('No results found.');
    console.log('\n💡 Try:');
    console.log('  - Different keywords');
    console.log('  - gitmemory projects     # List all projects');
    console.log('  - gitmemory timeline     # Show recent activity');
    return;
  }
  
  for (const result of results) {
    console.log(`📄 ${result.file}:${result.line}`);
    console.log(`   ${result.content}`);
    console.log('');
  }
  
  if (results.length === limit) {
    console.log(`(Showing top ${limit} results. Use --limit to see more)`);
  }
}

async function projects(options = {}) {
  utils.ensureInitialized();
  
  const memoryDir = utils.getMemoryDir();
  const projectsDir = path.join(memoryDir, 'projects');
  
  const projectFiles = utils.getFilesWithExtension(projectsDir, '.md');
  
  if (projectFiles.length === 0) {
    console.log('📁 No projects found.');
    console.log('💡 Create one: gitmemory record project "My Project"');
    return;
  }
  
  console.log('📁 Projects');
  console.log('===========');
  
  const projects = [];
  
  for (const filePath of projectFiles) {
    const content = utils.readMarkdownFile(filePath);
    if (content) {
      const name = extractProjectName(content);
      const status = extractProjectStatus(content);
      const description = extractProjectDescription(content);
      const lastModified = utils.getFileModTime(filePath);
      
      projects.push({
        name,
        status,
        description,
        lastModified,
        file: path.basename(filePath)
      });
    }
  }
  
  // Sort by last modified (most recent first)
  projects.sort((a, b) => new Date(b.lastModified) - new Date(a.lastModified));
  
  // Filter by status if provided
  const filteredProjects = options.status 
    ? projects.filter(p => p.status.toLowerCase().includes(options.status.toLowerCase()))
    : projects;
  
  for (const project of filteredProjects) {
    const statusEmoji = getStatusEmoji(project.status);
    console.log(`${statusEmoji} ${project.name}`);
    console.log(`   Status: ${project.status}`);
    if (project.description) {
      console.log(`   Description: ${utils.truncate(project.description, 80)}`);
    }
    console.log(`   Modified: ${utils.formatDateTime(project.lastModified)}`);
    console.log('');
  }
  
  console.log(`Total: ${filteredProjects.length} projects`);
  
  if (filteredProjects.length > 0) {
    console.log('\n💡 Use "gitmemory context set <project-name>" to switch context');
  }
}

async function people() {
  utils.ensureInitialized();
  
  const memoryDir = utils.getMemoryDir();
  const peopleDir = path.join(memoryDir, 'people');
  
  const peopleFiles = utils.getFilesWithExtension(peopleDir, '.md');
  
  if (peopleFiles.length === 0) {
    console.log('👤 No people found.');
    console.log('💡 Add someone: gitmemory record person "John Doe" --role "Developer"');
    return;
  }
  
  console.log('👤 People');
  console.log('=========');
  
  for (const filePath of peopleFiles) {
    const content = utils.readMarkdownFile(filePath);
    if (content) {
      const name = extractPersonName(content);
      const role = extractPersonRole(content);
      const email = extractPersonEmail(content);
      
      console.log(`👤 ${name}`);
      if (role) {
        console.log(`   Role: ${role}`);
      }
      if (email) {
        console.log(`   Email: ${email}`);
      }
      console.log('');
    }
  }
}

async function products(options = {}) {
  utils.ensureInitialized();
  
  const memoryDir = utils.getMemoryDir();
  const productsIndexPath = path.join(memoryDir, 'products', 'index.json');
  
  const products = utils.readJsonFile(productsIndexPath, []);
  
  if (products.length === 0) {
    console.log('🏭 No products found.');
    console.log('💡 Add one: gitmemory record product "My Product" --url "https://..."');
    return;
  }
  
  console.log('🏭 Products');
  console.log('===========');
  
  // Filter by status if provided
  const filteredProducts = options.status 
    ? products.filter(p => p.status.toLowerCase() === options.status.toLowerCase())
    : products;
  
  // Group by status
  const byStatus = {};
  for (const product of filteredProducts) {
    const status = product.status || 'unknown';
    if (!byStatus[status]) {
      byStatus[status] = [];
    }
    byStatus[status].push(product);
  }
  
  // Sort statuses (active first, then alphabetical)
  const statusOrder = ['active', 'paused', 'killed'];
  const statuses = Object.keys(byStatus).sort((a, b) => {
    const aIndex = statusOrder.indexOf(a);
    const bIndex = statusOrder.indexOf(b);
    if (aIndex >= 0 && bIndex >= 0) return aIndex - bIndex;
    if (aIndex >= 0) return -1;
    if (bIndex >= 0) return 1;
    return a.localeCompare(b);
  });
  
  for (const status of statuses) {
    const statusProducts = byStatus[status];
    const statusEmoji = getStatusEmoji(status);
    
    console.log(`\n${statusEmoji} ${status.toUpperCase()} (${statusProducts.length})`);
    console.log('─'.repeat(30));
    
    for (const product of statusProducts) {
      console.log(`🏭 ${product.name}`);
      if (product.description) {
        console.log(`   ${utils.truncate(product.description, 80)}`);
      }
      if (product.url) {
        console.log(`   🔗 ${product.url}`);
      }
      console.log(`   📅 ${utils.formatDateTime(product.updated_at)}`);
      console.log('');
    }
  }
}

async function decisions(options = {}) {
  utils.ensureInitialized();
  
  const memoryDir = utils.getMemoryDir();
  const decisionsDir = path.join(memoryDir, 'decisions');
  
  const decisionFiles = utils.getFilesWithExtension(decisionsDir, '.md');
  
  if (decisionFiles.length === 0) {
    console.log('🎯 No decisions found.');
    console.log('💡 Record one: gitmemory record decision "Use PostgreSQL" --context "..." --decision "..."');
    return;
  }
  
  console.log('🎯 Architecture Decision Records');
  console.log('================================');
  
  const days = parseInt(options.days) || 30;
  const cutoffDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  
  const decisions = [];
  
  for (const filePath of decisionFiles) {
    const fileName = path.basename(filePath, '.md');
    const datePart = fileName.split('-')[0];
    const fileDate = new Date(datePart);
    
    if (fileDate >= cutoffDate) {
      const content = utils.readMarkdownFile(filePath);
      if (content) {
        const title = extractDecisionTitle(content);
        const status = extractDecisionStatus(content);
        
        decisions.push({
          title,
          status,
          date: fileDate,
          file: fileName
        });
      }
    }
  }
  
  // Sort by date (most recent first)
  decisions.sort((a, b) => new Date(b.date) - new Date(a.date));
  
  for (const decision of decisions) {
    const statusEmoji = decision.status === 'Accepted' ? '✅' : 
                       decision.status === 'Rejected' ? '❌' : '⏳';
    console.log(`${statusEmoji} ${decision.title}`);
    console.log(`   Date: ${utils.formatDate(decision.date)}`);
    console.log(`   Status: ${decision.status}`);
    console.log(`   File: .memory/decisions/${decision.file}.md`);
    console.log('');
  }
  
  console.log(`Showing decisions from last ${days} days`);
}

async function exportMemory(options = {}) {
  utils.ensureInitialized();
  
  const memoryDir = utils.getMemoryDir();
  const format = options.format || 'json';
  
  const data = {
    exported_at: utils.getCurrentDateTime(),
    context: utils.readJsonFile(path.join(memoryDir, 'context.json'), {}),
    projects: [],
    people: [],
    decisions: [],
    timeline: [],
    products: utils.readJsonFile(path.join(memoryDir, 'products', 'index.json'), [])
  };
  
  // Export projects
  const projectFiles = utils.getFilesWithExtension(path.join(memoryDir, 'projects'), '.md');
  for (const filePath of projectFiles) {
    const content = utils.readMarkdownFile(filePath);
    if (content) {
      data.projects.push({
        name: extractProjectName(content),
        status: extractProjectStatus(content),
        description: extractProjectDescription(content),
        content: content,
        file: path.basename(filePath)
      });
    }
  }
  
  // Export people
  const peopleFiles = utils.getFilesWithExtension(path.join(memoryDir, 'people'), '.md');
  for (const filePath of peopleFiles) {
    const content = utils.readMarkdownFile(filePath);
    if (content) {
      data.people.push({
        name: extractPersonName(content),
        role: extractPersonRole(content),
        content: content,
        file: path.basename(filePath)
      });
    }
  }
  
  // Export decisions
  const decisionFiles = utils.getFilesWithExtension(path.join(memoryDir, 'decisions'), '.md');
  for (const filePath of decisionFiles) {
    const content = utils.readMarkdownFile(filePath);
    if (content) {
      data.decisions.push({
        title: extractDecisionTitle(content),
        status: extractDecisionStatus(content),
        content: content,
        file: path.basename(filePath)
      });
    }
  }
  
  // Export timeline
  const timelineFiles = utils.getFilesWithExtension(path.join(memoryDir, 'timeline'), '.md');
  for (const filePath of timelineFiles) {
    const content = utils.readMarkdownFile(filePath);
    if (content) {
      data.timeline.push({
        date: path.basename(filePath, '.md'),
        content: content,
        file: path.basename(filePath)
      });
    }
  }
  
  let output;
  if (format === 'markdown') {
    output = generateMarkdownExport(data);
  } else {
    output = JSON.stringify(data, null, 2);
  }
  
  if (options.output) {
    fs.writeFileSync(options.output, output);
    console.log(`✅ Exported to: ${options.output}`);
  } else {
    console.log(output);
  }
}

// Helper functions for extracting information from markdown

function extractProjectName(content) {
  const match = content.match(/^# (.+)$/m);
  return match ? match[1] : 'Unknown';
}

function extractProjectStatus(content) {
  const match = content.match(/## Status\n([^\n]+)/);
  return match ? match[1].trim() : 'Unknown';
}

function extractProjectDescription(content) {
  const match = content.match(/## Description\n([^\n]+)/);
  return match ? match[1].trim() : '';
}

function extractPersonName(content) {
  const match = content.match(/^# (.+)$/m);
  return match ? match[1] : 'Unknown';
}

function extractPersonRole(content) {
  const match = content.match(/## Role\n([^\n]+)/);
  return match ? match[1].trim() : '';
}

function extractPersonEmail(content) {
  const match = content.match(/- Email: (.+)$/m);
  return match ? match[1].trim() : '';
}

function extractDecisionTitle(content) {
  const match = content.match(/^# (.+)$/m);
  return match ? match[1] : 'Unknown';
}

function extractDecisionStatus(content) {
  const match = content.match(/## Status\n([^\n]+)/);
  return match ? match[1].trim() : 'Unknown';
}

function getStatusEmoji(status) {
  const statusLower = status.toLowerCase();
  if (statusLower.includes('active')) return '🟢';
  if (statusLower.includes('paused')) return '⏸️';
  if (statusLower.includes('completed')) return '✅';
  if (statusLower.includes('killed')) return '❌';
  return '⚪';
}

function generateMarkdownExport(data) {
  let md = `# GitMemory Export\n\nExported at: ${data.exported_at}\n\n`;
  
  // Context
  md += `## Current Context\n\n`;
  md += `- Active Project: ${data.context.active_project || 'None'}\n`;
  md += `- Active Task: ${data.context.active_task || 'None'}\n\n`;
  
  // Projects
  md += `## Projects (${data.projects.length})\n\n`;
  for (const project of data.projects) {
    md += `### ${project.name}\n`;
    md += `- **Status:** ${project.status}\n`;
    if (project.description) {
      md += `- **Description:** ${project.description}\n`;
    }
    md += '\n';
  }
  
  // Products
  md += `## Products (${data.products.length})\n\n`;
  for (const product of data.products) {
    md += `### ${product.name}\n`;
    md += `- **Status:** ${product.status}\n`;
    if (product.url) {
      md += `- **URL:** ${product.url}\n`;
    }
    if (product.description) {
      md += `- **Description:** ${product.description}\n`;
    }
    md += '\n';
  }
  
  // People
  md += `## People (${data.people.length})\n\n`;
  for (const person of data.people) {
    md += `### ${person.name}\n`;
    if (person.role) {
      md += `- **Role:** ${person.role}\n`;
    }
    md += '\n';
  }
  
  // Decisions
  md += `## Recent Decisions (${data.decisions.length})\n\n`;
  for (const decision of data.decisions) {
    md += `### ${decision.title}\n`;
    md += `- **Status:** ${decision.status}\n\n`;
  }
  
  return md;
}

module.exports = {
  search,
  projects,
  people,
  products,
  decisions,
  exportMemory
};