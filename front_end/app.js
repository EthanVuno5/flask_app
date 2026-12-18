// =============================================================================
// Configuration & State
// =============================================================================

const STORAGE_KEY = "flask_todo_items";

// Later, when your Flask backend is ready, you can point requests here:
// const API_BASE_URL = "http://127.0.0.1:5000/api/todos";

let todos = [];
let editingId = null;

// =============================================================================
// DOM References
// =============================================================================

const todoForm = document.getElementById("todo-form");
const todoInput = document.getElementById("todo-input");
const addBtn = document.getElementById("add-btn");
const todoList = document.getElementById("todo-list");
const todoCount = document.getElementById("todo-count");
const emptyState = document.getElementById("empty-state");
const statusMessage = document.getElementById("status-message");

// =============================================================================
// Data / API Layer (Swap these 4 async functions for fetch() when adding Flask)
// =============================================================================

function loadFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveToStorage(items) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

function generateId() {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return String(Date.now());
}

// READ: Later -> const res = await fetch(API_BASE_URL); return res.json();
async function fetchTodos() {
  return loadFromStorage();
}

// CREATE: Later -> await fetch(API_BASE_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title }) })
async function createTodo(title) {
  const newTodo = {
    id: generateId(),
    title,
    completed: false,
    createdAt: new Date().toISOString(),
  };
  const items = loadFromStorage();
  items.unshift(newTodo);
  saveToStorage(items);
  return newTodo;
}

// UPDATE: Later -> await fe    tch(`${API_BASE_URL}/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(updates) })
async function updateTodo(id, updates) {
  const items = loadFromStorage();
  const index = items.findIndex((item) => item.id === id);
  if (index === -1) {
    throw new Error("Task not found.");
  }
  const updated = { ...items[index], ...updates };
  items[index] = updated;
  saveToStorage(items);
  return updated;
}

// DELETE: Later -> await fetch(`${API_BASE_URL}/${id}`, { method: "DELETE" })
async function deleteTodo(id) {
  const items = loadFromStorage();
  const filtered = items.filter((item) => item.id !== id);
  saveToStorage(filtered);
}

// =============================================================================
// UI Helpers & Safe DOM Rendering
// =============================================================================

function setStatus(message, isError = false) {
  statusMessage.textContent = message;
  statusMessage.classList.toggle("is-error", isError);
}

function updateSummary() {
  const remaining = todos.filter((todo) => !todo.completed).length;
  const label = remaining === 1 ? "task" : "tasks";
  todoCount.textContent = `${remaining} ${label} remaining`;
  emptyState.hidden = todos.length > 0;
}

function createButton(text, className, action) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = className;
  button.textContent = text;
  button.dataset.action = action;
  return button;
}

function renderTodoItem(todo) {
  const li = document.createElement("li");
  li.className = "todo-item";
  li.dataset.id = todo.id;

  if (todo.completed) {
    li.classList.add("completed");
  }

  // Inline edit mode
  if (editingId === todo.id) {
    const editInput = document.createElement("input");
    editInput.type = "text";
    editInput.className = "edit-input";
    editInput.value = todo.title;
    editInput.maxLength = 120;
    editInput.setAttribute("aria-label", `Edit task: ${todo.title}`);

    const actions = document.createElement("div");
    actions.className = "todo-actions";
    actions.append(
      createButton("Save", "btn-secondary", "save"),
      createButton("Cancel", "btn-secondary", "cancel"),
    );

    li.append(editInput, actions);
    return li;
  }

  // Standard display mode (using textContent to prevent XSS)
  const label = document.createElement("label");
  label.className = "todo-label";

  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.className = "todo-checkbox";
  checkbox.checked = todo.completed;
  checkbox.dataset.action = "toggle";

  const titleSpan = document.createElement("span");
  titleSpan.className = "todo-title";
  titleSpan.textContent = todo.title;

  label.append(checkbox, titleSpan);

  const actions = document.createElement("div");
  actions.className = "todo-actions";
  actions.append(
    createButton("Edit", "btn-secondary", "edit"),
    createButton("Delete", "btn-danger", "delete"),
  );

  li.append(label, actions);
  return li;
}

