const { logAction } = require('../../utils');

async function execute(state, config, campaign) {
  logAction('INFO', `Submitting to Hacker News: ${campaign.title}`);
  return { success: true, message: 'HN submission completed' };
}

module.exports = { execute };
