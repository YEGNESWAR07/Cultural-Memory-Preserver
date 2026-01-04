// API Configuration
const API_BASE = '/api';

// State
let itemToDelete = null;

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    setupEventListeners();
    loadArchive();
});

function setupEventListeners() {
    document.getElementById('searchBtn').addEventListener('click', performSearch);
    document.getElementById('clearSearchBtn').addEventListener('click', clearSearch);
    document.getElementById('searchInput').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') performSearch();
    });

    // Modal listeners
    document.getElementById('closeModal').addEventListener('click', closeModal);
    document.getElementById('itemModal').addEventListener('click', (e) => {
        if (e.target.id === 'itemModal') closeModal();
    });

    // Delete modal listeners
    document.getElementById('closeDeleteModal').addEventListener('click', closeDeleteModal);
    document.getElementById('cancelDeleteBtn').addEventListener('click', closeDeleteModal);
    document.getElementById('confirmDeleteBtn').addEventListener('click', confirmDelete);
    document.getElementById('deleteModal').addEventListener('click', (e) => {
        if (e.target.id === 'deleteModal') closeDeleteModal();
    });
}

// Load Archive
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

// Display Archive Items
function displayArchiveItems(items) {
    const archiveList = document.getElementById('archiveList');

    if (items.length === 0) {
        archiveList.innerHTML = `
            <div class="card text-center">
                <div style="font-size: 4rem; margin-bottom: var(--spacing-md);">📭</div>
                <h3>No items in archive yet</h3>
                <p class="text-muted">Start by uploading or generating cultural content!</p>
                <div style="margin-top: var(--spacing-lg);">
                    <a href="upload.html" class="btn btn-primary">Upload Content</a>
                    <a href="generate.html" class="btn btn-secondary">Generate Story</a>
                </div>
            </div>
        `;
        return;
    }

    const itemsHTML = items.map(item => {
        const icon = getCategoryIcon(item.category);
        const badge = getCategoryBadge(item.category);
        const hasTranscription = item.transcription && item.transcription.trim().length > 0;

        return `
            <div class="archive-item">
                <div class="archive-item-icon">${icon}</div>
                <div class="archive-item-content">
                    <div class="archive-item-title">${escapeHtml(item.title)}</div>
                    <div class="archive-item-meta">
                        <span class="badge ${badge}">${item.category.replace('_', ' ')}</span>
                        ${item.region ? `<span>📍 ${escapeHtml(item.region)}</span>` : ''}
                        ${item.language ? `<span>🗣️ ${escapeHtml(item.language)}</span>` : ''}
                        <span>📅 ${new Date(item.created_at).toLocaleDateString()}</span>
                    </div>
                    <div class="archive-item-actions">
                        <button class="btn btn-secondary" onclick="showItemDetails(${item.id})" style="padding: 0.5rem 1rem; font-size: 0.875rem;">
                            <span>👁️</span>
                            View
                        </button>
                        ${hasTranscription ? `
                            <button class="btn btn-secondary" onclick="listenToItem(${item.id}, '${escapeHtml(item.category)}')" style="padding: 0.5rem 1rem; font-size: 0.875rem;">
                                <span>🔊</span>
                                Listen
                            </button>
                        ` : ''}
                        <button class="btn btn-danger" onclick="deleteItem(${item.id}, '${escapeHtml(item.title)}')" style="padding: 0.5rem 1rem; font-size: 0.875rem;">
                            <span>🗑️</span>
                            Delete
                        </button>
                    </div>
                </div>
            </div>
        `;
    }).join('');

    archiveList.innerHTML = `<div style="display: flex; flex-direction: column; gap: var(--spacing-md);">${itemsHTML}</div>`;
}

// Show Item Details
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
                    <div class="card" style="background: var(--bg-tertiary);">
                        <h4>Transcription</h4>
                        <p style="white-space: pre-wrap; line-height: 1.8; margin-top: var(--spacing-sm);">${escapeHtml(item.transcription)}</p>
                    </div>
                ` : ''}
            `;

            document.getElementById('itemModal').classList.add('active');
        }
    } catch (error) {
        console.error('Load item error:', error);
        showNotification('Failed to load item details', 'error');
    }
}

function closeModal() {
    document.getElementById('itemModal').classList.remove('active');
}

