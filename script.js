// Demo credentials (replaceable later)
const VALID_USERNAME = 'user';
const VALID_PASSWORD = 'pass';

const GROQ_API_KEY = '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';
const GROQ_ENDPOINT = 'https://api.groq.com/openai/v1/audio/transcriptions';

const loginScreen = document.getElementById('login-screen');
const appScreen = document.getElementById('app-screen');
const loginForm = document.getElementById('login-form');
const usernameInput = document.getElementById('username');
const passwordInput = document.getElementById('password');
const recordBtn = document.getElementById('record-btn');
const mikeImg = document.getElementById('mike-img');
const notesList = document.getElementById('notes-list');

let mediaRecorder;
let audioChunks = [];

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

async function startRecording() {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaRecorder = new MediaRecorder(stream);
        audioChunks = [];

        mediaRecorder.ondataavailable = (e) => {
            if (e.data.size > 0) audioChunks.push(e.data);
        };

        mediaRecorder.onstop = async () => {
            stream.getTracks().forEach(t => t.stop());
            const audioBlob = new Blob(audioChunks, { type: 'audio/webm' });
            recordBtn.disabled = true;
            recordBtn.textContent = 'Transcribing…';
            await transcribeAudio(audioBlob);
            recordBtn.disabled = false;
            recordBtn.textContent = 'Start Recording';
        };

        mediaRecorder.start();
        recordBtn.textContent = 'Recording…';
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
            body: formData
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

function saveNote(text) {
    const notes = JSON.parse(localStorage.getItem('parking_lot_notes') || '[]');
    const title = text.split(/\s+/).slice(0, 6).join(' ') || 'Recording';
    notes.unshift({
        id: Date.now(),
        title: title,
        text: text,
        createdAt: new Date().toISOString()
    });
    localStorage.setItem('parking_lot_notes', JSON.stringify(notes));
}

function renderNotes() {
    const notes = JSON.parse(localStorage.getItem('parking_lot_notes') || '[]');
    notesList.innerHTML = '';
    notes.forEach(note => {
        const li = document.createElement('li');
        li.innerHTML = `<strong>${note.title}</strong><br>${note.text}<br><small>${new Date(note.createdAt).toLocaleString()}</small>`;
        notesList.appendChild(li);
    });
}