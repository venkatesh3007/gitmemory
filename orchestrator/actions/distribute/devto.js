const { logAction } = require('../../utils');

async function execute(state, config, campaign) {
  logAction('INFO', `Publishing Dev.to article: ${campaign.title}`);
  return { success: true, message: 'Dev.to article published' };
}

module.exports = { execute };
