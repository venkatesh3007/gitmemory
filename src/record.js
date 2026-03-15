const fs = require('fs');
const path = require('path');
const utils = require('./utils');

/**
 * Record information in GitMemory
 */

async function project(name, options = {}) {
  utils.ensureInitialized();
  
  const memoryDir = utils.getMemoryDir();
  const projectSlug = utils.slugify(name);
  const projectPath = path.join(memoryDir, 'projects', `${projectSlug}.md`);
  
  const isNew = !fs.existsSync(projectPath);
  
  // Load existing or create new project
  let content;
  if (isNew) {
    content = createProjectTemplate(name, options);
    console.log(`✅ Created project: ${name}`);
  } else {
    content = utils.readMarkdownFile(projectPath);
    content = updateProjectContent(content, options);
    console.log(`✅ Updated project: ${name}`);
  }
  
  utils.writeMarkdownFile(projectPath, content);
  
  // Record in timeline
  const event = isNew ? `Created project: ${name}` : `Updated project: ${name}`;
  await addTimelineEvent(event);
  
  console.log(`📁 Project file: .memory/projects/${projectSlug}.md`);
  
  if (isNew) {
    console.log('💡 Use "gitmemory context set \\"' + name + '\\"" to make this your active project');
  }
}

async function person(name, options = {}) {
  utils.ensureInitialized();
  
  const memoryDir = utils.getMemoryDir();
  const personSlug = utils.slugify(name);
  const personPath = path.join(memoryDir, 'people', `${personSlug}.md`);
  
  const isNew = !fs.existsSync(personPath);
  
  const content = createPersonTemplate(name, options);
  utils.writeMarkdownFile(personPath, content);
  
  const verb = isNew ? 'Recorded' : 'Updated';
  console.log(`✅ ${verb} person: ${name}`);
  
  // Record in timeline
  await addTimelineEvent(`${verb} person: ${name}${options.role ? ` (${options.role})` : ''}`);
  
  console.log(`👤 Person file: .memory/people/${personSlug}.md`);
}

async function decision(title, options = {}) {
  utils.ensureInitialized();
  
  const memoryDir = utils.getMemoryDir();
  const date = utils.getCurrentDate();
  const titleSlug = utils.slugify(title);
  const decisionPath = path.join(memoryDir, 'decisions', `${date}-${titleSlug}.md`);
  
  if (fs.existsSync(decisionPath)) {
    throw new Error(`Decision already exists for today: ${title}`);
  }
  
  const content = createDecisionTemplate(title, options);
  utils.writeMarkdownFile(decisionPath, content);
  
  console.log(`✅ Recorded decision: ${title}`);
  
  // Record in timeline
  await addTimelineEvent(`Decision: ${title}`);
  
  console.log(`🎯 Decision file: .memory/decisions/${date}-${titleSlug}.md`);
}

async function event(description) {
  utils.ensureInitialized();
  
  await addTimelineEvent(description);
  console.log(`✅ Recorded event: ${description}`);
}

async function product(name, options = {}) {
  utils.ensureInitialized();
  
  const memoryDir = utils.getMemoryDir();
  const productsIndexPath = path.join(memoryDir, 'products', 'index.json');
  
  let products = utils.readJsonFile(productsIndexPath, []);
  
  // Find existing product or create new one
  const existingIndex = products.findIndex(p => p.name.toLowerCase() === name.toLowerCase());
  
  const productData = {
    name: name,
    slug: utils.slugify(name),
    status: options.status || 'active',
    url: options.url || '',
    description: options.description || '',
    created_at: existingIndex >= 0 ? products[existingIndex].created_at : utils.getCurrentDateTime(),
    updated_at: utils.getCurrentDateTime()
  };
  
  if (existingIndex >= 0) {
    products[existingIndex] = productData;
    console.log(`✅ Updated product: ${name}`);
  } else {
    products.push(productData);
    console.log(`✅ Recorded product: ${name}`);
  }
  
  utils.writeJsonFile(productsIndexPath, products);
  
  // Record in timeline
  const status = options.status ? ` (${options.status})` : '';
  await addTimelineEvent(`Product: ${name}${status}`);
  
  console.log(`🏭 Products registry: .memory/products/index.json`);
}

