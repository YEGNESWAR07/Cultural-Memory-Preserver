// API Configuration
const API_BASE = '/api';

// State
let uploadedFilePath = null;
let recordedBlob = null;
let mediaRecorder = null;
let recordingInterval = null;
let recordingSeconds = 0;

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    setupEventListeners();
});

function setupEventListeners() {
    // Upload
    const uploadArea = document.getElementById('uploadArea');
    const audioFile = document.getElementById('audioFile');

    uploadArea.addEventListener('click', () => audioFile.click());
    audioFile.addEventListener('change', handleFileSelect);

    uploadArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadArea.classList.add('drag-over');
    });

    uploadArea.addEventListener('dragleave', () => {
        uploadArea.classList.remove('drag-over');
    });

    uploadArea.addEventListener('drop', (e) => {
        e.preventDefault();
        uploadArea.classList.remove('drag-over');
        const files = e.dataTransfer.files;
        if (files.length > 0) {
            handleFile(files[0]);
        }
    });

    // Recording
    document.getElementById('startRecordBtn').addEventListener('click', startRecording);
    document.getElementById('stopRecordBtn').addEventListener('click', stopRecording);

    // Form
    document.getElementById('transcriptionForm').addEventListener('submit', saveToArchive);
    document.getElementById('enhanceBtn').addEventListener('click', enhanceTranscription);
}

// File Upload
function handleFileSelect(e) {
    const file = e.target.files[0];
    if (file) {
        handleFile(file);
    }
}

async function handleFile(file) {
    if (!file.type.startsWith('audio/')) {
        showNotification('Please select an audio file', 'error');
        return;
    }

    const uploadStatus = document.getElementById('uploadStatus');
    uploadStatus.innerHTML = '<div class="spinner"></div><p class="text-center">Uploading...</p>';
    uploadStatus.classList.remove('hidden');

    const formData = new FormData();
    formData.append('audio', file);

    try {
        const response = await fetch(`${API_BASE}/upload`, {
            method: 'POST',
            body: formData
        });

        const data = await response.json();

        if (data.success) {
            uploadedFilePath = data.path;
            uploadStatus.innerHTML = `
                <div style="background: var(--bg-tertiary); padding: var(--spacing-md); border-radius: var(--radius-md); border: 1px solid var(--border-color);">
                    <p style="color: var(--success); margin: 0;">✅ File uploaded successfully!</p>
                    <p class="text-muted" style="font-size: 0.875rem; margin-top: 0.5rem;">${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MB)</p>
                </div>
            `;

            showAudioPreview(uploadedFilePath);
            showTranscriptionForm();
            showNotification('File uploaded successfully!', 'success');
        } else {
            throw new Error(data.error);
        }
    } catch (error) {
        console.error('Upload error:', error);
        uploadStatus.innerHTML = `<p style="color: var(--error);">❌ Upload failed: ${error.message}</p>`;
        showNotification('Upload failed', 'error');
    }
}

