import * as service from '../services/tasks.service.js';

export async function list(req, res) {
  res.json(await service.list(res.locals.query));
}

export async function stats(req, res) {
  res.json(await service.getStats());
}

export async function getOne(req, res) {
  res.json(await service.getById(req.params.id));
}

export async function create(req, res) {
  const task = await service.create(req.body);
  res.status(201).location(`/api/tasks/${task.id}`).json(task);
}

export async function replace(req, res) {
  res.json(await service.replace(req.params.id, req.body));
}

export async function patch(req, res) {
  res.json(await service.patch(req.params.id, req.body));
}

export async function remove(req, res) {
  await service.remove(req.params.id);
  res.status(204).end();
}
