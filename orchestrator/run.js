#!/usr/bin/env node

/**
 * OpenMemory Full Autonomous System
 * Complete product lifecycle management - development, distribution, measurement, decisions
 */

const fs = require('fs');
const path = require('path');

// Load environment variables
require('dotenv').config();

// Core modules
const { loadState, saveState, loadConfig, logAction, addToHistory } = require('./utils');

// Development actions
const checkIssues = require('./actions/develop/check-issues');
const triageIssue = require('./actions/develop/triage-issue');
const proposeFix = require('./actions/develop/propose-fix');
const bumpVersion = require('./actions/develop/bump-version');
const npmPublish = require('./actions/develop/npm-publish');

// Distribution actions
const generateContent = require('./actions/distribute/generate-content');
const reddit = require('./actions/distribute/reddit');
const twitter = require('./actions/distribute/twitter');
const hackernews = require('./actions/distribute/hackernews');
const producthunt = require('./actions/distribute/producthunt');
const devto = require('./actions/distribute/devto');
const linkedin = require('./actions/distribute/linkedin');
const indiehackers = require('./actions/distribute/indiehackers');
const githubOutreach = require('./actions/distribute/github-outreach');

// Measurement actions
const githubStats = require('./actions/measure/github-stats');
const npmStats = require('./actions/measure/npm-stats');
const campaignTracker = require('./actions/measure/campaign-tracker');
const landingAnalytics = require('./actions/measure/landing-analytics');

// Decision actions
const analyzer = require('./actions/decide/analyzer');
const prioritizer = require('./actions/decide/prioritizer');
const scheduler = require('./actions/decide/scheduler');

// Reporting actions
const dailySummary = require('./actions/report/daily-summary');
const weeklyReport = require('./actions/report/weekly-report');
const alert = require('./actions/report/alert');

const STATE_FILE = path.join(__dirname, 'state.json');
const CONFIG_FILE = path.join(__dirname, 'config.json');
const LOG_FILE = path.join(__dirname, 'logs', 'actions.log');

function getCurrentDay() {
  const startDate = new Date('2026-03-15T00:00:00Z'); // Launch day
  const now = new Date();
  const diffTime = Math.abs(now - startDate);
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays;
}

function shouldRunAction(frequency, lastRun) {
  if (!lastRun) return true;
  
  const now = new Date();
  const last = new Date(lastRun);
  const diffMs = now - last;
  
  switch (frequency) {
    case '5min': return diffMs >= 5 * 60 * 1000;
    case 'hourly': return diffMs >= 60 * 60 * 1000;
    case 'daily': return diffMs >= 24 * 60 * 60 * 1000;
    case 'weekly': return diffMs >= 7 * 24 * 60 * 60 * 1000;
    default: return true;
  }
}

function getScheduledChannelsForDay(config, day) {
  const sequence = config.launch_sequence.find(s => s.day === day);
  return sequence ? sequence.channels : [];
}

function getNextApprovalNeeded(state, scheduledChannels) {
  // Check if we have any pending approvals
  if (state.pending_approvals.length > 0) {
    return null; // Don't queue multiple approvals
  }
  
  // Check scheduled channels for today
  for (const channel of scheduledChannels) {
    // Map channel names to actual campaign files
    const campaignFile = mapChannelToCampaignFile(channel);
    if (campaignFile && needsApproval(campaignFile, state)) {
      return { channel, campaignFile };
    }
  }
  
  return null;
}

function mapChannelToCampaignFile(channel) {
  const mapping = {
    'reddit_programming': 'reddit/programming.json',
    'reddit_claudeai': 'reddit/ClaudeAI.json',
    'reddit_cursor': 'reddit/cursor.json',
    'reddit_opensource': 'reddit/opensource.json',
    'reddit_chatgptcoding': 'reddit/ChatGPTCoding.json',
    'reddit_artificial': 'reddit/artificial.json',
    'reddit_localllama': 'reddit/LocalLLaMA.json',
    'twitter': 'twitter/main_thread.json',
    'twitter_followup': 'twitter/followup_thread.json',
    'hackernews': 'hackernews/show_submission.json',
    'producthunt': 'producthunt/launch.json',
    'devto': 'devto/blog_post.json',
    'linkedin': 'linkedin/professional_post.json',
    'indiehackers': 'indiehackers/build_public.json'
  };
  
  return mapping[channel];
}

