const { sendTelegramMessage, logAction } = require('../../utils');

/**
 * Send Approval Action
 * Sends campaign approval requests to Telegram with formatted previews
 */

async function execute(state, config, campaign, channelName) {
  try {
    if (!campaign) {
      return {
        success: false,
        error: 'No campaign provided for approval'
      };
    }
    
    const message = formatApprovalMessage(campaign, channelName, config);
    
    // Send the approval request
    const telegramResult = await sendTelegramMessage(message, config);
    
    return {
      success: true,
      message: 'Approval request sent successfully',
      data: {
        campaign_id: campaign.id,
        platform: campaign.platform,
        channel: channelName,
        telegram_message_id: telegramResult.message_id,
        sent_at: new Date().toISOString()
      }
    };
    
  } catch (error) {
    return {
      success: false,
      error: 'Failed to send approval request',
      details: { 
        error: error.message,
        campaign_id: campaign?.id || 'unknown'
      }
    };
  }
}

function formatApprovalMessage(campaign, channelName, config) {
  const header = `🧠 *OpenMemory — Ready to post*\\n\\n`;
  
  let preview = '';
  let instructions = '';
  
  switch (campaign.platform) {
    case 'reddit':
      preview = formatRedditPreview(campaign, config);
      instructions = formatRedditInstructions(campaign);
      break;
      
    case 'twitter':
      preview = formatTwitterPreview(campaign, config);
      instructions = formatTwitterInstructions(campaign);
      break;
      
    case 'hackernews':
      preview = formatHNPreview(campaign, config);
      instructions = formatHNInstructions(campaign);
      break;
      
    case 'producthunt':
      preview = formatPHPreview(campaign, config);
      instructions = formatPHInstructions(campaign);
      break;
      
    case 'devto':
      preview = formatDevToPreview(campaign, config);
      instructions = formatDevToInstructions(campaign);
      break;
      
    case 'linkedin':
      preview = formatLinkedInPreview(campaign, config);
      instructions = formatLinkedInInstructions(campaign);
      break;
      
    case 'indiehackers':
      preview = formatIHPreview(campaign, config);
      instructions = formatIHInstructions(campaign);
      break;
      
    default:
      preview = formatGenericPreview(campaign, channelName);
      instructions = formatGenericInstructions(campaign);
  }
  
  const footer = `\\n\\n💡 *Commands:*\\n✅ \`approve ${campaign.id}\` — Approve and post\\n⏰ \`schedule ${campaign.id}\` — Schedule for best time\\n❌ \`skip ${campaign.id}\` — Skip this campaign\\n✏️ \`edit ${campaign.id}\` — Request modifications\\n📊 \`status\` — Check orchestrator status`;
  
  return header + preview + instructions + footer;
}

function formatRedditPreview(campaign, config) {
  const bestTime = getBestTime(campaign.platform, campaign.subreddit, config);
  
  return `📍 *Platform:* Reddit r/${campaign.subreddit}\\n` +
         `📝 *Title:* ${campaign.title}\\n` +
         `⏰ *Best time:* ${bestTime}\\n\\n` +
         `*Preview:*\\n` +
         `${campaign.body.substring(0, 400)}...\\n\\n`;
}

function formatTwitterPreview(campaign, config) {
  const bestTime = getBestTime(campaign.platform, null, config);
  const tweetCount = campaign.thread ? campaign.thread.length : 1;
  
  return `📍 *Platform:* Twitter Thread\\n` +
         `📝 *Tweets:* ${tweetCount} tweets\\n` +
         `⏰ *Best time:* ${bestTime}\\n\\n` +
         `*First tweet:*\\n` +
         `${campaign.thread[0]}\\n\\n` +
         (campaign.thread.length > 1 ? `*Second tweet:*\\n${campaign.thread[1]}\\n\\n` : '');
}

function formatHNPreview(campaign, config) {
  const bestTime = getBestTime(campaign.platform, null, config);
  
  return `📍 *Platform:* Hacker News\\n` +
         `📝 *Title:* ${campaign.title}\\n` +
         `🔗 *URL:* ${campaign.url}\\n` +
         `⏰ *Best time:* ${bestTime}\\n\\n` +
         (campaign.body ? `*Description preview:*\\n${campaign.body.substring(0, 300)}...\\n\\n` : '');
}

function formatPHPreview(campaign, config) {
  return `📍 *Platform:* Product Hunt\\n` +
         `📝 *Product:* ${campaign.name}\\n` +
         `📄 *Tagline:* ${campaign.tagline}\\n` +
         `⏰ *Launch time:* Tuesday 12:01 AM PST\\n\\n` +
         `*Description preview:*\\n${campaign.description.substring(0, 300)}...\\n\\n`;
}

