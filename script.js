const API = 'http://127.0.0.1:5000';

const lectureText = document.getElementById('lectureText');
const charCount = document.getElementById('charCount');
const generateBtn = document.getElementById('generateBtn');

const resultContent = document.getElementById('resultContent');

const tabs = document.querySelectorAll('.tab');
const panes = document.querySelectorAll('.tab-pane');

let lastResult = '';

/* THEME */

const savedTheme = localStorage.getItem('nova-theme');

if(savedTheme === 'dark'){
    document.body.classList.add('dark');
}

document
    .getElementById('themeToggleBtn')
    .addEventListener('click', () => {

        document.body.classList.toggle('dark');

        localStorage.setItem(
            'nova-theme',
            document.body.classList.contains('dark')
                ? 'dark'
                : 'light'
        );
    });

/* TABS */

tabs.forEach(tab => {

    tab.addEventListener('click', () => {

        tabs.forEach(t =>
            t.classList.remove('active')
        );

        panes.forEach(p =>
            p.classList.remove('active')
        );

        tab.classList.add('active');

        document
            .getElementById(
                tab.dataset.tab + 'Pane'
            )
            .classList.add('active');
    });
});

/* COUNTER */

lectureText.addEventListener(
    'input',
    updateCounter
);

function updateCounter(){

    const len = lectureText.value.length;

    charCount.textContent = len;

    generateBtn.disabled = len < 500;

    localStorage.setItem(
        'nova-lecture',
        lectureText.value
    );
}

lectureText.value =
    localStorage.getItem('nova-lecture') || '';

updateCounter();

/* TOAST */

function toast(text){

    const div =
        document.createElement('div');

    div.className = 'toast';

    div.innerText = text;

    document
        .getElementById('toastContainer')
        .appendChild(div);

    setTimeout(() => {
        div.remove();
    }, 3000);
}

/* UPLOAD */

const uploadZone =
    document.getElementById('uploadZone');

const fileInput =
    document.getElementById('fileInput');

uploadZone.addEventListener(
    'click',
    () => fileInput.click()
);

fileInput.addEventListener(
    'change',
    async e => {

        if(e.target.files[0]){
            await processFile(
                e.target.files[0]
            );
        }
    }
);

uploadZone.addEventListener(
    'dragover',
    e => {

        e.preventDefault();

        uploadZone.style.borderColor =
            '#2563eb';
    }
);

uploadZone.addEventListener(
    'dragleave',
    () => {

        uploadZone.style.borderColor = '';
    }
);

uploadZone.addEventListener(
    'drop',
    async e => {

        e.preventDefault();

        uploadZone.style.borderColor = '';

        const file =
            e.dataTransfer.files[0];

        if(file){
            await processFile(file);
        }
    }
);

async function processFile(file){

    const formData = new FormData();

    formData.append('file', file);

    try{

        toast('Загрузка файла...');

        const res = await fetch(
            `${API}/upload`,
            {
                method:'POST',
                body:formData
            }
        );

        const data = await res.json();

        if(data.text){

            lectureText.value = data.text;

            updateCounter();

            document
                .getElementById('fileInfo')
                .classList.remove('hidden');

            document
                .getElementById('fileName')
                .innerText = file.name;

            toast('Файл загружен');

        }else{
            toast(data.error);
        }

    }catch{
        toast('Ошибка сервера');
    }
}

document
    .getElementById('removeFileBtn')
    .addEventListener('click', () => {

        document
            .getElementById('fileInfo')
            .classList.add('hidden');

        fileInput.value = '';
    });

/* GENERATE */

generateBtn.addEventListener(
    'click',
    generateQuestions
);

async function generateQuestions(){

    resultContent.innerHTML = `
        <div class="empty-state">
            <i class="fa-solid fa-spinner fa-spin"></i>
            <h2>Nova AI думает</h2>
        </div>
    `;

    try{

        const res = await fetch(
            `${API}/generate`,
            {
                method:'POST',

                headers:{
                    'Content-Type':'application/json'
                },

                body:JSON.stringify({

                    text:
                        lectureText.value,

                    difficulty:
                        document
                            .getElementById('difficulty')
                            .value,

                    questions_count:
                        document
                            .getElementById('questionsCount')
                            .value,

                    topic:
                        document
                            .getElementById('topicInput')
                            .value
                })
            }
        );

        const data = await res.json();

        if(data.result){

            lastResult = data.result;

            renderResult(data.result);

            saveHistory(data.result);

            toast('Готово');

        }else{

            toast(data.error);
        }

    }catch{

        toast('Ошибка соединения');
    }
}

function renderResult(text){

    // Ожидаем формат **Заголовок**\nсодержимое
    const sections =
        text.split('**');

    let html = '';

    for(let i = 1; i < sections.length; i += 2){

        const title = sections[i];

        const content = sections[i + 1] || '';

        // Убираем лишние переводы строк в начале/конце
        const cleanContent = content.trim();

        if(title && cleanContent){
            html += `
                <div class="result-group">

                    <h3>${escapeHtml(title)}</h3>

                    <div>
                        ${escapeHtml(cleanContent).replace(/\n/g, '<br>')}
                    </div>

                </div>
            `;
        }
    }

    if(!html){
        // Если нет ни одного заголовка **, выводим весь текст как есть
        html = `
            <div class="result-group">
                ${escapeHtml(text).replace(/\n/g,'<br>')}
            </div>
        `;
    }

    resultContent.innerHTML = html;
}

