/* =============================================
   NOVA AI — script.js (redesign)
   ============================================= */

const API_BASE_URL = 'http://127.0.0.1:5000';

/* ---------- DOM Refs ---------- */
const sidebar          = document.getElementById('sidebar');
const sidebarOverlay   = document.getElementById('sidebarOverlay');
const menuBtn          = document.getElementById('menuBtn');
const sidebarClose     = document.getElementById('sidebarClose');
const navItems         = document.querySelectorAll('.nav-item');
const sections         = document.querySelectorAll('.section');
const sectionTitle     = document.getElementById('sectionTitle');

const uploadZone       = document.getElementById('uploadZone');
const fileInput        = document.getElementById('fileInput');
const selectFileBtn2   = document.getElementById('selectFileBtn2');
const fileInfoDiv      = document.getElementById('fileInfo');
const fileNameSpan     = document.getElementById('fileName');
const fileSizeSpan     = document.getElementById('fileSize');
const removeFileBtn    = document.getElementById('removeFileBtn');

const lectureText      = document.getElementById('lectureText');
const charCountSpan    = document.getElementById('charCount');
const charNeeded       = document.getElementById('charNeeded');
const charHint         = document.getElementById('charHint');
const generateBtn      = document.getElementById('generateBtn');
const btnSpinner       = document.getElementById('btnSpinner');

const resultContent    = document.getElementById('resultContent');
const resultActions    = document.getElementById('resultActions');
const copyResultBtn    = document.getElementById('copyResultBtn');
const clearResultBtn   = document.getElementById('clearResultBtn');
const downloadPdfBtn   = document.getElementById('downloadPdfBtn');
const downloadDocxBtn  = document.getElementById('downloadDocxBtn');
const downloadTxtBtn   = document.getElementById('downloadTxtBtn');
const toast            = document.getElementById('toast');

const chatMessages     = document.getElementById('chatMessages');
const chatInput        = document.getElementById('chatInput');
const sendChatBtn      = document.getElementById('sendChatBtn');

const themeToggleBtn        = document.getElementById('themeToggleBtn');
const themeToggleBtnMobile  = document.getElementById('themeToggleBtnMobile');
const themeIcon             = document.getElementById('themeIcon');
const themeIconMobile       = document.getElementById('themeIconMobile');
const themeLabel            = document.getElementById('themeLabel');

let currentFile    = null;
let lastResultText = '';

/* ============================================
   THEME
   ============================================ */
function applyTheme(dark) {
    document.body.classList.toggle('dark', dark);
    localStorage.setItem('nova-theme', dark ? 'dark' : 'light');
    const icon  = dark ? 'fa-sun'  : 'fa-moon';
    const label = dark ? 'Светлая тема' : 'Тёмная тема';
    if (themeIcon)        themeIcon.className        = `fas ${icon}`;
    if (themeIconMobile)  themeIconMobile.className  = `fas ${icon}`;
    if (themeLabel)       themeLabel.textContent      = label;
}
applyTheme(localStorage.getItem('nova-theme') === 'dark');
themeToggleBtn?.addEventListener('click', () => applyTheme(!document.body.classList.contains('dark')));
themeToggleBtnMobile?.addEventListener('click', () => applyTheme(!document.body.classList.contains('dark')));

/* ============================================
   SIDEBAR
   ============================================ */
function openSidebar() {
    sidebar.classList.add('open');
    sidebarOverlay.classList.add('show');
}
function closeSidebar() {
    sidebar.classList.remove('open');
    sidebarOverlay.classList.remove('show');
}
menuBtn?.addEventListener('click', openSidebar);
sidebarClose?.addEventListener('click', closeSidebar);
sidebarOverlay?.addEventListener('click', closeSidebar);

/* ============================================
   NAVIGATION
   ============================================ */
const sectionNames = { generate: 'Генерация вопросов', chat: 'Чат с ИИ' };

navItems.forEach(item => {
    item.addEventListener('click', () => {
        const id = item.dataset.section;
        navItems.forEach(n => n.classList.remove('active'));
        sections.forEach(s => s.classList.remove('active'));
        item.classList.add('active');
        document.getElementById(`section-${id}`)?.classList.add('active');
        if (sectionTitle) sectionTitle.textContent = sectionNames[id] || '';
        closeSidebar();
    });
});

/* ============================================
   FILE UPLOAD
   ============================================ */
function triggerFile() { fileInput?.click(); }
selectFileBtn2?.addEventListener('click', triggerFile);

uploadZone?.addEventListener('click', (e) => {
    if (e.target.closest('.btn-ghost')) return;
    triggerFile();
});

