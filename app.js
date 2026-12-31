const STORAGE_KEY = "medsafe_inventory_v1";
const CHECKLIST_KEY = "medsafe_checklist_v1";

function offsetDate(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split("T")[0];
}

const DEFAULT_MEDS = [
  { id: "m1", name: "Paracetamol 500mg", category: "Tablet", qty: 15, storage: "Study Desk Box", expiry: offsetDate(120), disposed: false },
  { id: "m2", name: "Cough Syrup (Honey)", category: "Syrup", qty: 1, storage: "Kitchen Cabinet", expiry: offsetDate(-12), disposed: false },
  { id: "m3", name: "Lubricating Eye Drops", category: "Drops", qty: 1, storage: "Nightstand", expiry: offsetDate(14), disposed: false },
  { id: "m4", name: "Antiseptic Cream", category: "Ointment", qty: 1, storage: "First Aid Kit", expiry: offsetDate(55), disposed: false },
  { id: "m5", name: "Vitamin D3 Capsules", category: "Supplement", qty: 30, storage: "Dry Shelf", expiry: offsetDate(210), disposed: false }
];

const CHECKLIST_ITEMS = [
  "Keep all medicines out of reach of children and pets.",
  "Store tablets away from bathroom humidity and direct sunlight.",
  "Check expiry dates every 3 months.",
  "Keep medicines in their original labeled packaging.",
  "Never share prescription medicines with others."
];

let medicines = JSON.parse(localStorage.getItem(STORAGE_KEY)) || DEFAULT_MEDS;
let checklistState = JSON.parse(localStorage.getItem(CHECKLIST_KEY)) || {};

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(medicines));
}

function daysUntil(dateStr) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(dateStr + "T00:00:00");
  return Math.round((target - today) / (1000 * 60 * 60 * 24));
}

function getStatus(med) {
  if (med.disposed) return "disposed";
  const diff = daysUntil(med.expiry);
  if (diff < 0) return "expired";
  if (diff <= 30) return "soon";
  return "safe";
}

function statusBadge(status) {
  const map = {
    safe: { text: "Safe", cls: "badge-safe" },
    soon: { text: "Expiring Soon", cls: "badge-soon" },
    expired: { text: "Expired", cls: "badge-expired" },
    disposed: { text: "Disposed", cls: "badge-disposed" }
  };
  const info = map[status];
  return `<span class="px-2.5 py-1 rounded-full text-xs font-semibold ${info.cls}">${info.text}</span>`;
}

function showToast(msg) {
  const toast = document.getElementById("toast");
  toast.textContent = msg;
  toast.classList.remove("opacity-0");
  setTimeout(() => toast.classList.add("opacity-0"), 2200);
}

// Navigation
const PAGE_META = {
  dashboard: ["Dashboard Overview", "Monitor stock health and catch expiring medicines early."],
  cabinet: ["Medicine Cabinet", "Search, filter, edit, and manage all stored medicines."],
  timeline: ["Expiry Timeline", "Chronological view of upcoming and overdue expiry dates."],
  awareness: ["Awareness & Safe Disposal", "Best practices for storage, expiry safety, and disposal."]
};

document.querySelectorAll(".nav-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    const tab = btn.dataset.tab;
    document.querySelectorAll(".nav-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    document.querySelectorAll(".tab-view").forEach(v => v.classList.add("hidden"));
    document.getElementById(`view-${tab}`).classList.remove("hidden");
    document.getElementById("page-title").textContent = PAGE_META[tab][0];
    document.getElementById("page-subtitle").textContent = PAGE_META[tab][1];
  });
});

