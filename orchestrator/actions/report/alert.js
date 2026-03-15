const { sendTelegramMessage, logAction } = require('../../utils');

/**
 * Alert Action
 * Handles milestone alerts and critical notifications
 */

async function checkAndSend(state, config, metricsData) {
  try {
    const alerts = [];
    
    // Check for milestone achievements
    const milestoneAlerts = checkMilestones(state, config, metricsData);
    alerts.push(...milestoneAlerts);
    
    // Check for critical events
    const criticalAlerts = checkCriticalEvents(state, config, metricsData);
    alerts.push(...criticalAlerts);
    
    // Check for performance anomalies
    const anomalyAlerts = checkAnomalies(state, config, metricsData);
    alerts.push(...anomalyAlerts);
    
    // Send alerts if any
    for (const alert of alerts) {
      await sendAlert(alert, config);
      
      // Record alert in history
      state.history.push({
        timestamp: new Date().toISOString(),
        action: 'alert_sent',
        details: { alert_type: alert.type, message: alert.title }
      });
    }
    
    return {
      success: true,
      alerts_sent: alerts.length,
      message: alerts.length > 0 ? `Sent ${alerts.length} alerts` : 'No alerts triggered'
    };
    
  } catch (error) {
    return {
      success: false,
      error: 'Failed to check/send alerts',
      details: { error: error.message }
    };
  }
}

function checkMilestones(state, config, metricsData) {
  const alerts = [];
  const thresholds = config.metrics_thresholds?.alert_on;
  
  if (!thresholds || !metricsData.current) return alerts;
  
  const current = metricsData.current;
  const previous = {
    stars: state.metrics.github_stars || 0,
    downloads: state.metrics.npm_downloads_weekly || 0
  };
  
  // GitHub Stars milestones
  if (thresholds.github_stars) {
    const starMilestone = checkMilestone(
      previous.stars,
      current.stars,
      thresholds.github_stars,
      'github_stars'
    );
    
    if (starMilestone) {
      alerts.push({
        type: 'milestone',
        priority: 'high',
        title: `🌟 GitHub Milestone: ${current.stars} Stars!`,
        message: createStarMilestoneMessage(current.stars, metricsData),
        emoji: '🌟'
      });
    }
  }
  
  // NPM Downloads milestones
  if (thresholds.npm_downloads_weekly && metricsData.downloads) {
    const downloadMilestone = checkMilestone(
      previous.downloads,
      metricsData.downloads.weekly,
      thresholds.npm_downloads_weekly,
      'npm_downloads'
    );
    
    if (downloadMilestone) {
      alerts.push({
        type: 'milestone',
        priority: 'high',
        title: `📦 Download Milestone: ${metricsData.downloads.weekly} Weekly Downloads!`,
        message: createDownloadMilestoneMessage(metricsData.downloads.weekly, metricsData),
        emoji: '📦'
      });
    }
  }
  
  return alerts;
}

function checkCriticalEvents(state, config, metricsData) {
  const alerts = [];
  const thresholds = config.metrics_thresholds?.alert_on;
  
  if (!thresholds || !metricsData.data) return alerts;
  
  // First GitHub issue
  if (thresholds.first_issue && metricsData.data.changes?.issues > 0) {
    const hasFirstIssue = !state.alerts_sent?.includes('first_issue');
    if (hasFirstIssue) {
      alerts.push({
        type: 'first_event',
        priority: 'medium',
        title: '🐛 First GitHub Issue!',
        message: createFirstIssueMessage(metricsData.data),
        emoji: '🐛'
      });
      
      // Mark as sent
      if (!state.alerts_sent) state.alerts_sent = [];
      state.alerts_sent.push('first_issue');
    }
  }
  
  // First fork
  if (thresholds.first_fork && metricsData.data.current?.forks > 0) {
    const hasFirstFork = !state.alerts_sent?.includes('first_fork');
    if (hasFirstFork) {
      alerts.push({
        type: 'first_event',
        priority: 'medium',
        title: '🍴 First Fork!',
        message: createFirstForkMessage(metricsData.data),
        emoji: '🍴'
      });
      
      if (!state.alerts_sent) state.alerts_sent = [];
      state.alerts_sent.push('first_fork');
    }
  }
  
  return alerts;
}

