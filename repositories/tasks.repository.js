import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '..', 'data');
const DATA_FILE = path.join(DATA_DIR, 'tasks.json');

let queue = Promise.resolve();

export function exclusive(operation) {
  const result = queue.then(operation);
  queue = result.catch(() => {});
  return result;
}

export async function findAll() {
  let raw;
  try {
    raw = await readFile(DATA_FILE, 'utf-8');
  } catch (error) {
    if (error.code === 'ENOENT') {
      await saveAll([]);
      return [];
    }
    throw error;
  }

  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    throw new Error(`Data file ${DATA_FILE} contains invalid JSON`);
  }
  if (!Array.isArray(data)) {
    throw new Error(`Data file ${DATA_FILE} must contain a JSON array`);
  }
  return data;
}

export async function saveAll(tasks) {
  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(DATA_FILE, JSON.stringify(tasks, null, 2), 'utf-8');
}
