// This file is unchanged from the previous version, but included for completeness.
// The listener for landingThemesBtn is present and correct.
const landingPage = document.getElementById('landing-page');
const mainAppWrapper = document.getElementById('main-app-wrapper');
const landingStartBtn = document.getElementById('landing-start-btn');
const landingSettingsBtn = document.getElementById('landing-settings-btn');
const landingHistoryBtn = document.getElementById('landing-history-btn');
const landingThemesBtn = document.getElementById('landing-themes-btn');

const modal = document.getElementById('setup-modal');
const completeModal = document.getElementById('complete-modal');
const startBtn = document.getElementById('start-session-btn');
const stopBtn = document.getElementById('stop-session-btn');
const statusDisplay = document.getElementById('status');
const instructionsDisplay = document.getElementById('instructions');
const alertSound = document.getElementById('alert-sound');
const completeSound = document.getElementById('complete-sound');
const timerDisplay = document.getElementById('timer-display');
const timeLeftSpan = document.getElementById('time-left');
const videoElement = document.getElementById('live-video');
const modeTimedRadio = document.getElementById('mode-timed');
const modeFreeRadio = document.getElementById('mode-free');
const durationGroup = document.getElementById('duration-group');
const durationInput = document.getElementById("session-duration");

const chartView = document.getElementById('chart-view');
const historyView = document.getElementById('history-view');
const chartViewActions = document.getElementById('chart-view-actions');
const historyViewActions = document.getElementById('history-view-actions');
const newSessionBtn = document.getElementById('new-session-btn');
const newSessionBtnFromHistory = document.getElementById('new-session-btn-from-history');
const showHistoryBtn = document.getElementById('show-history-btn');
const showChartBtn = document.getElementById('show-chart-btn');
const sessionSummary = document.getElementById('session-summary');
const historyList = document.getElementById('history-list');

const filterTodayBtn = document.getElementById('filter-today');
const filterWeekBtn = document.getElementById('filter-week');
const filterAllBtn = document.getElementById('filter-all');
const filterButtons = [filterTodayBtn, filterWeekBtn, filterAllBtn];

// Modal References
const settingsModal = document.getElementById('settings-modal');
const themesModal = document.getElementById('themes-modal');

// Button References
const openSettingsBtn = document.getElementById('open-settings-btn');
const closeSettingsBtn = document.getElementById('close-settings-btn');
const closeThemesBtn = document.getElementById('close-themes-btn');
const saveSettingsBtn = document.getElementById('save-settings-btn');
const soundToggle = document.getElementById('setting-sound-toggle');
const delayInput = document.getElementById('setting-delay-input');
const clearHistoryBtn = document.getElementById('clear-history-btn');
const backToLandingBtn = document.getElementById('back-to-landing-btn');
const closeCompleteModalBtns = document.querySelectorAll('.close-complete-modal-btn');


// --- Global State & Settings Variables ---
let settings = {};
let badPostureStartTime = null;
let timerInterval = null;
let cosmeticCameraStream = null;
let sessionData = {};
let progressChart = null;
let fullHistory = [];
let userStats = {};
const THEMES = {
    'default': { name: 'Cyber Glow', unlocked: true },
    'theme-forest-calm': { name: 'Forest Calm', unlocked: false, unlockType: 'totalGoodTime', value: 60, description: '1 hour total of good posture.' },
    'theme-solar-flare': { name: 'Solar Flare', unlocked: false, unlockType: 'sessionsCompleted', value: 10, description: 'Complete 10 sessions.' },
    'theme-midnight-rose': { name: 'Midnight Rose', unlocked: false, unlockType: 'highScore', value: 90, description: 'Score 90% good posture in one session.' },
    'theme-earthbound': { name: 'Earthbound', unlocked: false, unlockType: 'longSession', value: 45, description: 'Finish a single session of 45+ minutes.' }
};

// --- Settings Management Functions ---
function loadSettings() {
    const savedSettings = localStorage.getItem('postureAppSettings');
    const defaults = { soundEnabled: true, slouchDelay: 3000, selectedTheme: 'default' };
    settings = savedSettings ? JSON.parse(savedSettings) : defaults;
    soundToggle.checked = settings.soundEnabled;
    delayInput.value = settings.slouchDelay / 1000;

    const savedStats = localStorage.getItem('postureUserStats');
    userStats = savedStats ? JSON.parse(savedStats) : { totalGoodTime: 0, sessionsCompleted: 0 };

    checkAllThemeUnlocks(false, null);

    applyTheme(settings.selectedTheme);
}

