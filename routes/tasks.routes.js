import { Router } from 'express';
import * as controller from '../controllers/tasks.controller.js';
import { validateTask } from '../middleware/validateTask.js';
import { validateQuery } from '../middleware/validateQuery.js';
import { methodNotAllowed } from '../middleware/methodNotAllowed.js';

const router = Router();

router
  .route('/')
  .get(validateQuery, controller.list)
  .post(validateTask('create'), controller.create)
  .all(methodNotAllowed(['GET', 'POST']));

router
  .route('/stats')
  .get(controller.stats)
  .all(methodNotAllowed(['GET']));

router
  .route('/:id')
  .get(controller.getOne)
  .put(validateTask('replace'), controller.replace)
  .patch(validateTask('patch'), controller.patch)
  .delete(controller.remove)
  .all(methodNotAllowed(['GET', 'PUT', 'PATCH', 'DELETE']));

export default router;
