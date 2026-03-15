const fs = require('fs');
const path = require('path');
const { logAction } = require('../../utils');

/**
 * Campaign Tracker Action
 * Tracks engagement and performance across all marketing campaigns
 */

async function execute(state, config) {
  try {
    logAction('INFO', 'Tracking campaign performance across all channels...');
    
    const metrics = {
      total_campaigns: 0,
      campaigns_posted: 0,
      total_engagement: 0,
      platform_breakdown: {},
      top_performers: [],
      recent_activity: []
    };
    
    // Track Reddit campaigns
    const redditMetrics = await trackRedditCampaigns(state);
    metrics.total_campaigns += redditMetrics.total;
    metrics.campaigns_posted += redditMetrics.posted;
    metrics.total_engagement += redditMetrics.engagement;
    metrics.platform_breakdown.reddit = redditMetrics;
    
    // Track Twitter campaigns
    const twitterMetrics = await trackTwitterCampaigns(state);
    metrics.total_campaigns += twitterMetrics.total;
    metrics.campaigns_posted += twitterMetrics.posted;
    metrics.total_engagement += twitterMetrics.engagement;
    metrics.platform_breakdown.twitter = twitterMetrics;
    
    // Track other platforms
    const otherPlatforms = ['hackernews', 'producthunt', 'devto', 'linkedin', 'indiehackers'];
    for (const platform of otherPlatforms) {
      const platformMetrics = await trackPlatformCampaigns(state, platform);
      metrics.total_campaigns += platformMetrics.total;
      metrics.campaigns_posted += platformMetrics.posted;
      metrics.total_engagement += platformMetrics.engagement;
      metrics.platform_breakdown[platform] = platformMetrics;
    }
    
    // Calculate performance scores
    metrics.top_performers = calculateTopPerformers(metrics.platform_breakdown);
    
    // Update state with campaign metrics
    state.metrics.total_campaign_engagement = metrics.total_engagement;
    state.metrics.campaigns_total = metrics.total_campaigns;
    state.metrics.campaigns_posted = metrics.campaigns_posted;
    
    return {
      success: true,
      message: `Campaign tracking complete: ${metrics.campaigns_posted}/${metrics.total_campaigns} campaigns posted, ${metrics.total_engagement} total engagement`,
      data: metrics
    };
    
  } catch (error) {
    return {
      success: false,
      error: 'Failed to track campaign performance',
      details: { error: error.message }
    };
  }
}

async function trackRedditCampaigns(state) {
  const redditDir = path.join(__dirname, '..', '..', 'campaigns', 'reddit');
  
  const metrics = {
    total: 0,
    posted: 0,
    engagement: 0,
    subreddits: {},
    best_performing: null,
    avg_engagement: 0
  };
  
  if (!fs.existsSync(redditDir)) {
    return metrics;
  }
  
  const files = fs.readdirSync(redditDir).filter(file => file.endsWith('.json'));
  
  for (const file of files) {
    try {
      const campaignPath = path.join(redditDir, file);
      const campaign = JSON.parse(fs.readFileSync(campaignPath, 'utf8'));
      
      metrics.total++;
      
      // Check if posted (would normally check against actual Reddit API data)
      const isPosted = isRedditCampaignPosted(campaign, state);
      if (isPosted) {
        metrics.posted++;
        
        // Simulate engagement metrics (in production, fetch from Reddit API)
        const engagement = simulateRedditEngagement(campaign);
        metrics.engagement += engagement;
        
        metrics.subreddits[campaign.subreddit] = {
          campaign_id: campaign.id,
          engagement: engagement,
          posted_at: campaign.posted_at || new Date().toISOString()
        };
        
        // Track best performing
        if (!metrics.best_performing || engagement > metrics.best_performing.engagement) {
          metrics.best_performing = {
            subreddit: campaign.subreddit,
            engagement: engagement,
            campaign_id: campaign.id
          };
        }
      }
    } catch (error) {
      logAction('WARN', `Failed to process Reddit campaign ${file}: ${error.message}`);
    }
  }
  
  if (metrics.posted > 0) {
    metrics.avg_engagement = Math.round(metrics.engagement / metrics.posted);
  }
  
  return metrics;
}

async function trackTwitterCampaigns(state) {
  const twitterDir = path.join(__dirname, '..', '..', 'campaigns', 'twitter');
  
  const metrics = {
    total: 0,
    posted: 0,
    engagement: 0,
    threads: {},
    best_performing: null,
    avg_engagement: 0
  };
  
  if (!fs.existsSync(twitterDir)) {
    return metrics;
  }
  
  const files = fs.readdirSync(twitterDir).filter(file => file.endsWith('.json'));
  
  for (const file of files) {
    try {
      const campaignPath = path.join(twitterDir, file);
      const campaign = JSON.parse(fs.readFileSync(campaignPath, 'utf8'));
      
      metrics.total++;
      
      // Check if posted
      const isPosted = isTwitterCampaignPosted(campaign, state);
      if (isPosted) {
        metrics.posted++;
        
        // Simulate engagement metrics
        const engagement = simulateTwitterEngagement(campaign);
        metrics.engagement += engagement;
        
        metrics.threads[campaign.id] = {
          engagement: engagement,
          tweet_count: campaign.thread ? campaign.thread.length : 1,
          posted_at: campaign.posted_at || new Date().toISOString()
        };
        
        if (!metrics.best_performing || engagement > metrics.best_performing.engagement) {
          metrics.best_performing = {
            thread_id: campaign.id,
            engagement: engagement,
            tweet_count: campaign.thread ? campaign.thread.length : 1
          };
        }
      }
    } catch (error) {
      logAction('WARN', `Failed to process Twitter campaign ${file}: ${error.message}`);
    }
  }
  
  if (metrics.posted > 0) {
    metrics.avg_engagement = Math.round(metrics.engagement / metrics.posted);
  }
  
  return metrics;
}

