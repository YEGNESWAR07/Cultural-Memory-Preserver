// API Configuration
const API_BASE = 'http://localhost:3000/api';

// State
let currentAudioBlob = null;
let currentAudioPath = null;
let mediaRecorder = null;
let audioChunks = [];
let generatedStoryText = '';

// ============ INITIALIZATION ============

document.addEventListener('DOMContentLoaded', () => {
    initializeApp();
});

function initializeApp() {
    setupEventListeners();
    loadArchive();
    setupSmoothScrolling();
}

// ============ EVENT LISTENERS ============

function setupEventListeners() {
    // Upload
    const uploadArea = document.getElementById('uploadArea');
    const fileInput = document.getElementById('fileInput');

    uploadArea.addEventListener('click', () => fileInput.click());
    uploadArea.addEventListener('dragover', handleDragOver);
    uploadArea.addEventListener('dragleave', handleDragLeave);
    uploadArea.addEventListener('drop', handleDrop);
    fileInput.addEventListener('change', handleFileSelect);

    // Recording
    document.getElementById('recordBtn').addEventListener('click', startRecording);
    document.getElementById('stopRecordBtn').addEventListener('click', stopRecording);

    // Transcription Form
    document.getElementById('transcriptionForm').addEventListener('submit', saveToArchive);
    document.getElementById('cancelBtn').addEventListener('click', cancelTranscription);
    document.getElementById('enhanceBtn').addEventListener('click', enhanceTranscription);

    // Archive Search
    document.getElementById('searchBtn').addEventListener('click', performSearch);
    document.getElementById('clearSearchBtn').addEventListener('click', clearSearch);
    document.getElementById('searchInput').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') performSearch();
    });

    // Generate Story
    document.getElementById('generateForm').addEventListener('submit', generateStory);
    document.getElementById('saveGeneratedBtn')?.addEventListener('click', saveGeneratedStory);
    document.getElementById('copyGeneratedBtn')?.addEventListener('click', copyGeneratedText);

    // Modal
    document.getElementById('closeModal').addEventListener('click', closeModal);
    document.getElementById('itemModal').addEventListener('click', (e) => {
        if (e.target.id === 'itemModal') closeModal();
    });
}

function setupSmoothScrolling() {
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({ behavior: 'smooth', block: 'start' });

                // Update active nav
                document.querySelectorAll('.nav a').forEach(link => link.classList.remove('active'));
                this.classList.add('active');
            }
        });
    });
}

// ============ FILE UPLOAD ============

function handleDragOver(e) {
    e.preventDefault();
    e.currentTarget.classList.add('drag-over');
}

function handleDragLeave(e) {
    e.currentTarget.classList.remove('drag-over');
}

function handleDrop(e) {
    e.preventDefault();
    e.currentTarget.classList.remove('drag-over');

    const files = e.dataTransfer.files;
    if (files.length > 0) {
        uploadFile(files[0]);
    }
}

function handleFileSelect(e) {
    const files = e.target.files;
    if (files.length > 0) {
        uploadFile(files[0]);
    }
}

async function uploadFile(file) {
    const uploadStatus = document.getElementById('uploadStatus');
    uploadStatus.classList.remove('hidden');
    uploadStatus.innerHTML = '<div class="spinner"></div><p>Uploading...</p>';

    const formData = new FormData();
    formData.append('audio', file);

    try {
        const response = await fetch(`${API_BASE}/upload`, {
            method: 'POST',
            body: formData
        });

        const data = await response.json();

        if (data.success) {
            uploadStatus.innerHTML = `<p class="text-primary">✓ Upload successful!</p>`;
            currentAudioPath = data.path;
            showTranscriptionForm(data.path);

            // Try to transcribe if browser supports it
            attemptTranscription();
        } else {
            throw new Error(data.error || 'Upload failed');
        }
    } catch (error) {
        console.error('Upload error:', error);
        uploadStatus.innerHTML = `<p class="text-error">✗ Upload failed: ${error.message}</p>`;
    }
}

// ============ AUDIO RECORDING ============