// Render Dashboard
function renderDashboard() {
  const active = medicines.filter(m => !m.disposed);
  const safe = active.filter(m => getStatus(m) === "safe");
  const soon = active.filter(m => getStatus(m) === "soon");
  const expired = active.filter(m => getStatus(m) === "expired");
  const urgentCount = soon.length + expired.length;

  document.getElementById("kpi-total").textContent = active.length;
  document.getElementById("kpi-safe").textContent = safe.length;
  document.getElementById("kpi-soon").textContent = soon.length;
  document.getElementById("kpi-expired").textContent = expired.length;

  const badge = document.getElementById("sidebar-alert-badge");
  const pill = document.getElementById("header-alert-pill");
  if (urgentCount > 0) {
    badge.textContent = urgentCount;
    badge.classList.remove("hidden");
    pill.textContent = `${urgentCount} Urgent Alert${urgentCount > 1 ? "s" : ""}`;
    pill.classList.remove("hidden");
  } else {
    badge.classList.add("hidden");
    pill.classList.add("hidden");
  }

  // Urgent banners
  const banners = document.getElementById("urgent-banners");
  banners.innerHTML = "";
  expired.forEach(m => {
    banners.innerHTML += `
      <div class="bg-rose-50 border border-rose-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p class="text-sm font-bold text-rose-800">Expired: ${m.name}</p>
          <p class="text-xs text-rose-700">Expired ${Math.abs(daysUntil(m.expiry))} days ago (${m.expiry}). Do not use.</p>
        </div>
        <button onclick="markDisposed('${m.id}')" class="px-3 py-1.5 text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white rounded-lg">Mark Disposed</button>
      </div>`;
  });

  // Health bar
  const total = active.length || 1;
  const pSafe = (safe.length / total) * 100;
  const pSoon = (soon.length / total) * 100;
  const pExp = (expired.length / total) * 100;

  document.getElementById("health-bar").innerHTML = `
    <div style="width:${pSafe}%" class="bg-emerald-500 transition-all"></div>
    <div style="width:${pSoon}%" class="bg-amber-400 transition-all"></div>
    <div style="width:${pExp}%" class="bg-rose-500 transition-all"></div>
  `;
  document.getElementById("health-legend").innerHTML = `
    <span>🟢 Safe (${Math.round(pSafe)}%)</span>
    <span>🟡 Expiring Soon (${Math.round(pSoon)}%)</span>
    <span>🔴 Expired (${Math.round(pExp)}%)</span>
  `;

  // Category bars
  const cats = {};
  active.forEach(m => { cats[m.category] = (cats[m.category] || 0) + 1; });
  const catContainer = document.getElementById("category-bars");
  catContainer.innerHTML = Object.entries(cats).map(([cat, count]) => {
    const pct = (count / total) * 100;
    return `
      <div>
        <div class="flex justify-between text-xs font-medium text-slate-700 mb-1">
          <span>${cat}</span><span>${count}</span>
        </div>
        <div class="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
          <div style="width:${pct}%" class="h-full bg-teal-500 rounded-full"></div>
        </div>
      </div>`;
  }).join("") || `<p class="text-xs text-slate-500">No active medicines yet.</p>`;
}

// Render Cabinet
function renderCabinet() {
  const query = document.getElementById("search-input").value.toLowerCase();
  const statusFilter = document.getElementById("filter-status").value;
  const catFilter = document.getElementById("filter-category").value;
  const sortBy = document.getElementById("sort-by").value;

  let filtered = medicines.filter(m => {
    const matchQ = m.name.toLowerCase().includes(query) || (m.storage || "").toLowerCase().includes(query);
    const matchS = statusFilter === "all" || getStatus(m) === statusFilter;
    const matchC = catFilter === "all" || m.category === catFilter;
    return matchQ && matchS && matchC;
  });

  filtered.sort((a, b) => {
    if (sortBy === "expiry-asc") return new Date(a.expiry) - new Date(b.expiry);
    if (sortBy === "expiry-desc") return new Date(b.expiry) - new Date(a.expiry);
    if (sortBy === "name-asc") return a.name.localeCompare(b.name);
    if (sortBy === "qty-desc") return b.qty - a.qty;
    return 0;
  });

  const tbody = document.getElementById("cabinet-tbody");
  const empty = document.getElementById("cabinet-empty");

  if (filtered.length === 0) {
    tbody.innerHTML = "";
    empty.classList.remove("hidden");
    return;
  }
  empty.classList.add("hidden");

  tbody.innerHTML = filtered.map(m => {
    const st = getStatus(m);
    return `
      <tr class="hover:bg-slate-50">
        <td class="px-4 py-3 font-medium text-slate-900">${m.name}</td>
        <td class="px-4 py-3 text-slate-600">${m.category}</td>
        <td class="px-4 py-3 text-slate-600">${m.qty}</td>
        <td class="px-4 py-3 text-slate-600">${m.storage || "—"}</td>
        <td class="px-4 py-3 text-slate-600">${m.expiry}</td>
        <td class="px-4 py-3">${statusBadge(st)}</td>
        <td class="px-4 py-3 text-right space-x-2 whitespace-nowrap">
          ${!m.disposed ? `<button onclick="markDisposed('${m.id}')" class="text-xs font-medium text-amber-700 hover:underline">Dispose</button>` : ""}
          <button onclick="openEditModal('${m.id}')" class="text-xs font-medium text-teal-700 hover:underline">Edit</button>
          <button onclick="deleteMed('${m.id}')" class="text-xs font-medium text-rose-600 hover:underline">Delete</button>
        </td>
      </tr>`;
  }).join("");
}

