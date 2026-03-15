const { sendTelegramMessage, logAction } = require('../../utils');

async function send(state, config, data) {
  logAction('INFO', 'Sending weekly report');
  const message = '📊 *Weekly OpenMemory Report*\n\nPerformance metrics and strategic recommendations.';
  await sendTelegramMessage(message, config);
  return { success: true };
}

module.exports = { send };
