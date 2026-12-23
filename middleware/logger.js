import { appendFile, mkdir } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LOG_DIR = path.join(__dirname, '..', 'logs');
const LOG_FILE = path.join(LOG_DIR, 'requests.log');

export function requestLogger(req, res, next) {
  const start = Date.now();
  req.id = randomBytes(4).toString('hex');
  res.setHeader('X-Request-Id', req.id);

  res.on('finish', async () => {
    const line = `[${new Date(start).toISOString()}] ${req.method} ${req.originalUrl} ${res.statusCode} ${Date.now() - start}ms`;
    console.log(line);
    try {
      await mkdir(LOG_DIR, { recursive: true });
      await appendFile(LOG_FILE, `${line}\n`, 'utf-8');
    } catch (error) {
      console.error('Could not write to the log file:', error.message);
    }
  });

  next();
}
