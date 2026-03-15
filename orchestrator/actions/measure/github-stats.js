const { makeGithubRequest, logAction } = require('../../utils');

/**
 * GitHub Statistics Action
 * Comprehensive monitoring of repository metrics and activity
 */

async function execute(state, config) {
  try {
    const repo = process.env.GITHUB_REPO || 'venkatesh3007/OpenMemory';
    
    // Get comprehensive repository data
    const repoData = await makeGithubRequest(`/repos/${repo}`);
    
    // Get traffic data (requires push access)
    let trafficData = null;
    try {
      trafficData = await makeGithubRequest(`/repos/${repo}/traffic/clones`);
    } catch (error) {
      // Traffic data requires push access, skip if not available
      logAction('INFO', 'Traffic data not available (requires push access)');
    }
    
    // Get recent releases
    let releasesData = [];
    try {
      releasesData = await makeGithubRequest(`/repos/${repo}/releases?per_page=5`);
    } catch (error) {
      // No releases yet, that's ok
    }
    
    // Get recent commits
    let commitsData = [];
    try {
      commitsData = await makeGithubRequest(`/repos/${repo}/commits?per_page=10`);
    } catch (error) {
      // No commits yet
    }
    
    // Get contributors
    let contributorsData = [];
    try {
      contributorsData = await makeGithubRequest(`/repos/${repo}/contributors`);
    } catch (error) {
      // No contributors data
    }
    
    // Process the data
    const currentStats = {
      stars: repoData.stargazers_count || 0,
      forks: repoData.forks_count || 0,
      watchers: repoData.watchers_count || 0,
      open_issues: repoData.open_issues_count || 0,
      size: repoData.size || 0,
      language: repoData.language,
      topics: repoData.topics || [],
      created_at: repoData.created_at,
      updated_at: repoData.updated_at,
      pushed_at: repoData.pushed_at,
      default_branch: repoData.default_branch,
      archived: repoData.archived,
      disabled: repoData.disabled,
      has_issues: repoData.has_issues,
      has_wiki: repoData.has_wiki,
      has_pages: repoData.has_pages
    };
    
    // Calculate changes since last measurement
    const previousStats = state.metrics;
    const changes = {
      stars: currentStats.stars - (previousStats.github_stars || 0),
      forks: currentStats.forks - (previousStats.github_forks || 0),
      watchers: currentStats.watchers - (previousStats.github_watchers || 0),
      issues: currentStats.open_issues - (previousStats.github_open_issues || 0)
    };
    
    // Process traffic data if available
    const traffic = trafficData ? processTrafficData(trafficData) : {
      clones_today: 0,
      clones_week: 0,
      unique_clones_today: 0,
      unique_clones_week: 0
    };
    
    // Process releases
    const releases = releasesData.slice(0, 3).map(release => ({
      tag_name: release.tag_name,
      name: release.name,
      published_at: release.published_at,
      prerelease: release.prerelease,
      download_count: release.assets.reduce((sum, asset) => sum + asset.download_count, 0)
    }));
    
    // Process recent commits
    const recentCommits = commitsData.slice(0, 5).map(commit => ({
      sha: commit.sha.substring(0, 7),
      message: commit.commit.message.split('\\n')[0],
      author: commit.commit.author.name,
      date: commit.commit.author.date
    }));
    
    // Process contributors
    const contributors = contributorsData.map(contributor => ({
      login: contributor.login,
      contributions: contributor.contributions,
      avatar_url: contributor.avatar_url
    }));
    
    // Update state
    state.metrics.github_stars = currentStats.stars;
    state.metrics.github_forks = currentStats.forks;
    state.metrics.github_watchers = currentStats.watchers;
    state.metrics.github_open_issues = currentStats.open_issues;
    state.metrics.github_clones_today = traffic.clones_today;
    state.metrics.github_clones_week = traffic.clones_week;
    state.metrics.last_measured = new Date().toISOString();
    
    const result = {
      success: true,
      message: generateStatusMessage(currentStats, changes),
      data: {
        repository: repo,
        current: currentStats,
        changes: changes,
        traffic: traffic,
        releases: releases,
        recent_commits: recentCommits,
        contributors: contributors,
        measured_at: new Date().toISOString()
      }
    };
    
    // Log significant changes
    logAction('INFO', result.message);
    
    if (changes.stars > 0) {
      logAction('INFO', `🌟 Gained ${changes.stars} stars! Total: ${currentStats.stars}`);
    }
    
    if (changes.forks > 0) {
      logAction('INFO', `🍴 Gained ${changes.forks} forks! Total: ${currentStats.forks}`);
    }
    
    return result;
    
  } catch (error) {
    // Check if it's a 404 (repo doesn't exist yet)
    if (error.message.includes('404')) {
      return {
        success: true,
        repository_exists: false,
        message: 'Repository not found on GitHub yet',
        data: {
          repository: process.env.GITHUB_REPO || 'venkatesh3007/OpenMemory',
          current: {
            stars: 0,
            forks: 0,
            watchers: 0,
            open_issues: 0
          },
          changes: {
            stars: 0,
            forks: 0,
            watchers: 0,
            issues: 0
          },
          measured_at: new Date().toISOString()
        }
      };
    }
    
    return {
      success: false,
      error: 'Failed to fetch GitHub stats',
      details: { 
        error: error.message,
        repository: process.env.GITHUB_REPO || 'venkatesh3007/OpenMemory'
      }
    };
  }
}

