// ===== Constants =====
const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
const GROQ_WHISPER_URL = 'https://api.groq.com/openai/v1/audio/transcriptions';
const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';

const ACCESS_PASSWORD = 'teo2024';

// Common Whisper hallucinations when there's silence
const HALLUCINATION_PATTERNS = [
    /^thank you\.?$/i,
    /^thanks\.?$/i,
    /^thanks for watching\.?$/i,
    /^bye\.?$/i,
    /^goodbye\.?$/i,
    /^subtitles by/i,
    /^subtitles?$/i,
    /^you$/i,
    /^the end\.?$/i,
    /^please subscribe/i,
    /^Благодаря\.?$/i,
    /^До свиждане\.?$/i,
    /^Довиждане\.?$/i,
    /^Спасибо\.?$/i,
    /^Пока\.?$/i,
    /^\.*$/,
    /^\.+$/,
    /^\s*$/,
];

const LANGUAGES = [
    { code: 'bg', name: 'Bulgarian', speechCode: 'bg-BG', whisper: 'bg' },
    { code: 'en', name: 'English', speechCode: 'en-US', whisper: 'en' },
    { code: 'de', name: 'German', speechCode: 'de-DE', whisper: 'de' },
    { code: 'es', name: 'Spanish', speechCode: 'es-ES', whisper: 'es' },
    { code: 'fr', name: 'French', speechCode: 'fr-FR', whisper: 'fr' },
    { code: 'it', name: 'Italian', speechCode: 'it-IT', whisper: 'it' },
    { code: 'pt', name: 'Portuguese', speechCode: 'pt-PT', whisper: 'pt' },
    { code: 'ru', name: 'Russian', speechCode: 'ru-RU', whisper: 'ru' },
    { code: 'uk', name: 'Ukrainian', speechCode: 'uk-UA', whisper: 'uk' },
    { code: 'mk', name: 'Macedonian', speechCode: 'mk-MK', whisper: 'mk' },
    { code: 'sr', name: 'Serbian', speechCode: 'sr-RS', whisper: 'sr' },
    { code: 'el', name: 'Greek', speechCode: 'el-GR', whisper: 'el' },
    { code: 'tr', name: 'Turkish', speechCode: 'tr-TR', whisper: 'tr' },
    { code: 'ro', name: 'Romanian', speechCode: 'ro-RO', whisper: 'ro' },
    { code: 'pl', name: 'Polish', speechCode: 'pl-PL', whisper: 'pl' },
    { code: 'nl', name: 'Dutch', speechCode: 'nl-NL', whisper: 'nl' },
    { code: 'cs', name: 'Czech', speechCode: 'cs-CZ', whisper: 'cs' },
    { code: 'hr', name: 'Croatian', speechCode: 'hr-HR', whisper: 'hr' },
    { code: 'hu', name: 'Hungarian', speechCode: 'hu-HU', whisper: 'hu' },
    { code: 'sv', name: 'Swedish', speechCode: 'sv-SE', whisper: 'sv' },
    { code: 'da', name: 'Danish', speechCode: 'da-DK', whisper: 'da' },
    { code: 'no', name: 'Norwegian', speechCode: 'nb-NO', whisper: 'no' },
    { code: 'fi', name: 'Finnish', speechCode: 'fi-FI', whisper: 'fi' },
    { code: 'ar', name: 'Arabic', speechCode: 'ar-SA', whisper: 'ar' },
    { code: 'he', name: 'Hebrew', speechCode: 'he-IL', whisper: 'he' },
    { code: 'hi', name: 'Hindi', speechCode: 'hi-IN', whisper: 'hi' },
    { code: 'ja', name: 'Japanese', speechCode: 'ja-JP', whisper: 'ja' },
    { code: 'ko', name: 'Korean', speechCode: 'ko-KR', whisper: 'ko' },
    { code: 'zh', name: 'Chinese', speechCode: 'zh-CN', whisper: 'zh' },
    { code: 'th', name: 'Thai', speechCode: 'th-TH', whisper: 'th' },
    { code: 'vi', name: 'Vietnamese', speechCode: 'vi-VN', whisper: 'vi' },
];

