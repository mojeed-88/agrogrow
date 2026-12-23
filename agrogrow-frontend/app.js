// AgroGrow frontend. Change API_BASE when deploying the backend.
const API_BASE = window.AGROGROW_API_URL || "/api";
const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
let authMode = "register";
let currentUser = null;
let toastTimer;

function notify(message, isError = false) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.style.background = isError ? "#8d342b" : "#1d3825";
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 3500);
}
function money(value) {
  return new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(Number(value || 0));
}
function token() { return localStorage.getItem("agrogrowToken"); }
async function api(path, options = {}) {
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
  if (token()) headers.Authorization = `Bearer ${token()}`;
  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, { ...options, headers });
  } catch {
    throw new Error("Cannot reach the AgroGrow API. Check that the backend is running.");
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || `Request failed (${response.status})`);
  return data;
}
function openAuth(mode) {
  authMode = mode;
  const isRegister = mode === "register";
  $("#auth-title").textContent = isRegister ? "Create your account" : "Welcome back";
  $("#auth-subtitle").textContent = isRegister ? "Start managing your farm with AgroGrow." : "Log in to continue to your farm workspace.";
  $("#name-field").classList.toggle("hidden", !isRegister);
  $("#phone-field").classList.toggle("hidden", !isRegister);
  $("#auth-form [name=name]").required = isRegister;
  $("#auth-submit").textContent = isRegister ? "Create account" : "Log in";
  $("#auth-switch").innerHTML = isRegister
    ? 'Already registered? <button id="switch-auth" type="button">Log in</button>'
    : 'New to AgroGrow? <button id="switch-auth" type="button">Create an account</button>';
  $("#auth-modal").classList.remove("hidden");
  $("#auth-form").reset();
  $("#auth-form [name=email]").focus();
  $("#switch-auth").addEventListener("click", () => openAuth(isRegister ? "login" : "register"));
}
function closeAuth() { $("#auth-modal").classList.add("hidden"); }
function showApp() {
  $("#public-view").classList.add("hidden");
  $("#app-view").classList.remove("hidden");
  const name = currentUser?.name || "Farmer";
  $("#sidebar-name").textContent = name;
  $("#top-name").textContent = name;
  $("#user-avatar").textContent = name.charAt(0).toUpperCase();
  $("#top-avatar").textContent = name.charAt(0).toUpperCase();
  showTab("overview");
  loadOverview();
}
function showPublic() {
  $("#app-view").classList.add("hidden");
  $("#public-view").classList.remove("hidden");
}
function showTab(tab) {
  $$(".tab-panel").forEach(panel => panel.classList.add("hidden"));
  $(`#tab-${tab}`).classList.remove("hidden");
  $$(".side-link[data-tab]").forEach(link => link.classList.toggle("active", link.dataset.tab === tab));
  const titles = { overview: "Overview", farm: "My farm", expenses: "Expenses", market: "Marketplace", tips: "Farm tips", weather: "Weather" };
  $("#page-title").textContent = titles[tab] || "Overview";
  if (tab === "farm") loadFarm();
  if (tab === "expenses") loadExpenses();
  if (tab === "market") loadMarket();
  if (tab === "tips") loadTips();
}
async function loadOverview() {
  try {
    const [expenseData, marketData] = await Promise.all([
      api("/expenses"), api("/market")
    ]);
    $("#stat-expenses").textContent = money(expenseData.total);
    $("#stat-count").textContent = expenseData.count;
    $("#stat-listings").textContent = marketData.count;
    const recent = expenseData.expenses.slice(0, 5);
    $("#recent-expenses").innerHTML = recent.length
      ? recent.map(item => `<div class="summary-row"><span>${escapeHtml(item.description)}</span><strong>${money(item.amount)}</strong></div>`).join("")
      : "No expenses recorded yet.";
  } catch (error) { notify(error.message, true); }
}
async function loadFarm() {
  try {
    const data = await api("/farm");
    const form = $("#farm-form");
    const farm = data.farm || {};
    for (const key of ["name", "location", "state", "sizeHectares"]) form.elements[key].value = farm[key] ?? "";
    form.elements.crops.value = (farm.crops || []).join(", ");
  } catch (error) { notify(error.message, true); }
}
async function loadExpenses() {
  try {
    const [data, summary] = await Promise.all([api("/expenses"), api("/expenses/summary")]);
    $("#expense-total").textContent = money(data.total);
    $("#expense-rows").innerHTML = data.expenses.length ? data.expenses.map(item => `
      <tr><td>${new Date(item.date).toLocaleDateString()}</td><td>${escapeHtml(item.category)}</td><td>${escapeHtml(item.description)}</td><td>${money(item.amount)}</td><td><button class="delete-btn" data-delete-expense="${item._id}">Delete</button></td></tr>`).join("") : '<tr><td colspan="5" class="empty-cell">No expenses yet.</td></tr>';
    $("#expense-summary").innerHTML = summary.summary.length ? summary.summary.map(row =>
      `<div class="summary-row"><span>${escapeHtml(row._id)}</span><strong>${money(row.total)}</strong></div>`).join("") : "No summary available yet.";
    $$("[data-delete-expense]").forEach(button => button.addEventListener("click", async () => {
      if (!confirm("Delete this expense record?")) return;
      try { await api(`/expenses/${button.dataset.deleteExpense}`, { method: "DELETE" }); notify("Expense deleted."); loadExpenses(); loadOverview(); }
      catch (error) { notify(error.message, true); }
    }));
  } catch (error) { notify(error.message, true); }
}
async function loadMarket() {
  try {
    const data = await api("/market");
    $("#market-list").innerHTML = data.listings.length ? data.listings.map(item => `
      <article class="listing-item"><h4>${escapeHtml(item.title)}</h4><p>${escapeHtml(item.description || item.crop)}</p><div class="listing-meta"><span>${Number(item.quantity)} ${escapeHtml(item.unit)} · ${escapeHtml(item.location)}</span><strong>${money(item.pricePerUnit)}/${escapeHtml(item.unit)}</strong></div><p>Seller: ${escapeHtml(item.seller?.name || "AgroGrow farmer")}</p></article>`).join("") : "No produce listings yet.";
  } catch (error) { $("#market-list").textContent = error.message; }
}
async function loadTips() {
  try {
    const params = new URLSearchParams();
    if ($("#tips-language").value) params.set("language", $("#tips-language").value);
    if ($("#tips-crop").value) params.set("crop", $("#tips-crop").value);
    const data = await api(`/tips?${params}`);
    $("#tips-list").innerHTML = data.tips.length ? data.tips.map(tip => `<article class="tip-card"><span class="eyebrow">${escapeHtml(tip.crop)} · ${escapeHtml(tip.language)}</span><h4>${escapeHtml(tip.title)}</h4><p>${escapeHtml(tip.body)}</p></article>`).join("") : "No tips match those filters.";
  } catch (error) { notify(error.message, true); }
}
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}
async function handleAuth(event) {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const payload = Object.fromEntries(form.entries());
  const endpoint = authMode === "register" ? "/auth/register" : "/auth/login";
  try {
    const data = await api(endpoint, { method: "POST", body: JSON.stringify(payload) });
    localStorage.setItem("agrogrowToken", data.token);
    currentUser = data.user;
    closeAuth();
    showApp();
    notify(authMode === "register" ? "Your AgroGrow account is ready." : "Welcome back.");
  } catch (error) { notify(error.message, true); }
}
async function restoreSession() {
  if (!token()) return;
  try {
    const data = await api("/auth/me");
    currentUser = data.user;
    showApp();
  } catch { localStorage.removeItem("agrogrowToken"); }
}

