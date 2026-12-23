const PAGE_SIZE = 5;
const PRIORITY_ICONS = { high: '▲', medium: '◆', low: '▼' };

const boardEl = document.getElementById('board');
const listError = document.getElementById('list-error');
const statsEl = document.getElementById('stats');
const countEl = document.getElementById('count');
const searchInput = document.getElementById('search');
const filterPriority = document.getElementById('filter-priority');
const sortSelect = document.getElementById('sort');
const orderSelect = document.getElementById('order');
const toolbar = document.getElementById('toolbar');

const formDialog = document.getElementById('form-dialog');
const form = document.getElementById('task-form');
const formTitle = document.getElementById('form-title');
const formSubmit = document.getElementById('form-submit');
const formError = document.getElementById('form-error');
const detailsDialog = document.getElementById('details-dialog');
const detailsBody = document.getElementById('details-body');
const confirmDialog = document.getElementById('confirm-dialog');
const confirmText = document.getElementById('confirm-text');
const confirmError = document.getElementById('confirm-error');
const confirmDelete = document.getElementById('confirm-delete');
const toast = document.getElementById('toast');

let editingId = null;
let deletingTask = null;
let toastTimer;
let searchTimer;

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function show(node, text) {
  node.textContent = text;
  node.hidden = false;
}

function hide(node) {
  node.hidden = true;
  node.textContent = '';
}

function showToast(text) {
  toast.textContent = text;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.hidden = true;
  }, 3000);
}

