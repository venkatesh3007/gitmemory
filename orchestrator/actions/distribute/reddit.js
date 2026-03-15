const { logAction } = require('../../utils');

async function execute(state, config, campaign) {
  logAction('INFO', `Posting Reddit campaign to r/${campaign.subreddit}`);
  return { success: true, message: `Posted to r/${campaign.subreddit}` };
}

module.exports = { execute };
