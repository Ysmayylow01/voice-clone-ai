/**
 * Voice Clone AI - Professional JavaScript
 * ElevenLabs API Integration
 * Turkmen Language Support
 */

// ========================================
// Global State
// ========================================
const state = {
    uploadedFiles: [],
    recordedBlobs: [],
    isRecording: false,
    mediaRecorder: null,
    audioChunks: [],
    recordingStartTime: null,
    recordingTimer: null,
    voices: [],
    currentAudioUrl: null
};

// ========================================
// DOM Elements
// ========================================
const elements = {
    // Tabs
    tabBtns: document.querySelectorAll('.tab-btn'),
    tabContents: document.querySelectorAll('.tab-content'),
    
    // Upload
    uploadZone: document.getElementById('upload-zone'),
    fileInput: document.getElementById('file-input'),
    fileList: document.getElementById('file-list'),
    
    // Recorder
    recordBtn: document.getElementById('record-btn'),
    stopBtn: document.getElementById('stop-btn'),
    recorderCircle: document.getElementById('recorder-circle'),
    recordingWaves: document.getElementById('recording-waves'),
    recorderTimer: document.getElementById('recorder-timer'),
    recorderStatus: document.getElementById('recorder-status'),
    recordedAudio: document.getElementById('recorded-audio'),
    
    // Form
    voiceName: document.getElementById('voice-name'),
    voiceDesc: document.getElementById('voice-desc'),
    cloneBtn: document.getElementById('clone-btn'),
    
    // TTS
    ttsText: document.getElementById('tts-text'),
    charCount: document.getElementById('char-count'),
    voiceSelect: document.getElementById('voice-select'),
    modelSelect: document.getElementById('model-select'),
    generateBtn: document.getElementById('generate-btn'),
    clearText: document.getElementById('clear-text'),
    pasteText: document.getElementById('paste-text'),
    ttsOutput: document.getElementById('tts-output'),
    audioPlayer: document.getElementById('audio-player'),
    downloadBtn: document.getElementById('download-btn'),
    newAudioBtn: document.getElementById('new-audio-btn'),
    
    // Voices Grid
    voicesGrid: document.getElementById('voices-grid'),
    
    // Loading & Toast
    loadingOverlay: document.getElementById('loading-overlay'),
    loadingText: document.getElementById('loading-text'),
    toastContainer: document.getElementById('toast-container')
};

// ========================================
// Utility Functions
// ========================================
function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

function formatFileSize(bytes) {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function showToast(type, title, message) {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    const icons = {
        success: 'fa-check-circle',
        error: 'fa-exclamation-circle',
        warning: 'fa-exclamation-triangle',
        info: 'fa-info-circle'
    };
    
    toast.innerHTML = `
        <i class="fas ${icons[type]} toast-icon"></i>
        <div class="toast-content">
            <div class="toast-title">${title}</div>
            <div class="toast-message">${message}</div>
        </div>
        <button class="toast-close"><i class="fas fa-times"></i></button>
    `;
    
    toast.querySelector('.toast-close').addEventListener('click', () => {
        toast.remove();
    });
    
    elements.toastContainer.appendChild(toast);
    
    setTimeout(() => {
        toast.style.animation = 'toast-in 0.3s ease reverse';
        setTimeout(() => toast.remove(), 300);
    }, 5000);
}

function showLoading(text = 'Proseslenýär...') {
    elements.loadingText.textContent = text;
    elements.loadingOverlay.classList.remove('hidden');
}

function hideLoading() {
    elements.loadingOverlay.classList.add('hidden');
}

function updateCloneButton() {
    const hasName = elements.voiceName.value.trim().length > 0;
    const hasFiles = state.uploadedFiles.length > 0 || state.recordedBlobs.length > 0;
    elements.cloneBtn.disabled = !(hasName && hasFiles);
}

// ========================================
// Tab Switching
// ========================================
function initTabs() {
    elements.tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const tab = btn.dataset.tab;
            
            // Update buttons
            elements.tabBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            
            // Update content
            elements.tabContents.forEach(c => c.classList.remove('active'));
            document.getElementById(`${tab}-tab`).classList.add('active');
        });
    });
}

// ========================================
// File Upload
// ========================================
function initUpload() {
    // Click to upload
    elements.uploadZone.addEventListener('click', () => {
        elements.fileInput.click();
    });
    
    // File selection
    elements.fileInput.addEventListener('change', (e) => {
        handleFiles(e.target.files);
    });
    
    // Drag and drop
    elements.uploadZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        elements.uploadZone.classList.add('dragover');
    });
    
    elements.uploadZone.addEventListener('dragleave', () => {
        elements.uploadZone.classList.remove('dragover');
    });
    
    elements.uploadZone.addEventListener('drop', (e) => {
        e.preventDefault();
        elements.uploadZone.classList.remove('dragover');
        handleFiles(e.dataTransfer.files);
    });
}

