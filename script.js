/* ═══════════════════════════════════════════
   NOVA AI — script.js
   ═══════════════════════════════════════════ */

const API = 'http://127.0.0.1:5000';

/* ─── State ─── */
const state = {
  questionCount : 5,
  questionType  : 'open',
  lastResult    : '',
  currentFile   : null,
};

/* ─── DOM ─── */
const $  = id => document.getElementById(id);
const $$ = sel => document.querySelectorAll(sel);

const sidebar       = $('sidebar');
const overlay       = $('overlay');
const burger        = $('burger');
const themeBtn      = $('themeBtn');
const topbarTheme   = $('topbarTheme');
const themeIcon     = $('themeIcon');
const topbarThemeIcon = $('topbarThemeIcon');
const themeText     = $('themeText');

const dropZone      = $('dropZone');
const dropInner     = $('dropInner');
const fileInput     = $('fileInput');
const browseBtn     = $('browseBtn');
const filePill      = $('filePill');
const filePillName  = $('filePillName');
const filePillSize  = $('filePillSize');
const fileRemove    = $('fileRemove');

const lectureText   = $('lectureText');
const charFill      = $('charFill');
const charLabel     = $('charLabel');
const wordStats     = $('wordStats');

const countCtrl     = $('countCtrl');
const typeCtrl      = $('typeCtrl');

const generateBtn   = $('generateBtn');
const genIcon       = $('genIcon');
const genLabel      = $('genLabel');

const resultArea    = $('resultArea');
const resultTitle   = $('resultTitle');
const resultToolbar = $('resultToolbar');
const searchInput   = $('searchInput');
const copyAllBtn    = $('copyAllBtn');
const clearBtn      = $('clearBtn');
const dlTxt         = $('dlTxt');
const dlDocx        = $('dlDocx');
const dlPdf         = $('dlPdf');

const chatMsgs      = $('chatMsgs');
const chatInput     = $('chatInput');
const sendBtn       = $('sendBtn');
const quickPrompts  = $('quickPrompts');

const historyList   = $('historyList');
const clearHistoryBtn = $('clearHistoryBtn');

const toastEl       = $('toast');


/* ═══════════════════════════════════════════
   THEME
   ═══════════════════════════════════════════ */
function setTheme(dark) {
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  localStorage.setItem('nova-theme', dark ? 'dark' : 'light');
  const icon  = dark ? 'fa-sun'  : 'fa-moon';
  const label = dark ? 'Светлая тема' : 'Тёмная тема';
  themeIcon.className         = `fas ${icon}`;
  topbarThemeIcon.className   = `fas ${icon}`;
  if (themeText) themeText.textContent = label;
}
function toggleTheme() {
  setTheme(document.documentElement.dataset.theme !== 'dark');
}
setTheme(localStorage.getItem('nova-theme') === 'dark');
themeBtn.addEventListener('click', toggleTheme);
topbarTheme.addEventListener('click', toggleTheme);

/* ═══════════════════════════════════════════
   SIDEBAR / NAVIGATION
   ═══════════════════════════════════════════ */
burger.addEventListener('click', () => {
  sidebar.classList.add('open');
  overlay.classList.add('show');
});
overlay.addEventListener('click', closeSidebar);
function closeSidebar() {
  sidebar.classList.remove('open');
  overlay.classList.remove('show');
}

const pageNames = { generate: 'Генерация вопросов', chat: 'Чат с ИИ', history: 'История' };

$$('.nav-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const id = btn.dataset.page;
    $$('.nav-btn').forEach(b => b.classList.remove('active'));
    $$('.page').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    $(`page-${id}`)?.classList.add('active');
    $('pageTitle').textContent = pageNames[id] || '';
    if (id === 'history') renderHistory();
    closeSidebar();
  });
});

/* ═══════════════════════════════════════════
   TOAST
   ═══════════════════════════════════════════ */
