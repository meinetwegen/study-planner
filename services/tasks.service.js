import { randomUUID } from 'node:crypto';
import * as repository from '../repositories/tasks.repository.js';
import { AppError } from '../utils/AppError.js';

const PRIORITY_RANK = { low: 1, medium: 2, high: 3 };

function notFound(id) {
  return new AppError(404, 'Not Found', `Task with ID ${id} does not exist`);
}

function isSameTask(a, b) {
  return (
    a.title.toLowerCase() === b.title.toLowerCase() &&
    a.subject.toLowerCase() === b.subject.toLowerCase()
  );
}

function assertNoDuplicate(tasks, candidate, ignoreId) {
  const duplicate = tasks.find((task) => task.id !== ignoreId && isSameTask(task, candidate));
  if (duplicate) {
    throw new AppError(
      409,
      'Conflict',
      `Task "${candidate.title}" already exists in subject "${candidate.subject}"`
    );
  }
}

function today() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function compareBy(field, order) {
  const direction = order === 'desc' ? -1 : 1;
  return (a, b) => {
    let left = a[field];
    let right = b[field];

    if (field === 'priority') {
      left = PRIORITY_RANK[left];
      right = PRIORITY_RANK[right];
    }
    if (left == null && right == null) return 0;
    if (left == null) return 1;
    if (right == null) return -1;

    if (typeof left === 'string') return left.localeCompare(right) * direction;
    return (left - right) * direction;
  };
}

export async function list(query) {
  let tasks = await repository.findAll();

  if (query.priority) {
    tasks = tasks.filter((task) => task.priority === query.priority);
  }
  if (query.done !== undefined) {
    tasks = tasks.filter((task) => task.done === query.done);
  }
  if (query.subject) {
    const subject = query.subject.toLowerCase();
    tasks = tasks.filter((task) => task.subject.toLowerCase() === subject);
  }
  if (query.search) {
    const term = query.search.toLowerCase();
    tasks = tasks.filter((task) =>
      [task.title, task.subject, ...(task.tags || [])].some((text) => text.toLowerCase().includes(term))
    );
  }
  if (query.sort) {
    tasks = [...tasks].sort(compareBy(query.sort, query.order));
  }

  const totalItems = tasks.length;
  const totalPages = Math.ceil(totalItems / query.limit);
  const start = (query.page - 1) * query.limit;

  return {
    data: tasks.slice(start, start + query.limit),
    pagination: { page: query.page, limit: query.limit, totalItems, totalPages },
  };
}

export async function getById(id) {
  const tasks = await repository.findAll();
  const task = tasks.find((item) => item.id === id);
  if (!task) throw notFound(id);
  return task;
}

export function create(data) {
  return repository.exclusive(async () => {
    const tasks = await repository.findAll();
    assertNoDuplicate(tasks, data);
    const task = { id: randomUUID(), ...data };
    tasks.push(task);
    await repository.saveAll(tasks);
    return task;
  });
}

export function replace(id, data) {
  return repository.exclusive(async () => {
    const tasks = await repository.findAll();
    const index = tasks.findIndex((item) => item.id === id);
    if (index === -1) throw notFound(id);
    assertNoDuplicate(tasks, data, id);
    tasks[index] = { id, ...data };
    await repository.saveAll(tasks);
    return tasks[index];
  });
}

export function patch(id, changes) {
  return repository.exclusive(async () => {
    const tasks = await repository.findAll();
    const index = tasks.findIndex((item) => item.id === id);
    if (index === -1) throw notFound(id);
    const updated = { ...tasks[index], ...changes, id };
    assertNoDuplicate(tasks, updated, id);
    tasks[index] = updated;
    await repository.saveAll(tasks);
    return updated;
  });
}

export function remove(id) {
  return repository.exclusive(async () => {
    const tasks = await repository.findAll();
    const index = tasks.findIndex((item) => item.id === id);
    if (index === -1) throw notFound(id);
    tasks.splice(index, 1);
    await repository.saveAll(tasks);
  });
}

export async function getStats() {
  const tasks = await repository.findAll();
  const now = today();
  const done = tasks.filter((task) => task.done).length;
  const overdue = tasks.filter((task) => !task.done && task.deadline < now).length;

  const byPriority = { low: 0, medium: 0, high: 0 };
  const bySubject = {};
  for (const task of tasks) {
    byPriority[task.priority] += 1;
    bySubject[task.subject] = (bySubject[task.subject] || 0) + 1;
  }

  return {
    total: tasks.length,
    done,
    todo: tasks.length - done,
    overdue,
    completionRate: tasks.length ? Math.round((done / tasks.length) * 100) : 0,
    byPriority,
    bySubject,
  };
}