function formatDevToPreview(campaign, config) {
  const wordCount = campaign.body ? campaign.body.split(' ').length : 0;
  
  return `📍 *Platform:* Dev.to\\n` +
         `📝 *Title:* ${campaign.title}\\n` +
         `📊 *Length:* ~${wordCount} words\\n` +
         `🏷️ *Tags:* ${campaign.tags ? campaign.tags.join(', ') : 'ai, git, developer-tools'}\\n\\n` +
         `*Article preview:*\\n${campaign.body ? campaign.body.substring(0, 400) : 'Full article content'}...\\n\\n`;
}

function formatLinkedInPreview(campaign, config) {
  return `📍 *Platform:* LinkedIn\\n` +
         `📝 *Post type:* Professional update\\n` +
         `⏰ *Best time:* Tuesday 9AM EST\\n\\n` +
         `*Content preview:*\\n${campaign.content.substring(0, 400)}...\\n\\n`;
}

function formatIHPreview(campaign, config) {
  return `📍 *Platform:* IndieHackers\\n` +
         `📝 *Title:* ${campaign.title}\\n` +
         `📊 *Type:* Build in public\\n\\n` +
         `*Post preview:*\\n${campaign.body.substring(0, 400)}...\\n\\n`;
}

function formatGenericPreview(campaign, channelName) {
  return `📍 *Platform:* ${channelName}\\n` +
         `📝 *Content:* ${JSON.stringify(campaign).substring(0, 200)}...\\n\\n`;
}

function formatRedditInstructions(campaign) {
  return `*Reddit Guidelines:*\\n` +
         `• Follow r/${campaign.subreddit} rules\\n` +
         `• No spam, authentic sharing only\\n` +
         `• Engage with comments after posting\\n`;
}

function formatTwitterInstructions(campaign) {
  return `*Twitter Guidelines:*\\n` +
         `• Post thread all at once\\n` +
         `• Use relevant hashtags: #AI #Git #DeveloperTools\\n` +
         `• Engage with replies and retweets\\n`;
}

function formatHNInstructions(campaign) {
  return `*HN Guidelines:*\\n` +
         `• Submit during peak hours (7-9 AM PST)\\n` +
         `• Respond to comments thoughtfully\\n` +
         `• No self-promotion in comments\\n`;
}

function formatPHInstructions(campaign) {
  return `*Product Hunt Guidelines:*\\n` +
         `• Launch exactly at 12:01 AM PST Tuesday\\n` +
         `• Share with network for initial boost\\n` +
         `• Respond to all comments\\n`;
}

function formatDevToInstructions(campaign) {
  return `*Dev.to Guidelines:*\\n` +
         `• Use appropriate tags\\n` +
         `• Include code examples\\n` +
         `• Engage with community comments\\n`;
}

function formatLinkedInInstructions(campaign) {
  return `*LinkedIn Guidelines:*\\n` +
         `• Professional tone, business value focus\\n` +
         `• Tag relevant connections\\n` +
         `• Share in relevant groups\\n`;
}

function formatIHInstructions(campaign) {
  return `*IndieHackers Guidelines:*\\n` +
         `• Transparent, build-in-public approach\\n` +
         `• Share metrics and learnings\\n` +
         `• Engage with community feedback\\n`;
}

function formatGenericInstructions(campaign) {
  return `*General Guidelines:*\\n` +
         `• Follow platform-specific rules\\n` +
         `• Engage authentically with responses\\n` +
         `• Monitor for questions and feedback\\n`;
}

function getBestTime(platform, subreddit, config) {
  const schedules = config.posting_schedule?.optimal_times;
  
  if (!schedules) return 'TBD';
  
  if (platform === 'reddit' && subreddit && schedules.reddit) {
    return schedules.reddit[subreddit] || schedules.reddit.programming || 'Tuesday 9AM EST';
  }
  
  return schedules[platform] || 'TBD';
}

// Helper function to parse approval responses
function parseApprovalResponse(message) {
  const text = message.toLowerCase().trim();
  
  // Extract campaign ID if present
  const idMatch = text.match(/(approve|schedule|skip|edit)\\s+([a-zA-Z0-9_-]+)/);
  const campaignId = idMatch ? idMatch[2] : null;
  
  if (text.startsWith('approve')) {
    return { action: 'approve', campaign_id: campaignId };
  }
  
  if (text.startsWith('schedule')) {
    return { action: 'schedule', campaign_id: campaignId };
  }
  
  if (text.startsWith('skip')) {
    return { action: 'skip', campaign_id: campaignId };
  }
  
  if (text.startsWith('edit')) {
    return { action: 'edit', campaign_id: campaignId };
  }
  
  if (text === 'status') {
    return { action: 'status' };
  }
  
  // Simple approvals without ID
  if (text === '✅' || text === 'yes' || text === 'approve') {
    return { action: 'approve', campaign_id: null };
  }
  
  if (text === '❌' || text === 'no' || text === 'skip') {
    return { action: 'skip', campaign_id: null };
  }
  
  return null;
}

module.exports = { 
  execute, 
  parseApprovalResponse,
  formatApprovalMessage
};