let toastTimer;
function toast(msg, type = 'default') {
  toastEl.textContent = msg;
  toastEl.style.background = type === 'error' ? '#e5484d'
                           : type === 'ok'    ? '#30a46c'
                           : '';
  toastEl.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('visible'), 2600);
}

/* ═══════════════════════════════════════════
   FILE UPLOAD
   ═══════════════════════════════════════════ */
browseBtn.addEventListener('click', () => fileInput.click());

dropZone.addEventListener('click', e => {
  if (!e.target.closest('#filePill') && !e.target.closest('#browseBtn')) fileInput.click();
});

fileInput.addEventListener('change', e => {
  if (e.target.files[0]) handleFile(e.target.files[0]);
});

dropZone.addEventListener('dragover', e => {
  e.preventDefault();
  dropZone.classList.add('over');
});
['dragleave', 'dragend'].forEach(ev =>
  dropZone.addEventListener(ev, () => dropZone.classList.remove('over'))
);
dropZone.addEventListener('drop', e => {
  e.preventDefault();
  dropZone.classList.remove('over');
  if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]);
});

fileRemove.addEventListener('click', e => {
  e.stopPropagation();
  state.currentFile = null;
  fileInput.value   = '';
  filePill.style.display  = 'none';
  dropInner.style.display = '';
  lectureText.value       = '';
  updateTextStats();
});

async function handleFile(file) {
  if (file.size > 10 * 1024 * 1024) { toast('Файл слишком большой — макс. 10 МБ', 'error'); return; }
  const allowed = ['.txt', '.pdf', '.docx'];
  const ext = '.' + file.name.split('.').pop().toLowerCase();
  if (!allowed.includes(ext)) { toast('Поддерживаются только TXT, PDF, DOCX', 'error'); return; }

  state.currentFile = file;
  filePillName.textContent = file.name;
  filePillSize.textContent = fmtBytes(file.size);
  filePill.style.display  = 'flex';
  dropInner.style.display = 'none';

  const fd = new FormData();
  fd.append('file', file);
  try {
    const res  = await fetch(`${API}/upload`, { method: 'POST', body: fd });
    const data = await res.json();
    if (data.text) { lectureText.value = data.text; updateTextStats(); toast('Файл загружен', 'ok'); }
    else toast('Не удалось прочитать файл', 'error');
  } catch {
    toast('Нет связи с сервером', 'error');
  }
}

function fmtBytes(b) {
  if (b < 1024) return b + ' B';
  if (b < 1048576) return (b / 1024).toFixed(1) + ' KB';
  return (b / 1048576).toFixed(1) + ' MB';
}


/* ═══════════════════════════════════════════
   TEXT STATS (chars / words / progress bar)
   ═══════════════════════════════════════════ */
function updateTextStats() {
  const txt   = lectureText.value;
  const chars = txt.length;
  const words = txt.trim() ? txt.trim().split(/\s+/).length : 0;
  const pct   = Math.min(100, (chars / 500) * 100);

  charFill.style.width = pct + '%';
  charFill.classList.toggle('full', chars >= 500);
  charLabel.textContent = chars >= 500 ? `${chars} симв. ✓` : `${chars} / 500`;
  wordStats.textContent = `${words} сл. · ${chars} симв.`;
  generateBtn.disabled  = chars < 500;
}

lectureText.addEventListener('input', updateTextStats);
updateTextStats();

/* ═══════════════════════════════════════════
   SETTINGS — segment controls
   ═══════════════════════════════════════════ */
function initSeg(ctrl, key) {
  ctrl.querySelectorAll('.seg').forEach(btn => {
    btn.addEventListener('click', () => {
      ctrl.querySelectorAll('.seg').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state[key] = btn.dataset.val;
    });
  });
}
initSeg(countCtrl, 'questionCount');
initSeg(typeCtrl,  'questionType');

/* ═══════════════════════════════════════════
   GENERATE
   ═══════════════════════════════════════════ */
generateBtn.addEventListener('click', generate);

