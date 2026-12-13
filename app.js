const STORAGE_KEYS = {
  AUTH: "davomad_uz_auth_v1",
  STUDENTS: "davomad_uz_students_v1",
  RECORDS: "davomad_uz_records_v1"
};

const DEFAULT_STUDENTS = [
  "Begmirzayev Azizbek",
  "Usmonaliyev Rustambek",
  "Davlatmirzayev Javohir",
  "Abdugaffarov Jamoliddin",
  "Nomanov Azizbek"
];

const DEMO_CREDENTIALS = {
  user: "admin",
  pass: "davomad2026"
};

const loginView = document.getElementById("loginView");
const appView = document.getElementById("appView");
const loginForm = document.getElementById("loginForm");
const datePicker = document.getElementById("datePicker");
const searchInput = document.getElementById("searchInput");
const addStudentForm = document.getElementById("addStudentForm");
const newStudentName = document.getElementById("newStudentName");
const studentTableBody = document.getElementById("studentTableBody");
const exportCsvBtn = document.getElementById("exportCsvBtn");
const resetDayBtn = document.getElementById("resetDayBtn");
const logoutBtn = document.getElementById("logoutBtn");

function todayISO() {
  return new Date().toISOString().split("T")[0];
}

function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveJSON(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

let students = loadJSON(STORAGE_KEYS.STUDENTS, DEFAULT_STUDENTS);
let records = loadJSON(STORAGE_KEYS.RECORDS, {});

function ensureDateBucket(dateStr) {
  if (!records[dateStr]) {
    records[dateStr] = {};
  }
  students.forEach((name) => {
    if (!records[dateStr][name]) {
      records[dateStr][name] = { status: "NONE", note: "" };
    }
  });
  saveJSON(STORAGE_KEYS.RECORDS, records);
}

function setStatus(studentName, status) {
  const dateStr = datePicker.value;
  ensureDateBucket(dateStr);
  const current = records[dateStr][studentName].status;
  records[dateStr][studentName].status = current === status ? "NONE" : status;
  saveJSON(STORAGE_KEYS.RECORDS, records);
  render();
}

function setNote(studentName, note) {
  const dateStr = datePicker.value;
  ensureDateBucket(dateStr);
  records[dateStr][studentName].note = note;
  saveJSON(STORAGE_KEYS.RECORDS, records);
  updateStats();
}

function updateStats() {
  const dateStr = datePicker.value;
  const dayMap = records[dateStr] || {};

  let present = 0;
  let late = 0;
  let absent = 0;

  students.forEach((name) => {
    const st = dayMap[name]?.status || "NONE";
    if (st === "K") present++;
    else if (st === "KC") late++;
    else if (st === "S" || st === "SB") absent++;
  });

  document.getElementById("statTotal").textContent = students.length;
  document.getElementById("statPresent").textContent = present;
  document.getElementById("statLate").textContent = late;
  document.getElementById("statAbsent").textContent = absent;
}

function render() {
  const dateStr = datePicker.value || todayISO();
  datePicker.value = dateStr;
  ensureDateBucket(dateStr);

  const query = searchInput.value.trim().toLowerCase();
  const dayMap = records[dateStr];
  const filtered = students.filter((s) => s.toLowerCase().includes(query));

  studentTableBody.innerHTML = "";

  filtered.forEach((name, idx) => {
    const entry = dayMap[name] || { status: "NONE", note: "" };
    const tr = document.createElement("tr");

    const statusLabel = {
      K: "Keldi",
      KC: "Kechikdi",
      S: "Sababli",
      SB: "Sababsiz",
      NONE: "Belgilanmagan"
    }[entry.status];

    tr.innerHTML = `
      <td>${idx + 1}</td>
      <td><strong>${escapeHTML(name)}</strong></td>
      <td><span class="pill pill-${entry.status}">${statusLabel}</span></td>
      <td>
        <input
          type="text"
          class="note-input"
          value="${escapeAttr(entry.note)}"
          placeholder="Masalan: kechikdi / kasal"
        />
      </td>
      <td>
        <div class="status-btns">
          <button type="button" class="status-btn ${entry.status === "K" ? "active-K" : ""}" data-st="K">K</button>
          <button type="button" class="status-btn ${entry.status === "KC" ? "active-KC" : ""}" data-st="KC">KC</button>
          <button type="button" class="status-btn ${entry.status === "S" ? "active-S" : ""}" data-st="S">S</button>
          <button type="button" class="status-btn ${entry.status === "SB" ? "active-SB" : ""}" data-st="SB">SB</button>
        </div>
      </td>
    `;

    tr.querySelectorAll(".status-btn").forEach((btn) => {
      btn.addEventListener("click", () => setStatus(name, btn.dataset.st));
    });

    const noteEl = tr.querySelector(".note-input");
    noteEl.addEventListener("input", (e) => setNote(name, e.target.value));

    studentTableBody.appendChild(tr);
  });

  updateStats();
}

function exportCSV() {
  const dateStr = datePicker.value;
  ensureDateBucket(dateStr);
  const dayMap = records[dateStr];

  const rows = [
    ["Sana", "Sinf", "O'quvchi", "Holat", "Izoh"].join(",")
  ];

  students.forEach((name) => {
    const item = dayMap[name] || { status: "NONE", note: "" };
    rows.push([
      dateStr,
      "9-J",
      `"${name.replace(/"/g, '""')}"`,
      item.status,
      `"${(item.note || "").replace(/"/g, '""')}"`
    ].join(","));
  });

  const blob = new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `davomad-9j-${dateStr}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function escapeHTML(str) {
  return str.replace(/[&<>"']/g, (m) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[m]));
}

function escapeAttr(str) {
  return (str || "").replace(/"/g, "&quot;");
}

function syncAuthView() {
  const isLoggedIn = localStorage.getItem(STORAGE_KEYS.AUTH) === "true";
  loginView.classList.toggle("hidden", isLoggedIn);
  appView.classList.toggle("hidden", !isLoggedIn);
  if (isLoggedIn) {
    if (!datePicker.value) datePicker.value = todayISO();
    render();
  }
}

loginForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const u = document.getElementById("loginUser").value.trim();
  const p = document.getElementById("loginPass").value;
  if (u === DEMO_CREDENTIALS.user && p === DEMO_CREDENTIALS.pass) {
    localStorage.setItem(STORAGE_KEYS.AUTH, "true");
    syncAuthView();
  } else {
    alert("Login yoki parol noto‘g‘ri!");
  }
});

logoutBtn.addEventListener("click", () => {
  localStorage.removeItem(STORAGE_KEYS.AUTH);
  syncAuthView();
});

datePicker.addEventListener("change", render);
searchInput.addEventListener("input", render);

addStudentForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const fullName = newStudentName.value.trim();
  if (!fullName) return;
  if (!students.includes(fullName)) {
    students.push(fullName);
    saveJSON(STORAGE_KEYS.STUDENTS, students);
  }
  newStudentName.value = "";
  render();
});

resetDayBtn.addEventListener("click", () => {
  const dateStr = datePicker.value;
  if (!confirm(`${dateStr} sanasi davomatini tozalamoqchimisiz?`)) return;
  delete records[dateStr];
  saveJSON(STORAGE_KEYS.RECORDS, records);
  render();
});

exportCsvBtn.addEventListener("click", exportCSV);

syncAuthView();
