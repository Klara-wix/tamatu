const puppeteer = require('puppeteer');
const fs = require('fs');
const { parse } = require('csv-parse/sync');
const path = require('path');

// Configuration
const CONFIG = {
  csvFile: 'websites.csv',           // CSV file with URLs
  outputDir: 'screenshots',          // Directory to save screenshots
  csvUrlColumn: 'url',               // Column name containing URLs (or index if no header)
  csvHasHeader: true,                // Does CSV have a header row?
  concurrency: 3,                    // Number of parallel screenshots
  timeout: 30000,                    // Timeout per page (30 seconds)
  maxRetries: 2,                     // Number of retries per URL
  viewport: {
    width: 1920,
    height: 1080,
    deviceScaleFactor: 2             // Higher DPI for better quality
  },
  screenshotType: 'png',             // 'png' or 'jpeg'
  fullPage: true,                    // Capture full page or just viewport
  logFile: 'screenshot-log.txt',
  progressFile: 'progress.json'      // Track completed URLs
};

class ScreenshotTool {
  constructor(config) {
    this.config = config;
    this.browser = null;
    this.completed = new Set();
    this.failed = [];
    this.stats = {
      total: 0,
      success: 0,
      failed: 0,
      skipped: 0
    };
  }

  log(message, level = 'INFO') {
    const timestamp = new Date().toISOString();
    const logMessage = `[${timestamp}] [${level}] ${message}\n`;
    console.log(logMessage.trim());
    fs.appendFileSync(this.config.logFile, logMessage);
  }

  loadProgress() {
    if (fs.existsSync(this.config.progressFile)) {
      try {
        const progress = JSON.parse(fs.readFileSync(this.config.progressFile, 'utf8'));
        this.completed = new Set(progress.completed || []);
        this.failed = progress.failed || [];
        this.log(`Loaded progress: ${this.completed.size} completed, ${this.failed.length} failed`);
      } catch (error) {
        this.log(`Failed to load progress file: ${error.message}`, 'WARN');
      }
    }
  }

  saveProgress() {
    const progress = {
      completed: Array.from(this.completed),
      failed: this.failed,
      lastUpdated: new Date().toISOString()
    };
    fs.writeFileSync(this.config.progressFile, JSON.stringify(progress, null, 2));
  }

  sanitizeFilename(url) {
    // Create a safe filename from URL
    let filename = url
      .replace(/^https?:\/\//, '')
      .replace(/[^a-z0-9]/gi, '_')
      .substring(0, 200); // Limit length

    // Add timestamp to ensure uniqueness
    const timestamp = Date.now();
    return `${filename}_${timestamp}`;
  }

  normalizeUrl(url) {
    // Ensure URL has protocol
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      return `https://${url}`;
    }
    return url;
  }

  async readUrls() {
    if (!fs.existsSync(this.config.csvFile)) {
      throw new Error(`CSV file not found: ${this.config.csvFile}`);
    }

    const csvContent = fs.readFileSync(this.config.csvFile, 'utf8');
    const records = parse(csvContent, {
      columns: this.config.csvHasHeader,
      skip_empty_lines: true,
      trim: true
    });

    let urls = [];

    if (this.config.csvHasHeader) {
      // Extract URLs from specified column
      urls = records.map(record => record[this.config.csvUrlColumn]).filter(Boolean);
    } else {
      // Assume first column contains URLs
      urls = records.map(record => record[0]).filter(Boolean);
    }

    // Filter out already completed URLs
    urls = urls.filter(url => !this.completed.has(url));

    this.log(`Loaded ${urls.length} URLs to process (${this.completed.size} already completed)`);
    return urls;
  }