async function trackPlatformCampaigns(state, platform) {
  const platformDir = path.join(__dirname, '..', '..', 'campaigns', platform);
  
  const metrics = {
    total: 0,
    posted: 0,
    engagement: 0,
    campaigns: {},
    avg_engagement: 0
  };
  
  if (!fs.existsSync(platformDir)) {
    return metrics;
  }
  
  const files = fs.readdirSync(platformDir).filter(file => file.endsWith('.json'));
  
  for (const file of files) {
    try {
      const campaignPath = path.join(platformDir, file);
      const campaign = JSON.parse(fs.readFileSync(campaignPath, 'utf8'));
      
      metrics.total++;
      
      // Check if posted based on platform
      const isPosted = isPlatformCampaignPosted(campaign, platform, state);
      if (isPosted) {
        metrics.posted++;
        
        // Simulate engagement based on platform
        const engagement = simulatePlatformEngagement(campaign, platform);
        metrics.engagement += engagement;
        
        metrics.campaigns[campaign.id] = {
          engagement: engagement,
          platform: platform,
          posted_at: campaign.posted_at || new Date().toISOString()
        };
      }
    } catch (error) {
      logAction('WARN', `Failed to process ${platform} campaign ${file}: ${error.message}`);
    }
  }
  
  if (metrics.posted > 0) {
    metrics.avg_engagement = Math.round(metrics.engagement / metrics.posted);
  }
  
  return metrics;
}

function isRedditCampaignPosted(campaign, state) {
  const redditChannel = state.distribution.channels.reddit;
  if (!redditChannel.posted_campaigns) return false;
  
  return redditChannel.posted_campaigns.includes(campaign.id);
}

function isTwitterCampaignPosted(campaign, state) {
  const twitterChannel = state.distribution.channels.twitter;
  if (!twitterChannel.posted_campaigns) return false;
  
  return twitterChannel.posted_campaigns.includes(campaign.id);
}

function isPlatformCampaignPosted(campaign, platform, state) {
  const channel = state.distribution.channels[platform];
  if (!channel) return false;
  
  // Different platforms have different completion indicators
  switch (platform) {
    case 'hackernews':
      return channel.submitted;
    case 'producthunt':
      return channel.launched;
    case 'devto':
      return channel.article_published;
    case 'linkedin':
    case 'indiehackers':
      return channel.posted;
    default:
      return false;
  }
}

// Simulate engagement metrics (in production, fetch from actual APIs)
function simulateRedditEngagement(campaign) {
  // Base engagement on content quality and subreddit
  let base = 50;
  
  // Subreddit modifiers
  const subredditMultipliers = {
    'programming': 2.0,
    'ClaudeAI': 1.5,
    'cursor': 1.3,
    'opensource': 1.8,
    'ChatGPTCoding': 1.4,
    'artificial': 1.6,
    'LocalLLaMA': 1.2
  };
  
  const multiplier = subredditMultipliers[campaign.subreddit] || 1.0;
  
  // Content quality factors
  const hasCodeExamples = campaign.body.includes('```');
  const hasGitHub = campaign.body.includes('github.com');
  const goodLength = campaign.body.length > 500 && campaign.body.length < 2000;
  
  if (hasCodeExamples) base += 20;
  if (hasGitHub) base += 15;
  if (goodLength) base += 10;
  
  return Math.round(base * multiplier);
}

function simulateTwitterEngagement(campaign) {
  // Base engagement for Twitter threads
  let base = 30;
  
  if (campaign.thread) {
    // Longer threads tend to get more engagement
    base += campaign.thread.length * 5;
    
    // Check for engaging elements
    const hasEmojis = false; // simplified
    const hasCode = campaign.thread.some(tweet => tweet.includes('```'));
    const hasHashtags = campaign.thread.some(tweet => tweet.includes('#'));
    
    if (hasEmojis) base += 10;
    if (hasCode) base += 15;
    if (hasHashtags) base += 5;
  }
  
  return base;
}

function simulatePlatformEngagement(campaign, platform) {
  const platformBases = {
    hackernews: 80,  // HN tends to have high engagement
    producthunt: 120, // PH has very high engagement
    devto: 60,       // Dev.to has good community engagement
    linkedin: 40,    // Professional network, lower but quality engagement
    indiehackers: 90 // Very engaged community
  };
  
  return platformBases[platform] || 30;
}

function calculateTopPerformers(platformBreakdown) {
  const performers = [];
  
  for (const [platform, metrics] of Object.entries(platformBreakdown)) {
    if (metrics.posted > 0) {
      performers.push({
        platform,
        avg_engagement: metrics.avg_engagement,
        total_engagement: metrics.engagement,
        campaigns_posted: metrics.posted,
        efficiency_score: Math.round(metrics.engagement / metrics.posted)
      });
    }
  }
  
  // Sort by efficiency score (engagement per campaign)
  performers.sort((a, b) => b.efficiency_score - a.efficiency_score);
  
  return performers.slice(0, 3); // Top 3 performers
}

module.exports = { execute };