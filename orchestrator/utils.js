const fs = require('fs');
const path = require('path');

const STATE_FILE = path.join(__dirname, 'state.json');
const CONFIG_FILE = path.join(__dirname, 'config.json');
const LOG_FILE = path.join(__dirname, 'logs', 'actions.log');

function loadState() {
  try {
    if (fs.existsSync(STATE_FILE)) {
      const content = fs.readFileSync(STATE_FILE, 'utf8');
      return JSON.parse(content);
    }
  } catch (error) {
    console.error('Error loading state:', error.message);
  }
  
  // Return default state if file doesn't exist or is corrupted
  return getDefaultState();
}

function loadConfig() {
  try {
    if (fs.existsSync(CONFIG_FILE)) {
      const content = fs.readFileSync(CONFIG_FILE, 'utf8');
      return JSON.parse(content);
    }
  } catch (error) {
    console.error('Error loading config:', error.message);
  }
  
  return getDefaultConfig();
}

function saveState(state) {
  try {
    const content = JSON.stringify(state, null, 2);
    fs.writeFileSync(STATE_FILE, content, 'utf8');
  } catch (error) {
    logAction('ERROR', `Failed to save state: ${error.message}`);
  }
}

function logAction(level, message, details = null) {
  const timestamp = new Date().toISOString();
  const logEntry = `[${timestamp}] ${level}: ${message}`;
  
  console.log(logEntry);
  
  // Append to log file
  try {
    const logDir = path.dirname(LOG_FILE);
    if (!fs.existsSync(logDir)) {
      fs.mkdirSync(logDir, { recursive: true });
    }
    
    fs.appendFileSync(LOG_FILE, logEntry + (details ? `\\n  Details: ${JSON.stringify(details)}` : '') + '\\n');
  } catch (error) {
    console.error('Failed to write to log file:', error.message);
  }
}

function addToHistory(state, action, details = null) {
  state.history.push({
    timestamp: new Date().toISOString(),
    action,
    details
  });
  
  // Keep only last 50 history entries
  if (state.history.length > 50) {
    state.history = state.history.slice(-50);
  }
}

function getDefaultState() {
  return {
    "product": "OpenMemory",
    "repo": "venkatesh3007/OpenMemory",
    "landing_url": "https://gitmemory.netlify.app",
    "npm_package": "gitmemory",
    "phase": "launch",
    
    "development": {
      "current_version": "0.1.0",
      "npm_published": false,
      "open_issues": [],
      "open_prs": [],
      "last_release": null,
      "feature_backlog": [],
      "bugs": []
    },
    
    "distribution": {
      "channels": {
        "reddit": {
          "enabled": true,
          "subreddits": ["ClaudeAI", "cursor", "programming", "opensource", "ChatGPTCoding", "artificial", "LocalLLaMA"],
          "posts_generated": 0,
          "posts_sent_for_approval": 0,
          "posts_approved": 0,
          "posts_published": 0,
          "last_post": null,
          "posted_campaigns": []
        },
        "twitter": {
          "enabled": true,
          "threads_generated": 0,
          "threads_published": 0,
          "last_thread": null,
          "posted_campaigns": []
        },
        "hackernews": {
          "enabled": true,
          "submitted": false,
          "submission_url": null,
          "points": 0
        },
        "producthunt": {
          "enabled": true,
          "launched": false,
          "launch_date": null,
          "upvotes": 0
        },
        "devto": {
          "enabled": true,
          "article_published": false,
          "article_url": null
        },
        "linkedin": {
          "enabled": true,
          "posts_published": 0,
          "last_post": null,
          "posted_campaigns": []
        },
        "indiehackers": {
          "enabled": true,
          "posted": false,
          "post_url": null
        },
        "github_outreach": {
          "enabled": true,
          "awesome_list_prs": [],
          "discussions_posted": []
        }
      }
    },
    
    "metrics": {
      "github_stars": 0,
      "github_forks": 0,
      "github_clones_today": 0,
      "npm_downloads_weekly": 0,
      "landing_visitors_today": 0,
      "total_campaign_engagement": 0,
      "last_measured": null
    },
    
    "pending_approvals": [],
    "history": [
      {
        "timestamp": new Date().toISOString(),
        "action": "orchestrator_v2_initialized",
        "details": "OpenMemory Full Autonomous System started"
      }
    ],
    "daily_actions_taken": 0,
    "last_run": null
  };
}

function getDefaultConfig() {
  return {
    "launch_sequence": [
      {
        "day": 1,
        "channels": ["hackernews", "reddit_programming", "twitter"],
        "description": "Launch day - HN + Reddit r/programming + Twitter thread"
      }
    ],
    "telegram": {
      "bot_token": "8525076414:AAEE79bB8qtNFl2DFnFNrP-x5RXVURF6cu4",
      "chat_id": "7629582214"
    }
  };
}

// Utility functions for API calls
function makeHttpsRequest(options, data = null) {
  return new Promise((resolve, reject) => {
    const https = require('https');
    
    const req = https.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => body += chunk);
      res.on('end', () => {
        try {
          if (res.statusCode >= 400) {
            reject(new Error(`HTTP ${res.statusCode}: ${body}`));
            return;
          }
          
          const contentType = res.headers['content-type'] || '';
          if (contentType.includes('application/json')) {
            const parsed = JSON.parse(body);
            resolve(parsed);
          } else {
            resolve(body);
          }
        } catch (error) {
          reject(new Error(`Failed to parse response: ${error.message}`));
        }
      });
    });

    req.on('error', reject);
    req.setTimeout(15000, () => {
      req.destroy();
      reject(new Error('Request timeout'));
    });
    
    if (data) {
      req.write(typeof data === 'string' ? data : JSON.stringify(data));
    }
    
    req.end();
  });
}

function sendTelegramMessage(message, config) {
  const { bot_token, chat_id } = config.telegram;
  
  const options = {
    hostname: 'api.telegram.org',
    port: 443,
    path: `/bot${bot_token}/sendMessage`,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    }
  };
  
  const data = {
    chat_id: chat_id,
    text: message,
    parse_mode: 'Markdown',
    disable_web_page_preview: true
  };
  
  return makeHttpsRequest(options, data);
}

function makeGithubRequest(path, options = {}) {
  const requestOptions = {
    hostname: 'api.github.com',
    port: 443,
    path: path,
    method: options.method || 'GET',
    headers: {
      'User-Agent': 'OpenMemory-Orchestrator/2.0',
      ...options.headers
    }
  };
  
  return makeHttpsRequest(requestOptions, options.data);
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function formatDuration(ms) {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  
  if (days > 0) return `${days}d ${hours % 24}h`;
  if (hours > 0) return `${hours}h ${minutes % 60}m`;
  if (minutes > 0) return `${minutes}m ${seconds % 60}s`;
  return `${seconds}s`;
}

function truncateText(text, maxLength = 200) {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength - 3) + '...';
}

function slugify(text) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[\\s\\W-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function getCurrentDateISO() {
  return new Date().toISOString().split('T')[0];
}

module.exports = {
  loadState,
  loadConfig,
  saveState,
  logAction,
  addToHistory,
  makeHttpsRequest,
  sendTelegramMessage,
  makeGithubRequest,
  sleep,
  formatDuration,
  truncateText,
  slugify,
  getCurrentDateISO
};