// ===== State =====
const state = {
    lang1: localStorage.getItem('trLang1') || 'bg',
    lang2: localStorage.getItem('trLang2') || 'en',
    groqKey: localStorage.getItem('trGroqKey') || '',
    geminiKey: localStorage.getItem('trGeminiKey') || 'AIzaSyD4D0flpTZnDmRVQBRkF6U_raYW0GDHgX4',
    autoSpeak: localStorage.getItem('trAutoSpeak') !== 'false',
    isListening: false,
    isSpeaking: false,
    voices: [],
    // Speech recognition
    recognition: null,
    currentRecogLang: null,  // which lang is recognition set to
    // Echo prevention
    recentTexts: [],
    echoTimer: null,
    // Processing lock
    isProcessing: false,
};

// ===== DOM =====
const dom = {};

function cacheDom() {
    dom.lang1 = document.getElementById('lang-1');
    dom.lang2 = document.getElementById('lang-2');
    dom.swap = document.getElementById('swap-languages');
    dom.mic = document.getElementById('mic-btn');
    dom.chat = document.getElementById('chat');
    dom.interim = document.getElementById('interim');
    dom.statusBar = document.getElementById('status-bar');
    dom.statusText = document.getElementById('status-text');
    dom.settingsOverlay = document.getElementById('settings-overlay');
    dom.openSettings = document.getElementById('open-settings');
    dom.closeSettings = document.getElementById('close-settings');
    dom.autoSpeakToggle = document.getElementById('auto-speak-toggle');
    dom.groqKeyInput = document.getElementById('groq-key-input');
    dom.geminiKeyInput = document.getElementById('gemini-key-input');
    dom.aiStatus = document.getElementById('ai-status');
    dom.clearChat = document.getElementById('clear-chat');
    dom.toast = document.getElementById('toast');
    dom.browserWarning = document.getElementById('browser-warning');
    dom.volumeBar = document.getElementById('volume-bar');
}

// ===== Password Gate =====
function checkPassword() {
    return localStorage.getItem('trAuth') === ACCESS_PASSWORD;
}

function showPasswordScreen() {
    const loginScreen = document.getElementById('login-screen');
    const app = document.getElementById('app');
    if (loginScreen) loginScreen.classList.remove('hidden');
    if (app) app.classList.add('hidden');

    const form = document.getElementById('login-form');
    const input = document.getElementById('login-password');
    const error = document.getElementById('login-error');

    if (form) {
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            const val = input.value.trim();
            if (val === ACCESS_PASSWORD) {
                localStorage.setItem('trAuth', val);
                loginScreen.classList.add('hidden');
                app.classList.remove('hidden');
                init();
            } else {
                error.textContent = 'Wrong password!';
                error.classList.remove('hidden');
                input.value = '';
                input.focus();
            }
        });
    }
}

// ===== Init =====
function init() {
    cacheDom();
    populateDropdowns();
    loadSettings();
    setupEvents();
    loadVoices();
    checkSupport();
}

function populateDropdowns() {
    [dom.lang1, dom.lang2].forEach(select => {
        LANGUAGES.forEach(lang => {
            const opt = document.createElement('option');
            opt.value = lang.code;
            opt.textContent = lang.name;
            select.appendChild(opt);
        });
    });
    dom.lang1.value = state.lang1;
    dom.lang2.value = state.lang2;
}

function loadSettings() {
    dom.autoSpeakToggle.checked = state.autoSpeak;
    if (dom.groqKeyInput) {
        dom.groqKeyInput.value = state.groqKey;
    }
    if (dom.geminiKeyInput) {
        dom.geminiKeyInput.value = state.geminiKey;
    }
    updateAiStatus();
}

function updateAiStatus() {
    if (!dom.aiStatus) return;
    if (state.groqKey && state.geminiKey) {
        dom.aiStatus.textContent = 'AI active — Whisper + Gemini 2.0 Flash';
        dom.aiStatus.className = 'ai-status ai-active';
    } else if (state.groqKey) {
        dom.aiStatus.textContent = 'AI active — Whisper + Llama (add Gemini for better quality)';
        dom.aiStatus.className = 'ai-status ai-active';
    } else {
        dom.aiStatus.textContent = 'Groq AI key required for speech recognition';
        dom.aiStatus.className = 'ai-status ai-inactive';
    }
}

function loadVoices() {
    const setV = () => { state.voices = speechSynthesis.getVoices(); };
    setV();
    if (speechSynthesis.onvoiceschanged !== undefined) speechSynthesis.onvoiceschanged = setV;
}

