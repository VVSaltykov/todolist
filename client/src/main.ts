import './style.css';

type Priority = 'Low' | 'Medium' | 'High';

interface TodoItem {
  id: number;
  title: string;
  isCompleted: boolean;
  priority: Priority;
  dueDate: string | null;
  createdAt: string;
}

const API_URL = '/api/todos';

const PRIORITY_LABELS: Record<Priority, string> = {
  Low: 'Низкий',
  Medium: 'Средний',
  High: 'Высокий',
};

const form = document.querySelector<HTMLFormElement>('#add-form')!;
const input = document.querySelector<HTMLInputElement>('#new-task')!;
const prioritySelect = document.querySelector<HTMLSelectElement>('#new-priority')!;
const dueDateInput = document.querySelector<HTMLInputElement>('#new-due-date')!;
const list = document.querySelector<HTMLUListElement>('#todo-list')!;
const emptyState = document.querySelector<HTMLParagraphElement>('#empty-state')!;
const statusEl = document.querySelector<HTMLParagraphElement>('#status')!;
const counter = document.querySelector<HTMLSpanElement>('#counter')!;
const clearCompletedBtn = document.querySelector<HTMLButtonElement>('#clear-completed')!;

let todos: TodoItem[] = [];

async function api<T>(path: string = '', options?: RequestInit): Promise<T | null> {
  const response = await fetch(`${API_URL}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!response.ok) {
    throw new Error(`Ошибка сервера: ${response.status}`);
  }
  if (response.status === 204) return null;
  return (await response.json()) as T;
}

async function loadTodos(): Promise<void> {
  try {
    statusEl.hidden = true;
    todos = (await api<TodoItem[]>()) ?? [];
    render();
  } catch {
    statusEl.textContent = 'Не удалось подключиться к серверу. Попробуйте обновить страницу.';
    statusEl.hidden = false;
  }
}

async function addTodo(title: string, priority: Priority, dueDate: string): Promise<void> {
  const created = await api<TodoItem>('', {
    method: 'POST',
    body: JSON.stringify({ title, priority, dueDate: dueDate || null }),
  });
  if (created) {
    todos.push(created);
    await loadTodos(); // сервер сортирует по приоритету и дедлайну
  }
}

async function toggleTodo(todo: TodoItem): Promise<void> {
  const updated = await api<TodoItem>(`/${todo.id}`, {
    method: 'PATCH',
    body: JSON.stringify({ isCompleted: !todo.isCompleted }),
  });
  if (updated) {
    await loadTodos();
  }
}

async function deleteTodo(todo: TodoItem): Promise<void> {
  await api(`/${todo.id}`, { method: 'DELETE' });
  todos = todos.filter((t) => t.id !== todo.id);
  render();
}

function formatDueDate(dueDate: string): string {
  return new Date(`${dueDate}T00:00:00`).toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'short',
  });
}

function isOverdue(todo: TodoItem): boolean {
  if (!todo.dueDate || todo.isCompleted) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return new Date(`${todo.dueDate}T00:00:00`) < today;
}

function render(): void {
  list.innerHTML = '';

  for (const todo of todos) {
    const item = document.createElement('li');
    item.className = `todo-item${todo.isCompleted ? ' completed' : ''}`;

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = todo.isCompleted;
    checkbox.setAttribute('aria-label', 'Отметить выполненной');
    checkbox.addEventListener('change', () => void toggleTodo(todo));

    const content = document.createElement('div');
    content.className = 'todo-content';

    const title = document.createElement('span');
    title.className = 'todo-title';
    title.textContent = todo.title;

    const meta = document.createElement('div');
    meta.className = 'todo-meta';

    const badge = document.createElement('span');
    badge.className = `badge badge-${todo.priority.toLowerCase()}`;
    badge.textContent = PRIORITY_LABELS[todo.priority];
    meta.appendChild(badge);

    if (todo.dueDate) {
      const due = document.createElement('span');
      due.className = `due-date${isOverdue(todo) ? ' overdue' : ''}`;
      due.textContent = isOverdue(todo)
        ? `Просрочено: ${formatDueDate(todo.dueDate)}`
        : `До ${formatDueDate(todo.dueDate)}`;
      meta.appendChild(due);
    }

    content.append(title, meta);

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'delete-btn';
    deleteBtn.type = 'button';
    deleteBtn.textContent = '✕';
    deleteBtn.setAttribute('aria-label', 'Удалить задачу');
    deleteBtn.addEventListener('click', () => void deleteTodo(todo));

    item.append(checkbox, content, deleteBtn);
    list.appendChild(item);
  }

  emptyState.hidden = todos.length > 0;

  const remaining = todos.filter((t) => !t.isCompleted).length;
  const completed = todos.length - remaining;
  counter.textContent = todos.length
    ? `Осталось: ${remaining} · Выполнено: ${completed}`
    : '';
  clearCompletedBtn.hidden = completed === 0;
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const title = input.value.trim();
  if (!title) return;
  const priority = prioritySelect.value as Priority;
  const dueDate = dueDateInput.value;
  input.value = '';
  dueDateInput.value = '';
  input.focus();
  void addTodo(title, priority, dueDate);
});

clearCompletedBtn.addEventListener('click', () => {
  const completed = todos.filter((t) => t.isCompleted);
  void Promise.all(completed.map((t) => api(`/${t.id}`, { method: 'DELETE' }))).then(() =>
    loadTodos(),
  );
});

void loadTodos();