function handleFiles(files) {
    Array.from(files).forEach(file => {
        if (file.type.startsWith('audio/')) {
            state.uploadedFiles.push(file);
            addFileToList(file);
        } else {
            showToast('error', 'Ýalňyş faýl', `${file.name} - ses faýly däl`);
        }
    });
    updateCloneButton();
}

function addFileToList(file) {
    const fileItem = document.createElement('div');
    fileItem.className = 'file-item';
    fileItem.innerHTML = `
        <div class="file-item-info">
            <i class="fas fa-music"></i>
            <div>
                <div class="file-item-name">${file.name}</div>
                <div class="file-item-size">${formatFileSize(file.size)}</div>
            </div>
        </div>
        <button class="file-item-remove" title="Aýyr">
            <i class="fas fa-times"></i>
        </button>
    `;
    
    fileItem.querySelector('.file-item-remove').addEventListener('click', (e) => {
        e.stopPropagation();
        const index = state.uploadedFiles.indexOf(file);
        if (index > -1) {
            state.uploadedFiles.splice(index, 1);
        }
        fileItem.remove();
        updateCloneButton();
    });
    
    elements.fileList.appendChild(fileItem);
}

// ========================================
// Audio Recording
// ========================================
function initRecorder() {
    elements.recordBtn.addEventListener('click', startRecording);
    elements.stopBtn.addEventListener('click', stopRecording);
}

async function startRecording() {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        
        state.mediaRecorder = new MediaRecorder(stream);
        state.audioChunks = [];
        
        state.mediaRecorder.ondataavailable = (e) => {
            if (e.data.size > 0) {
                state.audioChunks.push(e.data);
            }
        };
        
        state.mediaRecorder.onstop = () => {
            const audioBlob = new Blob(state.audioChunks, { type: 'audio/wav' });
            state.recordedBlobs.push(audioBlob);
            addRecordedAudio(audioBlob);
            updateCloneButton();
            
            // Stop all tracks
            stream.getTracks().forEach(track => track.stop());
        };
        
        state.mediaRecorder.start();
        state.isRecording = true;
        state.recordingStartTime = Date.now();
        
        // Update UI
        elements.recordBtn.classList.add('hidden');
        elements.stopBtn.classList.remove('hidden');
        elements.recorderCircle.classList.add('recording');
        elements.recordingWaves.classList.add('active');
        elements.recorderStatus.textContent = 'Ýazgy alnýar...';
        
        // Start timer
        state.recordingTimer = setInterval(updateRecordingTimer, 1000);
        
    } catch (err) {
        showToast('error', 'Mikrofon ýalňyşlygy', 'Mikrofona giriş rugsady gerek');
        console.error('Recording error:', err);
    }
}

function stopRecording() {
    if (state.mediaRecorder && state.isRecording) {
        state.mediaRecorder.stop();
        state.isRecording = false;
        
        // Update UI
        elements.recordBtn.classList.remove('hidden');
        elements.stopBtn.classList.add('hidden');
        elements.recorderCircle.classList.remove('recording');
        elements.recordingWaves.classList.remove('active');
        elements.recorderStatus.textContent = 'Ýazgy tamamlandy';
        
        // Stop timer
        clearInterval(state.recordingTimer);
        elements.recorderTimer.textContent = '00:00';
    }
}

function updateRecordingTimer() {
    const elapsed = Math.floor((Date.now() - state.recordingStartTime) / 1000);
    elements.recorderTimer.textContent = formatTime(elapsed);
}

function addRecordedAudio(blob) {
    const url = URL.createObjectURL(blob);
    const recordedItem = document.createElement('div');
    recordedItem.className = 'recorded-item';
    recordedItem.innerHTML = `
        <audio controls src="${url}"></audio>
        <button class="btn btn-icon file-item-remove" title="Poz">
            <i class="fas fa-trash"></i>
        </button>
    `;
    
    recordedItem.querySelector('.file-item-remove').addEventListener('click', () => {
        const index = state.recordedBlobs.indexOf(blob);
        if (index > -1) {
            state.recordedBlobs.splice(index, 1);
        }
        recordedItem.remove();
        updateCloneButton();
    });
    
    elements.recordedAudio.appendChild(recordedItem);
}

// ========================================
// Voice Cloning
// ========================================
function initCloneForm() {
    elements.voiceName.addEventListener('input', updateCloneButton);
    elements.voiceDesc.addEventListener('input', updateCloneButton);
    
    elements.cloneBtn.addEventListener('click', cloneVoice);
}