function checkSupport() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
        dom.browserWarning.textContent = 'Speech recognition not supported. Use Chrome or Edge.';
        dom.browserWarning.classList.remove('hidden');
        dom.mic.disabled = true;
    }
    if (!state.geminiKey && !state.groqKey) {
        dom.browserWarning.textContent = 'Add an API key in Settings to start.';
        dom.browserWarning.classList.remove('hidden');
    }
}

// ===== Events =====
function setupEvents() {
    dom.mic.addEventListener('click', toggleListening);

    dom.lang1.addEventListener('change', e => {
        state.lang1 = e.target.value;
        localStorage.setItem('trLang1', e.target.value);
    });

    dom.lang2.addEventListener('change', e => {
        state.lang2 = e.target.value;
        localStorage.setItem('trLang2', e.target.value);
    });

    dom.swap.addEventListener('click', () => {
        const tmp = state.lang1;
        state.lang1 = state.lang2;
        state.lang2 = tmp;
        dom.lang1.value = state.lang1;
        dom.lang2.value = state.lang2;
        localStorage.setItem('trLang1', state.lang1);
        localStorage.setItem('trLang2', state.lang2);
        showToast('Languages swapped', 'success');
    });

    dom.clearChat.addEventListener('click', () => {
        dom.chat.innerHTML = `
            <div class="empty-state">
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"></path>
                    <path d="M19 10v2a7 7 0 0 1-14 0v-2"></path>
                    <line x1="12" y1="19" x2="12" y2="23"></line>
                    <line x1="8" y1="23" x2="16" y2="23"></line>
                </svg>
                <h3>RealTime Translator</h3>
                <p>Tap the microphone and start talking.<br>AI will detect the language and translate.</p>
            </div>`;
        showToast('Chat cleared', 'success');
    });

    dom.openSettings.addEventListener('click', () => dom.settingsOverlay.classList.remove('hidden'));
    dom.closeSettings.addEventListener('click', () => dom.settingsOverlay.classList.add('hidden'));
    dom.settingsOverlay.addEventListener('click', e => {
        if (e.target === dom.settingsOverlay) dom.settingsOverlay.classList.add('hidden');
    });

    dom.autoSpeakToggle.addEventListener('change', e => {
        state.autoSpeak = e.target.checked;
        localStorage.setItem('trAutoSpeak', e.target.checked);
    });

    if (dom.groqKeyInput) {
        dom.groqKeyInput.addEventListener('change', e => {
            state.groqKey = e.target.value.trim();
            localStorage.setItem('trGroqKey', state.groqKey);
            updateAiStatus();
            if (state.groqKey) {
                showToast('Groq AI enabled!', 'success');
                dom.browserWarning.classList.add('hidden');
            }
        });
    }

    if (dom.geminiKeyInput) {
        dom.geminiKeyInput.addEventListener('change', e => {
            state.geminiKey = e.target.value.trim();
            localStorage.setItem('trGeminiKey', state.geminiKey);
            updateAiStatus();
            if (state.geminiKey) {
                showToast('Gemini AI enabled — better translations!', 'success');
            }
        });
    }
}

// ===== SpeechRecognition — Direct real-time text =====
function createRecognition(langCode) {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return null;

    const recog = new SpeechRecognition();
    recog.lang = langCode;
    recog.continuous = true;
    recog.interimResults = true;
    recog.maxAlternatives = 1;
    return recog;
}

function startListening() {
    if (!state.geminiKey && !state.groqKey) {
        showToast('Add API key in Settings first', 'error');
        return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
        showToast('Speech recognition not supported. Use Chrome or Edge.', 'error');
        return;
    }

    state.isListening = true;
    dom.mic.classList.add('listening');

    const empty = dom.chat.querySelector('.empty-state');
    if (empty) empty.remove();

    setStatus('listening', `${getLangName(state.lang1)} / ${getLangName(state.lang2)}`);
    unlockAudio();

    // Start with lang1
    startRecognitionForLang(state.lang1);
}

