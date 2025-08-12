// ===== Elements =====
const backendSel = document.getElementById("backend");
const baseInfo   = document.getElementById("base");
const listEl     = document.getElementById("list");
const inputEl    = document.getElementById("newTitle");
const addBtn     = document.getElementById("addBtn");
const envBadge   = document.getElementById("env");
const toastEl    = document.getElementById("toast");
const stateEl    = document.getElementById("state");
const countEl    = document.getElementById("count");

// ===== Helpers =====
const baseUrl = () => backendSel.value.replace(/\/$/,'') + "/api/todos";

function saveBackend(v){ localStorage.setItem("todo.backend", v); }
function loadBackend(){ return localStorage.getItem("todo.backend"); }

function setBusy(b){
  listEl.setAttribute("aria-busy", String(b));
  addBtn.disabled = b;
}

function showToast(msg, type="ok", timeout=2600){
  const t = document.createElement("div");
  t.className = `t ${type}`;
  t.textContent = msg;
  toastEl.appendChild(t);
  setTimeout(()=> t.remove(), timeout);
}

function showState(kind, html){
  stateEl.innerHTML = "";
  const box = document.createElement("div");
  box.className = kind;
  box.innerHTML = html;
  stateEl.appendChild(box);
}

function setEnvBadge(ok){
  envBadge.textContent = ok ? "Đã kết nối" : "Chưa kết nối";
  envBadge.style.borderColor = ok ? "rgba(16,185,129,.5)" : "var(--border)";
  envBadge.style.color = ok ? "var(--ok)" : "var(--muted)";
}

// Fetch with timeout + JSON guard
async function request(url, options={}, timeoutMs=8000){
  const ctrl = new AbortController();
  const id = setTimeout(()=> ctrl.abort(), timeoutMs);
  try{
    const res = await fetch(url, { ...options, signal: ctrl.signal });
    if(!res.ok) throw new Error(`${res.status} ${res.statusText}`);
    const text = await res.text();              // support 204
    try{ return text ? JSON.parse(text) : null; } catch { return text; }
  } finally{
    clearTimeout(id);
  }
}

// ===== Render =====
function renderList(items){
  listEl.innerHTML = "";
  if(!items || !items.length){
    showState("empty", "🫙 <b>Chưa có việc nào.</b><br>Nhập nội dung rồi bấm <b>Thêm</b> để bắt đầu.");
    countEl.textContent = "0 mục";
    return;
  }
  stateEl.innerHTML = "";
  countEl.textContent = `${items.length} mục`;

  items.forEach(t => {
    const li = document.createElement("li");
    li.className = "row" + (t.completed ? " done" : "");
    li.setAttribute("data-id", t.id);

    const left = document.createElement("div");
    left.className = "left";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = !!t.completed;
    checkbox.title = t.completed ? "Bỏ hoàn thành" : "Đánh dấu hoàn thành";
    checkbox.onchange = async () => { await toggleTodo(t.id); };

    const title = document.createElement("div");
    title.className = "title";
    title.textContent = `#${t.id} ${t.title}`;

    const badge = document.createElement("span");
    badge.className = "badge";
    badge.textContent = t.completed ? "Done" : "Open";

    left.append(checkbox, title, badge);

    const right = document.createElement("div");
    right.className = "actions";

    const toggleBtn = document.createElement("button");
    toggleBtn.className = "icon-btn";
    toggleBtn.innerText = t.completed ? "↩️ Undo" : "✅ Done";
    toggleBtn.onclick = () => toggleTodo(t.id);

    const delBtn = document.createElement("button");
    delBtn.className = "icon-btn";
    delBtn.innerText = "🗑️ Xóa";
    delBtn.onclick = async () => {
      const ok = confirm("Xóa công việc này?");
      if(!ok) return;
      try{
        await request(`${baseUrl()}/${t.id}`, { method: "DELETE" });
        showToast("Đã xóa");
        load();
      }catch(e){
        showToast("Xóa thất bại: " + e.message, "err");
      }
    };

    right.append(toggleBtn, delBtn);
    li.append(left, right);
    listEl.appendChild(li);
  });
}

// ===== API actions =====
async function load(){
  setBusy(true);
  listEl.innerHTML = "";
  showState("loading", `<div class="spinner" aria-hidden="true"></div> Đang tải…`);
  baseInfo.textContent = baseUrl();

  try{
    const data = await request(baseUrl());
    setEnvBadge(true);
    renderList(Array.isArray(data) ? data : []);
  }catch(e){
    setEnvBadge(false);
    renderList([]); // clear
    showState("error", `❌ <b>Lỗi gọi API</b><br><small>${e.message}</small><br><button class="btn" id="retry">Thử lại</button>`);
    document.getElementById("retry")?.addEventListener("click", load);
  }finally{
    setBusy(false);
  }
}

async function addTodo(title){
  if(!title.trim()) return;
  addBtn.disabled = true;
  try{
    await request(baseUrl(), {
      method: "POST",
      headers: { "Content-Type":"application/json" },
      body: JSON.stringify({ title })
    });
    inputEl.value = "";
    showToast("Đã thêm", "ok");
    load();
  }catch(e){
    showToast("Thêm thất bại: " + e.message, "err");
  }finally{
    addBtn.disabled = false;
  }
}

async function toggleTodo(id){
  try{
    await request(`${baseUrl()}/${id}/toggle`, { method:"POST" });
    load();
  }catch(e){
    showToast("Không thể cập nhật: " + e.message, "err");
  }
}

// ===== Events =====
backendSel.addEventListener("change", () => {
  saveBackend(backendSel.value);
  load();
});

addBtn.addEventListener("click", () => addTodo(inputEl.value));
inputEl.addEventListener("keydown", (e) => {
  if(e.key === "Enter" && !e.shiftKey){
    e.preventDefault();
    addTodo(inputEl.value);
  }
});

// ===== Init =====
(function init(){
  const saved = loadBackend();
  if(saved) backendSel.value = saved;
  baseInfo.textContent = baseUrl();
  load();
})();