function needsApproval(campaignFile, state) {
  const filePath = path.join(__dirname, 'campaigns', campaignFile);
  if (!fs.existsSync(filePath)) return false;
  
  try {
    const campaign = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    const channelData = state.distribution.channels[campaign.platform] || {};
    
    // Check if this specific campaign has been posted
    const campaignId = campaign.id || path.basename(campaignFile, '.json');
    return !channelData.posted_campaigns || !channelData.posted_campaigns.includes(campaignId);
  } catch (error) {
    return false;
  }
}

async function run() {
  logAction('INFO', '🔄 OpenMemory Full Autonomous System starting cycle...');
  
  const state = loadState();
  const config = loadConfig();
  let actionsPerformed = 0;
  
  try {
    // Update last run time
    state.last_run = new Date().toISOString();
    
    // 1. MEASURE FIRST (always)
    logAction('INFO', '📊 Phase 1: MEASUREMENT');
    
    if (shouldRunAction('5min', state.metrics.last_measured)) {
      const githubResult = await githubStats.execute(state, config);
      if (githubResult.success) {
        // Check for alerts
        await alert.checkAndSend(state, config, githubResult.data);
        actionsPerformed++;
      }
      
      const npmResult = await npmStats.execute(state, config);
      if (npmResult.success) actionsPerformed++;
      
      const campaignResult = await campaignTracker.execute(state, config);
      if (campaignResult.success) actionsPerformed++;
      
      state.metrics.last_measured = new Date().toISOString();
    }
    
    // 2. DEVELOP (if needed)
    logAction('INFO', '🔧 Phase 2: DEVELOPMENT');
    
    // Check for GitHub issues
    const issuesResult = await checkIssues.execute(state, config);
    if (issuesResult.success && issuesResult.data.new_issues.length > 0) {
      for (const issue of issuesResult.data.new_issues) {
        await triageIssue.execute(state, config, issue);
      }
      actionsPerformed++;
    }
    
    // NPM publish if not published
    if (!state.development.npm_published) {
      logAction('INFO', '📦 Attempting NPM publish...');
      const publishResult = await npmPublish.execute(state, config);
      if (publishResult.success) {
        state.development.npm_published = true;
        addToHistory(state, 'npm_published', publishResult);
        actionsPerformed++;
      }
    }
    
    // 3. DISTRIBUTE (daily cadence)
    logAction('INFO', '📢 Phase 3: DISTRIBUTION');
    
    // Generate all content if not generated
    if (state.distribution.channels.reddit.posts_generated === 0) {
      logAction('INFO', '📝 Generating all campaign content...');
      const contentResult = await generateContent.execute(state, config);
      if (contentResult.success) {
        // Update all channel counts
        Object.keys(state.distribution.channels).forEach(channel => {
          if (state.distribution.channels[channel].posts_generated !== undefined) {
            state.distribution.channels[channel].posts_generated = contentResult.data.generated[channel] || 0;
          }
        });
        addToHistory(state, 'content_generated', contentResult);
        actionsPerformed++;
      }
    }
    
    // Check launch sequence
    const currentDay = getCurrentDay();
    const scheduledChannels = getScheduledChannelsForDay(config, currentDay);
    
    logAction('INFO', `📅 Launch day ${currentDay}, scheduled channels: ${scheduledChannels.join(', ')}`);
    
    // Send approval for next scheduled channel
    const nextApproval = getNextApprovalNeeded(state, scheduledChannels);
    if (nextApproval) {
      logAction('INFO', `💬 Sending approval for ${nextApproval.channel}...`);
      const approvalResult = await sendChannelApproval(state, config, nextApproval);
      if (approvalResult.success) {
        state.pending_approvals.push({
          channel: nextApproval.channel,
          campaign_file: nextApproval.campaignFile,
          sent_at: new Date().toISOString()
        });
        addToHistory(state, 'approval_sent', { channel: nextApproval.channel });
        actionsPerformed++;
      }
    }
    
    // 4. DECIDE (weekly)
    if (shouldRunAction('weekly', state.last_analysis)) {
      logAction('INFO', '🧠 Phase 4: STRATEGIC ANALYSIS');
      
      const analysisResult = await analyzer.execute(state, config);
      if (analysisResult.success) {
        const priorityResult = await prioritizer.execute(state, config, analysisResult.data);
        if (priorityResult.success) {
          await weeklyReport.send(state, config, {
            analysis: analysisResult.data,
            priorities: priorityResult.data
          });
        }
        state.last_analysis = new Date().toISOString();
        actionsPerformed++;
      }
    }
    
    // 5. REPORT (daily summary)
    const now = new Date();
    const lastSummary = state.last_daily_summary ? new Date(state.last_daily_summary) : null;
    const shouldSendSummary = !lastSummary || 
      (now.getHours() === 22 && now.getMinutes() >= 30 && // 10:30 PM IST (17:00 UTC)
       (!lastSummary || lastSummary.getDate() !== now.getDate()));
    
    if (shouldSendSummary) {
      logAction('INFO', '📋 Sending daily summary...');
      const summaryResult = await dailySummary.send(state, config);
      if (summaryResult.success) {
        state.last_daily_summary = new Date().toISOString();
        actionsPerformed++;
      }
    }
    
    // Update daily actions count
    state.daily_actions_taken = (state.daily_actions_taken || 0) + actionsPerformed;
    
    // Log cycle completion
    logAction('INFO', `📊 Cycle Summary - Day ${currentDay} | Phase: ${state.phase} | Actions: ${actionsPerformed} | Stars: ${state.metrics.github_stars} | Downloads: ${state.metrics.npm_downloads_weekly} | Pending: ${state.pending_approvals.length}`);
    
    if (actionsPerformed > 0) {
      logAction('INFO', `✅ Cycle complete - ${actionsPerformed} actions performed`);
    } else {
      logAction('INFO', '⏸️  Cycle complete - no actions needed');
    }
    
  } catch (error) {
    logAction('ERROR', `Orchestrator cycle failed: ${error.message}`, error.stack);
  } finally {
    saveState(state);
  }
}