async function startRecording() {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

        mediaRecorder = new MediaRecorder(stream);
        audioChunks = [];

        mediaRecorder.ondataavailable = (e) => {
            audioChunks.push(e.data);
        };

        mediaRecorder.onstop = async () => {
            const audioBlob = new Blob(audioChunks, { type: 'audio/webm' });
            currentAudioBlob = audioBlob;

            // Display audio preview
            const audioPreview = document.getElementById('audioPreview');
            audioPreview.innerHTML = `
                <audio controls class="audio-player">
                    <source src="${URL.createObjectURL(audioBlob)}" type="audio/webm">
                </audio>
            `;
            audioPreview.classList.remove('hidden');

            // Upload the recorded audio
            await uploadRecordedAudio(audioBlob);
        };

        mediaRecorder.start();

        // Update UI
        document.getElementById('recordBtn').classList.add('hidden');
        document.getElementById('stopRecordBtn').classList.remove('hidden');
        document.getElementById('recordingStatus').innerHTML = '<p class="text-primary">🔴 Recording...</p>';

    } catch (error) {
        console.error('Recording error:', error);
        alert('Could not access microphone. Please check permissions.');
    }
}

function stopRecording() {
    if (mediaRecorder && mediaRecorder.state !== 'inactive') {
        mediaRecorder.stop();
        mediaRecorder.stream.getTracks().forEach(track => track.stop());

        // Update UI
        document.getElementById('recordBtn').classList.remove('hidden');
        document.getElementById('stopRecordBtn').classList.add('hidden');
        document.getElementById('recordingStatus').innerHTML = '<p class="text-secondary">✓ Recording saved</p>';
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
            currentAudioPath = data.path;
            showTranscriptionForm(data.path);
            attemptTranscription();
        }
    } catch (error) {
        console.error('Upload recorded audio error:', error);
    }
}

// ============ TRANSCRIPTION ============

function attemptTranscription() {
    // Check if browser supports Web Speech API
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        const recognition = new SpeechRecognition();

        recognition.continuous = false;
        recognition.interimResults = false;

        recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            document.getElementById('itemTranscription').value = transcript;
        };

        recognition.onerror = (event) => {
            console.log('Speech recognition error:', event.error);
        };

        // Note: This is a simplified implementation
        // In production, you'd need to play the audio and capture it
    }
}

function showTranscriptionForm(audioPath) {
    document.getElementById('transcriptionSection').style.display = 'block';
    document.getElementById('audioPath').value = audioPath;

    // Scroll to form
    document.getElementById('transcriptionSection').scrollIntoView({ behavior: 'smooth' });
}

function cancelTranscription() {
    document.getElementById('transcriptionForm').reset();
    document.getElementById('transcriptionSection').style.display = 'none';
    currentAudioPath = null;
    currentAudioBlob = null;
}

