import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AppError } from '../utils/AppError.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const NOT_FOUND_PAGE = path.join(__dirname, '..', 'public', '404.html');

export function notFound(req, res, next) {
  if (req.path === '/api' || req.path.startsWith('/api/')) {
    return next(new AppError(404, 'Not Found', `Route ${req.method} ${req.path} does not exist`));
  }
  res.status(404).sendFile(NOT_FOUND_PAGE);
}
