(function() {
  "use strict";

  const VERSION = "9.5-pwa";

  const BASE_DAYS = [
    { title: "Понедельник", short: "Пн", lessons: [
      ["Разговоры о важном", "—", "1.6", 0],
      ["Алгебра", "13:30–14:10", "0.6", 1],
      ["Физика", "14:15–14:55", "2.4", 2],
      ["Русский язык", "15:00–15:40", "0.3", 3],
      ["Английский язык", "15:50–16:30", "0.1", 4],
      ["Вероятность и статистика", "16:35–17:15", "0.6", 5],
      ["Литература", "17:20–18:00", "0.3", 6]
    ]},
    { title: "Вторник", short: "Вт", lessons: [
      ["Чеченский язык", "13:30–14:10", "0.5", 1],
      ["Английский язык", "14:15–14:55", "0.1", 2],
      ["Алгебра", "15:00–15:40", "3.5", 3],
      ["Геометрия", "15:50–16:30", "3.5", 4],
      ["Информатика", "16:35–17:15", "3.6", 5],
      ["Труд (технология)", "17:20–18:00", "3.9", 6],
      ["История", "18:05–18:45", "0.6", 7]
    ]},
    { title: "Среда", short: "Ср", lessons: [
      ["Химия", "13:30–14:10", "3.4", 1],
      ["История", "14:15–14:55", "0.6", 2],
      ["Алгебра", "15:00–15:40", "2.4", 3],
      ["Биология", "15:50–16:30", "3.5", 4],
      ["Музыка", "16:35–17:15", "0.4", 5],
      ["Чеченская литература", "17:20–18:00", "0.5", 6],
      ["Литература", "18:05–18:45", "0.5", 7]
    ]},
    { title: "Четверг", short: "Чт", lessons: [
      ["Россия — мои горизонты", "—", "1.6", 0],
      ["Геометрия", "13:30–14:10", "3.5", 1],
      ["Химия", "14:15–14:55", "3.4", 2],
      ["Чеченский язык", "15:00–15:40", "0.5", 3],
      ["География", "15:50–16:30", "3.3", 4],
      ["Физика", "16:35–17:15", "2.4", 5],
      ["История", "17:20–18:00", "0.6", 6],
      ["Русский язык", "18:05–18:45", "0.3", 7]
    ]},
    { title: "Пятница", short: "Пт", lessons: [
      ["Биология", "13:30–14:10", "3.5", 1],
      ["География", "14:15–14:55", "3.3", 2],
      ["Русский язык", "15:00–15:40", "0.3", 3],
      ["Чеченская литература", "15:50–16:30", "0.5", 4],
      ["ОБЗР", "16:35–17:15", "2.4", 5],
      ["Физкультура", "17:20–18:00", "ЗАЛ", 6]
    ]},
    { title: "Суббота", short: "Сб", lessons: [] },
    { title: "Воскресенье", short: "Вс", lessons: [] }
  ];

  const ALL_SUBJECTS = (function() {
    const seen = {}, out = [];
    BASE_DAYS.forEach(d => d.lessons.forEach(l => {
      if (!seen[l[0]]) { seen[l[0]] = true; out.push(l[0]); }
    }));
    return out;
  })();

  const DEFAULT_LESSON_TIMES = ["13:30–14:10","14:15–14:55","15:00–15:40","15:50–16:30","16:35–17:15","17:20–18:00","18:05–18:45"];

  const SUBJECT_COLORS = {
    "алгебра": "#4f8ff7", "геометрия": "#4f8ff7", "математика": "#4f8ff7", "вероятность": "#4f8ff7",
    "физика": "#a76bf0", "химия": "#a76bf0",
    "русский": "#f08a5d", "литература": "#f08a5d", "чеченская литература": "#f08a5d",
    "английский": "#39c99b", "чеченский": "#39c99b",
    "история": "#d4a24a", "география": "#d4a24a",
    "биология": "#4fbf6a",
    "информатика": "#3fb6d4",
    "музыка": "#d46fb0",
    "труд": "#b08a5d", "технология": "#b08a5d",
    "физкультура": "#5dd47a",
    "обзр": "#c45d5d",
    "разговоры": "#7a8fd4", "горизонты": "#7a8fd4"
  };

  function getSubjectColor(subject, custom) {
    if (custom) return custom;
    const s = subject.toLowerCase();
    for (const k in SUBJECT_COLORS) if (s.includes(k)) return SUBJECT_COLORS[k];
    return "#5a8fd0";
  }

  const LS_KEY = "SCHEDULE_PWA_DATA";

  function loadAppData() {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (!raw) return { users: {}, currentUser: null, homework: {}, homeworkDone: {}, customSchedule: null, customScheduleName: "", activeProfile: "base" };
      const data = JSON.parse(raw);
      if (!data.users) data.users = {};
      if (!data.homework) data.homework = {};
      if (!data.homeworkDone) data.homeworkDone = {};
      if (!("currentUser" in data)) data.currentUser = null;
      if (!data.customSchedule) data.customSchedule = null;
      if (!("customScheduleName" in data)) data.customScheduleName = "";
      if (!data.activeProfile) data.activeProfile = "base";
      return data;
    } catch(e) {
      return { users: {}, currentUser: null, homework: {}, homeworkDone: {}, customSchedule: null, customScheduleName: "", activeProfile: "base" };
    }
  }
  function saveAppData(data) {
    try { localStorage.setItem(LS_KEY, JSON.stringify(data)); } catch(e) {}
  }

  let APP_DATA = loadAppData();
  let currentUser = null;
  let hwContext = null;
  let activeProfile = APP_DATA.activeProfile || "base";
  let currentDayForEdit = -1;
  let pendingSubjects = {};
  let tempLessons = [];
  let editLessonIdx = -1;
  let nameModalMode = "new";

  const DEFAULT_SETTINGS = { theme: "dark", accent: "blue", accentCustom: "", bg: "default", snow: true, hidePast: false, swipe: true, showTodayBtn: true, animations: true, reminders: 0, vibrate: true, eventDate: "", eventName: "" };
  let settings = {};

  function getDefaultSettings() { return Object.assign({}, DEFAULT_SETTINGS); }
  function loadUserSettings() {
    if (!currentUser) { settings = getDefaultSettings(); return; }
    const user = APP_DATA.users[currentUser.login];
    if (user && user.settings) {
      settings = {};
      for (const k in DEFAULT_SETTINGS) settings[k] = (k in user.settings) ? user.settings[k] : DEFAULT_SETTINGS[k];
    } else settings = getDefaultSettings();
  }
  function saveUserSettings() {
    if (!currentUser) return;
    if (APP_DATA.users[currentUser.login]) {
      APP_DATA.users[currentUser.login].settings = settings;
      saveAppData(APP_DATA);
    }
  }

  function $(id) { return document.getElementById(id); }
  function pad2(n) { const s = String(n); return s.length < 2 ? "0" + s : s; }
  function fmtTime(m) { return pad2(Math.floor(m/60)) + ":" + pad2(m%60); }
  function parseTimeRange(s) {
    if (!s || s === "—") return null;
    const m = String(s).match(/\d{1,2}:\d{2}/g);
    if (!m || m.length < 2) return null;
    const toMin = t => { const p = t.split(":"); return parseInt(p[0],10)*60 + parseInt(p[1],10); };
    return { start: toMin(m[0]), end: toMin(m[1]) };
  }
  function isValidTimeRange(s) {
    const r = parseTimeRange(s);
    return !!r && r.start < r.end && r.start >= 0 && r.end <= 24*60;
  }
  function getIcon(subject) {
    const s = subject.toLowerCase();
    if (s.includes("алгебра") || s.includes("геометрия")) return "📐";
    if (s.includes("физика") || s.includes("химия")) return "⚗️";
    if (s.includes("русский") || s.includes("литература")) return "📖";
    if (s.includes("английский") || s.includes("чеченский")) return "🌐";
    if (s.includes("физкультура")) return "⚽";
    if (s.includes("история")) return "🏛️";
    if (s.includes("биология") || s.includes("география")) return "🌍";
    if (s.includes("информатика")) return "💻";
    if (s.includes("музыка")) return "🎵";
    if (s.includes("труд") || s.includes("технология")) return "🔨";
    if (s.includes("обзр")) return "🛡️";
    if (s.includes("разговоры") || s.includes("горизонты")) return "💬";
    return "📚";
  }
  function getDayState(day, now) {
    if (!day || !Array.isArray(day.lessons) || day.lessons.length === 0) return {type:"empty"};
    const mins = now.getHours()*60 + now.getMinutes();
    const timed = [];
    day.lessons.forEach((l, i) => {
      const t = parseTimeRange(l[1]);
      if (t) timed.push({l, i, start: t.start, end: t.end});
    });
    if (timed.length === 0) return {type:"empty"};
    for (let j = 0; j < timed.length; j++) {
      if (mins >= timed[j].start && mins < timed[j].end)
        return {type:"lesson", current: timed[j], next: timed[j+1] || null, endTime: timed[j].end, remaining: timed[j].end - mins, total: timed[j].end - timed[j].start};
    }
    for (let k = 0; k < timed.length - 1; k++) {
      if (mins >= timed[k].end && mins < timed[k+1].start)
        return {type:"break", current: timed[k], next: timed[k+1], endTime: timed[k+1].start, remaining: timed[k+1].start - mins, total: timed[k+1].start - timed[k].end};
    }
    for (let m = 0; m < timed.length; m++) {
      if (mins < timed[m].start)
        return {type:"before", next: timed[m], endTime: timed[m].start, remaining: timed[m].start - mins};
    }
    return {type:"after"};
  }
  function isValidSchedule(s) {
    if (!Array.isArray(s) || s.length !== 7) return false;
    let total = 0;
    for (const d of s) {
      if (!d || typeof d !== "object") return false;
      if (!Array.isArray(d.lessons)) return false;
      if (typeof d.title !== "string" || typeof d.short !== "string") return false;
      total += d.lessons.length;
    }
    return total > 0;
  }

  if (APP_DATA.customSchedule && !isValidSchedule(APP_DATA.customSchedule)) {
    APP_DATA.customSchedule = null; APP_DATA.customScheduleName = "";
    saveAppData(APP_DATA);
  }

  let days = APP_DATA.customSchedule || BASE_DAYS;
  let now = new Date();
  let weekdayIndex = (now.getDay() + 6) % 7;
  let isWeekend = weekdayIndex >= 5;
  let defaultIndex = weekdayIndex;
  let index = defaultIndex;

  function persist() { saveAppData(APP_DATA); }

  function showToast(message, type) {
    const container = $("toast-container");
    const toast = document.createElement("div");
    toast.className = "toast" + (type === "error" ? " error" : "");
    const icon = document.createElement("span");
    icon.className = "toast-icon";
    icon.textContent = type === "error" ? "⚠️" : "✅";
    const msg = document.createElement("span");
    msg.textContent = message;
    toast.appendChild(icon); toast.appendChild(msg);
    container.appendChild(toast);
    setTimeout(() => toast.classList.add("show"), 50);
    setTimeout(() => {
      toast.classList.remove("show");
      setTimeout(() => { if (toast.parentNode) toast.parentNode.removeChild(toast); }, 400);
    }, 3500);
  }

  function hashPassword(pwd) {
    let hash = 0;
    for (let i = 0; i < pwd.length; i++) {
      hash = ((hash << 5) - hash) + pwd.charCodeAt(i);
      hash = hash & hash;
    }
    return "h" + Math.abs(hash).toString(36);
  }

  function doRegister() {
    const fn = $("regFirstName").value.trim();
    const ln = $("regLastName").value.trim();
    const pwd = $("regPassword").value;
    const pwd2 = $("regPassword2").value;
    const err = $("registerError");
    err.textContent = "";
    if (fn.length < 2) { err.textContent = "Имя должно быть от 2 символов"; return; }
    if (ln.length < 2) { err.textContent = "Фамилия должна быть от 2 символов"; return; }
    if (pwd.length < 4) { err.textContent = "Пароль должен быть от 4 символов"; return; }
    if (pwd !== pwd2) { err.textContent = "Пароли не совпадают"; return; }
    const login = (fn + "_" + ln).toLowerCase().replace(/\s+/g, "_");
    if (APP_DATA.users[login]) { err.textContent = "Пользователь уже существует"; return; }
    APP_DATA.users[login] = {
      firstName: fn, lastName: ln, password: hashPassword(pwd),
      settings: getDefaultSettings(),
      avatar: ((fn[0] || "") + (ln[0] || "")).toUpperCase()
    };
    APP_DATA.currentUser = login;
    if (!APP_DATA.homework[login]) APP_DATA.homework[login] = {};
    if (!APP_DATA.homeworkDone[login]) APP_DATA.homeworkDone[login] = {};
    persist();
    currentUser = { login, firstName: fn, lastName: ln };
    enterApp();
    setTimeout(() => showToast("Вы успешно создали аккаунт!"), 300);
  }

  function doLogin() {
    const name = $("loginName").value.trim();
    const pwd = $("loginPassword").value;
    const err = $("loginError");
    err.textContent = "";
    if (!name || !pwd) { err.textContent = "Заполните все поля"; return; }
    const login = name.toLowerCase().replace(/\s+/g, "_");
    const user = APP_DATA.users[login];
    if (!user) { err.textContent = "Пользователь не найден"; return; }
    if (user.password !== hashPassword(pwd)) { err.textContent = "Неверный пароль"; return; }
    APP_DATA.currentUser = login;
    if (!APP_DATA.homework[login]) APP_DATA.homework[login] = {};
    if (!APP_DATA.homeworkDone[login]) APP_DATA.homeworkDone[login] = {};
    persist();
    currentUser = { login, firstName: user.firstName, lastName: user.lastName };
    enterApp();
    setTimeout(() => showToast("Вы успешно авторизовались!"), 300);
  }

  function doLogout() {
    if (!confirm("Выйти из аккаунта?")) return;
    APP_DATA.currentUser = null;
    persist();
    currentUser = null;
    $("app").classList.remove("visible");
    $("auth-screen").classList.remove("hidden");
    $("loginName").value = ""; $("loginPassword").value = "";
    closeSettings();
  }

  function switchAuthTab(tab) {
    const isLogin = tab === "login";
    $("tabLogin").classList.toggle("active", isLogin);
    $("tabRegister").classList.toggle("active", !isLogin);
    $("loginForm").style.display = isLogin ? "block" : "none";
    $("registerForm").style.display = isLogin ? "none" : "block";
    $("loginError").textContent = ""; $("registerError").textContent = "";
  }

  function showProfilePicker() {
    closeSettings();
    renderProfilePicker();
    $("profile-picker").classList.add("open");
    $("app").classList.remove("visible");
  }
  function hideProfilePicker() { $("profile-picker").classList.remove("open"); }
  function renderProfilePicker() {
    const grid = $("ppGrid");
    grid.innerHTML = "";
    const baseCard = document.createElement("div");
    baseCard.className = "pp-card";
    baseCard.innerHTML = '<div class="icon">📘</div><div class="name">Обычный</div><div class="desc">Стандартное расписание</div>';
    baseCard.addEventListener("click", () => selectProfile("base"));
    grid.appendChild(baseCard);
    if (APP_DATA.customSchedule && APP_DATA.customScheduleName) {
      const customCard = document.createElement("div");
      customCard.className = "pp-card";
      const icon = document.createElement("div"); icon.className = "icon"; icon.textContent = "✏️";
      const name = document.createElement("div"); name.className = "name"; name.textContent = APP_DATA.customScheduleName;
      const desc = document.createElement("div"); desc.className = "desc"; desc.textContent = "Своё расписание";
      customCard.appendChild(icon); customCard.appendChild(name); customCard.appendChild(desc);
      customCard.addEventListener("click", () => selectProfile("custom"));
      grid.appendChild(customCard);
      const newCard = document.createElement("div");
      newCard.className = "pp-card plus";
      newCard.innerHTML = '<div class="icon">＋</div><div class="name">Новое</div><div class="desc">Заменить своё</div>';
      newCard.addEventListener("click", () => promptNewCustomName());
      grid.appendChild(newCard);
    } else {
      const customCard = document.createElement("div");
      customCard.className = "pp-card plus";
      customCard.innerHTML = '<div class="icon">＋</div><div class="name">Создать</div><div class="desc">Своё расписание</div>';
      customCard.addEventListener("click", () => promptNewCustomName());
      grid.appendChild(customCard);
    }
  }

  function promptNewCustomName() {
    nameModalMode = "new";
    $("nameModalTitle").textContent = "Название расписания";
    $("nameModalSub").textContent = "Как назвать своё расписание?";
    $("customNameInput").value = APP_DATA.customScheduleName || "";
    $("nameModal").classList.add("open");
    setTimeout(() => $("customNameInput").focus(), 100);
  }
  function promptRenameCustom() {
    if (!APP_DATA.customSchedule) { showToast("Сначала создай своё расписание", "error"); return; }
    nameModalMode = "rename";
    $("nameModalTitle").textContent = "Переименовать";
    $("nameModalSub").textContent = "Новое название расписания";
    $("customNameInput").value = APP_DATA.customScheduleName || "";
    closeSettings();
    $("nameModal").classList.add("open");
    setTimeout(() => $("customNameInput").focus(), 100);
  }
  function closeNameModal() { $("nameModal").classList.remove("open"); }
  function saveCustomName() {
    const name = $("customNameInput").value.trim();
    if (name.length < 2) { showToast("Название должно быть от 2 символов", "error"); return; }
    APP_DATA.customScheduleName = name;
    if (nameModalMode === "new") {
      if (!APP_DATA.customSchedule) APP_DATA.customSchedule = JSON.parse(JSON.stringify(BASE_DAYS));
      persist();
      closeNameModal();
      selectProfile("custom");
      setTimeout(() => showToast("Расписание «" + name + "» создано!"), 300);
    } else {
      persist();
      closeNameModal();
      enterApp();
      showToast("Переименовано в «" + name + "»");
    }
  }

  function selectProfile(profile) {
    activeProfile = profile;
    APP_DATA.activeProfile = profile;
    if (profile === "base") days = JSON.parse(JSON.stringify(BASE_DAYS));
    else {
      if (!APP_DATA.customSchedule) APP_DATA.customSchedule = JSON.parse(JSON.stringify(BASE_DAYS));
      days = APP_DATA.customSchedule;
    }
    persist();
    hideProfilePicker();
    enterApp();
    if (profile === "custom") openDayPicker();
  }

  function openDayPicker() {
    $("day-editor").classList.remove("open");
    $("subject-picker").classList.remove("open");
    $("dpTitle").textContent = APP_DATA.customScheduleName || "Своё расписание";
    renderDayList();
    $("day-picker").classList.add("open");
  }
  function closeDayPicker() {
    $("day-picker").classList.remove("open");
    if (currentUser) enterApp();
  }
  function renderDayList() {
    const list = $("dayList");
    if (!list) return;
    list.innerHTML = "";
    days.forEach((d, i) => {
      const count = d.lessons ? d.lessons.length : 0;
      const row = document.createElement("div");
      row.className = "day-row";
      row.style.animationDelay = (i * 0.04) + "s";
      const short = document.createElement("div"); short.className = "dr-short"; short.textContent = d.short;
      const info = document.createElement("div"); info.className = "dr-info";
      const title = document.createElement("div"); title.className = "dr-title"; title.textContent = d.title;
      const cnt = document.createElement("div"); cnt.className = "dr-count";
      cnt.textContent = count === 0 ? "Нет уроков" : count + " уроков";
      info.appendChild(title); info.appendChild(cnt);
      const arrow = document.createElement("div"); arrow.className = "dr-arrow"; arrow.textContent = "›";
      row.appendChild(short); row.appendChild(info); row.appendChild(arrow);
      row.onclick = function() { openDayEditor(i); };
      list.appendChild(row);
    });
  }

  function openDayEditor(dayIdx) {
    if (!days[dayIdx]) { showToast("День не найден", "error"); return; }
    $("day-picker").classList.remove("open");
    currentDayForEdit = dayIdx;
    tempLessons = JSON.parse(JSON.stringify(days[dayIdx].lessons || []));
    $("deTitle").textContent = days[dayIdx].title;
    renderDayEditor();
    $("day-editor").classList.add("open");
  }
  function closeDayEditor() {
    if (currentDayForEdit >= 0 && tempLessons.length &&
        JSON.stringify(tempLessons) !== JSON.stringify(days[currentDayForEdit].lessons || [])) {
      if (!confirm("Выйти без сохранения?")) return;
    }
    $("day-editor").classList.remove("open");
    $("subject-picker").classList.remove("open");
    currentDayForEdit = -1;
    renderDayList();
    if (currentUser) enterApp();
  }
  function renderDayEditor() {
    const list = $("deList"); list.innerHTML = "";
    if (tempLessons.length === 0) {
      const empty = document.createElement("div"); empty.className = "de-empty";
      empty.textContent = "Нет уроков. Нажми «＋ Добавить урок»";
      list.appendChild(empty); return;
    }
    tempLessons.forEach((l, i) => {
      const row = document.createElement("div"); row.className = "de-lesson";
      row.style.animationDelay = (i * 0.04) + "s";
      const num = document.createElement("div"); num.className = "num"; num.textContent = (i + 1) + ".";
      const info = document.createElement("div"); info.className = "info";
      const name = document.createElement("div"); name.className = "name"; name.textContent = getIcon(l[0]) + " " + l[0];
      const meta = document.createElement("div"); meta.className = "meta";
      meta.textContent = (l[1] || "—") + " · каб. " + (l[2] || "—");
      info.appendChild(name); info.appendChild(meta);
      const del = document.createElement("div"); del.className = "del"; del.textContent = "✕";
      del.onclick = function(e) { e.stopPropagation(); deleteLessonAt(i); };
      row.appendChild(num); row.appendChild(info); row.appendChild(del);
      row.onclick = function() { editLessonAt(i); };
      list.appendChild(row);
    });
  }
  function deleteLessonAt(i) { tempLessons.splice(i, 1); renderDayEditor(); showToast("Урок удалён"); }
  function editLessonAt(i) {
    editLessonIdx = i;
    const l = tempLessons[i];
    $("elName").value = l[0] || ""; $("elTime").value = l[1] || ""; $("elRoom").value = l[2] || "";
    $("elColor").value = l[4] || getSubjectColor(l[0]);
    $("elSub").textContent = "Урок " + (i + 1);
    $("editLessonModal").classList.add("open");
  }
  function closeEditLesson() { $("editLessonModal").classList.remove("open"); editLessonIdx = -1; }
  function saveEditLesson() {
    if (editLessonIdx < 0) return;
    const name = $("elName").value.trim();
    const time = $("elTime").value.trim();
    const room = $("elRoom").value.trim();
    const color = $("elColor").value;
    if (!name) { showToast("Введи название", "error"); return; }
    if (time && time !== "—" && !isValidTimeRange(time)) {
      showToast("Неверное время. Формат: 13:30–14:10", "error"); return;
    }
    tempLessons[editLessonIdx] = [name, time || "—", room || "—", editLessonIdx + 1, color];
    closeEditLesson(); renderDayEditor();
  }
  function applyDayEditor() {
    if (currentDayForEdit < 0) return;
    tempLessons.forEach((l, i) => l[3] = i + 1);
    days[currentDayForEdit].lessons = JSON.parse(JSON.stringify(tempLessons));
    APP_DATA.customSchedule = days;
    APP_DATA.activeProfile = "custom";
    persist();
    showToast("Сохранено");
    $("day-editor").classList.remove("open");
    currentDayForEdit = -1;
    renderDayList();
    if (currentUser) enterApp();
  }

  function openSubjectPicker() { pendingSubjects = {}; renderSubjectList(); $("subject-picker").classList.add("open"); }
  function closeSubjectPicker() { $("subject-picker").classList.remove("open"); }
  function renderSubjectList() {
    const list = $("spList"); list.innerHTML = "";
    const existingNames = {};
    tempLessons.forEach(l => existingNames[l[0]] = true);
    ALL_SUBJECTS.forEach(s => {
      const item = document.createElement("div");
      item.className = "sp-item" + (pendingSubjects[s] ? " selected" : "");
      const check = document.createElement("div"); check.className = "sp-check"; check.textContent = "✓";
      const name = document.createElement("div"); name.className = "sp-name";
      name.textContent = getIcon(s) + " " + s + (existingNames[s] ? " (уже есть)" : "");
      item.appendChild(check); item.appendChild(name);
      item.onclick = function() { toggleSubject(s); };
      list.appendChild(item);
    });
  }
  function toggleSubject(name) {
    if (pendingSubjects[name]) delete pendingSubjects[name];
    else pendingSubjects[name] = true;
    renderSubjectList();
  }
  function applySubjects() {
    const toAdd = Object.keys(pendingSubjects);
    if (toAdd.length === 0) { showToast("Выбери хотя бы один предмет", "error"); return; }
    toAdd.forEach(s => {
      const idx = tempLessons.length;
      const time = DEFAULT_LESSON_TIMES[idx] || "—";
      tempLessons.push([s, time, "—", idx + 1]);
    });
    closeSubjectPicker(); renderDayEditor();
  }

  function enterApp() {
    $("auth-screen").classList.add("hidden");
    hideProfilePicker();
    $("day-picker").classList.remove("open");
    $("day-editor").classList.remove("open");
    $("subject-picker").classList.remove("open");
    $("app").classList.add("visible");
    loadUserSettings();
    updateUserUI();
    render();
    applyTheme(); applyBg(); applyAccent(); applyAllSettings();
    syncSettingsUI();
    scheduleReminder();
  }

  function updateUserUI() {
    if (!currentUser) return;
    const user = APP_DATA.users[currentUser.login];
    const avatar = (user && user.avatar) ? user.avatar : ((currentUser.firstName[0] || "") + (currentUser.lastName[0] || "")).toUpperCase();
    const avEl = $("userAvatar");
    if (avatar.indexOf("data:image") === 0) {
      avEl.innerHTML = "";
      const img = document.createElement("img"); img.src = avatar; img.alt = "avatar";
      avEl.appendChild(img);
    } else avEl.textContent = avatar;
    $("userName").textContent = currentUser.firstName + " " + currentUser.lastName;
  }

  const AVATARS = ["😀","😎","🤓","🥳","😺","🦊","🐼","🦁","🐯","🐸","🐵","🦄","🌟","🔥","⚡","🎮","🎨","⚽","🎧","📚","🚀","💎","🍕","🎸","👑","🧑‍🎓","👩‍💻","🧑‍🚀","🧙","🦸"];
  function openAvatarPicker() {
    const grid = $("avatarGrid"); grid.innerHTML = "";
    const user = APP_DATA.users[currentUser.login];
    const currentAvatar = user ? user.avatar : "";
    AVATARS.forEach(a => {
      const opt = document.createElement("div");
      opt.className = "avatar-opt" + (a === currentAvatar ? " selected" : "");
      opt.setAttribute("data-avatar", a);
      opt.textContent = a;
      opt.onclick = function() { setAvatar(a); };
      grid.appendChild(opt);
    });
    $("avatarPicker").classList.add("open");
  }
  function closeAvatarPicker() { $("avatarPicker").classList.remove("open"); }
  function setAvatar(avatar) {
    if (!currentUser) return;
    const user = APP_DATA.users[currentUser.login];
    if (!user || user.avatar === avatar) { closeAvatarPicker(); return; }
    user.avatar = avatar; persist();
    const picked = document.querySelector('.avatar-opt[data-avatar="' + avatar + '"]');
    if (picked) {
      picked.classList.add("picked");
      setTimeout(() => picked.classList.remove("picked"), 500);
      spawnAvatarBurst(picked);
    }
    setTimeout(() => {
      const av = $("userAvatar");
      av.classList.add("bump"); updateUserUI();
      setTimeout(() => av.classList.remove("bump"), 500);
    }, 250);
    setTimeout(() => { closeAvatarPicker(); showToast("Аватар обновлён!"); }, 650);
  }
  function spawnAvatarBurst(el) {
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
    const emojis = ["✨","⭐","💫","🌟","💚"];
    for (let i = 0; i < 8; i++) {
      const p = document.createElement("div");
      p.className = "avatar-burst"; p.textContent = emojis[i % emojis.length];
      const angle = (Math.PI * 2 * i) / 8;
      const dist = 60 + Math.random() * 30;
      p.style.left = cx + "px"; p.style.top = cy + "px";
      p.style.setProperty("--dx", Math.cos(angle) * dist + "px");
      p.style.setProperty("--dy", Math.sin(angle) * dist + "px");
      document.body.appendChild(p);
      setTimeout(() => { if (p.parentNode) p.parentNode.removeChild(p); }, 750);
    }
  }

  function handlePhotoUpload(e) {
    const file = e.target.files && e.target.files[0]; if (!file) return;
    if (!currentUser) return;
    const reader = new FileReader();
    reader.onload = ev => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const size = 200; canvas.width = size; canvas.height = size;
        const ctx = canvas.getContext("2d");
        const min = Math.min(img.width, img.height);
        ctx.drawImage(img, (img.width - min)/2, (img.height - min)/2, min, min, 0, 0, size, size);
        APP_DATA.users[currentUser.login].avatar = canvas.toDataURL("image/jpeg", 0.8);
        persist();
        updateUserUI();
        closeAvatarPicker();
        showToast("Фото установлено!");
      };
      img.onerror = () => showToast("Не удалось загрузить фото", "error");
      img.src = ev.target.result;
    };
    reader.onerror = () => showToast("Ошибка чтения файла", "error");
    reader.readAsDataURL(file);
    e.target.value = "";
  }

  function getHW(dayIdx, lessonIdx) {
    if (!currentUser) return "";
    const hw = APP_DATA.homework[currentUser.login] || {};
    return hw[dayIdx + "_" + lessonIdx] || "";
  }
  function isHWDone(dayIdx, lessonIdx) {
    if (!currentUser) return false;
    const done = APP_DATA.homeworkDone && APP_DATA.homeworkDone[currentUser.login] || {};
    return !!done[dayIdx + "_" + lessonIdx];
  }
  function setHW(dayIdx, lessonIdx, text) {
    if (!currentUser) return;
    if (!APP_DATA.homework[currentUser.login]) APP_DATA.homework[currentUser.login] = {};
    const key = dayIdx + "_" + lessonIdx;
    if (text && text.trim()) APP_DATA.homework[currentUser.login][key] = text.trim();
    else delete APP_DATA.homework[currentUser.login][key];
    persist();
  }
  function setHWDone(dayIdx, lessonIdx, done) {
    if (!currentUser) return;
    if (!APP_DATA.homeworkDone) APP_DATA.homeworkDone = {};
    if (!APP_DATA.homeworkDone[currentUser.login]) APP_DATA.homeworkDone[currentUser.login] = {};
    const key = dayIdx + "_" + lessonIdx;
    if (done) APP_DATA.homeworkDone[currentUser.login][key] = true;
    else delete APP_DATA.homeworkDone[currentUser.login][key];
    persist();
  }
  function editHW(dayIdx, lessonIdx) {
    if (!currentUser) return;
    const lesson = days[dayIdx].lessons[lessonIdx]; if (!lesson) return;
    hwContext = { day: dayIdx, lesson: lessonIdx };
    const current = getHW(dayIdx, lessonIdx);
    $("hwSubject").textContent = getIcon(lesson[0]) + " " + lesson[0];
    const input = $("hwInput"); input.value = current || "";
    $("hwDoneCheck").checked = isHWDone(dayIdx, lessonIdx);
    $("hwDeleteBtn").style.display = current ? "block" : "none";
    $("hwOverlay").classList.add("open"); $("hwModal").classList.add("open");
    setTimeout(() => { input.focus(); const len = input.value.length; input.setSelectionRange(len, len); }, 150);
  }
  function closeHWModal() {
    $("hwOverlay").classList.remove("open"); $("hwModal").classList.remove("open");
    $("hwInput").blur(); hwContext = null;
  }
  function saveHWModal() {
    if (!hwContext) return;
    const text = $("hwInput").value.trim();
    setHW(hwContext.day, hwContext.lesson, text);
    setHWDone(hwContext.day, hwContext.lesson, $("hwDoneCheck").checked);
    closeHWModal(); render(); showToast(text ? "ДЗ сохранено!" : "ДЗ удалено");
  }
  function deleteHWModal() {
    if (!hwContext) return;
    setHW(hwContext.day, hwContext.lesson, "");
    setHWDone(hwContext.day, hwContext.lesson, false);
    closeHWModal(); render(); showToast("ДЗ удалено");
  }

  function saveAccount() {
    if (!currentUser) return;
    const fn = $("accFirstName").value.trim(), ln = $("accLastName").value.trim();
    const oldPwd = $("accOldPwd").value, newPwd = $("accNewPwd").value;
    const user = APP_DATA.users[currentUser.login]; if (!user) return;
    if (fn.length >= 2) user.firstName = fn;
    if (ln.length >= 2) user.lastName = ln;
    if (newPwd) {
      if (oldPwd !== "" && user.password !== hashPassword(oldPwd)) { showToast("Текущий пароль неверный", "error"); return; }
      if (newPwd.length < 4) { showToast("Новый пароль слишком короткий", "error"); return; }
      user.password = hashPassword(newPwd);
    }
    currentUser.firstName = user.firstName; currentUser.lastName = user.lastName;
    persist(); updateUserUI(); showToast("Аккаунт обновлён!");
  }

  function deleteAccount() {
    if (!currentUser) return;
    if (!confirm('Удалить аккаунт "' + currentUser.firstName + " " + currentUser.lastName + '"? Это необратимо.')) return;
    if (!confirm("Точно удалить? Все ДЗ и настройки будут потеряны.")) return;
    delete APP_DATA.users[currentUser.login];
    delete APP_DATA.homework[currentUser.login];
    if (APP_DATA.homeworkDone) delete APP_DATA.homeworkDone[currentUser.login];
    APP_DATA.currentUser = null; persist(); currentUser = null;
    closeSettings();
    $("app").classList.remove("visible"); $("auth-screen").classList.remove("hidden");
    showToast("Аккаунт удалён");
  }

  function updateHWCounter() {
    if (!currentUser) return;
    const counter = $("hwCounter");
    const hw = APP_DATA.homework[currentUser.login] || {};
    const done = APP_DATA.homeworkDone && APP_DATA.homeworkDone[currentUser.login] || {};
    let total = 0, doneCount = 0;
    days.forEach((d, dayIdx) => (d.lessons || []).forEach((l, i) => {
      if (l[1] === "—") return;
      total++;
      if (hw[dayIdx + "_" + i]) doneCount++;
    }));
    if (doneCount === 0) { counter.style.display = "none"; return; }
    counter.style.display = "inline-flex";
    const totalDone = Object.keys(done).length;
    counter.textContent = "📝 ДЗ: " + doneCount + " / " + total + " записано" + (totalDone ? " · " + totalDone + " сделано" : "");
  }

  function renderHwToday() {
    const box = $("hwToday");
    if (!currentUser) { box.style.display = "none"; return; }
    const hw = APP_DATA.homework[currentUser.login] || {};
    const done = APP_DATA.homeworkDone && APP_DATA.homeworkDone[currentUser.login] || {};
    const todayIdx = weekdayIndex;
    const tomorrowIdx = (todayIdx + 1) % 7;
    const items = [];
    [todayIdx, tomorrowIdx].forEach((di, order) => {
      const day = days[di]; if (!day) return;
      (day.lessons || []).forEach((l, li) => {
        const text = hw[di + "_" + li];
        if (text) items.push({di, li, subject: l[0], text, label: order === 0 ? "Сегодня" : "Завтра", done: !!done[di + "_" + li]});
      });
    });
    if (items.length === 0) { box.style.display = "none"; return; }
    box.style.display = "block";
    box.innerHTML = "";
    const h4 = document.createElement("h4"); h4.textContent = "📌 Сдать сегодня и завтра"; box.appendChild(h4);
    items.forEach(it => {
      const row = document.createElement("div"); row.className = "hwt-row" + (it.done ? " done" : "");
      const lab = document.createElement("span"); lab.className = "hwt-subj";
      lab.textContent = it.label + ": " + getIcon(it.subject) + " " + it.subject;
      const txt = document.createElement("span"); txt.className = "hwt-text"; txt.textContent = it.text;
      row.appendChild(lab); row.appendChild(txt);
      row.onclick = function() { index = it.di; render(); setTimeout(() => editHW(it.di, it.li), 200); };
      box.appendChild(row);
    });
  }

  function renderEventCard() {
    const card = $("eventCard");
    if (!settings.eventDate) { card.style.display = "none"; return; }
    const target = new Date(settings.eventDate + "T00:00:00");
    if (isNaN(target.getTime())) { card.style.display = "none"; return; }
    const today = new Date(); today.setHours(0,0,0,0);
    const diff = Math.ceil((target - today) / (1000*60*60*24));
    card.style.display = "flex";
    card.innerHTML = "";
    const left = document.createElement("div"); left.className = "ev-left";
    const nm = document.createElement("div"); nm.className = "ev-name"; nm.textContent = settings.eventName || "Событие";
    const days_ = document.createElement("div"); days_.className = "ev-days";
    days_.textContent = diff > 0 ? diff + " дн." : (diff === 0 ? "Сегодня!" : "Прошло");
    const sub = document.createElement("div"); sub.className = "ev-sub";
    sub.textContent = target.toLocaleDateString("ru-RU", {day: "numeric", month: "long"});
    left.appendChild(nm); left.appendChild(days_); left.appendChild(sub);
    card.appendChild(left);
  }

  function doSearch() {
    const q = $("searchInput").value.trim().toLowerCase();
    const box = $("searchResults"), clearBtn = $("searchClear");
    if (!q) { box.classList.remove("visible"); box.innerHTML = ""; clearBtn.style.display = "none"; return; }
    clearBtn.style.display = "block";
    if (!currentUser) return;
    const hw = APP_DATA.homework[currentUser.login] || {};
    const results = [];
    days.forEach((day, dayIdx) => {
      (day.lessons || []).forEach((lesson, lessonIdx) => {
        const text = hw[dayIdx + "_" + lessonIdx] || "";
        const hay = (lesson[0] + " " + text + " каб " + lesson[2]).toLowerCase();
        if (hay.includes(q)) results.push({dayIdx, lessonIdx, subject: lesson[0], text, dayTitle: day.title});
      });
    });
    box.innerHTML = "";
    if (results.length === 0) {
      const noRes = document.createElement("div");
      noRes.className = "search-item";
      noRes.style.textAlign = "center"; noRes.style.color = "#6c86a6"; noRes.style.cursor = "default";
      noRes.textContent = "Ничего не найдено";
      box.appendChild(noRes); box.classList.add("visible"); return;
    }
    results.forEach(r => {
      const item = document.createElement("div"); item.className = "search-item";
      const si = document.createElement("div"); si.className = "si-subject"; si.textContent = getIcon(r.subject) + " " + r.subject;
      const st = document.createElement("div"); st.className = "si-text"; st.textContent = r.text || "—";
      const sd = document.createElement("div"); sd.className = "si-day"; sd.textContent = r.dayTitle;
      item.appendChild(si); item.appendChild(st); item.appendChild(sd);
      item.onclick = function() { jumpToLesson(r.dayIdx, r.lessonIdx); };
      box.appendChild(item);
    });
    box.classList.add("visible");
  }
  function clearSearch() { $("searchInput").value = ""; doSearch(); }
  function jumpToLesson(dayIdx, lessonIdx) {
    clearSearch();
    if (dayIdx !== index) { index = dayIdx; render(); }
    setTimeout(() => editHW(dayIdx, lessonIdx), 200);
  }

  function exportData() {
    if (!currentUser) return;
    const payload = {
      version: VERSION, exportedAt: new Date().toISOString(),
      login: currentUser.login,
      user: APP_DATA.users[currentUser.login],
      homework: APP_DATA.homework[currentUser.login] || {},
      homeworkDone: (APP_DATA.homeworkDone && APP_DATA.homeworkDone[currentUser.login]) || {},
      customSchedule: APP_DATA.customSchedule,
      customScheduleName: APP_DATA.customScheduleName
    };
    const json = JSON.stringify(payload, null, 2);
    if (navigator.share) {
      navigator.share({ title: "Бэкап расписания", text: json }).catch(() => {});
    } else {
      const blob = new Blob([json], {type: "application/json"});
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = "schedule_backup_" + currentUser.login + "_" + Date.now() + ".json";
      document.body.appendChild(a); a.click();
      setTimeout(() => { document.body.removeChild(a); URL.revokeObjectURL(url); }, 100);
    }
    showToast("Бэкап готов!");
  }
  function importData() {
    if (!currentUser) return;
    const input = document.createElement("input");
    input.type = "file"; input.accept = ".json,application/json";
    input.onchange = e => {
      const file = e.target.files && e.target.files[0]; if (!file) return;
      const reader = new FileReader();
      reader.onload = ev => {
        try {
          const parsed = JSON.parse(ev.target.result);
          if (!parsed.user || !parsed.homework) throw new Error("Неверный формат бэкапа");
          if (!confirm("Импортировать бэкап? Текущие данные этого аккаунта будут заменены.")) return;
          APP_DATA.users[currentUser.login] = parsed.user;
          APP_DATA.homework[currentUser.login] = parsed.homework;
          if (parsed.homeworkDone) {
            if (!APP_DATA.homeworkDone) APP_DATA.homeworkDone = {};
            APP_DATA.homeworkDone[currentUser.login] = parsed.homeworkDone;
          }
          if (parsed.customSchedule) APP_DATA.customSchedule = parsed.customSchedule;
          if (parsed.customScheduleName) APP_DATA.customScheduleName = parsed.customScheduleName;
          persist(); loadUserSettings(); updateUserUI(); render(); syncSettingsUI();
          showToast("Бэкап импортирован!");
        } catch(err) { showToast("Ошибка: " + err.message, "error"); }
      };
      reader.readAsText(file);
    };
    input.click();
  }

  function shareApp() {
    const title = APP_DATA.customScheduleName || "Расписание";
    if (navigator.share) {
      navigator.share({ title, text: "Моё расписание уроков", url: location.href }).catch(() => {});
    } else {
      navigator.clipboard.writeText(location.href).then(() => showToast("Ссылка скопирована!")).catch(() => {});
    }
  }

  let reminderTimer = null, lastReminderKey = "";
  function scheduleReminder() {
    if (reminderTimer) clearInterval(reminderTimer);
    if (!currentUser) return;
    reminderTimer = setInterval(checkReminder, 30000);
  }
  function checkReminder() {
    if (!currentUser || !settings.reminders) return;
    const curIdx = (new Date().getDay() + 6) % 7;
    const d = days[curIdx]; if (!d || !d.lessons) return;
    const state = getDayState(d, new Date());
    if (state.type !== "lesson") return;
    if (state.remaining !== parseInt(settings.reminders, 10)) return;
    const key = curIdx + "_" + state.current.i + "_" + state.current.end;
    if (key === lastReminderKey) return;
    lastReminderKey = key;
    showToast("⏰ До конца урока «" + state.current.l[0] + "» " + settings.reminders + " мин!");
    if (settings.vibrate && navigator.vibrate) navigator.vibrate(200);
  }

  function applyTheme() {
    let useLight = settings.theme === "light";
    if (settings.theme === "auto") useLight = window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches;
    document.body.classList.toggle("light", useLight);
  }
  function applyBg() {
    document.body.style.background = "";
  }
  function applyAccent() {
    let main, light;
    if (settings.accent === "custom" && settings.accentCustom) {
      main = settings.accentCustom;
      light = main;
    } else {
      const colors = {
        blue:   { main: "#2868a8", light: "#8fc5ff" },
        green:  { main: "#39c99b", light: "#73F0C0" },
        purple: { main: "#9b6bdb", light: "#c7a8ff" },
        orange: { main: "#ff9a4a", light: "#ffc08a" }
      };
      const c = colors[settings.accent] || colors.blue;
      main = c.main; light = c.light;
    }
    if (document.body.classList.contains("light")) {
      main = mixWith(main, "#ffffff", 0.25);
      light = mixWith(light, "#ffffff", 0.35);
    }
    document.documentElement.style.setProperty("--accent", main);
    document.documentElement.style.setProperty("--accent-light", light);
  }

  function mixWith(hex, target, amount) {
    function hexToRgb(h){ h=h.replace("#",""); if(h.length===3) h=h.split("").map(c=>c+c).join(""); return [parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16)]; }
    function rgbToHex(r,g,b){ return "#"+[r,g,b].map(v=>Math.round(v).toString(16).padStart(2,"0")).join(""); }
    const a = hexToRgb(hex), b = hexToRgb(target);
    return rgbToHex(a[0]+(b[0]-a[0])*amount, a[1]+(b[1]-a[1])*amount, a[2]+(b[2]-a[2])*amount);
  }

  let snowFlakes = [], snowCtx = null, snowCanvas = null;
  function initSnow() {
    snowCanvas = $("snow-canvas"); if (!snowCanvas) return;
    snowCtx = snowCanvas.getContext("2d");
    const resize = () => { snowCanvas.width = window.innerWidth; snowCanvas.height = window.innerHeight; };
    resize(); window.addEventListener("resize", resize);
    for (let i = 0; i < 80; i++) {
      snowFlakes.push({
        x: Math.random() * snowCanvas.width, y: Math.random() * snowCanvas.height,
        r: Math.random() * 2.5 + 0.5, speed: Math.random() * 0.6 + 0.3,
        drift: Math.random() * 1 - 0.5, opacity: Math.random() * 0.5 + 0.3
      });
    }
    (function draw() {
      if (!settings.snow) { snowCtx.clearRect(0, 0, snowCanvas.width, snowCanvas.height); requestAnimationFrame(draw); return; }
      snowCtx.clearRect(0, 0, snowCanvas.width, snowCanvas.height);
      const snowRGB = getComputedStyle(document.body).getPropertyValue("--snow-rgb").trim() || "255,255,255";
      snowFlakes.forEach(f => {
        snowCtx.beginPath(); snowCtx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        const op = f.opacity * (0.7 + 0.3 * Math.sin(Date.now()/500 + f.x));
        snowCtx.fillStyle = "rgba(" + snowRGB + "," + op + ")"; snowCtx.fill();
        f.y += f.speed; f.x += f.drift;
        if (f.y > snowCanvas.height) { f.y = -5; f.x = Math.random() * snowCanvas.width; }
        if (f.x > snowCanvas.width) f.x = 0;
        if (f.x < 0) f.x = snowCanvas.width;
      });
      requestAnimationFrame(draw);
    })();
  }

  function applyAllSettings() {
    applyTheme(); applyBg(); applyAccent();
    document.querySelectorAll(".lesson").forEach(el => {
      const isPast = el.getAttribute("data-past") === "true";
      el.classList.toggle("hidden", isPast && settings.hidePast);
    });
    const todayBtn = $("today-btn");
    if (todayBtn) todayBtn.classList.toggle("visible", index !== defaultIndex && settings.showTodayBtn);
    applyAccent();
  }

  function openSettings() {
    $("modalOverlay").classList.add("open"); $("modal").classList.add("open");
    syncSettingsUI();
    if (currentUser) {
      $("accFirstName").value = currentUser.firstName;
      $("accLastName").value = currentUser.lastName;
      $("accOldPwd").value = ""; $("accNewPwd").value = "";
    }
    $("eventDate").value = settings.eventDate || "";
    $("eventName").value = settings.eventName || "";
  }
  function closeSettings() {
    $("modalOverlay").classList.remove("open"); $("modal").classList.remove("open");
    closeAvatarPicker();
  }
  function syncSettingsUI() {
    document.querySelectorAll(".theme-opt[data-theme]").forEach(el => el.classList.toggle("selected", el.dataset.theme === settings.theme));
    document.querySelectorAll(".theme-opt[data-bg]").forEach(el => el.classList.toggle("selected", el.dataset.bg === settings.bg));
    document.querySelectorAll(".theme-opt[data-remind]").forEach(el => el.classList.toggle("selected", parseInt(el.dataset.remind, 10) === parseInt(settings.reminders, 10)));
    document.querySelectorAll(".color-dot").forEach(el => el.classList.toggle("selected", el.dataset.color === settings.accent));
    $("snowToggle").classList.toggle("on", settings.snow);
    $("pastToggle").classList.toggle("on", settings.hidePast);
    $("swipeToggle").classList.toggle("on", settings.swipe);
    $("todayBtnToggle").classList.toggle("on", settings.showTodayBtn);
    $("animToggle").classList.toggle("on", settings.animations);
    $("vibrateToggle").classList.toggle("on", settings.vibrate);
  }

  function render() {
    now = new Date();
    weekdayIndex = (now.getDay() + 6) % 7;
    const todaySchedule = days[index];
    $("date-display").textContent = now.toLocaleDateString("ru-RU", {day: "numeric", month: "short"});
    $("clock").textContent = pad2(now.getHours()) + ":" + pad2(now.getMinutes());
    const titleText = APP_DATA.activeProfile === "custom" && APP_DATA.customScheduleName
      ? APP_DATA.customScheduleName
      : "Расписание";
    $("appTitle").textContent = titleText.toUpperCase();
    $("appHeading").textContent = titleText;
    const nav = $("days-nav"); nav.innerHTML = "";
    days.forEach((d, i) => {
      const btn = document.createElement("button");
      btn.className = "day-btn" + (i === index ? " active" : "");
      btn.textContent = d.short;
      btn.onclick = function() {
        const dir = i > index ? "switch-left" : "switch-right";
        index = i;
        render();
        const l = $("list");
        l.classList.remove("switch-left","switch-right");
        void l.offsetWidth;
        l.classList.add(dir);
        setTimeout(() => l.classList.remove(dir), 300);
      };
      nav.appendChild(btn);
    });
    const list = $("list"); list.innerHTML = "";
    const statusEl = $("status");
    statusEl.className = "";
    renderEventCard();
    if (!todaySchedule || todaySchedule.lessons.length === 0) {
      $("weekend-screen").style.display = "flex";
      statusEl.style.display = "none";
      $("hint").style.display = "none";
      updateHWCounter();
      renderHwToday();
      applyAllSettings();
      return;
    }
    $("weekend-screen").style.display = "none";
    statusEl.style.display = "block";
    $("hint").style.display = "block";
    const state = getDayState(todaySchedule, now);
    let title = "", sub = "", cls = "neutral";
    if (state.type === "lesson") {
      title = "● " + getIcon(state.current.l[0]) + " " + state.current.l[0];
      sub = "До конца " + fmtTime(state.endTime) + (state.next ? " · затем " + state.next.l[0] : "");
      cls = "lesson";
    } else if (state.type === "break") {
      title = "☕ ПЕРЕМЕНА";
      sub = "До урока " + fmtTime(state.endTime) + (state.next ? " · " + state.next.l[0] : "");
      cls = "break";
    } else if (state.type === "before") {
      title = "До начала урока"; sub = "В " + fmtTime(state.next.start) + " · " + state.next.l[0]; cls = "neutral";
    } else if (state.type === "empty") {
      title = "Сегодня уроков нет"; sub = "Хорошего отдыха!"; cls = "weekend";
    } else {
      title = "Уроки закончились"; sub = "Хорошего дня!"; cls = "neutral";
    }
    statusEl.className = cls;
    if (state.type === "lesson") {
      statusEl.style.borderColor = getSubjectColor(state.current.l[0], state.current.l[4]) + "88";
    } else {
      statusEl.style.borderColor = "";
    }
    $("statusTitle").textContent = title;
    $("statusSub").textContent = sub;
    const cd = $("countdown");
    const pb = $("progressBar");
    if (state.type === "lesson" || state.type === "break" || state.type === "before") {
      const diffSecs = Math.max(0, (state.endTime - (now.getHours()*60 + now.getMinutes())) * 60 - now.getSeconds());
      const h = Math.floor(diffSecs/3600), m = Math.floor((diffSecs%3600)/60), s = diffSecs%60;
      cd.textContent = h > 0 ? h + ":" + pad2(m) + ":" + pad2(s) : m + ":" + pad2(s);
      if (state.total && state.total > 0) {
        const pct = Math.min(100, Math.max(0, 100 - (state.remaining / state.total) * 100));
        pb.style.width = pct + "%";
      } else pb.style.width = "0%";
    } else { cd.textContent = ""; pb.style.width = "0%"; }

    todaySchedule.lessons.forEach((lesson, i) => {
      const el = document.createElement("div");
      el.className = "lesson";
      el.style.animationDelay = (i * 0.05) + "s";
      const isCurrent = state.type === "lesson" && state.current && state.current.l[3] === lesson[3];
      const isPast = state.type === "after" || (state.type === "lesson" && state.current && state.current.l[3] !== lesson[3] && state.current.i > i) || (state.type === "break" && state.current.i >= i);
      if (isCurrent) el.classList.add("active");
      else if (isPast) el.classList.add("past");
      else if (state.next && state.next.l[3] === lesson[3]) el.classList.add("next");
      el.setAttribute("data-past", isPast ? "true" : "false");
      const col = getSubjectColor(lesson[0], lesson[4]);
      el.style.borderLeft = "4px solid " + col;
      if (!isCurrent && !isPast) el.style.background = col + "12";
      const top = document.createElement("div"); top.className = "top";
      const num = document.createElement("div"); num.className = "num"; num.textContent = lesson[3] === 0 ? "—." : lesson[3] + ".";
      const body = document.createElement("div"); body.style.flex = "1";
      const name = document.createElement("div"); name.className = "name";
      name.textContent = (isCurrent ? "▶️ " : "") + getIcon(lesson[0]) + " " + lesson[0];
      const meta = document.createElement("div"); meta.className = "meta";
      meta.textContent = lesson[1] + " · каб. " + lesson[2];
      body.appendChild(name); body.appendChild(meta);
      const hw = getHW(index, i);
      const done = isHWDone(index, i);
      const hwBox = document.createElement("div");
      hwBox.className = "hw-box " + (hw ? "filled" : "empty") + (done ? " done" : "");
      const hwIcon = document.createElement("span"); hwIcon.className = "hw-icon"; hwIcon.textContent = done ? "✅" : (hw ? "📝" : "＋");
      const hwText = document.createElement("span"); hwText.className = "hw-text";
      hwText.textContent = hw || "Добавить ДЗ";
      hwBox.appendChild(hwIcon); hwBox.appendChild(hwText);
      hwBox.onclick = function() { editHW(index, i); };
      body.appendChild(hwBox);
      top.appendChild(num); top.appendChild(body);
      el.appendChild(top);
      list.appendChild(el);
    });
    updateHWCounter();
    renderHwToday();
    applyAllSettings();
    if (settings.swipe) enableSwipe();
  }

  function enableSwipe() {
    const content = $("content");
    if (content._swipeBound) return;
    content._swipeBound = true;
    let startX = 0, startY = 0;
    const isModalOpen = () =>
      document.querySelector(".modal.open") ||
      document.querySelector(".hw-modal.open") ||
      document.querySelector(".avatar-picker.open");
    content.addEventListener("touchstart", e => {
      if (isModalOpen()) return;
      startX = e.touches[0].clientX; startY = e.touches[0].clientY;
    }, {passive: true});
    content.addEventListener("touchend", e => {
      if (isModalOpen()) return;
      const dx = e.changedTouches[0].clientX - startX;
      const dy = e.changedTouches[0].clientY - startY;
      if (Math.abs(dx) > 80 && Math.abs(dx) > Math.abs(dy) * 2) {
        if (dx < 0 && index < days.length - 1) { index++; render(); }
        else if (dx > 0 && index > 0) { index--; render(); }
      }
    }, {passive: true});
  }

  function resetCustomSchedule() {
    if (!confirm("Сбросить своё расписание к обычному?")) return;
    APP_DATA.customSchedule = JSON.parse(JSON.stringify(BASE_DAYS));
    days = APP_DATA.customSchedule;
    persist();
    renderDayList();
    showToast("Сброшено к обычному");
  }

  function bindEvents() {
    $("tabLogin").onclick = () => switchAuthTab("login");
    $("tabRegister").onclick = () => switchAuthTab("register");
    $("btnLogin").onclick = doLogin;
    $("btnRegister").onclick = doRegister;
    $("btnLogout").onclick = doLogout;
    $("btnSaveAccount").onclick = saveAccount;
    $("btnDeleteAccount").onclick = deleteAccount;

    $("nameCancel").onclick = closeNameModal;
    $("nameSave").onclick = saveCustomName;
    $("customNameInput").onkeydown = e => { if (e.key === "Enter") saveCustomName(); };

    $("dpBack").onclick = closeDayPicker;
    $("deBack").onclick = closeDayEditor;
    $("spBack").onclick = closeSubjectPicker;
    $("deAddBtn").onclick = openSubjectPicker;
    $("deApplyBtn").onclick = applyDayEditor;
    $("spApplyBtn").onclick = applySubjects;
    $("elCancel").onclick = closeEditLesson;
    $("elSave").onclick = saveEditLesson;
    $("resetCustomBtn").onclick = resetCustomSchedule;

    $("gearBtn").onclick = openSettings;
    $("modalOverlay").onclick = closeSettings;
    $("userInfo").onclick = openAvatarPicker;
    $("btnAvatarClose").onclick = closeAvatarPicker;
    $("btnPhotoUpload").onclick = () => $("photoInput").click();
    $("photoInput").onchange = handlePhotoUpload;
    $("btnSwitchProfile").onclick = showProfilePicker;
    $("btnRenameCustom").onclick = promptRenameCustom;

    $("btnHWSave").onclick = saveHWModal;
    $("btnHWCancel").onclick = closeHWModal;
    $("hwOverlay").onclick = closeHWModal;
    $("hwDeleteBtn").onclick = deleteHWModal;

    $("searchInput").oninput = doSearch;
    $("searchClear").onclick = clearSearch;

    $("btnExport").onclick = exportData;
    $("btnImport").onclick = importData;
    $("shareBtn").onclick = shareApp;

    document.querySelectorAll(".theme-opt[data-theme]").forEach(el => el.onclick = () => {
      settings.theme = el.dataset.theme; saveUserSettings(); applyTheme(); applyAllSettings(); syncSettingsUI();
    });
    document.querySelectorAll(".theme-opt[data-bg]").forEach(el => el.onclick = () => {
      settings.bg = el.dataset.bg; saveUserSettings(); applyBg(); syncSettingsUI();
    });
    document.querySelectorAll(".theme-opt[data-remind]").forEach(el => el.onclick = () => {
      settings.reminders = parseInt(el.dataset.remind, 10); saveUserSettings(); syncSettingsUI();
    });
    document.querySelectorAll(".color-dot").forEach(el => el.onclick = () => {
      settings.accent = el.dataset.color; saveUserSettings(); applyAccent(); syncSettingsUI();
    });
    $("customAccent").oninput = () => {
      settings.accent = "custom"; settings.accentCustom = $("customAccent").value;
      saveUserSettings(); applyAccent(); syncSettingsUI();
    };
    $("snowToggle").onclick = () => { settings.snow = !settings.snow; saveUserSettings(); syncSettingsUI(); };
    $("pastToggle").onclick = () => { settings.hidePast = !settings.hidePast; saveUserSettings(); applyAllSettings(); syncSettingsUI(); };
    $("swipeToggle").onclick = () => { settings.swipe = !settings.swipe; saveUserSettings(); syncSettingsUI(); };
    $("todayBtnToggle").onclick = () => { settings.showTodayBtn = !settings.showTodayBtn; saveUserSettings(); applyAllSettings(); syncSettingsUI(); };
    $("animToggle").onclick = () => { settings.animations = !settings.animations; saveUserSettings(); syncSettingsUI(); };
    $("vibrateToggle").onclick = () => { settings.vibrate = !settings.vibrate; saveUserSettings(); syncSettingsUI(); };

    $("eventDate").onchange = () => { settings.eventDate = $("eventDate").value; saveUserSettings(); renderEventCard(); };
    $("eventName").oninput = () => { settings.eventName = $("eventName").value; saveUserSettings(); renderEventCard(); };

    $("today-btn").onclick = () => { index = defaultIndex; render(); };
  }

  function init() {
    bindEvents();
    initSnow();
    if (APP_DATA.currentUser && APP_DATA.users[APP_DATA.currentUser]) {
      const u = APP_DATA.users[APP_DATA.currentUser];
      currentUser = { login: APP_DATA.currentUser, firstName: u.firstName, lastName: u.lastName };
      enterApp();
    }
    if (window.matchMedia) {
      window.matchMedia("(prefers-color-scheme: light)").addEventListener("change", () => {
        if (settings.theme === "auto") { applyTheme(); applyAccent(); applyAllSettings(); }
      });
    }
    setInterval(() => { if ($("app").classList.contains("visible")) render(); }, 30000);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
