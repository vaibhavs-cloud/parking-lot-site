// Demo credentials (replaceable later)
const VALID_USERNAME = 'user';
const VALID_PASSWORD = 'pass';

// Groq key lives only in browser memory — never saved to disk or repo
let GROQ_API_KEY = '';
const GROQ_ENDPOINT = 'https://api.groq.com/openai/v1/audio/transcriptions';

// DOM
const loginScreen = document.getElementById('login-screen');
const appScreen = document.getElementById('app-screen');
const loginForm = document.getElementById('login-form');
const usernameInput = document.getElementById('username');
const passwordInput = document.getElementById('password');
const recordBtn = document.getElementById('record-btn');
const btnText = recordBtn.querySelector('.btn-text');
const waveform = document.getElementById('waveform');
const notesList = document.getElementById('notes-list');
const emptyState = document.getElementById('empty-state');
const notesCount = document.getElementById('notes-count');
const keyInput = document.getElementById('groq-key');
const keyIndicator = document.getElementById('key-indicator');
const toastEl = document.getElementById('toast');

// Modal
const modal = document.getElementById('note-modal');
const modalBackdrop = document.getElementById('modal-backdrop');
const modalClose = document.getElementById('modal-close');
const modalTitle = document.getElementById('modal-title');
const modalText = document.getElementById('modal-text');
const modalDate = document.getElementById('modal-date');
const modalLength = document.getElementById('modal-length');
const modalCopy = document.getElementById('modal-copy');
const modalDelete = document.getElementById('modal-delete');

let currentModalNoteId = null;

let mediaRecorder;
let audioChunks = [];

// ---------- Auth ----------
loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (usernameInput.value === VALID_USERNAME && passwordInput.value === VALID_PASSWORD) {
        loginScreen.style.display = 'none';
        appScreen.style.display = 'flex';
        renderNotes();
    } else {
        alert('Invalid credentials');
    }
});

// ---------- Runtime key ----------
keyInput.addEventListener('input', (e) => {
    GROQ_API_KEY = e.target.value.trim();
    keyIndicator.classList.toggle('active', !!GROQ_API_KEY);
    keyIndicator.querySelector('span').textContent = GROQ_API_KEY ? 'Key set' : 'Key not set';
});

// ---------- Recording ----------
async function startRecording() {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaRecorder = new MediaRecorder(stream);
        audioChunks = [];

        mediaRecorder.ondataavailable = (e) => {
            if (e.data.size > 0) audioChunks.push(e.data);
        };

        mediaRecorder.onstop = async () => {
            stream.getTracks().forEach((t) => t.stop());
            waveform.classList.remove('active');
            const audioBlob = new Blob(audioChunks, { type: 'audio/webm' });
            recordBtn.classList.remove('recording');
            btnText.textContent = 'Transcribing…';
            recordBtn.disabled = true;
            await transcribeAudio(audioBlob);
            recordBtn.disabled = false;
            btnText.textContent = 'Start Recording';
        };

        mediaRecorder.start();
        recordBtn.classList.add('recording');
        waveform.classList.add('active');
        btnText.textContent = 'Recording…';
    } catch (err) {
        alert('Microphone access denied');
        console.error(err);
    }
}

function stopRecording() {
    if (mediaRecorder && mediaRecorder.state !== 'inactive') {
        mediaRecorder.stop();
    }
}

recordBtn.addEventListener('click', () => {
    if (mediaRecorder && mediaRecorder.state === 'recording') {
        stopRecording();
    } else {
        startRecording();
    }
});

// ---------- Transcription ----------
async function transcribeAudio(blob) {
    const formData = new FormData();
    formData.append('file', blob, 'recording.webm');
    formData.append('model', 'whisper-large-v3');
    formData.append('response_format', 'json');

    let text = '';
    try {
        const response = await fetch(GROQ_ENDPOINT, {
            method: 'POST',
            headers: { Authorization: `Bearer ${GROQ_API_KEY}` },
            body: formData,
        });

        if (!response.ok) throw new Error(`Groq error: ${response.status}`);
        const data = await response.json();
        text = data.text || '(no transcription)';
    } catch (err) {
        console.error('Transcription failed', err);
        text = '(transcription unavailable – try again)';
    }

    saveNote(text);
    renderNotes();
}