function renderTodos() {
  todoList.replaceChildren(...todos.map(renderTodoItem));
  updateSummary();

  // Focus the inline edit input if a row is currently being edited
  if (editingId !== null) {
    const activeInput = todoList.querySelector(
      `[data-id="${CSS.escape(editingId)}"] .edit-input`,
    );
    if (activeInput) {
      activeInput.focus();
      activeInput.select();
    }
  }
}

// =============================================================================
// Event Handlers
// =============================================================================

todoInput.addEventListener("input", () => {
  todoInput.setCustomValidity("");
});

todoForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const title = todoInput.value.trim();
  if (!title) {
    todoInput.setCustomValidity("Please enter a task title.");
    todoInput.reportValidity();
    todoInput.focus();
    return;
  }

  addBtn.disabled = true;
  try {
    const created = await createTodo(title);
    todos.unshift(created);
    todoForm.reset();
    renderTodos();
    setStatus(`Added "${created.title}".`);
  } catch (error) {
    setStatus(error.message || "Could not add task.", true);
  } finally {
    addBtn.disabled = false;
    todoInput.focus();
  }
});

// Event delegation for Update (checkbox toggle, inline edit) and Delete
todoList.addEventListener("change", async (event) => {
  const target = event.target;
  if (
    !(target instanceof HTMLInputElement) ||
    target.dataset.action !== "toggle"
  ) {
    return;
  }

  const li = target.closest(".todo-item");
  if (!li) return;

  const id = li.dataset.id;
  const completed = target.checked;

  try {
    const updated = await updateTodo(id, { completed });
    todos = todos.map((item) => (item.id === id ? updated : item));
    renderTodos();
    setStatus(
      `Marked "${updated.title}" as ${completed ? "completed" : "active"}.`,
    );
  } catch (error) {
    target.checked = !completed;
    setStatus(error.message || "Could not update task.", true);
  }
});

async function saveEditedTodo(li) {
  const id = li.dataset.id;
  const editInput = li.querySelector(".edit-input");
  if (!editInput) return;

  const newTitle = editInput.value.trim();
  if (!newTitle) {
    setStatus("Task title cannot be empty.", true);
    editInput.focus();
    return;
  }

  try {
    const updated = await updateTodo(id, { title: newTitle });
    todos = todos.map((item) => (item.id === id ? updated : item));
    editingId = null;
    renderTodos();
    setStatus(`Updated task to "${updated.title}".`);
  } catch (error) {
    setStatus(error.message || "Could not update task.", true);
  }
}

todoList.addEventListener("click", async (event) => {
  const target = event.target;
  if (!(target instanceof HTMLButtonElement)) return;

  const li = target.closest(".todo-item");
  if (!li) return;

  const id = li.dataset.id;
  const action = target.dataset.action;

  if (action === "edit") {
    editingId = id;
    renderTodos();
    return;
  }

  if (action === "cancel") {
    editingId = null;
    renderTodos();
    setStatus("Edit cancelled.");
    return;
  }

  if (action === "save") {
    await saveEditedTodo(li);
    return;
  }

  if (action === "delete") {
    try {
      await deleteTodo(id);
      const removed = todos.find((item) => item.id === id);
      todos = todos.filter((item) => item.id !== id);
      if (editingId === id) {
        editingId = null;
      }
      renderTodos();
      setStatus(removed ? `Deleted "${removed.title}".` : "Task deleted.");
      if (todos.length === 0) {
        todoInput.focus();
      }
    } catch (error) {
      setStatus(error.message || "Could not delete task.", true);
    }
  }
});

// Support Enter to save and Escape to cancel during inline editing (IME-safe)
todoList.addEventListener("keydown", async (event) => {
  const target = event.target;
  if (
    !(target instanceof HTMLInputElement) ||
    !target.classList.contains("edit-input")
  ) {
    return;
  }

  if (event.isComposing) return;

  const li = target.closest(".todo-item");
  if (!li) return;

  if (event.key === "Enter") {
    event.preventDefault();
    await saveEditedTodo(li);
  } else if (event.key === "Escape") {
    editingId = null;
    renderTodos();
    setStatus("Edit cancelled.");
  }
});

// =============================================================================
// Initialize App
// =============================================================================

async function init() {
  try {
    todos = await fetchTodos();
    renderTodos();
  } catch (error) {
    setStatus(error.message || "Could not load tasks.", true);
  }
}

init();