// Recording
async function startRecording() {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

        mediaRecorder = new MediaRecorder(stream);
        const audioChunks = [];

        mediaRecorder.ondataavailable = (e) => {
            audioChunks.push(e.data);
        };

        mediaRecorder.onstop = () => {
            recordedBlob = new Blob(audioChunks, { type: 'audio/webm' });
            const audioUrl = URL.createObjectURL(recordedBlob);

            showAudioPreview(audioUrl);
            showTranscriptionForm();
            showNotification('Recording saved!', 'success');

            // Upload recorded audio
            uploadRecordedAudio(recordedBlob);
        };

        mediaRecorder.start();

        // UI updates
        document.getElementById('startRecordBtn').disabled = true;
        document.getElementById('stopRecordBtn').disabled = false;
        document.getElementById('recordIcon').textContent = '🔴';

        // Start timer
        recordingSeconds = 0;
        recordingInterval = setInterval(() => {
            recordingSeconds++;
            const minutes = Math.floor(recordingSeconds / 60);
            const seconds = recordingSeconds % 60;
            document.getElementById('recordingTime').textContent =
                `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
        }, 1000);

    } catch (error) {
        console.error('Recording error:', error);
        showNotification('Failed to start recording. Please check microphone permissions.', 'error');
    }
}

function stopRecording() {
    if (mediaRecorder && mediaRecorder.state !== 'inactive') {
        mediaRecorder.stop();
        mediaRecorder.stream.getTracks().forEach(track => track.stop());

        // UI updates
        document.getElementById('startRecordBtn').disabled = false;
        document.getElementById('stopRecordBtn').disabled = true;
        document.getElementById('recordIcon').textContent = '🎙️';

        // Stop timer
        clearInterval(recordingInterval);
    }
}

async function uploadRecordedAudio(blob) {
    const formData = new FormData();
    formData.append('audio', blob, 'recording.webm');

    try {
        const response = await fetch(`${API_BASE}/upload`, {
            method: 'POST',
            body: formData
        });

        const data = await response.json();

        if (data.success) {
            uploadedFilePath = data.path;
        }
    } catch (error) {
        console.error('Upload recorded audio error:', error);
    }
}

// Show Audio Preview
function showAudioPreview(audioUrl) {
    const preview = document.getElementById('audioPreview');
    const player = document.getElementById('audioPlayer');

    player.src = audioUrl;
    preview.classList.remove('hidden');

    // Scroll to preview
    preview.scrollIntoView({ behavior: 'smooth' });

    // Show helpful message
    showNotification('Please enter transcription manually or use AI enhancement', 'info');
}

// Show Transcription Form
function showTranscriptionForm() {
    const section = document.getElementById('transcriptionSection');
    section.classList.remove('hidden');
}

// Save to Archive
async function saveToArchive(e) {
    e.preventDefault();

    const item = {
        title: document.getElementById('itemTitle').value,
        category: document.getElementById('itemCategory').value,
        region: document.getElementById('itemRegion').value,
        language: document.getElementById('itemLanguage').value,
        dialect: document.getElementById('itemDialect').value,
        transcription: document.getElementById('itemTranscription').value,
        audio_path: uploadedFilePath,
        metadata: {}
    };

    try {
        const response = await fetch(`${API_BASE}/archive`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(item)
        });

        const data = await response.json();

        if (data.success) {
            showNotification('Saved to archive successfully!', 'success');

            // Reset form
            document.getElementById('transcriptionForm').reset();
            document.getElementById('audioPreview').classList.add('hidden');
            document.getElementById('transcriptionSection').classList.add('hidden');
            document.getElementById('uploadStatus').classList.add('hidden');
            uploadedFilePath = null;
            recordedBlob = null;

            // Redirect to archive
            setTimeout(() => {
                if (confirm('Item saved! Would you like to view the archive?')) {
                    window.location.href = 'archive.html';
                }
            }, 1500);
        } else {
            throw new Error(data.error);
        }
    } catch (error) {
        console.error('Save error:', error);
        showNotification('Failed to save: ' + error.message, 'error');
    }
}

// Enhance Transcription with AI
async function enhanceTranscription() {
    const transcription = document.getElementById('itemTranscription').value;
    const category = document.getElementById('itemCategory').value;

    if (!transcription) {
        showNotification('Please enter a transcription first', 'warning');
        return;
    }

    if (!category) {
        showNotification('Please select a category first', 'warning');
        return;
    }

    const enhanceBtn = document.getElementById('enhanceBtn');
    enhanceBtn.disabled = true;
    enhanceBtn.innerHTML = '<span>⏳</span> Enhancing...';

    try {
        const response = await fetch(`${API_BASE}/enhance-transcription`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ transcription, category })
        });

        const data = await response.json();

        if (data.success) {
            document.getElementById('itemTranscription').value = data.enhanced;
            showNotification('Transcription enhanced!', 'success');
        } else {
            throw new Error(data.error);
        }
    } catch (error) {
        console.error('Enhance error:', error);
        showNotification('Enhancement failed', 'error');
    } finally {
        enhanceBtn.disabled = false;
        enhanceBtn.innerHTML = '<span>✨</span> Enhance with AI';
    }
}

// Notification System
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `toast ${type}`;
    notification.innerHTML = `
        <div style="display: flex; align-items: center; gap: var(--spacing-sm);">
            <span style="font-size: 1.5rem;">${getNotificationIcon(type)}</span>
            <span>${message}</span>
        </div>
    `;

    document.body.appendChild(notification);

    setTimeout(() => {
        notification.style.animation = 'slideOutRight 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

function getNotificationIcon(type) {
    switch (type) {
        case 'success': return '✅';
        case 'error': return '❌';
        case 'warning': return '⚠️';
        default: return 'ℹ️';
    }
}
