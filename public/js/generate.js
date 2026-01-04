// API Configuration
const API_BASE = '/api';

// State
let generatedStoryText = '';
let speechSynthesis = window.speechSynthesis;
let currentUtterance = null;

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    setupEventListeners();
});

function setupEventListeners() {
    document.getElementById('generateForm').addEventListener('submit', generateStory);
    document.getElementById('saveGeneratedBtn').addEventListener('click', saveGeneratedStory);
    document.getElementById('copyGeneratedBtn').addEventListener('click', copyGeneratedText);
    document.getElementById('playBtn').addEventListener('click', playStory);
    document.getElementById('pauseBtn').addEventListener('click', pauseStory);
    document.getElementById('stopBtn').addEventListener('click', stopStory);
    document.getElementById('speedControl').addEventListener('input', updateSpeed);
    document.getElementById('downloadAudioBtn').addEventListener('click', downloadAudio);
}

// Generate Story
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

            showNotification('Story generated successfully!', 'success');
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

// Text-to-Speech Functions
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

async function playStory() {
    if (!generatedStoryText) {
        showNotification('No story to play', 'warning');
        return;
    }

    // Stop any ongoing speech
    if (window.speechSynthesis.speaking) {
        speechSynthesis.cancel();
    }

    try {
        // Ensure voices are loaded
        const voices = await loadVoices();

        // Create new utterance
        currentUtterance = new SpeechSynthesisUtterance(generatedStoryText);

        // Get category for voice selection
        const category = document.getElementById('genCategory').value;
        let selectedVoice = null;

        switch (category) {
            case 'folk_song':
                selectedVoice = voices.find(v =>
                    v.name.toLowerCase().includes('female') ||
                    v.name.toLowerCase().includes('zira') ||
                    v.name.toLowerCase().includes('samantha')
                );
                currentUtterance.pitch = 1.2;
                currentUtterance.rate = parseFloat(document.getElementById('speedControl').value) * 0.9;
                break;

            case 'temple_chant':
                selectedVoice = voices.find(v =>
                    v.name.toLowerCase().includes('male') ||
                    v.name.toLowerCase().includes('david') ||
                    v.name.toLowerCase().includes('mark')
                );
                currentUtterance.pitch = 0.8;
                currentUtterance.rate = parseFloat(document.getElementById('speedControl').value) * 0.85;
                break;

            case 'village_story':
                selectedVoice = voices.find(v =>
                    v.name.toLowerCase().includes('natural') ||
                    v.name.toLowerCase().includes('google')
                );
                currentUtterance.pitch = 1.0;
                currentUtterance.rate = parseFloat(document.getElementById('speedControl').value);
                break;

            default:
                currentUtterance.pitch = 1.0;
                currentUtterance.rate = parseFloat(document.getElementById('speedControl').value);
        }

        // Use selected voice or default
        if (selectedVoice) {
            currentUtterance.voice = selectedVoice;
        } else if (voices.length > 0) {
            currentUtterance.voice = voices[0];
        }

        currentUtterance.volume = 1.0;
        currentUtterance.lang = 'en-US';

        // Event listeners
        currentUtterance.onstart = () => {
            console.log('TTS started');
            document.getElementById('playBtn').disabled = true;
            document.getElementById('pauseBtn').disabled = false;
            document.getElementById('stopBtn').disabled = false;
        };

        currentUtterance.onend = () => {
            console.log('TTS ended');
            document.getElementById('playBtn').disabled = false;
            document.getElementById('pauseBtn').disabled = true;
            document.getElementById('stopBtn').disabled = true;
        };

        currentUtterance.onerror = (event) => {
            console.error('TTS error:', event);
            showNotification('Playback failed: ' + event.error, 'error');
            document.getElementById('playBtn').disabled = false;
            document.getElementById('pauseBtn').disabled = true;
            document.getElementById('stopBtn').disabled = true;
        };

        // Speak
        console.log('Starting speech synthesis...');
        speechSynthesis.speak(currentUtterance);
    } catch (error) {
        console.error('Play error:', error);
        showNotification('Failed to play: ' + error.message, 'error');
    }
}