uploadZone?.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadZone.classList.add('drag-over');
});
uploadZone?.addEventListener('dragleave', () => {
    uploadZone.classList.remove('drag-over');
});
uploadZone?.addEventListener('drop', async (e) => {
    e.preventDefault();
    uploadZone.classList.remove('drag-over');
    const file = e.dataTransfer.files[0];
    if (file) await processFile(file);
});

fileInput?.addEventListener('change', async (e) => {
    if (e.target.files[0]) await processFile(e.target.files[0]);
});

async function processFile(file) {
    if (file.size > 10 * 1024 * 1024) {
        showToast('Файл слишком большой (макс. 10 MB)', true);
        return;
    }
    currentFile = file;
    fileNameSpan.textContent = file.name;
    fileSizeSpan.textContent = formatBytes(file.size);
    fileInfoDiv.style.display = 'flex';

    const formData = new FormData();
    formData.append('file', file);
    try {
        const res  = await fetch(`${API_BASE_URL}/upload`, { method: 'POST', body: formData });
        const data = await res.json();
        if (data.text) {
            lectureText.value = data.text;
            updateCharCounter();
        } else {
            showToast('Ошибка чтения файла: ' + (data.error || 'неизвестно'), true);
        }
    } catch {
        showToast('Нет связи с сервером', true);
    }
}

removeFileBtn?.addEventListener('click', () => {
    currentFile       = null;
    fileInfoDiv.style.display = 'none';
    if (fileInput) fileInput.value = '';
});

function formatBytes(b) {
    if (b < 1024)       return b + ' B';
    if (b < 1024*1024)  return (b/1024).toFixed(1) + ' KB';
    return (b/(1024*1024)).toFixed(1) + ' MB';
}

/* ============================================
   CHAR COUNTER
   ============================================ */
function updateCharCounter() {
    const len    = lectureText.value.length;
    const needed = Math.max(0, 500 - len);
    charCountSpan.textContent = len;
    if (charNeeded) charNeeded.textContent = needed;

    const ready = len >= 500;
    generateBtn.disabled = !ready;

    charCountSpan.parentElement.classList.toggle('ready', ready);
    if (charHint) {
        charHint.innerHTML = ready
            ? '<span style="color:#10b981;font-weight:600">✓ Готово к генерации</span>'
            : `Нужно ещё <b>${needed}</b> символов`;
    }
}
lectureText?.addEventListener('input', updateCharCounter);
updateCharCounter();

/* ============================================
   GENERATE
   ============================================ */
generateBtn?.addEventListener('click', async () => {
    const text = lectureText.value.trim();
    if (text.length < 500) { showToast('Минимум 500 символов', true); return; }

    generateBtn.disabled = true;
    if (btnSpinner) btnSpinner.style.display = 'flex';

    resultActions.style.visibility = 'hidden';
    resultContent.innerHTML = `
        <div class="loading-state">
            <div class="loading-ring"></div>
            <p class="loading-text">Генерирую вопросы…</p>
        </div>`;

    try {
        const res  = await fetch(`${API_BASE_URL}/generate`, {
            method : 'POST',
            headers: { 'Content-Type': 'application/json' },
            body   : JSON.stringify({ text })
        });
        const data = await res.json();
        if (data.result) {
            lastResultText = data.result;
            renderResult(data.result);
            resultActions.style.visibility = 'visible';
        } else {
            resultContent.innerHTML = `<div class="empty-state"><p class="empty-title">Ошибка</p><p class="empty-hint">${escapeHtml(data.error || 'Неизвестная ошибка')}</p></div>`;
        }
    } catch {
        resultContent.innerHTML = `<div class="empty-state"><p class="empty-title">Нет связи</p><p class="empty-hint">Проверьте соединение с сервером</p></div>`;
    } finally {
        generateBtn.disabled = lectureText.value.length < 500;
        if (btnSpinner) btnSpinner.style.display = 'none';
    }
});

function renderResult(text) {
    const lines   = text.split('\n').filter(l => l.trim());
    let   html    = '<div style="padding:20px;display:flex;flex-direction:column;gap:8px;">';
    let   qIndex  = 0;

    lines.forEach(line => {
        const trimmed = line.trim();
        if (!trimmed) return;
        qIndex++;
        html += `
            <div class="question-item" style="animation-delay:${(qIndex-1)*0.04}s">
                <div class="q-num">Вопрос ${qIndex}</div>
                <div>${escapeHtml(trimmed)}</div>
            </div>`;
    });
    html += '</div>';
    resultContent.innerHTML = html;
}