async function generate() {
  const text = lectureText.value.trim();
  if (text.length < 500) { toast('Нужно минимум 500 символов', 'error'); return; }

  /* UI: loading */
  generateBtn.disabled   = true;
  genIcon.className      = 'fas fa-circle-notch fa-spin';
  genLabel.textContent   = 'Генерирую…';
  resultToolbar.style.display = 'none';
  resultTitle.textContent = 'Генерация…';
  resultArea.innerHTML   = `<div class="load-state"><div class="spinner"></div><p class="load-text">Создаю вопросы…</p></div>`;

  const typeLabel = { open: 'открытые', test: 'тестовые', mix: 'смешанные' };
  const prompt    = `${text}\n\n---\nСоставь ${state.questionCount} ${typeLabel[state.questionType]} вопросов по тексту выше.`;

  try {
    const res  = await fetch(`${API}/generate`, {
      method : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body   : JSON.stringify({ text: prompt }),
    });
    const data = await res.json();

    if (data.result) {
      state.lastResult = data.result;
      renderQuestions(data.result);
      resultToolbar.style.display = '';
      resultTitle.textContent     = 'Результат';
      saveToHistory(data.result, text.slice(0, 120));
      toast(`Готово — ${countLines(data.result)} вопросов`, 'ok');
    } else {
      showError(data.error || 'Неизвестная ошибка');
    }
  } catch {
    showError('Нет соединения с сервером');
  } finally {
    generateBtn.disabled  = lectureText.value.length < 500;
    genIcon.className     = 'fas fa-wand-sparkles';
    genLabel.textContent  = 'Сгенерировать';
  }
}

function showError(msg) {
  resultTitle.textContent = 'Ошибка';
  resultArea.innerHTML = `
    <div class="empty-state">
      <div class="empty-icon" style="background:var(--red-bg);color:var(--red)"><i class="fas fa-circle-exclamation"></i></div>
      <p>${esc(msg)}</p>
      <span>Проверьте соединение и попробуйте снова</span>
    </div>`;
}

function countLines(txt) {
  return txt.split('\n').filter(l => l.trim()).length;
}


/* ═══════════════════════════════════════════
   RENDER QUESTIONS
   ═══════════════════════════════════════════ */
function renderQuestions(text, container) {
  const target = container || resultArea;
  const lines  = text.split('\n').filter(l => l.trim());
  const list   = document.createElement('div');
  list.className = 'q-list';

  lines.forEach((line, i) => {
    const item = document.createElement('div');
    item.className  = 'q-item';
    item.dataset.text = line.trim();
    item.innerHTML  = `
      <div class="q-num">${i + 1}</div>
      <div class="q-text">${esc(line.trim())}</div>
      <button class="q-copy" title="Копировать вопрос"><i class="fas fa-copy"></i></button>`;
    item.style.animationDelay = `${i * 0.04}s`;

    item.querySelector('.q-copy').addEventListener('click', e => {
      e.stopPropagation();
      navigator.clipboard.writeText(line.trim())
        .then(() => toast('Вопрос скопирован', 'ok'));
    });

    list.appendChild(item);
  });

  target.innerHTML = '';
  target.appendChild(list);
}

/* ═══════════════════════════════════════════
   SEARCH FILTER
   ═══════════════════════════════════════════ */
searchInput.addEventListener('input', () => {
  const q = searchInput.value.trim().toLowerCase();
  resultArea.querySelectorAll('.q-item').forEach(item => {
    const match = item.dataset.text.toLowerCase().includes(q);
    item.classList.toggle('hidden', !match);
  });
});

/* ═══════════════════════════════════════════
   RESULT ACTIONS
   ═══════════════════════════════════════════ */
copyAllBtn.addEventListener('click', () => {
  if (!state.lastResult) return;
  navigator.clipboard.writeText(state.lastResult)
    .then(() => toast('Всё скопировано', 'ok'));
});