function saveSettings() {
    settings.soundEnabled = soundToggle.checked;
    settings.slouchDelay = parseInt(delayInput.value, 10) * 1000;
    localStorage.setItem('postureAppSettings', JSON.stringify(settings));
    alert('Settings saved!');
    settingsModal.classList.add('hidden');
}

// --- Local Storage Management ---
function loadHistory() {
    const history = localStorage.getItem('postureHistory');
    return history ? JSON.parse(history) : [];
}

function saveSession(session) {
    const history = loadHistory();
    history.unshift(session);
    if (history.length > 20) history.pop();
    localStorage.setItem('postureHistory', JSON.stringify(history));
}

// --- Date Helper Function ---
function getFriendlyDateHeader(date) {
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const isToday = today.getFullYear() === date.getFullYear() && today.getMonth() === date.getMonth() && today.getDate() === date.getDate();
    const isYesterday = yesterday.getFullYear() === date.getFullYear() && yesterday.getMonth() === date.getMonth() && yesterday.getDate() === date.getDate();
    if (isToday) return "Today";
    if (isYesterday) return "Yesterday";
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    return date.toLocaleDateString(undefined, options);
}

// --- Event Listeners ---
document.addEventListener('DOMContentLoaded', loadSettings);

// Landing Page Listeners
landingStartBtn.addEventListener('click', () => {
    landingPage.classList.add('hidden');
    modal.classList.remove('hidden');
});

landingSettingsBtn.addEventListener('click', () => {
    settingsModal.classList.remove('hidden');
});

landingThemesBtn.addEventListener('click', () => {
    renderThemeSelector();
    themesModal.classList.remove('hidden');
});

landingHistoryBtn.addEventListener('click', () => {
    fullHistory = loadHistory();
    fullHistory.sort((a, b) => new Date(b.date) - new Date(a.date));
    let historyHtml = '';
    let lastDateHeader = '';
    if (fullHistory.length > 0) {
        fullHistory.forEach(s => {
            const sessionDate = new Date(s.date);
            const currentDateHeader = getFriendlyDateHeader(sessionDate);
            if (currentDateHeader !== lastDateHeader) { historyHtml += `<h2 class="date-header">${currentDateHeader}</h2>`; lastDateHeader = currentDateHeader; }
            historyHtml += `<div class="history-item"><strong>${sessionDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</strong><br>Good: ${s.goodPosture}% | Slouching: ${s.badPosture}% | Away: ${s.away}%</div>`;
        });
    } else { historyHtml = '<p>No history yet. Complete a session to start tracking.</p>'; }
    historyList.innerHTML = historyHtml;
    renderFilteredChart('all');

    completeModal.classList.remove('hidden');
    chartView.classList.add('hidden');
    chartViewActions.classList.add('hidden');
    historyView.classList.remove('hidden');
    historyViewActions.classList.remove('hidden');
});

// Session Control Listeners
startBtn.addEventListener('click', startSession);
stopBtn.addEventListener('click', () => stopSession(true));

// Modal Navigation Listeners
const startNew = () => {
    completeModal.classList.add('hidden');
    modal.classList.remove('hidden');
    landingPage.classList.add('hidden');
};
newSessionBtn.addEventListener('click', startNew);
newSessionBtnFromHistory.addEventListener('click', startNew);
showHistoryBtn.addEventListener('click', () => { chartView.classList.add('hidden'); chartViewActions.classList.add('hidden'); historyView.classList.remove('hidden'); historyViewActions.classList.remove('hidden'); });
showChartBtn.addEventListener('click', () => { historyView.classList.add('hidden'); historyViewActions.classList.add('hidden'); chartView.classList.remove('hidden'); chartViewActions.classList.remove('hidden'); });

// Chart Filter Listeners
filterTodayBtn.addEventListener('click', () => renderFilteredChart('today'));
filterWeekBtn.addEventListener('click', () => renderFilteredChart('week'));
filterAllBtn.addEventListener('click', () => renderFilteredChart('all'));
modeFreeRadio.addEventListener('change', () => durationGroup.classList.add('hidden'));
modeTimedRadio.addEventListener('change', () => durationGroup.classList.remove('hidden'));

