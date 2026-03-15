const fs = require('fs');
const path = require('path');
const utils = require('./utils');

/**
 * AI-powered summarization of GitMemory data
 */

async function generate(options = {}) {
  utils.ensureInitialized();
  
  const days = parseInt(options.days) || 7;
  const model = options.model || 'claude';
  
  console.log(`🤖 Generating AI summary for last ${days} days...`);
  
  // Collect memory data
  const memoryData = await collectMemoryData(days);
  
  if (isEmpty(memoryData)) {
    console.log('📭 No recent activity found to summarize.');
    console.log('💡 Add some events or sync git log first');
    return;
  }
  
  // Check if AI is available
  const aiService = getAvailableAI(model);
  if (!aiService) {
    console.log('⚠️  No AI service available. Generating basic summary instead...');
    generateBasicSummary(memoryData, days);
    return;
  }
  
  try {
    // Generate AI summary
    const summary = await generateAISummary(memoryData, days, aiService);
    
    console.log('\n🧠 AI Summary');
    console.log('=============');
    console.log(summary);
    
    // Optionally save summary
    const summaryPath = await saveSummary(summary, days);
    console.log(`\n💾 Summary saved to: ${summaryPath}`);
    
  } catch (error) {
    console.log(`❌ AI summarization failed: ${error.message}`);
    console.log('📝 Generating basic summary instead...');
    generateBasicSummary(memoryData, days);
  }
}

async function collectMemoryData(days) {
  const memoryDir = utils.getMemoryDir();
  const cutoffDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  
  const data = {
    context: utils.readJsonFile(path.join(memoryDir, 'context.json'), {}),
    timelineEntries: [],
    recentProjects: [],
    newDecisions: [],
    gitCommits: [],
    products: utils.readJsonFile(path.join(memoryDir, 'products', 'index.json'), [])
  };
  
  // Collect timeline entries
  const timelineDir = path.join(memoryDir, 'timeline');
  if (fs.existsSync(timelineDir)) {
    const timelineFiles = fs.readdirSync(timelineDir)
      .filter(file => file.endsWith('.md'))
      .filter(file => file.match(/^\d{4}-\d{2}-\d{2}\.md$/));
    
    for (const file of timelineFiles) {
      const date = file.replace('.md', '');
      const fileDate = new Date(date);
      
      if (fileDate >= cutoffDate) {
        const content = utils.readMarkdownFile(path.join(timelineDir, file));
        if (content) {
          data.timelineEntries.push({
            date,
            content: content
          });
        }
      }
    }
  }
  
  // Collect recent decisions
  const decisionsDir = path.join(memoryDir, 'decisions');
  if (fs.existsSync(decisionsDir)) {
    const decisionFiles = fs.readdirSync(decisionsDir)
      .filter(file => file.endsWith('.md'));
    
    for (const file of decisionFiles) {
      const datePart = file.split('-')[0];
      const fileDate = new Date(datePart);
      
      if (fileDate >= cutoffDate) {
        const content = utils.readMarkdownFile(path.join(decisionsDir, file));
        if (content) {
          data.newDecisions.push({
            file,
            content: content
          });
        }
      }
    }
  }
  
  // Collect recent project updates
  const projectsDir = path.join(memoryDir, 'projects');
  if (fs.existsSync(projectsDir)) {
    const projectFiles = utils.getFilesWithExtension(projectsDir, '.md');
    
    for (const filePath of projectFiles) {
      const modTime = utils.getFileModTime(filePath);
      if (modTime && modTime >= cutoffDate) {
        const content = utils.readMarkdownFile(filePath);
        if (content) {
          data.recentProjects.push({
            file: path.basename(filePath),
            content: content,
            modifiedAt: modTime
          });
        }
      }
    }
  }
  
  // Collect git commits
  data.gitCommits = utils.getGitLog(days);
  
  return data;
}

function isEmpty(memoryData) {
  return memoryData.timelineEntries.length === 0 &&
         memoryData.newDecisions.length === 0 &&
         memoryData.recentProjects.length === 0 &&
         memoryData.gitCommits.length === 0;
}

function getAvailableAI(preferredModel) {
  // Check for Claude API key
  if (process.env.ANTHROPIC_API_KEY && (preferredModel === 'claude' || !preferredModel)) {
    return {
      type: 'claude',
      apiKey: process.env.ANTHROPIC_API_KEY
    };
  }
  
  // Check for OpenAI API key
  if (process.env.OPENAI_API_KEY && (preferredModel === 'gpt' || preferredModel === 'openai')) {
    return {
      type: 'openai',
      apiKey: process.env.OPENAI_API_KEY
    };
  }
  
  return null;
}

async function generateAISummary(memoryData, days, aiService) {
  const prompt = createSummaryPrompt(memoryData, days);
  
  if (aiService.type === 'claude') {
    return await generateClaudeSummary(prompt, aiService.apiKey);
  } else if (aiService.type === 'openai') {
    return await generateOpenAISummary(prompt, aiService.apiKey);
  }
  
  throw new Error('Unsupported AI service');
}

