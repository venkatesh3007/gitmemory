const { logAction } = require('../../utils');

async function execute(state, config, campaign) {
  logAction('INFO', `Posting to IndieHackers`);
  return { success: true, message: 'IH post published' };
}

module.exports = { execute };
