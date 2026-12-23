import { AppError } from '../utils/AppError.js';

export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  let status = 500;
  let error = 'Internal Server Error';
  let message = 'Something went wrong on the server';
  let details;

  if (err instanceof AppError) {
    status = err.status;
    error = err.error;
    message = err.message;
    details = err.details;
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    error = 'Bad Request';
    message = 'Request body is not valid JSON';
  } else if (err.type === 'entity.too.large') {
    status = 413;
    error = 'Payload Too Large';
    message = 'Request body is too large';
  } else {
    console.error(`Unexpected error [${req.id}]:`, err);
  }

  res.status(status).json({
    error,
    message,
    ...(details && { details }),
    requestId: req.id,
  });
}