/* ============================================
   RESULT ACTIONS
   ============================================ */
copyResultBtn?.addEventListener('click', () => {
    if (!lastResultText) return;
    navigator.clipboard.writeText(lastResultText).then(() => showToast('Скопировано в буфер!'));
});

clearResultBtn?.addEventListener('click', () => {
    lastResultText = '';
    resultActions.style.visibility = 'hidden';
    resultContent.innerHTML = `
        <div class="empty-state" id="emptyState">
            <div class="empty-icon"><i class="fas fa-list-check"></i></div>
            <p class="empty-title">Вопросы появятся здесь</p>
            <p class="empty-hint">Загрузите лекцию и нажмите «Сгенерировать»</p>
        </div>`;
});

downloadTxtBtn?.addEventListener('click', () => {
    if (!lastResultText) { showToast('Нет результата', true); return; }
    const blob = new Blob([lastResultText], { type: 'text/plain;charset=utf-8' });
    saveAs(blob, 'nova_questions.txt');
    showToast('TXT сохранён');
});

downloadPdfBtn?.addEventListener('click', () => {
    if (!lastResultText) { showToast('Нет результата', true); return; }
    const { jsPDF } = window.jspdf;
    const doc   = new jsPDF();
    const lines = doc.splitTextToSize(lastResultText, 170);
    doc.text(lines, 15, 15);
    doc.save('nova_questions.pdf');
    showToast('PDF сохранён');
});

downloadDocxBtn?.addEventListener('click', async () => {
    if (!lastResultText) { showToast('Нет результата', true); return; }
    const { Document, Packer, Paragraph, TextRun } = window.docx;
    const doc  = new Document({
        sections: [{ children: [new Paragraph({ children: [new TextRun(lastResultText)] })] }]
    });
    const blob = await Packer.toBlob(doc);
    saveAs(blob, 'nova_questions.docx');
    showToast('DOCX сохранён');
});

/* ============================================
   CHAT
   ============================================ */
sendChatBtn?.addEventListener('click', sendMessage);
chatInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
    }
});

// Auto-resize textarea
chatInput?.addEventListener('input', () => {
    chatInput.style.height = 'auto';
    chatInput.style.height = chatInput.scrollHeight + 'px';
});

async function sendMessage() {
    const msg = chatInput.value.trim();
    if (!msg) return;
    appendMessage('user', msg);
    chatInput.value = '';
    chatInput.style.height = 'auto';

    const typingId = showTyping();
    try {
        const res  = await fetch(`${API_BASE_URL}/chat`, {
            method : 'POST',
            headers: { 'Content-Type': 'application/json' },
            body   : JSON.stringify({ message: msg })
        });
        const data = await res.json();
        removeTyping(typingId);
        appendMessage('bot', data.result || ('Ошибка: ' + (data.error || 'неизвестно')));
    } catch {
        removeTyping(typingId);
        appendMessage('bot', 'Ошибка соединения с сервером.');
    }
}

function appendMessage(role, text) {
    const isUser  = role === 'user';
    const now     = new Date().toLocaleTimeString('ru', { hour: '2-digit', minute: '2-digit' });
    const wrapper = document.createElement('div');
    wrapper.className = `message ${role}`;

    wrapper.innerHTML = `
        <div class="msg-avatar">
            <i class="fas fa-${isUser ? 'user' : 'robot'}"></i>
        </div>
        <div>
            <div class="msg-bubble">${escapeHtml(text).replace(/\n/g, '<br>')}</div>
            <div class="msg-time">${now}</div>
        </div>`;

    chatMessages.appendChild(wrapper);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

function showTyping() {
    const id      = 'typing-' + Date.now();
    const wrapper = document.createElement('div');
    wrapper.className = 'message bot';
    wrapper.id        = id;
    wrapper.innerHTML = `
        <div class="msg-avatar"><i class="fas fa-robot"></i></div>
        <div>
            <div class="msg-bubble">
                <div class="typing-dots">
                    <span></span><span></span><span></span>
                </div>
            </div>
        </div>`;
    chatMessages.appendChild(wrapper);
    chatMessages.scrollTop = chatMessages.scrollHeight;
    return id;
}

function removeTyping(id) {
    document.getElementById(id)?.remove();
}

/* ============================================
   HELPERS
   ============================================ */
function escapeHtml(str) {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

let toastTimer;
function showToast(msg, isError = false) {
    toast.textContent = msg;
    toast.style.background = isError ? '#ef4444' : '#1e2333';
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2500);
}
