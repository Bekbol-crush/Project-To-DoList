const API = 'https://dummyjson.com/todos';
const STORAGE = 'spisok-zadach';

const form = document.getElementById('task-form');
const input = document.getElementById('task-input');
const list = document.getElementById('task-list');
const empty = document.getElementById('empty-state');
const clearButton = document.getElementById('clear-completed');
const randomButton = document.getElementById('random-task');
const statusMessage = document.getElementById('status-message');
const filters = document.querySelectorAll('.filter');

let tasks = [];
let filter = 'all';

function save() {
  localStorage.setItem(STORAGE, JSON.stringify(tasks));
}

function render() {
  list.innerHTML = '';

  let shown = tasks;
  if (filter === 'active') shown = tasks.filter(task => !task.completed);
  if (filter === 'completed') shown = tasks.filter(task => task.completed);

  shown.forEach(task => {
    const item = document.createElement('li');
    item.className = 'task-item' + (task.completed ? ' done' : '');

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'task-check';
    checkbox.checked = task.completed;
    checkbox.addEventListener('change', () => toggleTask(task.id, checkbox.checked));

    const title = document.createElement('span');
    title.className = 'task-title';
    title.textContent = task.todo;

    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'delete-button';
    remove.textContent = '×';
    remove.setAttribute('aria-label', 'Удалить задачу');
    remove.addEventListener('click', () => deleteTask(task.id));

    item.append(checkbox, title, remove);
    list.append(item);
  });

  empty.hidden = shown.length > 0;
}

async function request(url, options) {
  const response = await fetch(url, options);
  if (!response.ok) throw new Error('Ошибка запроса');
  return response.json();
}

async function loadTasks() {
  const saved = localStorage.getItem(STORAGE);

  if (saved) {
    try {
      tasks = JSON.parse(saved);
      if (!Array.isArray(tasks)) tasks = [];
      render();
      request(API + '?limit=5').catch(() => {});
      return;
    } catch {
      localStorage.removeItem(STORAGE);
    }
  }

  try {
    const data = await request(API + '?limit=5');
    tasks = data.todos || [];
    save();
  } catch {
    tasks = [];
  }

  render();
}

// Загружает одну случайную задачу через DummyJSON API.
async function loadRandomTask() {
  randomButton.disabled = true;
  randomButton.textContent = 'Загружаем...';
  statusMessage.textContent = '';

  try {
    const randomTask = await request(API + '/random');

    // Не добавляем задачу повторно, если она уже есть в списке.
    const exists = tasks.some(task => task.id === randomTask.id);

    if (exists) {
      statusMessage.textContent = 'Эта задача уже есть в списке. Нажми ещё раз.';
      return;
    }

    tasks.unshift(randomTask);
    save();
    render();
    statusMessage.textContent = 'Случайная задача добавлена!';
  } catch (error) {
    statusMessage.textContent = 'Не удалось загрузить задачу. Проверь интернет.';
  } finally {
    randomButton.disabled = false;
    randomButton.textContent = 'Загрузить случайную задачу';
  }
}

async function addTask(event) {
  event.preventDefault();

  const text = input.value.trim();
  if (!text) return;

  const task = {
    id: Date.now(),
    todo: text,
    completed: false
  };

  tasks.unshift(task);
  save();
  render();
  input.value = '';

  request(API + '/add', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ todo: text, completed: false, userId: 1 })
  }).catch(() => {});
}

async function toggleTask(id, completed) {
  const task = tasks.find(item => item.id === id);
  if (!task) return;

  task.completed = completed;
  save();
  render();

  if (id < 1000000000000) {
    request(API + '/' + id, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ completed })
    }).catch(() => {});
  }
}

function deleteTask(id) {
  tasks = tasks.filter(task => task.id !== id);
  save();
  render();

  if (id < 1000000000000) {
    request(API + '/' + id, { method: 'DELETE' }).catch(() => {});
  }
}

form.addEventListener('submit', addTask);
randomButton.addEventListener('click', loadRandomTask);

filters.forEach(button => {
  button.addEventListener('click', () => {
    filter = button.dataset.filter;
    filters.forEach(item => item.classList.toggle('active', item === button));
    render();
  });
});

clearButton.addEventListener('click', () => {
  const removed = tasks.filter(task => task.completed);
  tasks = tasks.filter(task => !task.completed);
  save();
  render();

  removed.forEach(task => {
    if (task.id < 1000000000000) {
      request(API + '/' + task.id, { method: 'DELETE' }).catch(() => {});
    }
  });
});

loadTasks();