function todayString() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function formatDate(day) {
  return new Date(`${day}T00:00:00`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function errorText(body) {
  if (body && Array.isArray(body.details) && body.details.length > 0) {
    return body.details.map((item) => `${item.field}: ${item.message}`).join('. ');
  }
  return (body && (body.message || body.error)) || 'Something went wrong';
}

async function request(url, options) {
  const response = await fetch(url, options);
  const body = response.status === 204 ? null : await response.json();
  if (!response.ok) {
    const error = new Error(errorText(body));
    error.status = response.status;
    throw error;
  }
  return body;
}

function jsonOptions(method, payload) {
  return {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  };
}

function renderStats(stats) {
  const items = [
    ['Total', stats.total, ''],
    ['To do', stats.todo, ''],
    ['Done', stats.done, ''],
    ['Overdue', stats.overdue, ' stat-overdue'],
    ['Completed', `${stats.completionRate}%`, ''],
  ];
  statsEl.replaceChildren(
    ...items.map(([label, value, extra]) => {
      const tile = el('div', `stat${extra}`);
      tile.append(el('span', 'stat-value', String(value)), el('span', 'stat-label', label));
      return tile;
    })
  );
}

async function loadStats() {
  try {
    renderStats(await request('/api/tasks/stats'));
  } catch {
    statsEl.replaceChildren();
  }
}

function renderCard(task) {
  const overdue = !task.done && task.deadline < todayString();
  const card = el('article', `card prio-${task.priority}${task.done ? ' is-done' : ''}`);

  const title = el('button', 'card-title-button', task.title);
  title.type = 'button';
  title.addEventListener('click', () => openDetails(task.id));
  card.append(title);

  const labels = el('div', 'labels');
  labels.append(el('span', 'lozenge lozenge-subject', task.subject));
  task.tags.forEach((tag) => labels.append(el('span', 'lozenge', tag)));
  card.append(labels);

  const foot = el('div', 'card-foot');
  const left = el('div', 'card-left');
  const icon = el('span', `prio-icon prio-icon-${task.priority}`, PRIORITY_ICONS[task.priority]);
  icon.title = `Priority: ${task.priority}`;
  left.append(icon, el('span', 'card-key', `SP-${task.id.slice(0, 4).toUpperCase()}`));
  const right = el('div', 'card-right');
  if (task.estimateHours != null) right.append(el('span', 'estimate', `${task.estimateHours}h`));
  right.append(el('span', `due${overdue ? ' due-overdue' : ''}`, formatDate(task.deadline)));
  foot.append(left, right);
  card.append(foot);

  const actions = el('div', 'card-actions');
  const toggle = el(
    'button',
    task.done ? 'card-action' : 'card-action card-action-done',
    task.done ? 'Return to work' : 'Mark as done'
  );
  toggle.type = 'button';
  toggle.addEventListener('click', () => toggleDone(task));
  const edit = el('button', 'card-action', 'Edit');
  edit.type = 'button';
  edit.addEventListener('click', () => openForm(task));
  const remove = el('button', 'card-action card-action-danger', 'Delete');
  remove.type = 'button';
  remove.addEventListener('click', () => openConfirm(task));
  actions.append(toggle, edit, remove);
  card.append(actions);

  return card;
}

const columns = [
  { key: 'todo', title: 'To do', done: 'false', page: 1 },
  { key: 'done', title: 'Done', done: 'true', page: 1 },
];

function buildQuery(column) {
  const params = new URLSearchParams();
  const search = searchInput.value.trim();
  if (search) params.set('search', search);
  if (filterPriority.value) params.set('priority', filterPriority.value);
  params.set('done', column.done);
  if (sortSelect.value) {
    params.set('sort', sortSelect.value);
    params.set('order', orderSelect.value);
  }
  params.set('page', String(column.page));
  params.set('limit', String(PAGE_SIZE));
  return params.toString();
}

function buildColumn(column) {
  const section = el('section', 'column');
  const head = el('div', 'column-head');
  column.countEl = el('span', 'column-count', '0');
  head.append(el('h2', 'column-title', column.title), column.countEl);
  column.stateEl = el('div', 'state', 'Loading tasks…');
  column.listEl = el('div', 'column-body');
  column.paginationEl = el('nav', 'pagination');
  column.paginationEl.hidden = true;
  column.prevButton = el('button', 'btn', 'Previous');
  column.prevButton.type = 'button';
  column.nextButton = el('button', 'btn', 'Next');
  column.nextButton.type = 'button';
  column.pageInfo = el('span');
  column.paginationEl.append(column.prevButton, column.pageInfo, column.nextButton);
  column.prevButton.addEventListener('click', () => {
    column.page -= 1;
    loadColumn(column);
  });
  column.nextButton.addEventListener('click', () => {
    column.page += 1;
    loadColumn(column);
  });
  section.append(head, column.stateEl, column.listEl, column.paginationEl);
  return section;
}

async function loadColumn(column) {
  column.stateEl.textContent = 'Loading tasks…';
  column.stateEl.hidden = false;

  try {
    const { data, pagination } = await request(`/api/tasks?${buildQuery(column)}`);

    if (data.length === 0 && pagination.totalItems > 0 && column.page > 1) {
      column.page = pagination.totalPages;
      return loadColumn(column);
    }

    column.listEl.replaceChildren(...data.map(renderCard));
    column.countEl.textContent = String(pagination.totalItems);

    if (data.length === 0) {
      column.stateEl.textContent = 'No tasks here. Change the search or filters, or create a new task.';
      column.stateEl.hidden = false;
    } else {
      column.stateEl.hidden = true;
    }

    column.paginationEl.hidden = pagination.totalPages <= 1;
    column.pageInfo.textContent = `Page ${pagination.page} of ${pagination.totalPages}`;
    column.prevButton.disabled = pagination.page <= 1;
    column.nextButton.disabled = pagination.page >= pagination.totalPages;
    return pagination.totalItems;
  } catch (error) {
    column.listEl.replaceChildren();
    column.stateEl.hidden = true;
    column.paginationEl.hidden = true;
    show(listError, error.status ? error.message : 'Could not reach the server. Is it running?');
    return 0;
  }
}

async function loadTasks() {
  hide(listError);
  const totals = await Promise.all(columns.map(loadColumn));
  const total = totals[0] + totals[1];
  countEl.textContent = `${total} ${total === 1 ? 'task' : 'tasks'} found`;
}

function refresh() {
  return Promise.all([loadTasks(), loadStats()]);
}

function resetPage() {
  columns.forEach((column) => {
    column.page = 1;
  });
  loadTasks();
}

toolbar.addEventListener('submit', (event) => event.preventDefault());
searchInput.addEventListener('input', () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(resetPage, 300);
});
[filterPriority, sortSelect, orderSelect].forEach((control) => {
  control.addEventListener('change', resetPage);
});

document.querySelectorAll('dialog [data-close]').forEach((button) => {
  button.addEventListener('click', () => button.closest('dialog').close());
});

function openForm(task) {
  editingId = task ? task.id : null;
  hide(formError);
  form.reset();
  formTitle.textContent = task ? 'Edit task' : 'Create task';
  formSubmit.textContent = task ? 'Save' : 'Create';

  if (task) {
    form.elements.title.value = task.title;
    form.elements.subject.value = task.subject;
    form.elements.deadline.value = task.deadline;
    form.elements.priority.value = task.priority;
    form.elements.estimateHours.value = task.estimateHours ?? '';
    form.elements.tags.value = task.tags.join(', ');
    form.elements.done.checked = task.done;
  }

  detailsDialog.close();
  formDialog.showModal();
  form.elements.title.focus();
}

document.getElementById('open-create').addEventListener('click', () => openForm(null));

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  hide(formError);

  const data = new FormData(form);
  const payload = {
    title: data.get('title'),
    subject: data.get('subject'),
    deadline: data.get('deadline'),
    priority: data.get('priority'),
    done: data.get('done') === 'on',
    tags: String(data.get('tags'))
      .split(',')
      .map((tag) => tag.trim())
      .filter(Boolean),
    estimateHours: data.get('estimateHours') === '' ? null : Number(data.get('estimateHours')),
  };

  formSubmit.disabled = true;
  try {
    const saved = editingId
      ? await request(`/api/tasks/${encodeURIComponent(editingId)}`, jsonOptions('PUT', payload))
      : await request('/api/tasks', jsonOptions('POST', payload));
    formDialog.close();
    showToast(editingId ? `Task "${saved.title}" was updated.` : `Task "${saved.title}" was created.`);
    await refresh();
  } catch (error) {
    show(formError, error.status ? error.message : 'Could not reach the server. Is it running?');
  } finally {
    formSubmit.disabled = false;
  }
});

