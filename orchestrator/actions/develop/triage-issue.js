const { sendTelegramMessage, logAction } = require('../../utils');

/**
 * Triage Issue Action - Stub
 */

async function execute(state, config, issue) {
  logAction('INFO', `Triaging issue #${issue.number}: ${issue.title}`);
  
  return {
    success: true,
    message: `Issue #${issue.number} triaged`,
    data: { issue_number: issue.number }
  };
}

module.exports = { execute };