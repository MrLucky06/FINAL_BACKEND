const API = "http://localhost:5000/api";

let token = null;
let userId = null;

// =========================
// UI NAVIGATION
// =========================
function showPage(id) {
  document.querySelectorAll("main section").forEach(s => s.classList.add("hidden"));
  document.getElementById(id).classList.remove("hidden");
}

// =========================
// AUTH
// =========================
async function register() {
  const username = document.getElementById("reg-username").value;
  const email = document.getElementById("reg-email").value;
  const password = document.getElementById("reg-password").value;

  const res = await fetch(`${API}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, email, password })
  });

  const data = await res.json();
  alert(data.message);
  if (res.ok) showLogin();
}

async function login() {
  const email = document.getElementById("login-email").value;
  const password = document.getElementById("login-password").value;

  const res = await fetch(`${API}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password })
  });

  const data = await res.json();
  if (!res.ok) return alert(data.message);

  token = data.token;
  userId = data.userId;

  document.getElementById("logout-btn").classList.remove("hidden");
  document.querySelector(".menu").classList.remove("hidden");

  loadProfile();
  loadAllRecipes();
  loadSavedRecipes();
  showPage("all-recipes");
}

function logout() {
  token = null;
  userId = null;
  document.getElementById("logout-btn").classList.add("hidden");
  document.querySelector(".menu").classList.add("hidden");
  showPage("login-page");
}

// =========================
// PROFILE
// =========================
async function loadProfile() {
  if (!token) return;
  const res = await fetch(`${API}/profile`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  const user = await res.json();

  document.getElementById("user-info").innerHTML = `
    <div class="profile-card">
      <p><strong>Username:</strong> <span id="profile-username">${user.username}</span></p>
      <p><strong>Email:</strong> <span id="profile-email">${user.email}</span></p>
      <button onclick="editProfile()">Edit Profile</button>
    </div>
  `;

  loadMyRecipes();
}

function editProfile() {
  const username = document.getElementById("profile-username").textContent;
  const email = document.getElementById("profile-email").textContent;

  document.getElementById("user-info").innerHTML = `
    <div class="profile-card edit">
      <input id="edit-username" value="${username}">
      <input id="edit-email" value="${email}">
      <button onclick="saveProfile()">Save</button>
      <button onclick="loadProfile()">Cancel</button>
    </div>
  `;
}

async function saveProfile() {
  const username = document.getElementById("edit-username").value;
  const email = document.getElementById("edit-email").value;

  const res = await fetch(`${API}/profile`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ username, email })
  });

  if (res.ok) {
    alert("Profile updated!");
    loadProfile();
  } else {
    const data = await res.json();
    alert(data.message);
  }
}

// =========================
// RECIPES
// =========================
async function loadAllRecipes() {
  const res = await fetch(`${API}/resource`);
  const recipes = await res.json();
  const container = document.getElementById("all-recipes-list");
  container.innerHTML = "";

  recipes.forEach(r => {
    const div = document.createElement("div");
    div.className = "recipe-card";
    div.innerHTML = `
      <h4>${r.title}</h4>
      <p>By: ${r.author.username}</p>
      <button onclick="viewRecipe('${r._id}')">View</button>
    `;
    container.appendChild(div);
  });
}

async function loadMyRecipes() {
  const res = await fetch(`${API}/resource`);
  const recipes = await res.json();
  const myRecipes = recipes.filter(r => r.author._id === userId);

  const container = document.getElementById("my-recipes");
  container.innerHTML = "";

  myRecipes.forEach(r => {
    const div = document.createElement("div");
    div.className = "recipe-card";
    div.innerHTML = `
      <h4>${r.title}</h4>
      <button onclick="viewRecipe('${r._id}')">View</button>
      <button onclick="editRecipe('${r._id}', '${r.title}', '${r.ingredients.join(", ")}', '${r.instructions}')">Edit</button>
      <button onclick="deleteRecipe('${r._id}')">Delete</button>
    `;
    container.appendChild(div);
  });
}