function startRecognitionForLang(langCode) {
    if (!state.isListening) return;

    // Stop previous if exists
    if (state.recognition) {
        try { state.recognition.abort(); } catch (e) {}
    }

    const langDef = LANGUAGES.find(l => l.code === langCode);
    const speechCode = langDef ? langDef.speechCode : langCode;

    state.recognition = createRecognition(speechCode);
    if (!state.recognition) return;

    state.currentRecogLang = langCode;
    let lastInterim = '';

    state.recognition.onresult = (event) => {
        if (state.isSpeaking || state.isProcessing) return;

        let finalText = '';
        let interimText = '';

        for (let i = event.resultIndex; i < event.results.length; i++) {
            const r = event.results[i];
            if (r.isFinal) {
                finalText += r[0].transcript;
            } else {
                interimText += r[0].transcript;
            }
        }

        // Show interim text
        if (interimText) {
            dom.interim.innerHTML = `<p style="opacity:0.6">${escapeHtml(interimText)}</p>`;
            lastInterim = interimText;
        }

        // Process final result
        if (finalText && finalText.trim().length > 1) {
            processText(finalText.trim(), langCode);
        }
    };

    state.recognition.onend = () => {
        // Auto-restart if still listening
        if (state.isListening && !state.isSpeaking) {
            // Alternate language on restart for auto-detection
            const nextLang = state.currentRecogLang === state.lang1 ? state.lang2 : state.lang1;
            setTimeout(() => {
                if (state.isListening) startRecognitionForLang(nextLang);
            }, 100);
        }
    };

    state.recognition.onerror = (e) => {
        if (e.error === 'no-speech' || e.error === 'aborted') return;
        console.warn('Recognition error:', e.error);
        // Try other language on error
        if (state.isListening) {
            const nextLang = state.currentRecogLang === state.lang1 ? state.lang2 : state.lang1;
            setTimeout(() => {
                if (state.isListening) startRecognitionForLang(nextLang);
            }, 300);
        }
    };

    try {
        state.recognition.start();
        dom.interim.innerHTML = '<p>Listening...</p>';
    } catch (e) {
        console.warn('Recognition start failed:', e);
    }
}

function stopListening() {
    state.isListening = false;

    if (state.recognition) {
        try { state.recognition.abort(); } catch (e) {}
        state.recognition = null;
    }

    dom.mic.classList.remove('listening');
    dom.interim.innerHTML = '';
    if (dom.volumeBar) dom.volumeBar.style.width = '0%';
    setStatus('idle', 'Tap the microphone to start');
}

function toggleListening() {
    if (state.isListening) {
        stopListening();
    } else {
        startListening();
    }
}