async function sendChannelApproval(state, config, approvalData) {
  // Load the specific campaign
  const campaignPath = path.join(__dirname, 'campaigns', approvalData.campaignFile);
  if (!fs.existsSync(campaignPath)) {
    return { success: false, error: 'Campaign file not found' };
  }
  
  try {
    const campaign = JSON.parse(fs.readFileSync(campaignPath, 'utf8'));
    
    // Send to Telegram
    const sendApproval = require('./actions/distribute/send-approval');
    return await sendApproval.execute(state, config, campaign, approvalData.channel);
  } catch (error) {
    return { success: false, error: error.message };
  }
}

// CLI interface
if (require.main === module) {
  const command = process.argv[2];
  
  switch (command) {
    case 'status':
      const state = loadState();
      const currentDay = getCurrentDay();
      const config = loadConfig();
      const scheduledToday = getScheduledChannelsForDay(config, currentDay);
      
      console.log('🧠 OpenMemory Full Autonomous System Status');
      console.log('==========================================');
      console.log(`Product: ${state.product}`);
      console.log(`Phase: ${state.phase}`);
      console.log(`Launch Day: ${currentDay}`);
      console.log(`Scheduled Today: ${scheduledToday.join(', ')}`);
      console.log(`NPM Published: ${state.development.npm_published}`);
      console.log(`Content Generated: ${state.distribution.channels.reddit.posts_generated > 0}`);
      console.log(`GitHub Stars: ${state.metrics.github_stars}`);
      console.log(`NPM Downloads (weekly): ${state.metrics.npm_downloads_weekly}`);
      console.log(`Pending Approvals: ${state.pending_approvals.length}`);
      console.log(`Daily Actions: ${state.daily_actions_taken || 0}`);
      console.log('\\nLast Actions (5 most recent):');
      state.history.slice(-5).forEach(entry => {
        console.log(`  ${entry.timestamp}: ${entry.action}`);
      });
      break;
      
    case 'reset':
      if (fs.existsSync(STATE_FILE)) {
        fs.unlinkSync(STATE_FILE);
        console.log('🔄 State reset');
      }
      break;
      
    case 'day':
      console.log(`Launch Day: ${getCurrentDay()}`);
      break;
      
    default:
      run().catch(error => {
        console.error('❌ Orchestrator failed:', error);
        process.exit(1);
      });
  }
}

module.exports = { run, loadState, saveState, getCurrentDay };