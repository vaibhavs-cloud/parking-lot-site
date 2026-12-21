const loginForm = document.getElementById('login-form');
const usernameInput = document.getElementById('username');
const passwordInput = document.getElementById('password');
const loginScreen = document.getElementById('login-screen');
const appScreen = document.getElementById('app-screen');
const recordBtn = document.getElementById('record-btn');
const mikeImg = document.getElementById('mike-img');
const notesList = document.getElementById('notes-list');

// Hardcoded credentials (for demo)
const VALID_USERNAME = 'user';
const VALID_PASSWORD = 'pass';

// Load notes from JSON file
async function loadNotes() {
    try {
        const response = await fetch('/data/notes.json');
        if (response.ok) {
            const data = await response.json();
            return data.notes || [];
        }
    } catch (e) {
        console.warn('Could not load notes, starting empty', e);
    }
    return [];
}

// Save notes to JSON file
async function saveNotes(notes) {
    const payload = { notes };
    try {
        await fetch('/data/notes.json', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
    } catch (e) {
        console.error('Failed to save notes', e);
    }
}

// Render notes list
function renderNotes(notes) {
    notesList.innerHTML = '';
    notes.forEach(note => {
        const li = document.createElement('li');
        li.textContent = note.content;
        notesList.appendChild(li);
    });
}

// Login handling
loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = usernameInput.value.trim();
    const password = passwordInput.value.trim();
    if (username === VALID_USERNAME && password === VALID_PASSWORD) {
        loginScreen.style.display = 'none';
        appScreen.style.display = 'flex';
        // Load and render notes
        const notes = await loadNotes();
        renderNotes(notes);
    } else {
        alert('Invalid credentials');
    }
});

// Record button click - simulate recording and transcription
recordBtn.addEventListener('click', async () => {
    recordBtn.disabled = true;
    recordBtn.textContent = 'Recording...';

    // Simulate audio capture duration (2 seconds)
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Mock transcription (could be replaced with real GROQ or speech API)
    const mockTranscription = "This is a sample voice recording demonstrating the transcription feature.";

    // Create note object
    const note = {
        id: Date.now(),
        title: 'Recording ' + new Date().toLocaleTimeString(),
        content: mockTranscription,
        createdAt: new Date().toISOString()
    };

    // Load existing notes, add new, save
    const notes = await loadNotes();
    notes.push(note);
    await saveNotes({ notes });

    renderNotes(notes);

    // Re‑enable button
    recordBtn.disabled = false;
    recordBtn.textContent = 'Start Recording';
});