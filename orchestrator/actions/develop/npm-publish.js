const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { logAction } = require('../../utils');

/**
 * NPM Publish Action
 * Publishes the GitMemory package to NPM registry
 */

async function execute(state, config) {
  try {
    const gitmemoryDir = path.join(__dirname, '..', '..', '..', '..');
    
    // Check if package.json exists
    const packagePath = path.join(gitmemoryDir, 'package.json');
    if (!fs.existsSync(packagePath)) {
      return {
        success: false,
        error: 'package.json not found in GitMemory directory',
        details: { path: packagePath }
      };
    }
    
    // Read package.json to check name and version
    const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
    
    // Check if already published by trying npm info
    try {
      const npmInfo = execSync(`npm info ${packageJson.name} version`, { 
        encoding: 'utf8', 
        stdio: 'pipe',
        cwd: gitmemoryDir
      }).trim();
      
      if (npmInfo && npmInfo === packageJson.version) {
        return {
          success: true,
          already_published: true,
          message: `Package ${packageJson.name}@${packageJson.version} already published`,
          data: { 
            name: packageJson.name, 
            version: packageJson.version,
            npm_url: `https://www.npmjs.com/package/${packageJson.name}`
          }
        };
      }
    } catch (npmInfoError) {
      // Package doesn't exist yet, continue with publish
      logAction('INFO', `Package ${packageJson.name} not found on NPM, proceeding with publish`);
    }
    
    // Pre-publish checks
    const prePublishResult = runPrePublishChecks(gitmemoryDir);
    if (!prePublishResult.success) {
      return prePublishResult;
    }
    
    // Check if we can actually publish (dry run)
    try {
      const dryRunOutput = execSync('npm publish --dry-run', { 
        cwd: gitmemoryDir, 
        encoding: 'utf8',
        stdio: 'pipe'
      });
      
      logAction('INFO', 'NPM dry-run successful, package ready for publishing');
      
      // For now, we'll do a dry run only since we likely don't have npm credentials
      // In production, remove --dry-run flag
      return {
        success: true,
        dry_run: true,
        message: 'NPM publish ready - dry-run successful',
        data: { 
          name: packageJson.name, 
          version: packageJson.version,
          size: calculatePackageSize(gitmemoryDir),
          files_included: getPublishedFiles(dryRunOutput),
          npm_url: `https://www.npmjs.com/package/${packageJson.name}`,
          install_command: `npm install -g ${packageJson.name}`,
          usage_command: 'gitmemory init'
        }
      };
      
    } catch (publishError) {
      // Analyze the error
      const errorMessage = publishError.message || publishError.toString();
      
      if (errorMessage.includes('forbidden') || errorMessage.includes('already exists')) {
        return {
          success: false,
          error: 'NPM package name conflict or permission denied',
          details: { 
            name: packageJson.name,
            error: errorMessage,
            suggestion: 'Package name may be taken. Try: npm whoami to check login, or choose different name'
          }
        };
      }
      
      if (errorMessage.includes('not logged in') || errorMessage.includes('authentication')) {
        return {
          success: false,
          error: 'Not authenticated with NPM',
          details: { 
            error: errorMessage,
            suggestion: 'Run "npm login" or set NPM_TOKEN environment variable'
          }
        };
      }
      
      if (errorMessage.includes('E402') || errorMessage.includes('payment required')) {
        return {
          success: false,
          error: 'NPM requires payment for scoped packages',
          details: { 
            error: errorMessage,
            suggestion: 'Use unscoped package name or upgrade NPM account'
          }
        };
      }
      
      return {
        success: false,
        error: 'NPM publish failed',
        details: { error: errorMessage }
      };
    }
    
  } catch (error) {
    return {
      success: false,
      error: 'Unexpected error during NPM publish',
      details: { error: error.message }
    };
  }
}

function runPrePublishChecks(gitmemoryDir) {
  try {
    // Check if tests pass
    logAction('INFO', 'Running pre-publish tests...');
    execSync('npm test', { cwd: gitmemoryDir, stdio: 'pipe' });
    
    // Check if there are any uncommitted changes
    try {
      const gitStatus = execSync('git status --porcelain', { 
        cwd: gitmemoryDir, 
        encoding: 'utf8' 
      }).trim();
      
      if (gitStatus) {
        logAction('WARN', 'Uncommitted changes found, but proceeding with publish');
      }
    } catch (gitError) {
      // Git not available or not in git repo, that's ok
    }
    
    // Validate package.json fields
    const packagePath = path.join(gitmemoryDir, 'package.json');
    const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
    
    const requiredFields = ['name', 'version', 'description', 'license', 'main', 'bin'];
    const missingFields = requiredFields.filter(field => !packageJson[field]);
    
    if (missingFields.length > 0) {
      return {
        success: false,
        error: 'Package.json missing required fields',
        details: { missing_fields: missingFields }
      };
    }
    
    // Check if binary file exists
    if (packageJson.bin) {
      const binPath = path.join(gitmemoryDir, packageJson.bin.gitmemory || packageJson.bin);
      if (!fs.existsSync(binPath)) {
        return {
          success: false,
          error: 'Binary file specified in package.json does not exist',
          details: { bin_path: binPath }
        };
      }
    }
    
    return { success: true };
    
  } catch (testError) {
    return {
      success: false,
      error: 'Pre-publish tests failed',
      details: { error: testError.message }
    };
  }
}

function calculatePackageSize(gitmemoryDir) {
  try {
    const output = execSync('npm pack --dry-run', { 
      cwd: gitmemoryDir, 
      encoding: 'utf8',
      stdio: 'pipe'
    });
    
    // Extract size from npm pack output
    const sizeMatch = output.match(/package size:\\s*(\\d+(?:\\.\\d+)?\\s*\\w+)/i);
    return sizeMatch ? sizeMatch[1] : 'unknown';
  } catch (error) {
    return 'unknown';
  }
}

function getPublishedFiles(dryRunOutput) {
  try {
    // Parse the file list from npm publish dry-run output
    const lines = dryRunOutput.split('\\n');
    const filesStart = lines.findIndex(line => line.includes('Files in package:'));
    
    if (filesStart === -1) return [];
    
    const files = [];
    for (let i = filesStart + 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line || line.startsWith('=')) break;
      
      // Extract filename (remove size and other info)
      const fileMatch = line.match(/^\\d+\\s+(.+)$/);
      if (fileMatch) {
        files.push(fileMatch[1]);
      }
    }
    
    return files;
  } catch (error) {
    return [];
  }
}

module.exports = { execute };