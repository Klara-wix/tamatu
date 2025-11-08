// Configuration file for screenshot tool
// Copy this to screenshot.js CONFIG object or use it as reference

module.exports = {
  // CSV File Settings
  csvFile: 'websites.csv',
  csvUrlColumn: 'url',              // Column name if CSV has header
  csvHasHeader: true,               // Set to false if no header row

  // Output Settings
  outputDir: 'screenshots',
  screenshotType: 'png',            // 'png' or 'jpeg' (png is higher quality)
  fullPage: true,                   // true = full page, false = viewport only

  // Performance Settings
  concurrency: 3,                   // Number of parallel screenshots (3-5 recommended)
  timeout: 30000,                   // Page load timeout in milliseconds
  maxRetries: 2,                    // Number of retries for failed URLs

  // Screenshot Quality
  viewport: {
    width: 1920,                    // Viewport width
    height: 1080,                   // Viewport height
    deviceScaleFactor: 2            // 1 = normal, 2 = retina (higher quality)
  },

  // Logging
  logFile: 'screenshot-log.txt',
  progressFile: 'progress.json',

  // Quality Presets
  // Uncomment one to use:

  // MAXIMUM QUALITY (slowest, largest files)
  // screenshotType: 'png',
  // fullPage: true,
  // viewport: { width: 1920, height: 1080, deviceScaleFactor: 2 },
  // timeout: 60000,

  // BALANCED (recommended for 4000 URLs)
  // screenshotType: 'png',
  // fullPage: true,
  // viewport: { width: 1920, height: 1080, deviceScaleFactor: 1 },
  // timeout: 30000,
  // concurrency: 3,

  // FAST (smaller files, faster processing)
  // screenshotType: 'jpeg',
  // fullPage: false,
  // viewport: { width: 1366, height: 768, deviceScaleFactor: 1 },
  // timeout: 20000,
  // concurrency: 5,
};
