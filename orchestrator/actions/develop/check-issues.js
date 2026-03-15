const { makeGithubRequest, logAction } = require('../../utils');

/**
 * Check GitHub Issues Action
 * Monitors repository for new issues and PRs
 */

async function execute(state, config) {
  try {
    const repo = process.env.GITHUB_REPO || 'venkatesh3007/OpenMemory';
    
    // Get open issues
    const issues = await makeGithubRequest(`/repos/${repo}/issues?state=open&sort=created&direction=desc`);
    
    // Get open PRs separately
    const prs = await makeGithubRequest(`/repos/${repo}/pulls?state=open&sort=created&direction=desc`);
    
    // Filter out PRs from issues (GitHub API includes PRs in issues endpoint)
    const pureIssues = issues.filter(issue => !issue.pull_request);
    
    // Check for new issues since last check
    const previousIssueNumbers = state.development.open_issues.map(issue => issue.number);
    const newIssues = pureIssues.filter(issue => !previousIssueNumbers.includes(issue.number));
    
    // Check for new PRs
    const previousPrNumbers = state.development.open_prs.map(pr => pr.number);
    const newPrs = prs.filter(pr => !previousPrNumbers.includes(pr.number));
    
    // Update state with current issues and PRs
    state.development.open_issues = pureIssues.map(issue => ({
      number: issue.number,
      title: issue.title,
      state: issue.state,
      created_at: issue.created_at,
      updated_at: issue.updated_at,
      labels: issue.labels.map(label => label.name),
      user: issue.user.login,
      body: issue.body,
      priority: determinePriority(issue)
    }));
    
    state.development.open_prs = prs.map(pr => ({
      number: pr.number,
      title: pr.title,
      state: pr.state,
      created_at: pr.created_at,
      updated_at: pr.updated_at,
      labels: pr.labels.map(label => label.name),
      user: pr.user.login,
      body: pr.body,
      draft: pr.draft
    }));
    
    return {
      success: true,
      message: `Checked GitHub issues - ${newIssues.length} new issues, ${newPrs.length} new PRs`,
      data: {
        total_issues: pureIssues.length,
        total_prs: prs.length,
        new_issues: newIssues,
        new_prs: newPrs,
        repository: repo
      }
    };
    
  } catch (error) {
    // Check if it's a 404 (repo doesn't exist yet)
    if (error.message.includes('404')) {
      return {
        success: true,
        repository_exists: false,
        message: 'Repository not found on GitHub yet',
        data: {
          total_issues: 0,
          total_prs: 0,
          new_issues: [],
          new_prs: [],
          repository: process.env.GITHUB_REPO || 'venkatesh3007/OpenMemory'
        }
      };
    }
    
    return {
      success: false,
      error: 'Failed to check GitHub issues',
      details: { error: error.message }
    };
  }
}

function determinePriority(issue) {
  const title = issue.title.toLowerCase();
  const body = (issue.body || '').toLowerCase();
  const labels = issue.labels.map(label => label.name.toLowerCase());
  
  // High priority keywords
  const criticalKeywords = ['crash', 'error', 'broken', 'urgent', 'critical', 'security'];
  const highKeywords = ['bug', 'fix', 'issue', 'problem'];
  const mediumKeywords = ['feature', 'enhancement', 'improvement'];
  const lowKeywords = ['documentation', 'docs', 'typo', 'question'];
  
  // Check labels first
  if (labels.some(label => criticalKeywords.includes(label))) return 'critical';
  if (labels.some(label => highKeywords.includes(label))) return 'high';
  if (labels.some(label => mediumKeywords.includes(label))) return 'medium';
  if (labels.some(label => lowKeywords.includes(label))) return 'low';
  
  // Check title and body
  const text = `${title} ${body}`;
  if (criticalKeywords.some(keyword => text.includes(keyword))) return 'critical';
  if (highKeywords.some(keyword => text.includes(keyword))) return 'high';
  if (mediumKeywords.some(keyword => text.includes(keyword))) return 'medium';
  if (lowKeywords.some(keyword => text.includes(keyword))) return 'low';
  
  return 'medium'; // Default priority
}

module.exports = { execute };