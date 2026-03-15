const { sendTelegramMessage, logAction } = require('../../utils');

/**
 * Daily Summary Action
 * Sends comprehensive daily status report to Telegram
 */

async function send(state, config) {
  try {
    const summary = generateDailySummary(state, config);
    
    // Send to Telegram
    await sendTelegramMessage(summary, config);
    
    return {
      success: true,
      message: 'Daily summary sent successfully',
      data: {
        sent_at: new Date().toISOString(),
        metrics_included: true
      }
    };
    
  } catch (error) {
    return {
      success: false,
      error: 'Failed to send daily summary',
      details: { error: error.message }
    };
  }
}

function generateDailySummary(state, config) {
  const currentDay = getCurrentDay();
  const metrics = state.metrics;
  const development = state.development;
  const distribution = state.distribution;
  
  // Header
  let summary = `📊 *OpenMemory Daily Summary*\\n`;
  summary += `📅 Launch Day ${currentDay} | ${new Date().toLocaleDateString()}\\n\\n`;
  
  // Phase and overall status
  summary += `🎯 *Current Phase:* ${state.phase}\\n`;
  summary += `⚡ *Actions Today:* ${state.daily_actions_taken || 0}\\n\\n`;
  
  // Key Metrics Section
  summary += `📈 *Key Metrics*\\n`;
  summary += `⭐ GitHub Stars: ${metrics.github_stars || 0}\\n`;
  summary += `🍴 GitHub Forks: ${metrics.github_forks || 0}\\n`;
  summary += `📦 NPM Downloads (weekly): ${metrics.npm_downloads_weekly || 0}\\n`;
  summary += `👥 Landing Visitors (today): ${metrics.landing_visitors_today || 0}\\n`;
  
  // Calculate growth if we have previous data
  const totalEngagement = (metrics.github_stars || 0) + 
                          (metrics.github_forks || 0) + 
                          (metrics.npm_downloads_weekly || 0);
  
  summary += `📊 Total Engagement Score: ${totalEngagement}\\n\\n`;
  
  // Development Status
  summary += `🔧 *Development*\\n`;
  summary += `📦 NPM Published: ${development.npm_published ? '✅' : '❌'}\\n`;
  summary += `🔢 Current Version: ${development.current_version}\\n`;
  summary += `🐛 Open Issues: ${development.open_issues.length}\\n`;
  summary += `🔄 Open PRs: ${development.open_prs.length}\\n`;
  
  if (development.bugs.length > 0) {
    summary += `🚨 Bugs to Fix: ${development.bugs.length}\\n`;
  }
  
  summary += `\\n`;
  
  // Distribution Status
  summary += `📢 *Distribution*\\n`;
  const channels = distribution.channels;
  
  // Reddit
  summary += `🔴 Reddit: ${channels.reddit.posts_published}/${channels.reddit.posts_generated} posted\\n`;
  
  // Twitter
  summary += `🐦 Twitter: ${channels.twitter.threads_published}/${channels.twitter.threads_generated} threads\\n`;
  
  // Other channels
  const otherChannels = ['hackernews', 'producthunt', 'devto', 'linkedin', 'indiehackers'];
  otherChannels.forEach(channel => {
    if (channels[channel] && channels[channel].enabled) {
      const status = getChannelStatus(channels[channel]);
      summary += `• ${capitalizeFirst(channel)}: ${status}\\n`;
    }
  });
  
  summary += `\\n`;
  
  // Pending Actions
  if (state.pending_approvals.length > 0) {
    summary += `⏳ *Pending Approvals*\\n`;
    state.pending_approvals.forEach(approval => {
      summary += `• ${approval.channel} (sent ${formatTimeAgo(approval.sent_at)})\\n`;
    });
    summary += `\\n`;
  }
  
  // Today's Accomplishments
  const todayActions = getTodayActions(state);
  if (todayActions.length > 0) {
    summary += `✅ *Today's Accomplishments*\\n`;
    todayActions.forEach(action => {
      summary += `• ${action}\\n`;
    });
    summary += `\\n`;
  }
  
  // Launch Schedule Progress
  const scheduledToday = getScheduledChannelsForDay(config, currentDay);
  if (scheduledToday.length > 0) {
    summary += `📅 *Today's Schedule*\\n`;
    scheduledToday.forEach(channel => {
      const status = isChannelCompleted(channel, state) ? '✅' : '⏳';
      summary += `${status} ${channel}\\n`;
    });
    summary += `\\n`;
  }
  
  // Next Steps
  summary += `🎯 *Next Priority Actions*\\n`;
  const nextActions = getNextPriorityActions(state, config);
  nextActions.forEach(action => {
    summary += `• ${action}\\n`;
  });
  
  // Footer with quick stats
  summary += `\\n📊 *Quick Stats*\\n`;
  summary += `🕐 Last Run: ${state.last_run ? formatTimeAgo(state.last_run) : 'Never'}\\n`;
  summary += `🔄 Total Actions: ${(state.history || []).length}\\n`;
  summary += `🚀 Uptime: ${formatUptime(state)}\\n`;
  
  return summary;
}

