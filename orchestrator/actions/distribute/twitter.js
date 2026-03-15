const { logAction } = require('../../utils');

async function execute(state, config, campaign) {
  logAction('INFO', `Posting Twitter thread with ${campaign.thread.length} tweets`);
  return { success: true, message: 'Twitter thread posted' };
}

module.exports = { execute };