async function loadSavedRecipes() {
  const res = await fetch(`${API}/resource`);
  const recipes = await res.json();
  const saved = recipes.filter(r => r.savedBy.includes(userId));

  const container = document.getElementById("saved-recipes-list");
  container.innerHTML = "";

  saved.forEach(r => {
    const div = document.createElement("div");
    div.className = "recipe-card";
    div.innerHTML = `
      <h4>${r.title}</h4>
      <p>By: ${r.author.username}</p>
      <button onclick="viewRecipe('${r._id}')">View</button>
    `;
    container.appendChild(div);
  });
}

// =========================
// ADD / EDIT RECIPE
// =========================
async function createRecipe() {
  const title = document.getElementById("add-title").value;
  const ingredients = document.getElementById("add-ingredients").value.split(",").map(i => i.trim());
  const instructions = document.getElementById("add-instructions").value;
  const file = document.getElementById("add-image").files[0];
  let image = "";

  if (file) image = await toBase64(file);

  const res = await fetch(`${API}/resource`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ title, ingredients, instructions, image })
  });

  if (res.ok) {
    alert("Recipe added!");
    loadAllRecipes();
    loadProfile();
    showPage("all-recipes");
  } else {
    const data = await res.json();
    alert(data.message);
  }
}

function editRecipe(id, title, ingredients, instructions) {
  document.getElementById("my-recipes").innerHTML = `
    <div class="recipe-card edit">
      <input id="edit-title" value="${title}">
      <input id="edit-ingredients" value="${ingredients}">
      <textarea id="edit-instructions">${instructions}</textarea>
      <button onclick="saveRecipe('${id}')">Save</button>
      <button onclick="loadProfile()">Cancel</button>
    </div>
  `;
}

async function saveRecipe(id) {
  const title = document.getElementById("edit-title").value;
  const ingredients = document.getElementById("edit-ingredients").value.split(",").map(i => i.trim());
  const instructions = document.getElementById("edit-instructions").value;

  const res = await fetch(`${API}/resource/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ title, ingredients, instructions })
  });

  if (res.ok) {
    alert("Recipe updated!");
    loadAllRecipes();
    loadProfile();
    loadSavedRecipes();
  } else {
    const data = await res.json();
    alert(data.message);
  }
}

async function deleteRecipe(id) {
  if (!confirm("Delete this recipe?")) return;
  await fetch(`${API}/resource/${id}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` }
  });
  loadAllRecipes();
  loadProfile();
  loadSavedRecipes();
}

// =========================
// MODAL
// =========================
async function viewRecipe(id) {
  const res = await fetch(`${API}/resource/${id}`);
  const r = await res.json();

  document.getElementById("modal-title").textContent = r.title;
  document.getElementById("modal-image").src = r.image || "";
  document.getElementById("modal-ingredients").textContent = r.ingredients.join(", ");
  document.getElementById("modal-instructions").textContent = r.instructions;

  const saveBtn = document.getElementById("save-btn");
  saveBtn.textContent = r.savedBy.includes(userId) ? "Unsave" : "Save";
  saveBtn.onclick = async () => {
    const action = saveBtn.textContent === "Save" ? "save" : "unsave";
    await fetch(`${API}/resource/${id}/${action}`, { method: "POST", headers: { Authorization: `Bearer ${token}` } });
    saveBtn.textContent = action === "save" ? "Unsave" : "Save";
    loadSavedRecipes();
  };

  document.getElementById("recipe-modal").classList.remove("hidden");
}

function closeModal() {
  document.getElementById("recipe-modal").classList.add("hidden");
}

// =========================
// HELPERS
// =========================
function toBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result);
    reader.onerror = err => reject(err);
  });
}

// =========================
// INIT
// =========================
showPage("login-page");