// ===== Gemini Translation =====
async function geminiTranslate(text, recognizedLang) {
    const lang1Name = getLangName(state.lang1);
    const lang2Name = getLangName(state.lang2);

    // Determine source and target
    let sourceLang = recognizedLang;
    let targetLang = recognizedLang === state.lang1 ? state.lang2 : state.lang1;
    const targetName = getLangName(targetLang);

    const prompt = `You are a professional real-time interpreter between ${lang1Name} and ${lang2Name}.

The following text was spoken in ${getLangName(sourceLang)} (recognized by speech recognition, may have minor errors).

Translate it naturally to ${targetName} as a professional interpreter would. Understand the meaning and express it naturally.

Reply ONLY with valid JSON:
{"translation":"the natural translation to ${targetName}"}`;

    const res = await fetch(`${GEMINI_API_URL}?key=${state.geminiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            contents: [{ parts: [{ text: prompt + '\n\nText to translate: ' + text }] }],
            generationConfig: {
                temperature: 0.2,
                maxOutputTokens: 400,
                responseMimeType: 'application/json',
            },
        }),
    });

    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error?.message || 'Gemini translation failed');
    }

    const data = await res.json();
    const content = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (!content) throw new Error('Empty Gemini response');

    const jsonMatch = content.match(/\{[\s\S]*\}/);
    const parsed = JSON.parse(jsonMatch ? jsonMatch[0] : content);

    return {
        detectedLang: sourceLang,
        originalText: text,
        translatedText: parsed.translation,
    };
}

// ===== Groq Llama Translation (fallback) =====
async function llamaTranslate(text, recognizedLang) {
    const lang1Name = getLangName(state.lang1);
    const lang2Name = getLangName(state.lang2);
    const targetLang = recognizedLang === state.lang1 ? state.lang2 : state.lang1;
    const targetName = getLangName(targetLang);

    const res = await fetch(GROQ_API_URL, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${state.groqKey}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            model: 'llama-3.3-70b-versatile',
            messages: [
                {
                    role: 'system',
                    content: `You are a professional interpreter between ${lang1Name} and ${lang2Name}. Translate the text naturally to ${targetName}.

Reply ONLY with JSON:
{"translation":"natural translation to ${targetName}"}`
                },
                { role: 'user', content: text }
            ],
            temperature: 0.2,
            max_tokens: 400,
        }),
    });

    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error?.message || 'Translation failed');
    }

    const data = await res.json();
    const content = data.choices[0].message.content.trim();
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    const parsed = JSON.parse(jsonMatch ? jsonMatch[0] : content);

    return {
        detectedLang: recognizedLang,
        originalText: text,
        translatedText: parsed.translation,
    };
}

// ===== Main Pipeline: Text → Translate → Display =====
async function processText(text, recognizedLang) {
    if (state.isProcessing || state.isSpeaking) return;
    if (!text || text.trim().length < 2) return;

    // Echo check
    if (isEcho(text)) {
        dom.interim.innerHTML = '';
        return;
    }

    state.isProcessing = true;

    try {
        setStatus('translating', 'Translating...');
        dom.interim.innerHTML = `<p>${escapeHtml(text)}</p>`;

        // Translate with best available AI
        let result;
        if (state.geminiKey) {
            result = await geminiTranslate(text, recognizedLang);
        } else if (state.groqKey) {
            result = await llamaTranslate(text, recognizedLang);
        } else {
            throw new Error('No AI key configured');
        }

        // Echo check on translation
        if (isEcho(result.translatedText)) {
            state.isProcessing = false;
            dom.interim.innerHTML = '';
            if (state.isListening) {
                setStatus('listening', `${getLangName(state.lang1)} / ${getLangName(state.lang2)}`);
            }
            return;
        }

        const sourceLang = result.detectedLang;
        const targetLang = sourceLang === state.lang1 ? state.lang2 : state.lang1;
        const now = new Date();

        dom.interim.innerHTML = '';

        // Show original
        addBubble({
            text: result.originalText,
            langLabel: getLangName(sourceLang),
            time: formatTime(now),
            type: 'original',
        });

        // Show translation
        addBubble({
            text: result.translatedText,
            langLabel: getLangName(targetLang),
            time: formatTime(now),
            type: 'translated',
            extraClass: targetLang === state.lang1 ? 'lang1' : 'lang2',
        });

        // Echo protection
        setEchoProtection(result.originalText, result.originalText, result.translatedText);

        // Speak translation
        if (state.autoSpeak) {
            const langDef = LANGUAGES.find(l => l.code === targetLang);
            speakText(result.translatedText, langDef ? langDef.speechCode : targetLang);
        }

    } catch (err) {
        showToast(`Error: ${err.message}`, 'error');
        dom.interim.innerHTML = '';
        console.error('Process error:', err);
    }

    state.isProcessing = false;
    if (state.isListening && !state.isSpeaking) {
        setStatus('listening', `${getLangName(state.lang1)} / ${getLangName(state.lang2)}`);
    }
}

// ===== Echo Prevention =====
function isEcho(text) {
    const n = text.toLowerCase().trim();
    for (const recent of state.recentTexts) {
        if (isSimilar(n, recent)) return true;
    }
    return false;
}

function isSimilar(a, b) {
    if (!a || !b) return false;
    const na = a.replace(/[.,!?;:'"…\-]/g, '').replace(/\s+/g, ' ').trim();
    const nb = b.replace(/[.,!?;:'"…\-]/g, '').replace(/\s+/g, ' ').trim();
    if (na === nb) return true;
    // Check if one contains most of the other
    if (na.length > 3 && nb.length > 3) {
        if (na.includes(nb) && nb.length / na.length > 0.6) return true;
        if (nb.includes(na) && na.length / nb.length > 0.6) return true;
    }
    // Levenshtein-like check for very similar strings
    if (na.length > 5 && nb.length > 5 && Math.abs(na.length - nb.length) < 5) {
        let matches = 0;
        const shorter = na.length <= nb.length ? na : nb;
        const longer = na.length > nb.length ? na : nb;
        for (let i = 0; i < shorter.length; i++) {
            if (shorter[i] === longer[i]) matches++;
        }
        if (matches / longer.length > 0.75) return true;
    }
    return false;
}

function setEchoProtection(rawText, correctedText, translatedText) {
    clearTimeout(state.echoTimer);

    // Store all variants for echo checking
    state.recentTexts = [
        rawText.toLowerCase().trim(),
        correctedText.toLowerCase().trim(),
        translatedText.toLowerCase().trim(),
    ].filter(Boolean);

    // Clear after 6 seconds (longer than chunk duration)
    state.echoTimer = setTimeout(() => {
        state.recentTexts = [];
    }, 6000);
}

// ===== Chat UI =====
function addBubble(msg) {
    const bubble = document.createElement('div');
    bubble.className = `message-bubble bubble-${msg.type} ${msg.extraClass || ''}`;

    let speakerHtml = '';
    if (msg.type === 'translated') {
        speakerHtml = `<button class="speaker-btn" onclick="replaySpeak(this)" data-text="${escapeAttr(msg.text)}" data-lang="${escapeAttr(msg.langLabel)}" aria-label="Replay">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
                <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.08"></path>
            </svg>
        </button>`;
    }

    bubble.innerHTML = `
        <span class="lang-tag">${escapeHtml(msg.langLabel)}</span>
        <p class="text">${escapeHtml(msg.text)}${speakerHtml}</p>
        <span class="time">${msg.time}</span>
    `;

    dom.chat.appendChild(bubble);
    dom.chat.scrollTop = dom.chat.scrollHeight;
}

// ===== Status =====
function setStatus(type, text) {
    dom.statusBar.className = `status-${type}`;
    dom.statusText.textContent = text;
}

// ===== TTS =====
function unlockAudio() {
    if (!state._audioUnlocked) {
        const s = new SpeechSynthesisUtterance('');
        s.volume = 0;
        speechSynthesis.speak(s);
        state._audioUnlocked = true;
    }
}

function speakText(text, langCode) {
    speechSynthesis.cancel();
    state.isSpeaking = true;

    const u = new SpeechSynthesisUtterance(text);
    u.lang = langCode;
    u.rate = 0.9;
    u.volume = 1;

    const voice = state.voices.find(v => v.lang === langCode)
        || state.voices.find(v => v.lang.startsWith(langCode.split('-')[0]));
    if (voice) u.voice = voice;

    let hasEnded = false;
    function onDone() {
        if (hasEnded) return;
        hasEnded = true;
        // Wait a bit after TTS ends before resuming recording
        // This prevents the mic from picking up the tail of TTS
        setTimeout(() => {
            state.isSpeaking = false;
            if (state.isListening) {
                setStatus('listening', `${getLangName(state.lang1)} / ${getLangName(state.lang2)}`);
            }
        }, 1200);
    }

    u.onend = onDone;
    u.onerror = onDone;

    // Safety timeout
    const estimatedMs = Math.max(text.length * 80, 2000) + 2000;
    setTimeout(() => {
        if (!hasEnded) {
            speechSynthesis.cancel();
            onDone();
        }
    }, estimatedMs);

    setStatus('translating', 'Speaking...');
    speechSynthesis.speak(u);
}

window.replaySpeak = function(btn) {
    const text = btn.dataset.text;
    const langLabel = btn.dataset.lang;
    const langDef = LANGUAGES.find(l => l.name === langLabel);
    speakText(text, langDef ? langDef.speechCode : 'en-US');
};

// ===== Utilities =====
function getLangName(code) {
    const l = LANGUAGES.find(l => l.code === code);
    return l ? l.name : code;
}

function escapeHtml(text) {
    const d = document.createElement('div');
    d.textContent = text;
    return d.innerHTML;
}

function escapeAttr(text) {
    return text.replace(/"/g, '&quot;').replace(/'/g, '&#39;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function formatTime(date) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

let toastTimeout;
function showToast(msg, type = '') {
    clearTimeout(toastTimeout);
    dom.toast.textContent = msg;
    dom.toast.className = type ? `toast-${type}` : '';
    dom.toast.classList.remove('hidden');
    toastTimeout = setTimeout(() => dom.toast.classList.add('hidden'), 3000);
}

// ===== Start =====
document.addEventListener('DOMContentLoaded', () => {
    if (checkPassword()) {
        document.getElementById('login-screen').classList.add('hidden');
        document.getElementById('app').classList.remove('hidden');
        init();
    } else {
        showPasswordScreen();
    }
});