function createSummaryPrompt(memoryData, days) {
  let prompt = `Please provide a concise summary of the development activity over the last ${days} days based on the following GitMemory data:\n\n`;
  
  // Current context
  if (memoryData.context.active_project) {
    prompt += `ACTIVE PROJECT: ${memoryData.context.active_project}\n\n`;
  }
  
  // Timeline entries
  if (memoryData.timelineEntries.length > 0) {
    prompt += "TIMELINE ENTRIES:\n";
    memoryData.timelineEntries.forEach(entry => {
      prompt += `${entry.date}:\n${entry.content}\n\n`;
    });
  }
  
  // Recent decisions
  if (memoryData.newDecisions.length > 0) {
    prompt += "RECENT DECISIONS:\n";
    memoryData.newDecisions.forEach(decision => {
      prompt += `${decision.file}:\n${decision.content}\n\n`;
    });
  }
  
  // Project updates
  if (memoryData.recentProjects.length > 0) {
    prompt += "UPDATED PROJECTS:\n";
    memoryData.recentProjects.forEach(project => {
      prompt += `${project.file}:\n${project.content}\n\n`;
    });
  }
  
  // Git commits
  if (memoryData.gitCommits.length > 0) {
    prompt += "GIT COMMITS:\n";
    memoryData.gitCommits.forEach(commit => {
      prompt += `${commit}\n`;
    });
    prompt += "\n";
  }
  
  prompt += `Please summarize:
1. Main accomplishments and progress
2. Key decisions made
3. Current blockers or challenges
4. Next steps or priorities
5. Overall development velocity and patterns

Keep the summary concise but comprehensive, focusing on the most important developments.`;
  
  return prompt;
}

async function generateClaudeSummary(prompt, apiKey) {
  // This would require the Anthropic SDK, but we want zero dependencies
  // For now, we'll simulate or provide instructions
  throw new Error('Claude integration requires @anthropic-ai/sdk dependency. Use basic summary instead.');
}

async function generateOpenAISummary(prompt, apiKey) {
  // This would require the OpenAI SDK, but we want zero dependencies
  // For now, we'll simulate or provide instructions
  throw new Error('OpenAI integration requires openai dependency. Use basic summary instead.');
}

function generateBasicSummary(memoryData, days) {
  console.log('\n📊 Basic Summary');
  console.log('================');
  
  // Activity overview
  const totalEvents = memoryData.timelineEntries.reduce((count, entry) => {
    const events = (entry.content.match(/^- \d{2}:\d{2}:/gm) || []).length;
    return count + events;
  }, 0);
  
  const totalCommits = memoryData.gitCommits.length;
  const newDecisions = memoryData.newDecisions.length;
  const projectUpdates = memoryData.recentProjects.length;
  
  console.log(`📅 Period: Last ${days} days`);
  console.log(`📋 Events recorded: ${totalEvents}`);
  console.log(`💾 Git commits: ${totalCommits}`);
  console.log(`🎯 Decisions made: ${newDecisions}`);
  console.log(`📁 Projects updated: ${projectUpdates}`);
  
  // Current context
  if (memoryData.context.active_project) {
    console.log(`\n🎯 Active Project: ${memoryData.context.active_project}`);
  }
  
  // Recent decisions
  if (memoryData.newDecisions.length > 0) {
    console.log('\n📋 Recent Decisions:');
    memoryData.newDecisions.forEach(decision => {
      const title = extractDecisionTitle(decision.content);
      console.log(`   • ${title}`);
    });
  }
  
  // Active projects
  if (memoryData.recentProjects.length > 0) {
    console.log('\n📁 Updated Projects:');
    memoryData.recentProjects.forEach(project => {
      const name = extractProjectName(project.content);
      const status = extractProjectStatus(project.content);
      console.log(`   • ${name} (${status})`);
    });
  }
  
  // Commit patterns
  if (totalCommits > 0) {
    const commitsPerDay = (totalCommits / days).toFixed(1);
    console.log(`\n💾 Development Activity: ${commitsPerDay} commits/day average`);
    
    // Show recent commits
    const recentCommits = memoryData.gitCommits.slice(-3);
    console.log('   Recent commits:');
    recentCommits.forEach(commit => {
      const parsed = utils.parseGitLogLine(commit);
      if (parsed) {
        console.log(`   • ${parsed.hash.substring(0, 7)} ${utils.truncate(parsed.message, 50)}`);
      }
    });
  }
  
  console.log('\n💡 Use "gitmemory summarize --model claude" for AI-powered analysis');
  console.log('   (Requires ANTHROPIC_API_KEY environment variable)');
}

async function saveSummary(summary, days) {
  const memoryDir = utils.getMemoryDir();
  const date = utils.getCurrentDate();
  const summaryPath = path.join(memoryDir, 'timeline', `${date}-summary.md`);
  
  const content = `# AI Summary - ${utils.formatDate(new Date())}

*Generated by GitMemory for last ${days} days*

${summary}

---
*Generated at: ${utils.getCurrentDateTime()}*
`;
  
  utils.writeMarkdownFile(summaryPath, content);
  return path.relative(utils.getGitRoot(), summaryPath);
}

function extractDecisionTitle(content) {
  const match = content.match(/^# (.+)$/m);
  return match ? match[1] : 'Unknown Decision';
}

function extractProjectName(content) {
  const match = content.match(/^# (.+)$/m);
  return match ? match[1] : 'Unknown Project';
}

function extractProjectStatus(content) {
  const match = content.match(/## Status\n([^\n]+)/);
  return match ? match[1].trim() : 'Unknown';
}

module.exports = {
  generate
};