function checkAnomalies(state, config, metricsData) {
  const alerts = [];
  
  // Check for sudden spikes in traffic
  if (metricsData.data && metricsData.data.changes) {
    const changes = metricsData.data.changes;
    
    // Large star spike (10+ stars in one measurement)
    if (changes.stars >= 10) {
      alerts.push({
        type: 'spike',
        priority: 'high',
        title: `🚀 Star Spike: +${changes.stars} stars!`,
        message: createSpikeMessage('stars', changes.stars, metricsData.data),
        emoji: '🚀'
      });
    }
    
    // Large fork spike (5+ forks in one measurement)
    if (changes.forks >= 5) {
      alerts.push({
        type: 'spike',
        priority: 'high',
        title: `🔥 Fork Spike: +${changes.forks} forks!`,
        message: createSpikeMessage('forks', changes.forks, metricsData.data),
        emoji: '🔥'
      });
    }
  }
  
  return alerts;
}

function checkMilestone(previous, current, milestones, type) {
  for (const milestone of milestones) {
    if (previous < milestone && current >= milestone) {
      return milestone;
    }
  }
  return null;
}

function createStarMilestoneMessage(stars, metricsData) {
  const repoUrl = `https://github.com/${process.env.GITHUB_REPO || 'venkatesh3007/OpenMemory'}`;
  
  return `🎉 *OpenMemory just hit ${stars} GitHub stars!*

🌟 *Milestone Achievement*
⭐ Stars: ${stars}
🍴 Forks: ${metricsData.current?.forks || 0}
👀 Watchers: ${metricsData.current?.watchers || 0}

🔗 *Repository*: ${repoUrl}
📊 *Stars Leaderboard Position*: Growing fast!

Thank you to everyone who's starred, forked, and contributed to making OpenMemory successful! 🙏

*The git-native memory revolution continues...*`;
}

function createDownloadMilestoneMessage(downloads, metricsData) {
  const npmUrl = `https://www.npmjs.com/package/${process.env.NPM_PACKAGE || 'gitmemory'}`;
  
  return `📦 *OpenMemory just hit ${downloads} weekly downloads!*

📈 *Download Milestone Achievement*
📦 Weekly Downloads: ${downloads}
📊 Daily Downloads: ${metricsData.downloads?.daily || 'N/A'}
📅 Monthly Downloads: ${metricsData.downloads?.monthly || 'N/A'}

🔗 *NPM Package*: ${npmUrl}
⚡ *Install*: \`npm install -g gitmemory\`

Developers are discovering the power of git-native AI agent memory! 🧠

*Keep building, keep remembering...*`;
}

function createFirstIssueMessage(githubData) {
  const repoUrl = `https://github.com/${process.env.GITHUB_REPO || 'venkatesh3007/OpenMemory'}`;
  
  return `🐛 *First GitHub Issue Opened!*

🎯 *Community Engagement Milestone*
This is exciting - someone cared enough about OpenMemory to open an issue!

📊 *Repository Stats*:
⭐ Stars: ${githubData.current?.stars || 0}
🍴 Forks: ${githubData.current?.forks || 0}
🐛 Issues: ${githubData.current?.open_issues || 0}

🔗 *Check it out*: ${repoUrl}/issues

Time to engage with the community and show great support! 💪

*Every issue is an opportunity to improve.*`;
}

function createFirstForkMessage(githubData) {
  const repoUrl = `https://github.com/${process.env.GITHUB_REPO || 'venkatesh3007/OpenMemory'}`;
  
  return `🍴 *First Fork Created!*

🎉 *Developer Interest Milestone*
Someone found OpenMemory valuable enough to fork it - that's awesome!

📊 *Repository Growth*:
⭐ Stars: ${githubData.current?.stars || 0}
🍴 Forks: ${githubData.current?.forks || 0}
👀 Watchers: ${githubData.current?.watchers || 0}

🔗 *Repository*: ${repoUrl}/network

This could be the beginning of community contributions! 🚀

*Open source magic is happening...*`;
}

function createSpikeMessage(type, amount, githubData) {
  const repoUrl = `https://github.com/${process.env.GITHUB_REPO || 'venkatesh3007/OpenMemory'}`;
  const emoji = type === 'stars' ? '⭐' : '🍴';
  
  return `🚀 *Viral Alert: Sudden ${type.toUpperCase()} spike!*

📈 *Rapid Growth Detected*
${emoji} +${amount} ${type} in one measurement cycle!

📊 *Current Stats*:
⭐ Stars: ${githubData.current?.stars || 0}
🍴 Forks: ${githubData.current?.forks || 0}
👀 Watchers: ${githubData.current?.watchers || 0}

🔗 *Repository*: ${repoUrl}

Something's driving traffic to OpenMemory! 🎯
Time to check where this spike is coming from and engage with the new community members.

*The git-native memory revolution is spreading!*`;
}

async function sendAlert(alert, config) {
  const message = `${alert.emoji} ${alert.title}\\n\\n${alert.message}`;
  await sendTelegramMessage(message, config);
  logAction('INFO', `🚨 Alert sent: ${alert.title}`);
}

module.exports = { checkAndSend };