async function enhanceTranscription() {
    const transcription = document.getElementById('itemTranscription').value;
    const category = document.getElementById('itemCategory').value;

    if (!transcription) {
        alert('Please enter a transcription first');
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

// ============ SAVE TO ARCHIVE ============

async function saveToArchive(e) {
    e.preventDefault();

    const item = {
        title: document.getElementById('itemTitle').value,
        category: document.getElementById('itemCategory').value,
        region: document.getElementById('itemRegion').value,
        language: document.getElementById('itemLanguage').value,
        dialect: document.getElementById('itemDialect').value,
        transcription: document.getElementById('itemTranscription').value,
        audio_path: document.getElementById('audioPath').value,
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
            cancelTranscription();
            loadArchive();

            // Scroll to archive
            setTimeout(() => {
                document.getElementById('archive').scrollIntoView({ behavior: 'smooth' });
            }, 500);
        } else {
            throw new Error(data.error);
        }
    } catch (error) {
        console.error('Save error:', error);
        showNotification('Failed to save to archive', 'error');
    }
}

// ============ ARCHIVE ============

async function loadArchive() {
    const archiveList = document.getElementById('archiveList');
    archiveList.innerHTML = '<div class="spinner"></div>';

    try {
        const response = await fetch(`${API_BASE}/archive`);
        const data = await response.json();

        if (data.success) {
            displayArchiveItems(data.items);
        } else {
            throw new Error(data.error);
        }
    } catch (error) {
        console.error('Load archive error:', error);
        archiveList.innerHTML = '<p class="text-muted text-center">Failed to load archive</p>';
    }
}

function displayArchiveItems(items) {
    const archiveList = document.getElementById('archiveList');

    if (items.length === 0) {
        archiveList.innerHTML = `
            <div class="glass-card text-center">
                <p class="text-muted">No items in archive yet. Start by uploading or recording!</p>
            </div>
        `;
        return;
    }

    const itemsHTML = items.map(item => {
        const icon = getCategoryIcon(item.category);
        const badge = getCategoryBadge(item.category);

        return `
            <div class="archive-item" onclick="showItemDetails(${item.id})">
                <div class="archive-item-icon">${icon}</div>
                <div class="archive-item-content">
                    <div class="archive-item-title">${escapeHtml(item.title)}</div>
                    <div class="archive-item-meta">
                        <span class="badge ${badge}">${item.category.replace('_', ' ')}</span>
                        ${item.region ? `<span>📍 ${escapeHtml(item.region)}</span>` : ''}
                        ${item.language ? `<span>🗣️ ${escapeHtml(item.language)}</span>` : ''}
                        <span>📅 ${new Date(item.created_at).toLocaleDateString()}</span>
                    </div>
                </div>
            </div>
        `;
    }).join('');

    archiveList.innerHTML = `<div class="grid grid-1" style="gap: var(--spacing-md);">${itemsHTML}</div>`;
}

function getCategoryIcon(category) {
    const icons = {
        'folk_song': '🎵',
        'temple_chant': '🕉️',
        'village_story': '📖',
        'other': '🎭'
    };
    return icons[category] || '🎭';
}

function getCategoryBadge(category) {
    const badges = {
        'folk_song': 'badge-folk',
        'temple_chant': 'badge-chant',
        'village_story': 'badge-story',
        'other': 'badge-other'
    };
    return badges[category] || 'badge-other';
}

// ============ ITEM DETAILS ============

async function showItemDetails(id) {
    try {
        const response = await fetch(`${API_BASE}/archive/${id}`);
        const data = await response.json();

        if (data.success) {
            const item = data.item;
            const icon = getCategoryIcon(item.category);
            const badge = getCategoryBadge(item.category);

            const modalBody = document.getElementById('modalBody');
            modalBody.innerHTML = `
                <div class="text-center mb-lg">
                    <div style="font-size: 4rem;">${icon}</div>
                    <h2>${escapeHtml(item.title)}</h2>
                    <span class="badge ${badge}">${item.category.replace('_', ' ')}</span>
                </div>

                ${item.audio_path ? `
                    <div class="audio-player mb-md">
                        <audio controls style="width: 100%;">
                            <source src="${item.audio_path}" type="audio/mpeg">
                            <source src="${item.audio_path}" type="audio/webm">
                        </audio>
                    </div>
                ` : ''}

                <div class="grid grid-2 mb-md">
                    ${item.region ? `<div><strong>Region:</strong> ${escapeHtml(item.region)}</div>` : ''}
                    ${item.language ? `<div><strong>Language:</strong> ${escapeHtml(item.language)}</div>` : ''}
                    ${item.dialect ? `<div><strong>Dialect:</strong> ${escapeHtml(item.dialect)}</div>` : ''}
                    <div><strong>Added:</strong> ${new Date(item.created_at).toLocaleString()}</div>
                </div>

                ${item.transcription ? `
                    <div class="glass-card">
                        <h4>Transcription</h4>
                        <p style="white-space: pre-wrap; line-height: 1.8;">${escapeHtml(item.transcription)}</p>
                    </div>
                ` : ''}
            `;

            document.getElementById('itemModal').classList.add('active');
        }
    } catch (error) {
        console.error('Load item error:', error);
    }
}

function closeModal() {
    document.getElementById('itemModal').classList.remove('active');
}

// ============ SEARCH ============

async function performSearch() {
    const query = document.getElementById('searchInput').value;
    const category = document.getElementById('filterCategory').value;
    const region = document.getElementById('filterRegion').value;

    if (!query && !category && !region) {
        loadArchive();
        return;
    }

    const archiveList = document.getElementById('archiveList');
    archiveList.innerHTML = '<div class="spinner"></div>';

    try {
        let url = `${API_BASE}/search?q=${encodeURIComponent(query || '*')}`;
        if (category) url += `&category=${encodeURIComponent(category)}`;
        if (region) url += `&region=${encodeURIComponent(region)}`;

        const response = await fetch(url);
        const data = await response.json();

        if (data.success) {
            displayArchiveItems(data.items);
        } else {
            throw new Error(data.error);
        }
    } catch (error) {
        console.error('Search error:', error);
        archiveList.innerHTML = '<p class="text-muted text-center">Search failed</p>';
    }
}

function clearSearch() {
    document.getElementById('searchInput').value = '';
    document.getElementById('filterCategory').value = '';
    document.getElementById('filterRegion').value = '';
    loadArchive();
}

// ============ STORY GENERATION ============

async function generateStory(e) {
    e.preventDefault();

    const category = document.getElementById('genCategory').value;
    const region = document.getElementById('genRegion').value;
    const theme = document.getElementById('genTheme').value;
    const style = document.getElementById('genStyle').value;
    const context = document.getElementById('genContext').value;

    const generateBtn = document.getElementById('generateBtn');
    generateBtn.disabled = true;
    generateBtn.innerHTML = '<span>⏳</span> Generating...';

    const outputDiv = document.getElementById('generatedOutput');
    outputDiv.classList.add('hidden');

    try {
        const response = await fetch(`${API_BASE}/generate-story`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ category, region, theme, style, context })
        });

        const data = await response.json();

        if (data.success) {
            generatedStoryText = data.story;
            document.getElementById('generatedText').textContent = data.story;
            outputDiv.classList.remove('hidden');

            // Scroll to output
            outputDiv.scrollIntoView({ behavior: 'smooth' });
        } else {
            throw new Error(data.error);
        }
    } catch (error) {
        console.error('Generate error:', error);
        showNotification('Story generation failed: ' + error.message, 'error');
    } finally {
        generateBtn.disabled = false;
        generateBtn.innerHTML = '<span>✨</span> Generate Story';
    }
}