// Render Timeline
function renderTimeline() {
  const active = medicines.filter(m => !m.disposed);
  const groups = [
    { title: "Overdue / Expired", color: "rose", items: active.filter(m => daysUntil(m.expiry) < 0) },
    { title: "Next 30 Days", color: "amber", items: active.filter(m => { const d = daysUntil(m.expiry); return d >= 0 && d <= 30; }) },
    { title: "Next 90 Days", color: "sky", items: active.filter(m => { const d = daysUntil(m.expiry); return d > 30 && d <= 90; }) },
    { title: "Later (> 90 Days)", color: "emerald", items: active.filter(m => daysUntil(m.expiry) > 90) }
  ];

  const container = document.getElementById("timeline-container");
  container.innerHTML = groups.map(g => `
    <div class="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
      <h3 class="font-bold text-slate-900 mb-3">${g.title} <span class="text-xs font-normal text-slate-500">(${g.items.length})</span></h3>
      ${g.items.length === 0 ? `<p class="text-xs text-slate-400">No medicines in this window.</p>` : `
        <div class="space-y-2">
          ${g.items.map(m => `
            <div class="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-100">
              <div>
                <p class="text-sm font-semibold text-slate-800">${m.name}</p>
                <p class="text-xs text-slate-500">${m.category} • ${m.storage || "No storage noted"}</p>
              </div>
              <span class="text-xs font-semibold text-slate-700">${m.expiry}</span>
            </div>`).join("")}
        </div>
      `}
    </div>
  `).join("");
}

// Render Checklist
function renderChecklist() {
  const el = document.getElementById("safety-checklist");
  el.innerHTML = CHECKLIST_ITEMS.map((item, i) => `
    <label class="flex items-center gap-3 p-2.5 rounded-lg hover:bg-slate-50 cursor-pointer">
      <input type="checkbox" ${checklistState[i] ? "checked" : ""} onchange="toggleCheck(${i}, this.checked)" class="w-4 h-4 accent-teal-600" />
      <span class="text-sm ${checklistState[i] ? "line-through text-slate-400" : "text-slate-700"}">${item}</span>
    </label>
  `).join("");
}

window.toggleCheck = (i, val) => {
  checklistState[i] = val;
  localStorage.setItem(CHECKLIST_KEY, JSON.stringify(checklistState));
  renderChecklist();
};

// CRUD Actions
window.markDisposed = (id) => {
  const med = medicines.find(m => m.id === id);
  if (med) {
    med.disposed = true;
    saveData();
    renderAll();
    showToast(`${med.name} marked as disposed.`);
  }
};

window.deleteMed = (id) => {
  medicines = medicines.filter(m => m.id !== id);
  saveData();
  renderAll();
  showToast("Medicine removed.");
};

const modal = document.getElementById("med-modal");
const form = document.getElementById("med-form");

function openModal() {
  modal.classList.remove("hidden");
  modal.classList.add("flex");
}

function closeModal() {
  modal.classList.add("hidden");
  modal.classList.remove("flex");
  form.reset();
  document.getElementById("med-id").value = "";
}

document.getElementById("open-add-modal-btn").addEventListener("click", () => {
  document.getElementById("modal-title").textContent = "Add Medicine";
  openModal();
});

document.getElementById("close-modal-btn").addEventListener("click", closeModal);
document.getElementById("cancel-modal-btn").addEventListener("click", closeModal);

window.openEditModal = (id) => {
  const med = medicines.find(m => m.id === id);
  if (!med) return;
  document.getElementById("modal-title").textContent = "Edit Medicine";
  document.getElementById("med-id").value = med.id;
  document.getElementById("med-name").value = med.name;
  document.getElementById("med-category").value = med.category;
  document.getElementById("med-qty").value = med.qty;
  document.getElementById("med-expiry").value = med.expiry;
  document.getElementById("med-storage").value = med.storage || "";
  openModal();
};

form.addEventListener("submit", e => {
  e.preventDefault();
  const id = document.getElementById("med-id").value;
  const payload = {
    id: id || "m" + Date.now(),
    name: document.getElementById("med-name").value.trim(),
    category: document.getElementById("med-category").value,
    qty: parseInt(document.getElementById("med-qty").value, 10),
    expiry: document.getElementById("med-expiry").value,
    storage: document.getElementById("med-storage").value.trim(),
    disposed: false
  };

  if (id) {
    const idx = medicines.findIndex(m => m.id === id);
    if (idx !== -1) medicines[idx] = { ...medicines[idx], ...payload };
    showToast("Medicine updated.");
  } else {
    medicines.push(payload);
    showToast("Medicine added.");
  }

  saveData();
  closeModal();
  renderAll();
});

["search-input", "filter-status", "filter-category", "sort-by"].forEach(id => {
  document.getElementById(id).addEventListener("input", renderCabinet);
});

function renderAll() {
  renderDashboard();
  renderCabinet();
  renderTimeline();
  renderChecklist();
}

renderAll();