async function cloneVoice() {
    const name = elements.voiceName.value.trim();
    const description = elements.voiceDesc.value.trim();
    
    if (!name) {
        showToast('error', 'Ýalňyşlyk', 'Ses ady hökman');
        return;
    }
    
    if (state.uploadedFiles.length === 0 && state.recordedBlobs.length === 0) {
        showToast('error', 'Ýalňyşlyk', 'Azyk ses faýly hökman');
        return;
    }
    
    showLoading('Ses klonlanýar... Bu birnäçe minut dowam edip biler');
    
    const formData = new FormData();
    formData.append('name', name);
    formData.append('description', description);
    
    // Add uploaded files
    state.uploadedFiles.forEach(file => {
        formData.append('samples', file);
    });
    
    // Add recorded blobs
    state.recordedBlobs.forEach((blob, index) => {
        formData.append('samples', blob, `recording_${index}.wav`);
    });
    
    try {
        const response = await fetch('/api/voices/clone', {
            method: 'POST',
            body: formData
        });
        
        const data = await response.json();
        
        if (data.success) {
            showToast('success', 'Üstünlik!', 'Ses üstünlikli klonlandy');
            
            // Reset form
            elements.voiceName.value = '';
            elements.voiceDesc.value = '';
            elements.fileList.innerHTML = '';
            elements.recordedAudio.innerHTML = '';
            state.uploadedFiles = [];
            state.recordedBlobs = [];
            updateCloneButton();
            
            // Refresh voices
            loadVoices();
        } else {
            showToast('error', 'Klonlama ýalňyşlygy', data.error || 'Bir ýalňyşlyk ýüze çykdy');
        }
    } catch (err) {
        showToast('error', 'Baglanyşyk ýalňyşlygy', 'Serwer bilen baglanyşyk ýok');
        console.error('Clone error:', err);
    } finally {
        hideLoading();
    }
}

// ========================================
// Text to Speech
// ========================================
function initTTS() {
    // Character count
    elements.ttsText.addEventListener('input', () => {
        const length = elements.ttsText.value.length;
        elements.charCount.textContent = `${length} / 5000`;
    });
    
    // Clear text
    elements.clearText.addEventListener('click', () => {
        elements.ttsText.value = '';
        elements.charCount.textContent = '0 / 5000';
    });
    
    // Paste text
    elements.pasteText.addEventListener('click', async () => {
        try {
            const text = await navigator.clipboard.readText();
            elements.ttsText.value = text;
            elements.charCount.textContent = `${text.length} / 5000`;
        } catch (err) {
            showToast('error', 'Gaýtala ýalňyşlygy', 'Buýruk satyrydan gaýtalaň');
        }
    });
    
    // Generate speech
    elements.generateBtn.addEventListener('click', generateSpeech);
    
    // New audio
    elements.newAudioBtn.addEventListener('click', () => {
        elements.ttsOutput.classList.add('hidden');
        elements.ttsText.value = '';
        elements.charCount.textContent = '0 / 5000';
    });
}

async function generateSpeech() {
    const text = elements.ttsText.value.trim();
    const voiceId = elements.voiceSelect.value;
    const modelId = elements.modelSelect.value;
    
    if (!text) {
        showToast('error', 'Ýalňyşlyk', 'Tekst hökman');
        return;
    }
    
    if (!voiceId) {
        showToast('error', 'Ýalňyşlyk', 'Ses saýlaň');
        return;
    }
    
    showLoading('Ses döredilýär...');
    
    try {
        const response = await fetch('/api/text-to-speech', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                text: text,
                voice_id: voiceId,
                model_id: modelId
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            state.currentAudioUrl = data.audio_url;
            elements.audioPlayer.src = data.audio_url;
            elements.downloadBtn.href = data.audio_url;
            elements.downloadBtn.download = `voice_${Date.now()}.mp3`;
            elements.ttsOutput.classList.remove('hidden');
            
            showToast('success', 'Üstünlik!', 'Ses üstünlikli döredildi');
        } else {
            showToast('error', 'Döretme ýalňyşlygy', data.error || 'Bir ýalňyşlyk ýüze çykdy');
        }
    } catch (err) {
        showToast('error', 'Baglanyşyk ýalňyşlygy', 'Serwer bilen baglanyşyk ýok');
        console.error('TTS error:', err);
    } finally {
        hideLoading();
    }
}