function pauseStory() {
    if (speechSynthesis.speaking && !speechSynthesis.paused) {
        speechSynthesis.pause();
        document.getElementById('pauseBtn').innerHTML = '<span>▶️</span> Resume';
    } else if (speechSynthesis.paused) {
        speechSynthesis.resume();
        document.getElementById('pauseBtn').innerHTML = '<span>⏸️</span> Pause';
    }
}

function stopStory() {
    speechSynthesis.cancel();
    document.getElementById('playBtn').disabled = false;
    document.getElementById('pauseBtn').disabled = true;
    document.getElementById('stopBtn').disabled = true;
    document.getElementById('pauseBtn').innerHTML = '<span>⏸️</span> Pause';
}

function updateSpeed(e) {
    const speed = e.target.value;
    document.getElementById('speedValue').textContent = speed + 'x';

    if (currentUtterance && speechSynthesis.speaking) {
        // Restart with new speed
        const wasPaused = speechSynthesis.paused;
        speechSynthesis.cancel();
        playStory();
        if (wasPaused) {
            speechSynthesis.pause();
        }
    }
}

function selectVoiceForCategory(category) {
    const voices = speechSynthesis.getVoices();

    switch (category) {
        case 'folk_song':
            // Prefer female voice for folk songs
            return voices.find(v => v.name.includes('Female') || v.name.includes('female')) || voices[0];

        case 'temple_chant':
            // Prefer deep/male voice for chants
            return voices.find(v => v.name.includes('Male') || v.name.includes('male')) || voices[0];

        case 'village_story':
            // Prefer narrative voice
            return voices.find(v => v.name.includes('Natural') || v.name.includes('Samantha')) || voices[0];

        default:
            return voices[0];
    }
}

function getCategoryPitch(category) {
    switch (category) {
        case 'folk_song':
            return 1.2; // Higher pitch for songs
        case 'temple_chant':
            return 0.8; // Lower pitch for chants
        case 'village_story':
            return 1.0; // Normal pitch for stories
        default:
            return 1.0;
    }
}

// Download Audio (using Web Speech API recording)
async function downloadAudio() {
    showNotification('Audio download feature coming soon!', 'info');
    // Note: Web Speech API doesn't directly support audio file generation
    // This would require server-side TTS or MediaRecorder API
}

// Save to Archive
async function saveGeneratedStory() {
    const category = document.getElementById('genCategory').value;
    const region = document.getElementById('genRegion').value;
    const theme = document.getElementById('genTheme').value;

    // Create title from theme or category
    const title = `Generated: ${theme || category.replace('_', ' ')}`;

    // Check for duplicates
    try {
        const checkResponse = await fetch(`${API_BASE}/check-duplicate/${encodeURIComponent(title)}`);
        const checkData = await checkResponse.json();

        if (checkData.exists) {
            showNotification('A story with this title already exists. Please use a different theme.', 'error');
            return;
        }
    } catch (error) {
        console.error('Duplicate check error:', error);
    }

    const item = {
        title: title,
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
            showNotification('Saved to archive successfully!', 'success');

            // Clear form and generated content
            document.getElementById('generateForm').reset();
            document.getElementById('generatedOutput').classList.add('hidden');
            generatedStoryText = '';

            // Stop any playing audio
            if (speechSynthesis.speaking) {
                speechSynthesis.cancel();
            }

            // Scroll to top
            window.scrollTo({ top: 0, behavior: 'smooth' });

            // Optional: Redirect to archive after 2 seconds
            setTimeout(() => {
                if (confirm('Story saved! Would you like to view the archive?')) {
                    window.location.href = 'archive.html';
                }
            }, 1500);
        } else {
            throw new Error(data.error);
        }
    } catch (error) {
        console.error('Save generated error:', error);
        showNotification('Failed to save: ' + error.message, 'error');
    }
}

// Copy to Clipboard
function copyGeneratedText() {
    navigator.clipboard.writeText(generatedStoryText).then(() => {
        showNotification('Copied to clipboard!', 'success');
    }).catch(err => {
        console.error('Copy error:', err);
        showNotification('Failed to copy', 'error');
    });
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

// Initialize voices on page load
loadVoices().then(() => {
    console.log('Voices loaded:', window.speechSynthesis.getVoices().length);
});