// Settings/Themes Modal Listeners
openSettingsBtn.addEventListener('click', () => {
    settingsModal.classList.remove('hidden');
});
closeSettingsBtn.addEventListener('click', () => settingsModal.classList.add('hidden'));
closeThemesBtn.addEventListener('click', () => themesModal.classList.add('hidden'));
saveSettingsBtn.addEventListener('click', saveSettings);
clearHistoryBtn.addEventListener('click', () => {
    if (confirm('Are you sure you want to permanently delete all session history and unlock progress? This cannot be undone.')) {
        localStorage.removeItem('postureHistory');
        localStorage.removeItem('postureUserStats');
        userStats = { totalGoodTime: 0, sessionsCompleted: 0, unlockedThemes: ['default'] };
        alert('All history and progress has been cleared.');
    }
});
backToLandingBtn.addEventListener('click', () => {
    modal.classList.add('hidden');
    landingPage.classList.remove('hidden');
});
closeCompleteModalBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        completeModal.classList.add('hidden');
    });
});

// --- Core Functions ---
async function startSession() {
    try {
        cosmeticCameraStream = await navigator.mediaDevices.getUserMedia({ video: true });
        videoElement.srcObject = cosmeticCameraStream;
    } catch (err) { console.error("Error accessing camera:", err); alert("Could not access the camera. Please check permissions."); return; }
    
    sessionData = { startTime: Date.now(), goodPostureTime: 0, badPostureTime: 0, awayTime: 0, lastStatusTime: Date.now(), lastStatus: 'Away' };
    modal.classList.add('hidden');
    mainAppWrapper.classList.remove('hidden');
    stopBtn.classList.remove('hidden');
    instructionsDisplay.textContent = "Session active. Monitoring posture...";
    statusDisplay.textContent = "INITIALIZING";
    statusDisplay.className = 'away';
    const isTimedMode = modeTimedRadio.checked;
    if (isTimedMode) {
        const durationInMinutes = parseInt(durationInput.value, 10);
        if (isNaN(durationInMinutes) || durationInMinutes <= 0) { alert("Please enter a valid duration."); stopSession(false); return; }
        startTimer(durationInMinutes);
        timerDisplay.classList.remove('hidden');
    }
    window.ipc.send('ui-ready');
}

function stopSession(showSummaryModal = true) {
    if (cosmeticCameraStream) { cosmeticCameraStream.getTracks().forEach(track => track.stop()); videoElement.srcObject = null; }
    if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }
    updateSessionTime();
    
    if (Date.now() - sessionData.startTime > 5000) {
        const totalTime = sessionData.goodPostureTime + sessionData.badPostureTime + sessionData.awayTime;
        const finalSession = { 
            date: new Date().toISOString(), 
            duration: Math.round((Date.now() - sessionData.startTime) / 1000 / 60), 
            goodPosture: Math.round((totalTime > 0 ? (sessionData.goodPostureTime / totalTime) * 100 : 0)), 
            badPosture: Math.round((totalTime > 0 ? (sessionData.badPostureTime / totalTime) * 100 : 0)), 
            away: Math.round((totalTime > 0 ? (sessionData.awayTime / totalTime) * 100 : 0)) 
        };
        
        userStats.totalGoodTime = (userStats.totalGoodTime || 0) + sessionData.goodPostureTime;
        userStats.sessionsCompleted = (userStats.sessionsCompleted || 0) + 1;
        localStorage.setItem('postureUserStats', JSON.stringify(userStats));

        checkAllThemeUnlocks(true, finalSession); 
        
        saveSession(finalSession);
        if (showSummaryModal) { showCompleteModal(finalSession); }
    }
    
    stopBtn.classList.add('hidden');
    timerDisplay.classList.add('hidden');
    instructionsDisplay.textContent = "Configure your session in the pop-up.";
    statusDisplay.textContent = "AWAITING SESSION START";
    statusDisplay.className = 'away';
    window.ipc.send('stop-session');
    
    mainAppWrapper.classList.add('hidden');
    landingPage.classList.remove('hidden');
}