// ========================================
// Voices Management
// ========================================
async function loadVoices() {
    elements.voicesGrid.innerHTML = `
        <div class="loading-state">
            <div class="spinner"></div>
            <p>Sesler ýüklenýär...</p>
        </div>
    `;
    
    try {
        const response = await fetch('/api/voices');
        const data = await response.json();
        
        if (data.success) {
            state.voices = data.voices;
            renderVoices(data.voices);
            updateVoiceSelect(data.voices);
        } else {
            elements.voicesGrid.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">
                        <i class="fas fa-exclamation-circle"></i>
                    </div>
                    <h3>Ýüklenmedi</h3>
                    <p>Sesleri ýüklemek mümkin bolmady</p>
                </div>
            `;
        }
    } catch (err) {
        elements.voicesGrid.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">
                    <i class="fas fa-exclamation-circle"></i>
                </div>
                <h3>Baglanyşyk ýok</h3>
                <p>Serwer bilen baglanyşyk ýok</p>
            </div>
        `;
        console.error('Load voices error:', err);
    }
}

function renderVoices(voices) {
    if (voices.length === 0) {
        elements.voicesGrid.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">
                    <i class="fas fa-microphone-slash"></i>
                </div>
                <h3>Entek ses ýok</h3>
                <p>Ilki bilen ses klonlamagy synap görüň</p>
                <a href="#clone" class="btn btn-primary">
                    <i class="fas fa-plus"></i>
                    <span>Täze Ses Klonla</span>
                </a>
            </div>
        `;
        return;
    }
    
    elements.voicesGrid.innerHTML = voices.map(voice => `
        <div class="voice-card" data-voice-id="${voice.voice_id}">
            <div class="voice-card-header">
                <div class="voice-avatar">
                    <i class="fas fa-user"></i>
                </div>
                <div class="voice-info">
                    <h4>${escapeHtml(voice.name)}</h4>
                    <p>${voice.description ? escapeHtml(voice.description.substring(0, 50)) : 'Tanısdyryş ýok'}</p>
                </div>
            </div>
            <div class="voice-card-actions">
                <button class="btn btn-primary btn-use" data-voice-id="${voice.voice_id}">
                    <i class="fas fa-volume-up"></i>
                    <span>Ulan</span>
                </button>
                <button class="btn btn-outline btn-delete" data-voice-id="${voice.voice_id}">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        </div>
    `).join('');
    
    // Add event listeners
    document.querySelectorAll('.btn-use').forEach(btn => {
        btn.addEventListener('click', () => {
            const voiceId = btn.dataset.voiceId;
            elements.voiceSelect.value = voiceId;
            document.getElementById('speak').scrollIntoView({ behavior: 'smooth' });
            showToast('info', 'Ses saýlandy', 'Text-to-Speech bölümine geçildi');
        });
    });
    
    document.querySelectorAll('.btn-delete').forEach(btn => {
        btn.addEventListener('click', () => deleteVoice(btn.dataset.voiceId));
    });
}

function updateVoiceSelect(voices) {
    const currentValue = elements.voiceSelect.value;
    
    elements.voiceSelect.innerHTML = `
        <option value="">Ses saýlaň...</option>
        ${voices.map(voice => `
            <option value="${voice.voice_id}">${escapeHtml(voice.name)}</option>
        `).join('')}
    `;
    
    if (currentValue) {
        elements.voiceSelect.value = currentValue;
    }
}

async function deleteVoice(voiceId) {
    if (!confirm('Bu sesi pozmak isleýärsiňizmi?')) {
        return;
    }
    
    showLoading('Ses pozulýar...');
    
    try {
        const response = await fetch(`/api/voices/${voiceId}`, {
            method: 'DELETE'
        });
        
        const data = await response.json();
        
        if (data.success) {
            showToast('success', 'Üstünlik!', 'Ses üstünlikli pozuldy');
            loadVoices();
        } else {
            showToast('error', 'Pozma ýalňyşlygy', data.error || 'Bir ýalňyşlyk ýüze çykdy');
        }
    } catch (err) {
        showToast('error', 'Baglanyşyk ýalňyşlygy', 'Serwer bilen baglanyşyk ýok');
        console.error('Delete error:', err);
    } finally {
        hideLoading();
    }
}

// ========================================
// Theme Toggle
// ========================================
function initTheme() {
    const saved = localStorage.getItem('theme') || 'dark';
    applyTheme(saved);

    document.getElementById('theme-toggle').addEventListener('click', () => {
        const current = document.documentElement.getAttribute('data-theme') || 'dark';
        applyTheme(current === 'dark' ? 'light' : 'dark');
    });
}

function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
    const icon = document.getElementById('theme-icon');
    if (theme === 'light') {
        icon.className = 'fas fa-sun';
    } else {
        icon.className = 'fas fa-moon';
    }
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ========================================
// Initialization
// ========================================
document.addEventListener('DOMContentLoaded', () => {
    initTabs();
    initUpload();
    initRecorder();
    initCloneForm();
    initTTS();
    loadVoices();
    
    // Smooth scroll for anchor links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        });
    });
    
    // Theme toggle
    initTheme();

    // Health check
    fetch('/api/health')
        .then(() => console.log('Server connected'))
        .catch(() => showToast('warning', 'Serwer ýok', 'Serwer bilen baglanyşyk ýok'));
});