// Delete Item
function deleteItem(id, title) {
    itemToDelete = { id, title };
    document.getElementById('deleteModal').classList.add('active');
}

function closeDeleteModal() {
    document.getElementById('deleteModal').classList.remove('active');
    itemToDelete = null;
}

async function confirmDelete() {
    if (!itemToDelete) return;

    try {
        const response = await fetch(`${API_BASE}/archive/${itemToDelete.id}`, {
            method: 'DELETE'
        });

        const data = await response.json();

        if (data.success) {
            showNotification('Item deleted successfully', 'success');
            closeDeleteModal();
            loadArchive(); // Reload the archive
        } else {
            throw new Error(data.error);
        }
    } catch (error) {
        console.error('Delete error:', error);
        showNotification('Failed to delete item', 'error');
    }
}

// Search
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

// Utility Functions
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

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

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

// Make functions available globally
window.showItemDetails = showItemDetails;
window.deleteItem = deleteItem;

// Text-to-Speech for Archive Items
let currentSpeech = null;
let voicesLoaded = false;

// Load voices
function loadVoices() {
    return new Promise((resolve) => {
        let voices = window.speechSynthesis.getVoices();
        if (voices.length > 0) {
            voicesLoaded = true;
            resolve(voices);
        } else {
            window.speechSynthesis.onvoiceschanged = () => {
                voices = window.speechSynthesis.getVoices();
                voicesLoaded = true;
                resolve(voices);
            };
        }
    });
}

async function listenToItem(id, category) {
    try {
        // Fetch the item first
        const response = await fetch(`${API_BASE}/archive/${id}`);
        const data = await response.json();

        if (!data.success || !data.item.transcription) {
            showNotification('No transcription available to play', 'warning');
            return;
        }

        const text = data.item.transcription;

        // Cancel any ongoing speech
        window.speechSynthesis.cancel();

        // Small delay to ensure cancellation is complete
        setTimeout(() => {
            // Create utterance
            const utterance = new SpeechSynthesisUtterance(text);

            // Get available voices
            const voices = window.speechSynthesis.getVoices();

            // Select voice based on category
            let selectedVoice = null;

            if (voices.length > 0) {
                switch (category) {
                    case 'folk_song':
                        // Try to find female voice
                        selectedVoice = voices.find(v =>
                            v.name.toLowerCase().includes('female') ||
                            v.name.toLowerCase().includes('zira') ||
                            v.name.toLowerCase().includes('samantha')
                        ) || voices[1] || voices[0];
                        utterance.pitch = 1.2;
                        utterance.rate = 0.9;
                        break;

                    case 'temple_chant':
                        // Try to find male voice
                        selectedVoice = voices.find(v =>
                            v.name.toLowerCase().includes('male') ||
                            v.name.toLowerCase().includes('david') ||
                            v.name.toLowerCase().includes('mark')
                        ) || voices[0];
                        utterance.pitch = 0.8;
                        utterance.rate = 0.85;
                        break;

                    case 'village_story':
                        // Use default or natural voice
                        selectedVoice = voices[0];
                        utterance.pitch = 1.0;
                        utterance.rate = 1.0;
                        break;

                    default:
                        selectedVoice = voices[0];
                        utterance.pitch = 1.0;
                        utterance.rate = 1.0;
                }

                if (selectedVoice) {
                    utterance.voice = selectedVoice;
                }
            }

            utterance.volume = 1.0;

            // Event handlers
            utterance.onstart = () => {
                console.log('Speech started');
                showNotification('🔊 Playing...', 'info');
            };

            utterance.onend = () => {
                console.log('Speech ended');
                showNotification('✅ Finished', 'success');
            };

            utterance.onerror = (event) => {
                console.error('Speech error:', event);
                // Only show error for real errors, not interruptions
                if (event.error !== 'interrupted' && event.error !== 'cancelled') {
                    showNotification('Error: ' + event.error, 'error');
                }
            };

            // Speak
            console.log('Speaking text:', text.substring(0, 50) + '...');
            window.speechSynthesis.speak(utterance);

        }, 200); // 200ms delay after cancellation

    } catch (error) {
        console.error('Listen error:', error);
        showNotification('Failed to play: ' + error.message, 'error');
    }
}

window.listenToItem = listenToItem;

// Initialize voices on page load
loadVoices().then(() => {
    console.log('Voices loaded:', window.speechSynthesis.getVoices().length);
});