function showCompleteModal(session) {
    historyView.classList.add('hidden'); historyViewActions.classList.add('hidden');
    chartView.classList.remove('hidden'); chartViewActions.classList.remove('hidden');
    sessionSummary.textContent = `Duration: ${session.duration} min | Good Posture: ${session.goodPosture}%`;
    fullHistory = loadHistory();
    fullHistory.sort((a, b) => new Date(b.date) - new Date(a.date));
    let historyHtml = '';
    let lastDateHeader = '';
    if (fullHistory.length > 0) {
        fullHistory.forEach(s => {
            const sessionDate = new Date(s.date);
            const currentDateHeader = getFriendlyDateHeader(sessionDate);
            if (currentDateHeader !== lastDateHeader) { historyHtml += `<h2 class="date-header">${currentDateHeader}</h2>`; lastDateHeader = currentDateHeader; }
            historyHtml += `<div class="history-item"><strong>${sessionDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</strong><br>Good: ${s.goodPosture}% | Slouching: ${s.badPosture}% | Away: ${s.away}%</div>`;
        });
    } else { historyHtml = '<p>No history yet. Complete a session to start tracking.</p>'; }
    historyList.innerHTML = historyHtml;
    renderFilteredChart('all');
    completeModal.classList.remove('hidden');
}

function renderFilteredChart(filterType) {
    let filteredHistory = [];
    const now = new Date();
    if (filterType === 'today') {
        filteredHistory = fullHistory.filter(s => { const d = new Date(s.date); return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate(); });
    } else if (filterType === 'week') {
        const oneWeekAgo = new Date();
        oneWeekAgo.setDate(now.getDate() - 7);
        filteredHistory = fullHistory.filter(s => new Date(s.date) >= oneWeekAgo);
    } else { filteredHistory = fullHistory; }
    filterButtons.forEach(btn => btn.classList.remove('active'));
    document.getElementById(`filter-${filterType}`).classList.add('active');
    createProgressChart(filteredHistory);
}

function createProgressChart(historyData) {
    const ctx = document.getElementById('progress-chart').getContext('2d');
    if (progressChart) { progressChart.destroy(); }
    const labels = historyData.map(s => new Date(s.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })).reverse();
    const goodData = historyData.map(s => s.goodPosture).reverse();
    const badData = historyData.map(s => s.badPosture).reverse();
    progressChart = new Chart(ctx, { type: 'line', data: { labels, datasets: [{ label: 'Good Posture %', data: goodData, borderColor: '#00ff85', backgroundColor: 'rgba(0, 255, 133, 0.1)', fill: true, tension: 0.4, borderWidth: 3, pointRadius: 5, pointBackgroundColor: '#0a0f18', pointBorderColor: '#00ff85', pointBorderWidth: 2, }, { label: 'Slouching %', data: badData, borderColor: '#ff4d4d', backgroundColor: 'rgba(255, 77, 77, 0.1)', fill: true, tension: 0.4, borderWidth: 3, pointRadius: 5, pointBackgroundColor: '#0a0f18', pointBorderColor: '#ff4d4d', pointBorderWidth: 2, }] }, options: { responsive: true, plugins: { legend: { labels: { color: '#e0e0e0', usePointStyle: true, boxWidth: 8 } } }, scales: { y: { beginAtZero: true, max: 100, ticks: { color: '#8899a6' }, grid: { color: 'rgba(255, 255, 255, 0.1)' } }, x: { ticks: { color: '#8899a6' }, grid: { color: 'rgba(255, 255, 255, 0.1)' } } } } });
}

function updateSessionTime() {
    if (!sessionData.lastStatusTime) return;
    const now = Date.now();
    const elapsed = now - sessionData.lastStatusTime;
    if (sessionData.lastStatus === 'Good Posture') sessionData.goodPostureTime += elapsed;
    else if (sessionData.lastStatus === 'Slouching') sessionData.badPostureTime += elapsed;
    else sessionData.awayTime += elapsed;
    sessionData.lastStatusTime = now;
}

window.ipc.on('update-status', (postureStatus) => {
    updateSessionTime();
    sessionData.lastStatus = postureStatus;
    if (postureStatus === "Good Posture") {
        statusDisplay.textContent = "GOOD"; statusDisplay.className = 'good'; badPostureStartTime = null;
    } else if (postureStatus === "Slouching") {
        statusDisplay.textContent = "SLOUCHING"; statusDisplay.className = 'bad';
        if (!badPostureStartTime) { badPostureStartTime = Date.now(); } 
        else if (Date.now() - badPostureStartTime > settings.slouchDelay) {
            if (settings.soundEnabled) { alertSound.play(); }
            badPostureStartTime = Date.now();
        }
    } else if (postureStatus === "Away") {
        statusDisplay.textContent = "AWAY"; statusDisplay.className = 'away'; badPostureStartTime = null;
    }
});