function processTrafficData(trafficData) {
  const today = new Date().toISOString().split('T')[0];
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  
  let clonesToday = 0;
  let uniqueClonesToday = 0;
  let clonesWeek = 0;
  let uniqueClonesWeek = 0;
  
  if (trafficData.clones) {
    trafficData.clones.forEach(day => {
      const dayDate = day.timestamp.split('T')[0];
      
      if (dayDate === today) {
        clonesToday = day.count;
        uniqueClonesToday = day.uniques;
      }
      
      if (dayDate >= weekAgo) {
        clonesWeek += day.count;
        uniqueClonesWeek += day.uniques;
      }
    });
  }
  
  return {
    clones_today: clonesToday,
    clones_week: clonesWeek,
    unique_clones_today: uniqueClonesToday,
    unique_clones_week: uniqueClonesWeek,
    total_clones: trafficData.count || 0,
    total_unique: trafficData.uniques || 0
  };
}

function generateStatusMessage(stats, changes) {
  const parts = [];
  
  parts.push(`⭐ ${stats.stars} stars`);
  if (changes.stars !== 0) {
    parts[parts.length - 1] += ` (${changes.stars > 0 ? '+' : ''}${changes.stars})`;
  }
  
  parts.push(`🍴 ${stats.forks} forks`);
  if (changes.forks !== 0) {
    parts[parts.length - 1] += ` (${changes.forks > 0 ? '+' : ''}${changes.forks})`;
  }
  
  parts.push(`👀 ${stats.watchers} watchers`);
  if (changes.watchers !== 0) {
    parts[parts.length - 1] += ` (${changes.watchers > 0 ? '+' : ''}${changes.watchers})`;
  }
  
  parts.push(`🐛 ${stats.open_issues} issues`);
  if (changes.issues !== 0) {
    parts[parts.length - 1] += ` (${changes.issues > 0 ? '+' : ''}${changes.issues})`;
  }
  
  return `GitHub stats: ${parts.join(' | ')}`;
}

// Calculate engagement score based on various factors
function calculateEngagementScore(stats, traffic, releases, commits) {
  let score = 0;
  
  // Stars (high weight)
  score += stats.stars * 10;
  
  // Forks (medium weight)
  score += stats.forks * 5;
  
  // Watchers (low weight)
  score += stats.watchers * 2;
  
  // Traffic (medium weight)
  score += (traffic.unique_clones_week || 0) * 3;
  
  // Recent activity (medium weight)
  score += releases.length * 20;
  score += commits.length * 5;
  
  // Issues (can be positive or negative)
  if (stats.open_issues > 0) {
    score += stats.open_issues * 3; // Issues show engagement
  }
  
  return Math.round(score);
}

module.exports = { execute };