clearBtn.addEventListener('click', () => {
  state.lastResult            = '';
  resultTitle.textContent     = 'Результат';
  resultToolbar.style.display = 'none';
  searchInput.value           = '';
  resultArea.innerHTML = `
    <div class="empty-state">
      <div class="empty-icon"><i class="fas fa-list-check"></i></div>
      <p>Вопросы появятся здесь</p>
      <span>Загрузите материал и нажмите «Сгенерировать»</span>
    </div>`;
});

dlTxt.addEventListener('click', () => {
  if (!state.lastResult) { toast('Нет данных', 'error'); return; }
  saveAs(new Blob([state.lastResult], { type: 'text/plain;charset=utf-8' }), 'nova_questions.txt');
  toast('TXT сохранён', 'ok');
});

dlPdf.addEventListener('click', () => {
  if (!state.lastResult) { toast('Нет данных', 'error'); return; }
  const { jsPDF } = window.jspdf;
  const doc   = new jsPDF();
  const lines = doc.splitTextToSize(state.lastResult, 170);
  let y = 15;
  lines.forEach(line => {
    if (y > 275) { doc.addPage(); y = 15; }
    doc.text(line, 15, y);
    y += 7;
  });
  doc.save('nova_questions.pdf');
  toast('PDF сохранён', 'ok');
});

dlDocx.addEventListener('click', async () => {
  if (!state.lastResult) { toast('Нет данных', 'error'); return; }
  const { Document, Packer, Paragraph, TextRun } = window.docx;
  const paras = state.lastResult.split('\n').filter(l => l.trim()).map(line =>
    new Paragraph({ children: [new TextRun(line.trim())] })
  );
  const doc  = new Document({ sections: [{ children: paras }] });
  const blob = await Packer.toBlob(doc);
  saveAs(blob, 'nova_questions.docx');
  toast('DOCX сохранён', 'ok');
});


/* ═══════════════════════════════════════════
   HISTORY (localStorage)
   ═══════════════════════════════════════════ */
const HIST_KEY = 'nova-history';

function getHistory() {
  try { return JSON.parse(localStorage.getItem(HIST_KEY)) || []; }
  catch { return []; }
}

function saveToHistory(result, preview) {
  const hist = getHistory();
  hist.unshift({
    id      : Date.now(),
    date    : new Date().toLocaleString('ru', { day:'2-digit', month:'2-digit', year:'numeric', hour:'2-digit', minute:'2-digit' }),
    count   : countLines(result),
    preview : preview,
    result  : result,
  });
  localStorage.setItem(HIST_KEY, JSON.stringify(hist.slice(0, 30))); // макс. 30
}