// ---------- Notes ----------
function saveNote(text) {
    const notes = JSON.parse(localStorage.getItem('parking_lot_notes') || '[]');
    const title = text.split(/\s+/).slice(0, 6).join(' ') || 'Recording';
    notes.unshift({
        id: Date.now(),
        title: title,
        text: text,
        createdAt: new Date().toISOString(),
    });
    localStorage.setItem('parking_lot_notes', JSON.stringify(notes));
}

function deleteNote(id) {
    let notes = JSON.parse(localStorage.getItem('parking_lot_notes') || '[]');
    notes = notes.filter((n) => n.id !== id);
    localStorage.setItem('parking_lot_notes', JSON.stringify(notes));
    renderNotes();
    showToast('Note deleted');
    closeModal();
}

function copyNote(text) {
    navigator.clipboard.writeText(text).then(() => {
        showToast('Copied to clipboard');
    });
}

function openNote(id) {
    const notes = JSON.parse(localStorage.getItem('parking_lot_notes') || '[]');
    const note = notes.find((n) => n.id === id);
    if (!note) return;

    currentModalNoteId = id;
    modalTitle.textContent = note.title;
    modalText.textContent = note.text;
    modalDate.textContent = new Date(note.createdAt).toLocaleString();
    modalLength.textContent = `${note.text.length} characters`;

    modal.style.display = 'flex';
    document.body.style.overflow = 'hidden';
}

function closeModal() {
    modal.style.display = 'none';
    currentModalNoteId = null;
    document.body.style.overflow = '';
}

function renderNotes() {
    const notes = JSON.parse(localStorage.getItem('parking_lot_notes') || '[]');
    notesCount.textContent = notes.length;

    if (notes.length === 0) {
        emptyState.style.display = 'flex';
        notesList.innerHTML = '';
        return;
    }

    emptyState.style.display = 'none';
    notesList.innerHTML = '';

    notes.forEach((note) => {
        const li = document.createElement('li');
        li.className = 'note-item';
        li.dataset.id = note.id;

        li.innerHTML = `
            <div class="note-title">${escapeHtml(note.title)}</div>
            <div class="note-text">${escapeHtml(note.text)}</div>
            <div class="note-meta">
                <span>${new Date(note.createdAt).toLocaleString()}</span>
                <div class="note-actions">
                    <button class="btn-copy" data-text="${escapeHtmlAttribute(note.text)}" title="Copy">⧉</button>
                    <button class="btn-delete" data-id="${note.id}" title="Delete">×</button>
                </div>
            </div>
        `;

        // Click on note item opens detail modal (but not on buttons)
        li.addEventListener('click', (e) => {
            if (!e.target.closest('.note-actions')) {
                openNote(note.id);
            }
        });

        // Copy button
        li.querySelector('.btn-copy').addEventListener('click', (e) => {
            e.stopPropagation();
            copyNote(note.text);
        });

        // Delete button
        li.querySelector('.btn-delete').addEventListener('click', (e) => {
            e.stopPropagation();
            deleteNote(note.id);
        });

        notesList.appendChild(li);
    });
}

function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

function escapeHtmlAttribute(str) {
    return str.replace(/"/g, '&quot;');
}

// ---------- Modal handlers ----------
modalClose.addEventListener('click', closeModal);
modalBackdrop.addEventListener('click', closeModal);

modalCopy.addEventListener('click', () => {
    const notes = JSON.parse(localStorage.getItem('parking_lot_notes') || '[]');
    const note = notes.find((n) => n.id === currentModalNoteId);
    if (note) {
        copyNote(note.text);
        closeModal();
        showToast('Copied to clipboard');
    }
});

modalDelete.addEventListener('click', () => {
    if (currentModalNoteId) {
        deleteNote(currentModalNoteId);
    }
});

// Close modal on Escape key
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.style.display === 'flex') {
        closeModal();
    }
});

// ---------- Toast ----------
function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    setTimeout(() => toastEl.classList.remove('show'), 2000);
}