async function toggleDone(task) {
  hide(listError);
  try {
    const updated = await request(
      `/api/tasks/${encodeURIComponent(task.id)}`,
      jsonOptions('PATCH', { done: !task.done })
    );
    showToast(updated.done ? `"${updated.title}" marked as done.` : `"${updated.title}" moved back to work.`);
    await refresh();
  } catch (error) {
    show(listError, error.status ? error.message : 'Could not reach the server. Is it running?');
  }
}

async function openDetails(id) {
  hide(listError);
  try {
    const task = await request(`/api/tasks/${encodeURIComponent(id)}`);
    const list = el('dl', 'details-grid');
    const rows = [
      ['Title', task.title],
      ['ID', task.id],
      ['Subject', task.subject],
      ['Deadline', formatDate(task.deadline)],
      ['Priority', task.priority],
      ['Status', task.done ? 'Done' : 'To do'],
      ['Estimate', task.estimateHours != null ? `${task.estimateHours} h` : 'Not set'],
      ['Labels', task.tags.length ? task.tags.join(', ') : 'None'],
    ];
    rows.forEach(([name, value]) => list.append(el('dt', undefined, name), el('dd', undefined, value)));
    detailsBody.replaceChildren(list);
    detailsDialog.showModal();
  } catch (error) {
    show(listError, error.status ? error.message : 'Could not reach the server. Is it running?');
    refresh();
  }
}

function openConfirm(task) {
  deletingTask = task;
  hide(confirmError);
  confirmText.textContent = `Task "${task.title}" will be deleted permanently.`;
  confirmDialog.showModal();
}

confirmDelete.addEventListener('click', async () => {
  hide(confirmError);
  confirmDelete.disabled = true;
  try {
    await request(`/api/tasks/${encodeURIComponent(deletingTask.id)}`, { method: 'DELETE' });
    confirmDialog.close();
    showToast(`Task "${deletingTask.title}" was deleted.`);
    await refresh();
  } catch (error) {
    show(confirmError, error.status ? error.message : 'Could not reach the server. Is it running?');
  } finally {
    confirmDelete.disabled = false;
  }
});

boardEl.replaceChildren(...columns.map(buildColumn));
refresh();
