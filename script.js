// Demo credentials (replaceable later)
const VALID_USERNAME = 'user';
const VALID_PASSWORD = 'pass';

// Groq key is NOT hardcoded — paste it at runtime in the app if you want real transcription.
let GROQ_API_KEY = '';
const GROQ_ENDPOINT = 'https://api.groq.com/openai/v1/audio/transcriptions';
const WORKER_URL = 'https://transcribe-proxy.60d867f2eaa9a1dababb2d248d2768aa.workers.dev/transcribe';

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
    let text = '';

    if (GROQ_API_KEY) {
        const formData = new FormData();
        formData.append('file', blob, 'recording.webm');
        formData.append('model', 'whisper-large-v3');
        formData.append('response_format', 'json');

        try {
            const response = await fetch(WORKER_URL, {
                method: 'POST',
                body: formData
            });

            if (!response.ok) throw new Error(`Worker error: ${response.status}`);
            const data = await response.json();
            text = data.text || '(no transcription)';
        } catch (err) {
            console.error('Transcription failed', err);
            text = '(transcription unavailable – try again)';
        }
    } else {
        await new Promise(r => setTimeout(r, 1500));
        text = 'Demo mode: add your Groq API key in the app to enable real voice-to-text.';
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

// Runtime key input (not saved anywhere, memory only)
const keyInput = document.createElement('input');
keyInput.type = 'password';
keyInput.placeholder = 'Paste Groq API key (optional)';
keyInput.style.cssText = 'width:100%;padding:0.875rem;margin:0.75rem 0;border:1px solid #d1d1d6;border-radius:12px;font-size:1rem;outline:none;';
keyInput.addEventListener('input', (e) => {
    GROQ_API_KEY = e.target.value;
});
document.getElementById('mike-section').appendChild(keyInput);