let config = null, tasks = [], categories = [];
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const tasks = await api('tasks?select=*,categories(name)');
const total = tasks.length;
const done = tasks.filter(t => t.completed).length;
const pct = total ? ((done / total) * 100).toFixed(1) : 0;
const perCategory = {};
tasks.forEach(t => {
  const n = t.categories?.name ?? 'No category';
  perCategory[n] = (perCategory[n] || 0) + 1;
});

document.addEventListener("DOMContentLoaded", async () => {
  $("task-form").addEventListener("submit", saveTask);
  $("task-cancel").addEventListener("click", resetForm);
  $("category-form").addEventListener("submit", addCategory);
  $("filter-category").addEventListener("change", loadTasks);
  $("filter-status").addEventListener("change", loadTasks);
  $("task-list").addEventListener("click", onListClick);
  try {
    const res = await fetch("config.json");
    if (!res.ok) throw new Error("Could not load config.json");
    config = await res.json();
    await loadCategories();
    await loadTasks();
  } catch (err) {
    showStatus("Failed to start: " + err.message, true);
  }
});

function showStatus(msg, isError = false) {
  const el = $("status-message");
  el.textContent = msg;
  el.className = isError ? "status-error" : "status-success";
  el.style.display = "block";
  setTimeout(() => (el.style.display = "none"), 4000);
}

// One helper for every Supabase REST call
async function api(path, method = "GET", body) {
  const res = await fetch(`${config.supabaseUrl}/rest/v1/${path}`, {
    method,
    headers: {
      apikey: config.supabasePublishableKey,
      Authorization: `Bearer ${config.supabasePublishableKey}`,
      "Content-Type": "application/json",
      Prefer: "return=representation"
    },
    body: body ? JSON.stringify(body) : undefined
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${await res.text()}`);
  return res.status === 204 ? null : res.json();
}

// GET /categories?select=*
async function loadCategories() {
  categories = await api("categories?select=*&order=id.asc");
  const opts = categories.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join("");
  const keepFilter = $("filter-category").value, keepTask = $("task-category").value;
  $("task-category").innerHTML = `<option value="">No category</option>` + opts;
  $("filter-category").innerHTML = `<option value="">All categories</option>` + opts;
  $("task-category").value = keepTask;
  $("filter-category").value = keepFilter;
}

// POST /categories
async function addCategory(e) {
  e.preventDefault();
  const name = $("category-name").value.trim();
  if (!name) return;
  try {
    await api("categories", "POST", { name });
    $("category-name").value = "";
    showStatus("Category added!");
    await loadCategories();
  } catch (err) { showStatus(err.message, true); }
}

// GET /tasks?select=*,categories(name)  (+ category_id=eq.N / completed=eq.true|false)
async function loadTasks() {
  let q = "tasks?select=*,categories(name)&order=id.asc";
  const cat = $("filter-category").value, st = $("filter-status").value;
  if (cat) q += `&category_id=eq.${cat}`;
  if (st === "completed") q += "&completed=eq.true";
  if (st === "incomplete") q += "&completed=eq.false";
  try {
    tasks = await api(q);
    renderTasks();
  } catch (err) { showStatus("Error fetching tasks: " + err.message, true); }
}

function renderTasks() {
  const box = $("task-list");
  if (!tasks.length) { box.innerHTML = "<p>No tasks found.</p>"; return; }
  box.innerHTML = tasks.map(t => `
    <div class="task-item" data-id="${t.id}">
      <div class="task-header">
        <span class="task-title">${esc(t.title)}</span>
        <span>
          <span class="badge cat">${esc(t.categories?.name ?? "No category")}</span>
          <span class="badge ${t.completed ? "done" : "todo"}">${t.completed ? "Completed" : "Incomplete"}</span>
        </span>
      </div>
      <div class="task-description">${esc(t.description)}</div>
      <div class="task-actions">
        <button class="toggle-task" data-action="toggle">${t.completed ? "Mark Incomplete" : "Mark Complete"}</button>
        <button data-action="edit">Edit</button>
        <button class="delete-task" data-action="delete">Delete</button>
      </div>
    </div>`).join("");
}

function onListClick(e) {
  const btn = e.target.closest("button[data-action]");
  if (!btn) return;
  const id = Number(btn.closest(".task-item").dataset.id);
  const task = tasks.find(t => t.id === id);
  if (btn.dataset.action === "toggle") toggleTask(task);
  if (btn.dataset.action === "edit") startEdit(task);
  if (btn.dataset.action === "delete") deleteTask(id);
}

// POST /tasks  or  PATCH /tasks?id=eq.N  (includes category_id)
async function saveTask(e) {
  e.preventDefault();
  const title = $("task-title").value.trim();
  if (!title) return;
  const body = {
    title,
    description: $("task-description").value.trim(),
    category_id: $("task-category").value ? Number($("task-category").value) : null
  };
  const id = $("editing-id").value;
  try {
    if (id) { await api(`tasks?id=eq.${id}`, "PATCH", body); showStatus("Task updated!"); }
    else { await api("tasks", "POST", { ...body, completed: false }); showStatus("Task added!"); }
    resetForm();
    loadTasks();
  } catch (err) { showStatus(err.message, true); }
}

async function toggleTask(task) {
  try { await api(`tasks?id=eq.${task.id}`, "PATCH", { completed: !task.completed }); loadTasks(); }
  catch (err) { showStatus(err.message, true); }
}

async function deleteTask(id) {
  if (!confirm("Are you sure you want to delete this task?")) return;
  try { await api(`tasks?id=eq.${id}`, "DELETE"); showStatus("Task deleted!"); loadTasks(); }
  catch (err) { showStatus(err.message, true); }
}

function startEdit(t) {
  $("editing-id").value = t.id;
  $("task-title").value = t.title;
  $("task-description").value = t.description || "";
  $("task-category").value = t.category_id ?? "";
  $("task-submit").textContent = "Save Changes";
  $("task-cancel").style.display = "inline-block";
  $("task-title").focus();
}

function resetForm() {
  $("editing-id").value = "";
  $("task-title").value = "";
  $("task-description").value = "";
  $("task-category").value = "";
  $("task-submit").textContent = "Add Task";
  $("task-cancel").style.display = "none";
}
