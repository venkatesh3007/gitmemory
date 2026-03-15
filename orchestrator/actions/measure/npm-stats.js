const { makeHttpsRequest, logAction } = require('../../utils');

/**
 * NPM Statistics Action
 * Monitors package downloads, versions, and registry data
 */

async function execute(state, config) {
  try {
    const packageName = state.npm_package || 'gitmemory';
    
    // Get package info from NPM registry
    const packageInfo = await getNPMPackageInfo(packageName);
    
    if (!packageInfo.exists) {
      return {
        success: true,
        package_exists: false,
        message: `Package '${packageName}' not found on NPM yet`,
        data: {
          package: packageName,
          downloads_weekly: 0,
          downloads_daily: 0,
          downloads_total: 0,
          latest_version: null,
          measured_at: new Date().toISOString()
        }
      };
    }
    
    // Get download statistics
    const downloadStats = await getNPMDownloadStats(packageName);
    
    // Calculate changes since last measurement
    const previousDownloads = state.metrics.npm_downloads_weekly || 0;
    const downloadChange = downloadStats.downloads_weekly - previousDownloads;
    
    // Update state
    state.metrics.npm_downloads_weekly = downloadStats.downloads_weekly;
    state.metrics.npm_downloads_daily = downloadStats.downloads_today;
    state.metrics.npm_version = packageInfo.latest_version;
    
    const result = {
      success: true,
      message: `NPM stats: ${downloadStats.downloads_weekly} weekly downloads (${downloadChange >= 0 ? '+' : ''}${downloadChange})`,
      data: {
        package: packageName,
        downloads_weekly: downloadStats.downloads_weekly,
        downloads_daily: downloadStats.downloads_today,
        downloads_monthly: downloadStats.downloads_monthly,
        download_change: downloadChange,
        latest_version: packageInfo.latest_version,
        published_versions: packageInfo.versions.length,
        last_published: packageInfo.last_published,
        maintainers: packageInfo.maintainers,
        npm_url: `https://www.npmjs.com/package/${packageName}`,
        measured_at: new Date().toISOString()
      }
    };
    
    // Log significant changes
    if (downloadChange > 0) {
      logAction('INFO', `📦 NPM downloads increased by ${downloadChange} this week!`);
    }
    
    return result;
    
  } catch (error) {
    return {
      success: false,
      error: 'Failed to fetch NPM stats',
      details: { 
        error: error.message,
        package: state.npm_package || 'gitmemory'
      }
    };
  }
}

async function getNPMPackageInfo(packageName) {
  try {
    const options = {
      hostname: 'registry.npmjs.org',
      port: 443,
      path: `/${packageName}`,
      method: 'GET',
      headers: {
        'User-Agent': 'OpenMemory-Orchestrator/2.0'
      }
    };
    
    const data = await makeHttpsRequest(options);
    
    const versions = Object.keys(data.versions || {});
    const latestVersion = data['dist-tags']?.latest;
    const lastPublished = latestVersion ? data.versions[latestVersion]?.time : null;
    
    return {
      exists: true,
      latest_version: latestVersion,
      versions: versions,
      last_published: lastPublished,
      maintainers: data.maintainers || [],
      description: data.description,
      homepage: data.homepage,
      repository: data.repository,
      keywords: data.keywords || []
    };
    
  } catch (error) {
    if (error.message.includes('404')) {
      return { exists: false };
    }
    throw error;
  }
}

async function getNPMDownloadStats(packageName) {
  try {
    // Get downloads for the last week
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const today = new Date();
    
    const weekStart = formatDate(weekAgo);
    const weekEnd = formatDate(today);
    
    // NPM download statistics API
    const weeklyOptions = {
      hostname: 'api.npmjs.org',
      port: 443,
      path: `/downloads/range/${weekStart}:${weekEnd}/${packageName}`,
      method: 'GET'
    };
    
    const weeklyData = await makeHttpsRequest(weeklyOptions);
    
    // Get downloads for today
    const todayStr = formatDate(today);
    const todayOptions = {
      hostname: 'api.npmjs.org',
      port: 443,
      path: `/downloads/point/last-day/${packageName}`,
      method: 'GET'
    };
    
    let todayData = { downloads: 0 };
    try {
      todayData = await makeHttpsRequest(todayOptions);
    } catch (error) {
      // Today's data might not be available yet
    }
    
    // Get downloads for the last month
    const monthAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const monthStart = formatDate(monthAgo);
    
    const monthlyOptions = {
      hostname: 'api.npmjs.org',
      port: 443,
      path: `/downloads/range/${monthStart}:${weekEnd}/${packageName}`,
      method: 'GET'
    };
    
    let monthlyData = { downloads: [] };
    try {
      monthlyData = await makeHttpsRequest(monthlyOptions);
    } catch (error) {
      // Monthly data might not be available
    }
    
    // Calculate totals
    const weeklyDownloads = Array.isArray(weeklyData.downloads) 
      ? weeklyData.downloads.reduce((sum, day) => sum + day.downloads, 0)
      : 0;
      
    const monthlyDownloads = Array.isArray(monthlyData.downloads)
      ? monthlyData.downloads.reduce((sum, day) => sum + day.downloads, 0)
      : 0;
    
    return {
      downloads_today: todayData.downloads || 0,
      downloads_weekly: weeklyDownloads,
      downloads_monthly: monthlyDownloads,
      daily_breakdown: weeklyData.downloads || []
    };
    
  } catch (error) {
    // If package doesn't exist or no download data available
    return {
      downloads_today: 0,
      downloads_weekly: 0,
      downloads_monthly: 0,
      daily_breakdown: []
    };
  }
}

function formatDate(date) {
  return date.toISOString().split('T')[0];
}

module.exports = { execute };