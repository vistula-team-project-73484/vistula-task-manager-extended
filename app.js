let config;
let tasksUrl;
let categoriesUrl;
let tasks = [];
let categories = [];
let editingId = null;

const form = document.querySelector("#task-form");
const titleInput = document.querySelector("#task-title");
const descriptionInput = document.querySelector("#task-description");
const submitButton = document.querySelector("#task-submit");
const taskList = document.querySelector("#task-list");
const statusMessage = document.querySelector("#status-message");
const categorySelect = document.querySelector("#task-category");
const categoryForm = document.querySelector("#category-form");
const categoryNameInput = document.querySelector("#category-name");
const categoryFilter = document.querySelector("#filter-category");
const statusFilter = document.querySelector("#filter-status");
const clearFiltersButton = document.querySelector("#clear-filters");

const tasks = await api('tasks?select=*,categories(name)');
const total = tasks.length;
const done = tasks.filter(t => t.completed).length;
const pct = total ? ((done / total) * 100).toFixed(1) : 0;
const perCategory = {};
tasks.forEach(t => {
  const n = t.categories?.name ?? 'No category';
  perCategory[n] = (perCategory[n] || 0) + 1;
});


function showStatus(message) {
  statusMessage.textContent = message;
}

async function apiRequest(url, method = "GET", body) {
  const headers = {
    apikey: config.supabasePublishableKey,
    Authorization: `Bearer ${config.supabasePublishableKey}`
  };

  const options = { method, headers };

  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    headers.Prefer = "return=representation";
    options.body = JSON.stringify(body);
  }

  const response = await fetch(url, options);
  const responseText = await response.text();

  let result = null;
  if (responseText) {
    try {
      result = JSON.parse(responseText);
    } catch {
      result = responseText;
    }
  }

  if (!response.ok) {
    const message =
      result?.message ||
      result?.details ||
      (typeof result === "string" ? result : "") ||
      `Request failed (${response.status})`;

    throw new Error(message);
  }

  return result;
}

function selectedFilters() {
  const params = new URLSearchParams({
    select: "*,categories(name)",
    order: "id.desc"
  });

  if (categoryFilter.value) {
    params.set("category_id", `eq.${categoryFilter.value}`);
  }

  if (statusFilter.value) {
    params.set("completed", `eq.${statusFilter.value}`);
  }

  return params.toString();
}

async function loadCategories() {
  categories = await apiRequest(`${categoriesUrl}?select=*&order=name.asc`);
  renderCategories();
  renderCategoryOptions();
}

async function loadTasks() {
  showStatus("Loading tasks...");

  try {
    tasks = await apiRequest(`${tasksUrl}?${selectedFilters()}`);
    renderTasks();
    showStatus("");
  } catch (error) {
    showStatus(`Could not load tasks: ${error.message}`);
  }
}

function renderCategories() {
  const categoryList = document.querySelector("#category-list");
  categoryList.replaceChildren();

  for (const category of categories) {
    const item = document.createElement("li");
    item.textContent = category.name;
    categoryList.append(item);
  }
}

function renderCategoryOptions() {
  const previousTaskCategory = categorySelect.value;
  const previousFilterCategory = categoryFilter.value;

  categorySelect.replaceChildren();
  categoryFilter.replaceChildren();

  const chooseCategory = document.createElement("option");
  chooseCategory.value = "";
  chooseCategory.textContent = "Choose a category";
  categorySelect.append(chooseCategory);

  const allCategories = document.createElement("option");
  allCategories.value = "";
  allCategories.textContent = "All categories";
  categoryFilter.append(allCategories);

  for (const category of categories) {
    const taskOption = document.createElement("option");
    taskOption.value = category.id;
    taskOption.textContent = category.name;
    categorySelect.append(taskOption);

    const filterOption = document.createElement("option");
    filterOption.value = category.id;
    filterOption.textContent = category.name;
    categoryFilter.append(filterOption);
  }

  categorySelect.value = previousTaskCategory;
  categoryFilter.value = previousFilterCategory;
}

