# Study Planner

Study planner built with Node.js and Express. Tasks are stored in `data/tasks.json`.

## Run

```
npm install express
npm start
```

Open http://localhost:3000 (set `PORT` to use another port).

## Structure

```
server.js            starts the server
app.js               Express app and middleware order
routes/              URL to controller mapping
controllers/         HTTP layer (req and res)
services/            business logic and rules
repositories/        async JSON file storage
middleware/          logger, validateTask, validateQuery, methodNotAllowed, notFound, errorHandler
data/tasks.json      22 sample tasks
public/              dashboard (HTML, CSS, JS)
logs/requests.log    request log
```

## API

| Method | Path | Result |
| --- | --- | --- |
| GET | /api/tasks | list with filters, search, sort, pagination |
| GET | /api/tasks/stats | statistics |
| GET | /api/tasks/:id | 200 or 404 |
| POST | /api/tasks | 201 or 400, 409 |
| PUT | /api/tasks/:id | 200 or 400, 404, 409 |
| PATCH | /api/tasks/:id | 200 or 400, 404, 409 |
| DELETE | /api/tasks/:id | 204 or 404 |

Query parameters: `priority`, `done`, `subject`, `search`, `sort` (deadline, priority, title, subject, estimateHours), `order` (asc, desc), `page`, `limit`.

List response: `{ "data": [...], "pagination": { "page", "limit", "totalItems", "totalPages" } }`

Error response: `{ "error", "message", "details", "requestId" }` with status 400, 404, 405, 409, 413 or 500.
