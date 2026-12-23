import { AppError } from '../utils/AppError.js';

export function methodNotAllowed(allowed) {
  return (req, res, next) => {
    res.set('Allow', allowed.join(', '));
    next(
      new AppError(
        405,
        'Method Not Allowed',
        `Method ${req.method} is not allowed on ${req.originalUrl.split('?')[0]}. Allowed: ${allowed.join(', ')}`
      )
    );
  };
}