  async takeScreenshot(page, url, retries = 0) {
    const normalizedUrl = this.normalizeUrl(url);

    try {
      this.log(`Taking screenshot: ${normalizedUrl}`);

      // Navigate to page with timeout
      await page.goto(normalizedUrl, {
        waitUntil: 'networkidle2',
        timeout: this.config.timeout
      });

      // Wait a bit for any animations to complete
      await page.waitForTimeout(1000);

      // Generate filename
      const filename = this.sanitizeFilename(url);
      const filepath = path.join(this.config.outputDir, `${filename}.${this.config.screenshotType}`);

      // Take screenshot
      await page.screenshot({
        path: filepath,
        type: this.config.screenshotType,
        fullPage: this.config.fullPage
      });

      this.completed.add(url);
      this.stats.success++;
      this.log(`✓ Success: ${normalizedUrl} -> ${filename}.${this.config.screenshotType}`, 'SUCCESS');

      return { success: true, url, filepath };

    } catch (error) {
      if (retries < this.config.maxRetries) {
        this.log(`Retry ${retries + 1}/${this.config.maxRetries} for ${normalizedUrl}: ${error.message}`, 'WARN');
        await page.waitForTimeout(2000); // Wait before retry
        return this.takeScreenshot(page, url, retries + 1);
      } else {
        this.stats.failed++;
        this.failed.push({ url, error: error.message });
        this.log(`✗ Failed: ${normalizedUrl} - ${error.message}`, 'ERROR');
        return { success: false, url, error: error.message };
      }
    }
  }

  async processBatch(urls) {
    const pages = [];

    try {
      // Create multiple pages for concurrency
      for (let i = 0; i < this.config.concurrency; i++) {
        const page = await this.browser.newPage();
        await page.setViewport(this.config.viewport);

        // Set a realistic user agent
        await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');

        pages.push(page);
      }

      // Process URLs in parallel batches
      for (let i = 0; i < urls.length; i += this.config.concurrency) {
        const batch = urls.slice(i, i + this.config.concurrency);
        const promises = batch.map((url, index) => {
          const page = pages[index];
          return this.takeScreenshot(page, url);
        });

        await Promise.all(promises);

        // Save progress after each batch
        this.saveProgress();

        // Log progress
        const progress = ((i + batch.length) / urls.length * 100).toFixed(2);
        this.log(`Progress: ${i + batch.length}/${urls.length} (${progress}%)`);
      }

    } finally {
      // Close all pages
      for (const page of pages) {
        await page.close();
      }
    }
  }

  async run() {
    try {
      this.log('=== Website Screenshot Tool Started ===');

      // Create output directory
      if (!fs.existsSync(this.config.outputDir)) {
        fs.mkdirSync(this.config.outputDir, { recursive: true });
        this.log(`Created output directory: ${this.config.outputDir}`);
      }

      // Load previous progress
      this.loadProgress();

      // Read URLs from CSV
      const urls = await this.readUrls();

      if (urls.length === 0) {
        this.log('No URLs to process. All done!');
        return;
      }

      this.stats.total = urls.length;

      // Launch browser
      this.log('Launching browser...');
      this.browser = await puppeteer.launch({
        headless: 'new',
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-web-security'
        ]
      });

      // Process all URLs
      await this.processBatch(urls);

      // Close browser
      await this.browser.close();

      // Final report
      this.log('=== Screenshot Process Completed ===');
      this.log(`Total: ${this.stats.total}`);
      this.log(`Success: ${this.stats.success}`);
      this.log(`Failed: ${this.stats.failed}`);

      if (this.failed.length > 0) {
        this.log('\nFailed URLs:');
        this.failed.forEach(({ url, error }) => {
          this.log(`  - ${url}: ${error}`);
        });

        // Save failed URLs to a separate file
        const failedCsv = this.failed.map(f => f.url).join('\n');
        fs.writeFileSync('failed-urls.csv', failedCsv);
        this.log('Failed URLs saved to: failed-urls.csv');
      }

    } catch (error) {
      this.log(`Fatal error: ${error.message}`, 'ERROR');
      console.error(error);
      process.exit(1);
    }
  }
}

// Run the tool
if (require.main === module) {
  const tool = new ScreenshotTool(CONFIG);
  tool.run().catch(error => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
}

module.exports = ScreenshotTool;
