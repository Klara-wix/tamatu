# Website Screenshot Tool

High-quality, production-ready screenshot tool for bulk website URL processing. Built with Puppeteer for perfect screenshots.

## Features

- **High-Quality Screenshots**: 1920x1080 viewport with 2x device scale factor (retina quality)
- **Full Page Capture**: Captures entire page, not just viewport
- **Bulk Processing**: Handle thousands of URLs efficiently
- **Parallel Processing**: Concurrent screenshot taking (configurable)
- **Error Handling**: Automatic retries with exponential backoff
- **Progress Tracking**: Resume capability if process is interrupted
- **Detailed Logging**: Complete log file with timestamps
- **Failed URL Tracking**: Separate CSV file for failed URLs

## Installation

```bash
npm install
```

## Setup

1. **Prepare your CSV file**: Create a file named `websites.csv` with your URLs

   Example format (with header):
   ```csv
   url
   https://example.com
   https://google.com
   https://github.com
   ```

   Or without header (just URLs):
   ```csv
   https://example.com
   https://google.com
   https://github.com
   ```

2. **Configure settings** (optional): Edit the `CONFIG` object in `screenshot.js`:

   ```javascript
   const CONFIG = {
     csvFile: 'websites.csv',        // Your CSV filename
     outputDir: 'screenshots',       // Where to save screenshots
     csvUrlColumn: 'url',            // Column name (if header exists)
     csvHasHeader: true,             // Does CSV have header?
     concurrency: 3,                 // Parallel screenshots (adjust based on your system)
     timeout: 30000,                 // Page load timeout (ms)
     maxRetries: 2,                  // Retries per failed URL
     viewport: {
       width: 1920,
       height: 1080,
       deviceScaleFactor: 2          // 2x for retina quality
     },
     screenshotType: 'png',          // 'png' or 'jpeg'
     fullPage: true                  // Full page or viewport only
   };
   ```

## Usage

### Basic Usage

```bash
npm start
```

### What Happens

1. The tool reads all URLs from your CSV file
2. Creates a `screenshots/` directory
3. Processes URLs in parallel (3 at a time by default)
4. Saves screenshots with sanitized filenames
5. Creates progress tracking files
6. Generates a detailed log file

### Files Generated

- `screenshots/` - Directory with all screenshots
- `screenshot-log.txt` - Detailed log with timestamps
- `progress.json` - Progress tracking (for resume capability)
- `failed-urls.csv` - URLs that failed (if any)

### Resume Capability

If the process is interrupted, simply run it again:

```bash
npm start
```

The tool will skip already completed URLs and continue from where it left off.

## Performance Tuning

### For 4000 URLs

- **Concurrency**: Set to 3-5 for stability (higher = faster but more resource intensive)
- **Estimated Time**: ~3-5 hours for 4000 URLs (depends on page load times)
- **Disk Space**: ~50-200 MB per 1000 screenshots (PNG format)

### Optimizations

1. **Reduce quality for faster processing**:
   ```javascript
   screenshotType: 'jpeg',
   viewport: { width: 1920, height: 1080, deviceScaleFactor: 1 }
   ```

2. **Increase concurrency** (if you have good hardware):
   ```javascript
   concurrency: 5,  // or higher
   ```

3. **Viewport only** (faster than full page):
   ```javascript
   fullPage: false,
   ```

## Troubleshooting

### Out of Memory

Reduce concurrency:
```javascript
concurrency: 2,
```

### Slow Performance

Increase concurrency (carefully):
```javascript
concurrency: 5,
```

### Screenshots Not Perfect

Increase quality settings:
```javascript
viewport: { width: 1920, height: 1080, deviceScaleFactor: 2 },
screenshotType: 'png',
fullPage: true
```

### Many Failures

Increase timeout and retries:
```javascript
timeout: 60000,  // 60 seconds
maxRetries: 3,
```

## CSV Format Examples

### With Header (Recommended)

```csv
url,name,category
https://example.com,Example Site,Tech
https://google.com,Google,Search
```

Set in config:
```javascript
csvHasHeader: true,
csvUrlColumn: 'url',
```

### Without Header

```csv
https://example.com
https://google.com
```

Set in config:
```javascript
csvHasHeader: false,
```

## System Requirements

- Node.js 14+
- 4GB+ RAM (for concurrent processing)
- Sufficient disk space for screenshots

## License

MIT
