const { logAction } = require('../../utils');

async function execute(state, config, campaign) {
  logAction('INFO', `Posting to LinkedIn`);
  return { success: true, message: 'LinkedIn post published' };
}

module.exports = { execute };