function startTimer(durationInMinutes) {
    let seconds = durationInMinutes * 60;
    const updateDisplay = () => { const minutes = Math.floor(seconds / 60); const remainingSeconds = seconds % 60; timeLeftSpan.textContent = `${minutes}:${remainingSeconds < 10 ? '0' : ''}${remainingSeconds}`; };
    updateDisplay();
    timerInterval = setInterval(() => {
        seconds--;
        updateDisplay();
        if (seconds <= 0) {
            if (settings.soundEnabled) { completeSound.play(); }
            stopSession(true);
        }
    }, 1000);
}

// --- THEME MANAGEMENT FUNCTIONS ---

function applyTheme(themeId) {
    document.body.className = themeId || 'default';
    settings.selectedTheme = themeId;
    localStorage.setItem('postureAppSettings', JSON.stringify(settings));
}

function renderThemeSelector() {
    const selector = document.getElementById('theme-selector');
    selector.innerHTML = '';

    for (const id in THEMES) {
        const theme = THEMES[id];
        const isUnlocked = userStats.unlockedThemes && userStats.unlockedThemes.includes(id);
        const option = document.createElement('div');
        option.classList.add('theme-option');
        
        if (settings.selectedTheme === id) { option.classList.add('active'); }

        if (theme.unlocked || isUnlocked) {
            option.onclick = () => { applyTheme(id); renderThemeSelector(); };
            let previewHtml = `<div class="theme-preview">`;
            if (id === 'default') { previewHtml += `<div class="preview-dot" style="background-color: #00f6ff;"></div><div class="preview-dot" style="background-color: #00ff85;"></div>`; } 
            else if (id === 'theme-forest-calm') { previewHtml += `<div class="preview-dot" style="background-color: #2dedc1;"></div><div class="preview-dot" style="background-color: #5ddc73;"></div>`; } 
            else if (id === 'theme-solar-flare') { previewHtml += `<div class="preview-dot" style="background-color: #ffb86c;"></div><div class="preview-dot" style="background-color: #f1fa8c;"></div>`; }
            else if (id === 'theme-midnight-rose') { previewHtml += `<div class="preview-dot" style="background-color: #ff79c6;"></div><div class="preview-dot" style="background-color: #50fa7b;"></div>`; }
            else if (id === 'theme-earthbound') { previewHtml += `<div class="preview-dot" style="background-color: #a4cc35;"></div><div class="preview-dot" style="background-color: #73c990;"></div>`; }
            previewHtml += `</div><div class="theme-name">${theme.name}</div>`;
            option.innerHTML = previewHtml;
        } else {
            option.classList.add('locked');
            option.innerHTML = `<div class="theme-name">${theme.name}</div><div class="unlock-description">${theme.description}</div>`;
        }
        selector.appendChild(option);
    }
}

function checkAllThemeUnlocks(showAlert = true, session) {
    if (!userStats.unlockedThemes) { userStats.unlockedThemes = ['default']; }

    let newUnlock = false;
    for (const id in THEMES) {
        const theme = THEMES[id];
        if (theme.unlocked || userStats.unlockedThemes.includes(id)) continue;

        let conditionMet = false;
        if (theme.unlockType === 'totalGoodTime' && userStats.totalGoodTime >= theme.value * 60 * 1000) { conditionMet = true; } 
        else if (theme.unlockType === 'sessionsCompleted' && userStats.sessionsCompleted >= theme.value) { conditionMet = true; }
        else if (session) { // Per-session checks
            if (theme.unlockType === 'highScore' && session.goodPosture >= theme.value) { conditionMet = true; }
            else if (theme.unlockType === 'longSession' && session.duration >= theme.value) { conditionMet = true; }
        }

        if (conditionMet) {
            userStats.unlockedThemes.push(id);
            if(showAlert) alert(`🎉 New Theme Unlocked: ${theme.name}!`);
            newUnlock = true;
        }
    }
    if (newUnlock) {
         localStorage.setItem('postureUserStats', JSON.stringify(userStats));
    }
}