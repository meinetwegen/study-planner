import { AppError } from '../utils/AppError.js';

export const PRIORITIES = ['low', 'medium', 'high'];
export const SORT_FIELDS = ['deadline', 'priority', 'title', 'subject', 'estimateHours'];
const MAX_LIMIT = 100;

function toPositiveInteger(value) {
  return /^\d+$/.test(value) && Number(value) >= 1 ? Number(value) : null;
}

export function validateQuery(req, res, next) {
  const { priority, done, subject, search, sort, order, page, limit } = req.query;
  const details = [];
  const query = {};

  if (priority !== undefined) {
    if (!PRIORITIES.includes(priority)) {
      details.push({ field: 'priority', message: `Priority must be one of: ${PRIORITIES.join(', ')}` });
    } else {
      query.priority = priority;
    }
  }

  if (done !== undefined) {
    if (done !== 'true' && done !== 'false') {
      details.push({ field: 'done', message: 'Done must be true or false' });
    } else {
      query.done = done === 'true';
    }
  }

  if (subject !== undefined) {
    if (typeof subject !== 'string' || subject.trim() === '') {
      details.push({ field: 'subject', message: 'Subject must be a non-empty string' });
    } else {
      query.subject = subject.trim();
    }
  }

  if (search !== undefined) {
    if (typeof search !== 'string' || search.length > 100) {
      details.push({ field: 'search', message: 'Search must be a text of at most 100 characters' });
    } else if (search.trim() !== '') {
      query.search = search.trim();
    }
  }

  if (sort !== undefined) {
    if (!SORT_FIELDS.includes(sort)) {
      details.push({ field: 'sort', message: `Sort must be one of: ${SORT_FIELDS.join(', ')}` });
    } else {
      query.sort = sort;
    }
  }

  if (order !== undefined) {
    if (order !== 'asc' && order !== 'desc') {
      details.push({ field: 'order', message: 'Order must be asc or desc' });
    } else {
      query.order = order;
    }
  }
  query.order ??= 'asc';

  query.page = 1;
  if (page !== undefined) {
    const value = toPositiveInteger(page);
    if (value === null) details.push({ field: 'page', message: 'Page must be a positive integer' });
    else query.page = value;
  }

  query.limit = 10;
  if (limit !== undefined) {
    const value = toPositiveInteger(limit);
    if (value === null || value > MAX_LIMIT) {
      details.push({ field: 'limit', message: `Limit must be an integer from 1 to ${MAX_LIMIT}` });
    } else {
      query.limit = value;
    }
  }

  if (details.length > 0) {
    return next(new AppError(400, 'Validation failed', 'One or more query parameters are invalid', details));
  }

  res.locals.query = query;
  next();
}