async function saveGeneratedStory() {
    const category = document.getElementById('genCategory').value;
    const region = document.getElementById('genRegion').value;
    const theme = document.getElementById('genTheme').value;

    const item = {
        title: `Generated: ${theme || category.replace('_', ' ')}`,
        category: category,
        region: region,
        language: '',
        dialect: '',
        transcription: generatedStoryText,
        audio_path: null,
        metadata: { generated: true, theme }
    };

    try {
        const response = await fetch(`${API_BASE}/archive`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(item)
        });

        const data = await response.json();

        if (data.success) {
            showNotification('Saved to archive!', 'success');
            loadArchive();
        } else {
            throw new Error(data.error);
        }
    } catch (error) {
        console.error('Save generated error:', error);
        showNotification('Failed to save', 'error');
    }
}

function copyGeneratedText() {
    navigator.clipboard.writeText(generatedStoryText).then(() => {
        showNotification('Copied to clipboard!', 'success');
    }).catch(err => {
        console.error('Copy error:', err);
    });
}

// ============ UTILITIES ============

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function showNotification(message, type = 'info') {
    // Simple notification - could be enhanced with a toast library
    const color = type === 'success' ? 'var(--success)' :
        type === 'error' ? 'var(--error)' :
            'var(--primary-color)';

    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${color};
        color: white;
        padding: 1rem 1.5rem;
        border-radius: var(--radius-md);
        box-shadow: var(--shadow-lg);
        z-index: 9999;
        animation: slideInRight 0.3s ease;
    `;
    notification.textContent = message;

    document.body.appendChild(notification);

    setTimeout(() => {
        notification.style.animation = 'slideOutRight 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// Make showItemDetails available globally
window.showItemDetails = showItemDetails;
