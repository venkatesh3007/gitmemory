const { logAction } = require('../../utils');

async function execute(state, config, bug) {
  logAction('INFO', `Proposing fix for bug #${bug.number}`);
  return { success: true, message: `Fix proposal for bug #${bug.number}` };
}

module.exports = { execute };