async function addTimelineEvent(description) {
  const memoryDir = utils.getMemoryDir();
  const date = utils.getCurrentDate();
  const timelinePath = path.join(memoryDir, 'timeline', `${date}.md`);
  
  let content;
  if (fs.existsSync(timelinePath)) {
    content = utils.readMarkdownFile(timelinePath);
  } else {
    content = createTimelineTemplate(date);
  }
  
  // Add event to timeline
  const time = new Date().toTimeString().split(' ')[0].substring(0, 5); // HH:MM
  const eventLine = `- ${time}: ${description}`;
  
  // Find the Events section and add the event
  const lines = content.split('\n');
  const eventsIndex = lines.findIndex(line => line.trim() === '## Events');
  
  if (eventsIndex >= 0) {
    // Insert after the Events header
    lines.splice(eventsIndex + 1, 0, eventLine);
  } else {
    // Add Events section at the end
    lines.push('', '## Events', eventLine);
  }
  
  content = lines.join('\n');
  utils.writeMarkdownFile(timelinePath, content);
}

function createProjectTemplate(name, options) {
  const status = options.status || 'Active';
  const description = options.description || '';
  
  return `# ${name}

## Status
${status}

## Description
${description}

## Key Decisions
- 

## Current Blockers
- None

## Next Steps
- 

## History
- ${utils.getCurrentDate()}: Project created

## Notes
<!-- Add any additional notes here -->
`;
}

function createPersonTemplate(name, options) {
  const role = options.role || '';
  const email = options.email || '';
  const notes = options.notes || '';
  
  return `# ${name}

## Role
${role}

## Contact
${email ? `- Email: ${email}` : '- Email: '}
- 

## Notes
${notes}

## Interactions
- ${utils.getCurrentDate()}: Added to memory

## Projects
<!-- Projects this person is involved in -->
- 

## Context
<!-- Additional context about this person -->
`;
}

function createDecisionTemplate(title, options) {
  const context = options.context || '';
  const decision = options.decision || '';
  const consequences = options.consequences || '';
  
  return `# ${title}

## Date
${utils.getCurrentDate()}

## Status
Accepted

## Context
${context}

## Decision
${decision}

## Consequences
${consequences}

## Alternatives Considered
<!-- What other options were evaluated -->
- 

## Related Decisions
<!-- Links to other decision files -->
- 

## Review Date
<!-- When this decision should be reviewed -->
TBD
`;
}

function createTimelineTemplate(date) {
  return `# ${utils.formatDate(new Date(date))}

## Events

## Commits
<!-- Auto-generated by git sync -->

## Files Changed
<!-- Auto-generated by git sync -->
`;
}

function updateProjectContent(content, options) {
  if (!options || Object.keys(options).length === 0) {
    return content;
  }
  
  const lines = content.split('\n');
  
  // Update status if provided
  if (options.status) {
    const statusIndex = lines.findIndex(line => line.trim() === '## Status');
    if (statusIndex >= 0 && statusIndex < lines.length - 1) {
      lines[statusIndex + 1] = options.status;
    }
  }
  
  // Update description if provided
  if (options.description) {
    const descIndex = lines.findIndex(line => line.trim() === '## Description');
    if (descIndex >= 0 && descIndex < lines.length - 1) {
      lines[descIndex + 1] = options.description;
    }
  }
  
  // Add update to history
  const historyIndex = lines.findIndex(line => line.trim() === '## History');
  if (historyIndex >= 0) {
    lines.splice(historyIndex + 1, 0, `- ${utils.getCurrentDate()}: Updated`);
  }
  
  return lines.join('\n');
}

module.exports = {
  project,
  person,
  decision,
  event,
  product,
  addTimelineEvent
};