["login-open"].forEach(id => $(`#${id}`).addEventListener("click", () => openAuth("login")));
["register-open", "hero-register", "free-register", "pro-register", "bottom-register"].forEach(id => $(`#${id}`).addEventListener("click", () => openAuth("register")));
$("#modal-close").addEventListener("click", closeAuth);
$("#auth-modal").addEventListener("click", event => { if (event.target.id === "auth-modal") closeAuth(); });
$("#auth-form").addEventListener("submit", handleAuth);
$("#logout").addEventListener("click", logout);
$("#mobile-logout").addEventListener("click", logout);
function logout() {
  localStorage.removeItem("agrogrowToken");
  currentUser = null;
  showPublic();
  notify("You have logged out.");
}
$$(".side-link[data-tab]").forEach(button => button.addEventListener("click", () => showTab(button.dataset.tab)));
$$("[data-go-tab]").forEach(button => button.addEventListener("click", () => showTab(button.dataset.goTab)));
$("#farm-form").addEventListener("submit", async event => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const payload = Object.fromEntries(form.entries());
  payload.sizeHectares = payload.sizeHectares === "" ? undefined : Number(payload.sizeHectares);
  payload.crops = payload.crops.split(",").map(crop => crop.trim()).filter(Boolean);
  try { await api("/farm", { method: "PUT", body: JSON.stringify(payload) }); notify("Farm profile saved."); }
  catch (error) { notify(error.message, true); }
});
$("#expense-form").addEventListener("submit", async event => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const payload = Object.fromEntries(form.entries());
  payload.amount = Number(payload.amount);
  if (!payload.date) delete payload.date;
  try { await api("/expenses", { method: "POST", body: JSON.stringify(payload) }); event.currentTarget.reset(); notify("Expense recorded."); loadExpenses(); loadOverview(); }
  catch (error) { notify(error.message, true); }
});
$("#listing-form").addEventListener("submit", async event => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const payload = Object.fromEntries(form.entries());
  payload.quantity = Number(payload.quantity);
  payload.pricePerUnit = Number(payload.pricePerUnit);
  try { await api("/market", { method: "POST", body: JSON.stringify(payload) }); event.currentTarget.reset(); notify("Your produce listing is live."); loadMarket(); loadOverview(); }
  catch (error) { notify(error.message, true); }
});
$("#refresh-market").addEventListener("click", loadMarket);
$("#tips-language").addEventListener("change", loadTips);
$("#tips-crop").addEventListener("change", loadTips);
$("#weather-form").addEventListener("submit", async event => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const params = new URLSearchParams({ lat: form.get("lat"), lon: form.get("lon") });
  $("#weather-results").textContent = "Loading forecast…";
  try {
    const data = await api(`/weather?${params}`);
    $("#weather-results").innerHTML = `<strong>${escapeHtml(data.location || "Farm forecast")}</strong><div class="forecast-grid">${data.forecast.map(item => `<div class="forecast-card"><strong>${new Date(item.time).toLocaleString()}</strong><span>${escapeHtml(item.description)}</span><strong>${item.temperatureC}°C</strong><span>Rain: ${item.rainfallMm} mm</span><span>Humidity: ${item.humidity}%</span></div>`).join("")}</div>`;
  } catch (error) { $("#weather-results").textContent = error.message; }
});
$("#menu-toggle").addEventListener("click", () => $(".desktop-nav").classList.toggle("open"));
restoreSession();