// Простейшая защита от XSS
function escapeHtml(str){
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

/* COPY */

document
    .getElementById('copyResultBtn')
    .addEventListener('click', async () => {

        if(!lastResult){
            return toast('Нет результата');
        }

        await navigator.clipboard.writeText(
            lastResult
        );

        toast('Скопировано');
    });

/* EXPORT */

document
    .getElementById('downloadTxtBtn')
    .addEventListener('click', () => {

        if(!lastResult){
            return;
        }

        const blob = new Blob(
            [lastResult],
            {type:'text/plain'}
        );

        saveAs(blob, 'questions.txt');
    });

document
    .getElementById('downloadPdfBtn')
    .addEventListener('click', () => {

        if(!lastResult){
            return;
        }

        const { jsPDF } = window.jspdf;

        const doc = new jsPDF();

        const margin = 15;
        const pageWidth = doc.internal.pageSize.getWidth();
        const maxLineWidth = pageWidth - margin * 2;

        const lines = doc.splitTextToSize(lastResult, maxLineWidth);

        let y = margin;
        const lineHeight = 7;

        for(let i = 0; i < lines.length; i++) {
            if(y + lineHeight > doc.internal.pageSize.getHeight() - margin) {
                doc.addPage();
                y = margin;
            }
            doc.text(lines[i], margin, y);
            y += lineHeight;
        }

        doc.save('questions.pdf');
    });

document
    .getElementById('downloadDocxBtn')
    .addEventListener('click', async () => {

        if(!lastResult){
            return;
        }

        const {
            Document,
            Packer,
            Paragraph,
            TextRun
        } = window.docx;

        // Разбиваем текст на абзацы по переводу строки
        const paragraphs = lastResult.split(/\n/).map(line => {
            return new Paragraph({
                children: [
                    new TextRun({
                        text: line,
                        break: line === '' ? 0 : 1
                    })
                ]
            });
        });

        const doc = new Document({
            sections: [{
                children: paragraphs
            }]
        });

        const blob = await Packer.toBlob(doc);

        saveAs(blob, 'questions.docx');
    });

/* CHAT */

const chatMessages =
    document.getElementById('chatMessages');

addMessage(
    'bot',
    'Привет! Я Nova AI.'
);

document
    .getElementById('sendChatBtn')
    .addEventListener('click', sendMessage);

document
    .getElementById('chatInput')
    .addEventListener('keypress', e => {

        if(e.key === 'Enter'){
            sendMessage();
        }
    });

async function sendMessage(){

    const input =
        document.getElementById('chatInput');

    const text =
        input.value.trim();

    if(!text){
        return;
    }

    addMessage('user', text);

    input.value = '';

    try{

        const res = await fetch(
            `${API}/chat`,
            {
                method:'POST',

                headers:{
                    'Content-Type':
                        'application/json'
                },

                body:JSON.stringify({
                    message:text
                })
            }
        );

        const data = await res.json();

        addMessage(
            'bot',
            data.result || data.error
        );

    }catch{

        addMessage(
            'bot',
            'Ошибка соединения'
        );
    }
}

function addMessage(role, text){

    const div =
        document.createElement('div');

    div.className =
        `message ${role}`;

    div.innerHTML = `
        <div class="bubble">
            ${escapeHtml(text)}
        </div>
    `;

    chatMessages.appendChild(div);

    chatMessages.scrollTop =
        chatMessages.scrollHeight;
}

/* HISTORY */

function saveHistory(result){

    const history = JSON.parse(
        localStorage.getItem(
            'nova-history'
        ) || '[]'
    );

    history.unshift({

        date:
            new Date()
                .toLocaleString(),

        result
    });

    localStorage.setItem(
        'nova-history',
        JSON.stringify(
            history.slice(0,20)
        )
    );

    renderHistory();
}

function renderHistory(){

    const history = JSON.parse(
        localStorage.getItem(
            'nova-history'
        ) || '[]'
    );

    const historyList =
        document.getElementById(
            'historyList'
        );

    historyList.innerHTML = '';

    history.forEach(item => {

        const div =
            document.createElement('div');

        div.className =
            'history-item';

        div.innerHTML = `
            <strong>${escapeHtml(item.date)}</strong>

            <p style="margin-top:10px;color:var(--muted)">
                ${escapeHtml(item.result.slice(0,160))}...
            </p>
        `;

        div.addEventListener(
            'click',
            () => {

                lastResult = item.result;

                renderResult(item.result);

                // Переключаем на вкладку "Вопросы"
                document.querySelector('.tab[data-tab="questions"]').click();

                toast('Загружено');
            }
        );

        historyList.appendChild(div);
    });
}

renderHistory();