function renderTasks() {
  taskList.replaceChildren();

  for (const task of tasks) {
    const item = document.createElement("article");
    item.className = "task-item";
    item.dataset.id = task.id;

    const title = document.createElement("h2");
    title.textContent = task.title;

    const description = document.createElement("p");
    description.textContent = task.description || "No description";

    const category = document.createElement("p");
    category.textContent = `Category: ${task.categories?.name || "Unknown"}`;

    const status = document.createElement("p");
    status.textContent = task.completed ? "Completed" : "Incomplete";

    const editButton = document.createElement("button");
    editButton.className = "edit-task";
    editButton.type = "button";
    editButton.textContent = "Edit";

    const toggleButton = document.createElement("button");
    toggleButton.className = "toggle-task";
    toggleButton.type = "button";
    toggleButton.textContent = task.completed
      ? "Mark incomplete"
      : "Mark complete";

    const deleteButton = document.createElement("button");
    deleteButton.className = "delete-task";
    deleteButton.type = "button";
    deleteButton.textContent = "Delete";

    item.append(
      title,
      description,
      category,
      status,
      editButton,
      toggleButton,
      deleteButton
    );

    taskList.append(item);
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const title = titleInput.value.trim();
  const description = descriptionInput.value.trim();
  const categoryId = categorySelect.value;

  if (!title) {
    showStatus("Please enter a task title.");
    return;
  }

  if (!categoryId) {
    showStatus("Please choose a category.");
    return;
  }

  const taskData = {
    title,
    description: description || null,
    category_id: categoryId
  };

  try {
    if (editingId === null) {
      taskData.completed = false;
      await apiRequest(tasksUrl, "POST", taskData);
      showStatus("Task added.");
    } else {
      await apiRequest(
        `${tasksUrl}?id=eq.${encodeURIComponent(editingId)}`,
        "PATCH",
        taskData
      );
      editingId = null;
      submitButton.textContent = "Add task";
      showStatus("Task updated.");
    }

    form.reset();
    await loadTasks();
  } catch (error) {
    showStatus(`Could not save task: ${error.message}`);
  }
});

categoryForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const name = categoryNameInput.value.trim();
  if (!name) {
    showStatus("Please enter a category name.");
    return;
  }

  try {
    const created = await apiRequest(categoriesUrl, "POST", { name });
    await loadCategories();

    if (created?.[0]?.id) {
      categorySelect.value = created[0].id;
    }

    categoryNameInput.value = "";
    showStatus("Category added.");
  } catch (error) {
    showStatus(`Could not add category: ${error.message}`);
  }
});

taskList.addEventListener("click", async (event) => {
  const button = event.target.closest("button");
  if (!button) return;

  const item = button.closest(".task-item");
  if (!item) return;

  const task = tasks.find((entry) => String(entry.id) === item.dataset.id);
  if (!task) return;

  if (button.classList.contains("edit-task")) {
    editingId = task.id;
    titleInput.value = task.title;
    descriptionInput.value = task.description || "";
    categorySelect.value = task.category_id;
    submitButton.textContent = "Save changes";
    showStatus("Edit the task, then choose Save changes.");
    titleInput.focus();
    return;
  }

  try {
    if (button.classList.contains("toggle-task")) {
      await apiRequest(
        `${tasksUrl}?id=eq.${encodeURIComponent(task.id)}`,
        "PATCH",
        { completed: !task.completed }
      );
      showStatus("Task status updated.");
    } else if (button.classList.contains("delete-task")) {
      await apiRequest(
        `${tasksUrl}?id=eq.${encodeURIComponent(task.id)}`,
        "DELETE"
      );
      showStatus("Task deleted.");
    }

    await loadTasks();
  } catch (error) {
    showStatus(`Could not update task: ${error.message}`);
  }
});

categoryFilter.addEventListener("change", loadTasks);
statusFilter.addEventListener("change", loadTasks);

clearFiltersButton.addEventListener("click", () => {
  categoryFilter.value = "";
  statusFilter.value = "";
  loadTasks();
});

async function startApp() {
  try {
    const response = await fetch("config.json");
    if (!response.ok) {
      throw new Error("Could not load config.json.");
    }

    config = await response.json();

    if (
      !config.supabaseUrl ||
      !config.supabasePublishableKey ||
      config.tableName !== "tasks"
    ) {
      throw new Error("Check the values in config.json.");
    }

    const baseUrl = config.supabaseUrl.replace(/\/$/, "");
    tasksUrl = `${baseUrl}/rest/v1/${config.tableName}`;
    categoriesUrl = `${baseUrl}/rest/v1/categories`;

    await loadCategories();
    await loadTasks();
  } catch (error) {
    showStatus(`App setup error: ${error.message}`);
  }
}

startApp();