function getCurrentDay() {
  const startDate = new Date('2026-03-15T00:00:00Z'); // Launch day
  const now = new Date();
  const diffTime = Math.abs(now - startDate);
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays;
}

function getChannelStatus(channel) {
  if (channel.submitted || channel.launched || channel.article_published || channel.posted) {
    return '✅ Done';
  }
  if (channel.posts_published > 0 || channel.threads_published > 0) {
    return '✅ Posted';
  }
  if (channel.posts_generated > 0 || channel.threads_generated > 0) {
    return '📝 Ready';
  }
  return '⏳ Pending';
}

function capitalizeFirst(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function formatTimeAgo(timestamp) {
  const now = new Date();
  const time = new Date(timestamp);
  const diffMs = now - time;
  
  const diffMinutes = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  
  return time.toLocaleDateString();
}

function getTodayActions(state) {
  const today = new Date().toISOString().split('T')[0];
  const todayActions = (state.history || [])
    .filter(entry => entry.timestamp.startsWith(today))
    .map(entry => formatActionDescription(entry.action, entry.details));
  
  return todayActions.slice(-5); // Last 5 actions today
}

function formatActionDescription(action, details) {
  const descriptions = {
    'npm_published': '📦 Published to NPM',
    'content_generated': '📝 Generated marketing content',
    'approval_sent': `💬 Sent approval request`,
    'github_checked': '📊 Updated GitHub stats',
    'campaign_posted': '📢 Posted campaign'
  };
  
  let desc = descriptions[action] || action.replace(/_/g, ' ');
  
  // Add details if available
  if (details && details.campaign_id) {
    desc += ` (${details.campaign_id})`;
  }
  if (details && details.platform) {
    desc += ` on ${details.platform}`;
  }
  
  return desc;
}

function getScheduledChannelsForDay(config, day) {
  const sequence = config.launch_sequence?.find(s => s.day === day);
  return sequence ? sequence.channels : [];
}

function isChannelCompleted(channel, state) {
  // This would check if the specific channel has been completed
  // Based on the state of distribution channels
  const channels = state.distribution.channels;
  
  if (channel.startsWith('reddit_')) {
    return channels.reddit.posts_published > 0;
  }
  if (channel === 'twitter') {
    return channels.twitter.threads_published > 0;
  }
  if (channel === 'hackernews') {
    return channels.hackernews.submitted;
  }
  
  return false;
}

function getNextPriorityActions(state, config) {
  const actions = [];
  
  // Check what needs to be done next
  if (!state.development.npm_published) {
    actions.push('🔄 Publish to NPM');
  }
  
  if (state.distribution.channels.reddit.posts_generated === 0) {
    actions.push('📝 Generate marketing campaigns');
  }
  
  if (state.pending_approvals.length === 0) {
    actions.push('💬 Send next campaign for approval');
  }
  
  if (state.development.open_issues.length > 0) {
    actions.push(`🐛 Triage ${state.development.open_issues.length} open issues`);
  }
  
  if (actions.length === 0) {
    actions.push('🎯 Monitor metrics and respond to community');
  }
  
  return actions.slice(0, 3); // Top 3 priorities
}

function formatUptime(state) {
  const initTime = state.history?.[0]?.timestamp;
  if (!initTime) return 'Unknown';
  
  const start = new Date(initTime);
  const now = new Date();
  const diffMs = now - start;
  
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h`;
  return '<1h';
}

module.exports = { send };