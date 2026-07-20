const fs = require('fs');
const path = require('path');
const config = require('../config/env.config');

class Logger {
  constructor() {
    this.logDir = path.resolve(process.cwd(), 'logs');
    if (config.logging.toFile && !fs.existsSync(this.logDir)) {
      fs.mkdirSync(this.logDir, { recursive: true });
    }
    this.logFile = path.join(this.logDir, `run-${new Date().toISOString().replace(/:/g, '-')}.log`);
  }

  _write(level, message, meta = {}) {
    const timestamp = new Date().toISOString();
    const formattedMeta = Object.keys(meta).length ? JSON.stringify(meta) : '';
    const logLine = `[${timestamp}] [${level.toUpperCase()}] ${message} ${formattedMeta}\n`;

    if (config.logging.toFile) {
      try {
        fs.appendFileSync(this.logFile, logLine);
      } catch (e) {
        // Don't let a disk/permission problem crash the test run over a log line.
        console.error(`[LOGGER] Failed to write to ${this.logFile}: ${e.message}`);
      }
    }
    
    // Console output based on level (basic implementation)
    if (config.logging.level !== 'error' || level === 'error') {
      console[level === 'error' ? 'error' : level === 'warn' ? 'warn' : 'log'](
        `[${level.toUpperCase()}] ${message}`,
        Object.keys(meta).length ? meta : ''
      );
    }
  }

  info(message, meta) {
    this._write('info', message, meta);
  }

  warn(message, meta) {
    this._write('warn', message, meta);
  }

  error(message, meta) {
    this._write('error', message, meta);
  }

  verificationResult(success, details) {
    if (success) {
      this.info('VERIFICATION SUCCESS', details);
    } else {
      this.error('VERIFICATION FAILED', details);
    }
  }
}

module.exports = new Logger();