function renderHistory() {
  const hist = getHistory();
  if (!hist.length) {
    historyList.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon"><i class="fas fa-clock-rotate-left"></i></div>
        <p>История пуста</p>
        <span>Результаты генераций сохраняются автоматически</span>
      </div>`;
    return;
  }

  historyList.innerHTML = '';
  hist.forEach(item => {
    const el = document.createElement('div');
    el.className  = 'hist-item';
    el.innerHTML  = `
      <div class="hist-meta">
        <span class="hist-date"><i class="fas fa-clock" style="margin-right:5px;opacity:.5"></i>${item.date}</span>
        <span class="hist-badge">${item.count} вопросов</span>
      </div>
      <div class="hist-preview">${esc(item.preview)}…</div>
      <div class="hist-actions">
        <button class="hist-btn view-btn" data-id="${item.id}"><i class="fas fa-eye"></i> Посмотреть</button>
        <button class="hist-btn copy-btn" data-id="${item.id}"><i class="fas fa-copy"></i> Копировать</button>
        <button class="hist-btn del del-btn" data-id="${item.id}"><i class="fas fa-trash-can"></i> Удалить</button>
      </div>`;

    el.querySelector('.view-btn').addEventListener('click', () => {
      /* переключиться на generate и показать результат */
      $$('.nav-btn').forEach(b => b.classList.remove('active'));
      $$('.page').forEach(p => p.classList.remove('active'));
      document.querySelector('.nav-btn[data-page="generate"]').classList.add('active');
      $('page-generate').classList.add('active');
      $('pageTitle').textContent = pageNames.generate;
      state.lastResult = item.result;
      renderQuestions(item.result);
      resultToolbar.style.display = '';
      resultTitle.textContent     = 'Результат';
      closeSidebar();
    });

    el.querySelector('.copy-btn').addEventListener('click', () => {
      navigator.clipboard.writeText(item.result)
        .then(() => toast('Скопировано', 'ok'));
    });

    el.querySelector('.del-btn').addEventListener('click', () => {
      const updated = getHistory().filter(h => h.id !== item.id);
      localStorage.setItem(HIST_KEY, JSON.stringify(updated));
      el.style.animation = 'fadeUp .2s ease reverse';
      setTimeout(() => { el.remove(); if (!historyList.children.length) renderHistory(); }, 180);
      toast('Запись удалена');
    });

    historyList.appendChild(el);
  });
}

clearHistoryBtn.addEventListener('click', () => {
  localStorage.removeItem(HIST_KEY);
  renderHistory();
  toast('История очищена');
});


/* ═══════════════════════════════════════════
   CHAT
   ═══════════════════════════════════════════ */

/* Quick prompts */
quickPrompts?.querySelectorAll('.qprompt').forEach(btn => {
  btn.addEventListener('click', () => {
    chatInput.value = btn.dataset.msg;
    autoResizeChat();
    chatInput.focus();
    quickPrompts.style.display = 'none';
  });
});

sendBtn.addEventListener('click', sendChat);
chatInput.addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendChat(); }
});
chatInput.addEventListener('input', autoResizeChat);

function autoResizeChat() {
  chatInput.style.height = 'auto';
  chatInput.style.height = Math.min(chatInput.scrollHeight, 110) + 'px';
}

async function sendChat() {
  const msg = chatInput.value.trim();
  if (!msg) return;

  quickPrompts && (quickPrompts.style.display = 'none');
  addMsg('user', msg);
  chatInput.value = '';
  chatInput.style.height = 'auto';

  const typingId = addTyping();
  try {
    const res  = await fetch(`${API}/chat`, {
      method : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body   : JSON.stringify({ message: msg }),
    });
    const data = await res.json();
    removeTyping(typingId);
    addMsg('bot', data.result || ('Ошибка: ' + (data.error || 'неизвестно')));
  } catch {
    removeTyping(typingId);
    addMsg('bot', 'Нет соединения с сервером. Проверьте, что бэкенд запущен.');
  }
}

function addMsg(role, text) {
  const isUser = role === 'user';
  const time   = new Date().toLocaleTimeString('ru', { hour: '2-digit', minute: '2-digit' });
  const wrap   = document.createElement('div');
  wrap.className = `msg ${role}`;
  wrap.innerHTML = `
    <div class="msg-av"><i class="fas fa-${isUser ? 'user' : 'bolt'}"></i></div>
    <div class="msg-body">
      <div class="msg-bubble">${esc(text).replace(/\n/g, '<br>')}</div>
      <div class="msg-time">${time}</div>
    </div>`;
  chatMsgs.appendChild(wrap);
  chatMsgs.scrollTop = chatMsgs.scrollHeight;
}

function addTyping() {
  const id   = 'typing-' + Date.now();
  const wrap = document.createElement('div');
  wrap.className = 'msg bot'; wrap.id = id;
  wrap.innerHTML = `
    <div class="msg-av"><i class="fas fa-bolt"></i></div>
    <div class="msg-body">
      <div class="msg-bubble">
        <div class="typing-dots"><span></span><span></span><span></span></div>
      </div>
    </div>`;
  chatMsgs.appendChild(wrap);
  chatMsgs.scrollTop = chatMsgs.scrollHeight;
  return id;
}

function removeTyping(id) { document.getElementById(id)?.remove(); }

/* ═══════════════════════════════════════════
   UTILS
   ═══════════════════════════════════════════ */
function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
