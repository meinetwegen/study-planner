import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import tasksRouter from './routes/tasks.routes.js';
import { requestLogger } from './middleware/logger.js';
import { notFound } from './middleware/notFound.js';
import { errorHandler } from './middleware/errorHandler.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();

app.use(requestLogger);
app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));

app.use('/api/tasks', tasksRouter);

app.use(notFound);
app.use(errorHandler);

export default app;
