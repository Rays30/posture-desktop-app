// ===================================================================
// IMPORTANT: YOU MUST REPLACE THE URL BELOW WITH YOUR MODEL'S URL
// ===================================================================
const URL = "https://teachablemachine.withgoogle.com/models/x87Z495cV/";

// --- Global state variables ---
let model, webcam, ctx;
let sessionActive = false;
let timerInterval = null;
let badPostureStartTime = null;

// --- DOM element references ---
const modal = document.getElementById('setup-modal');
const startBtn = document.getElementById('start-session-btn');
const stopBtn = document.getElementById('stop-session-btn');
const webcamContainer = document.getElementById('webcam-container');
const statusDisplay = document.getElementById('status');
const instructionsDisplay = document.getElementById('instructions');
const timerDisplay = document.getElementById('timer-display');
const timeLeftSpan = document.getElementById('time-left');
const alertSound = document.getElementById('alert-sound');
const durationGroup = document.getElementById('duration-group');
const modeTimedRadio = document.getElementById('mode-timed');
const modeFreeRadio = document.getElementById('mode-free');
const durationInput = document.getElementById("session-duration");

// --- Event Listeners ---
startBtn.addEventListener('click', startSession);
stopBtn.addEventListener('click', stopSession);
modeFreeRadio.addEventListener('change', () => durationGroup.classList.add('hidden'));
modeTimedRadio.addEventListener('change', () => durationGroup.classList.remove('hidden'));

async function startSession() {
    if (sessionActive) return;
    modal.classList.add('hidden');
    stopBtn.classList.remove('hidden');
    instructionsDisplay.textContent = "Loading model, please wait...";
    statusDisplay.textContent = "INITIALIZING";
    statusDisplay.className = 'away';
    try {
        const modelURL = URL + "model.json";
        const metadataURL = URL + "metadata.json";
        model = await tmPose.load(modelURL, metadataURL);
        const flip = true;
        const webcamSize = 224;
        webcam = new tmPose.Webcam(webcamSize, webcamSize, flip); 
        await webcam.setup();
        await webcam.play();
        const canvas = document.createElement('canvas');
        canvas.width = webcamSize;
        canvas.height = webcamSize;
        webcamContainer.innerHTML = '';
        webcamContainer.appendChild(canvas);
        ctx = canvas.getContext('2d');
        window.requestAnimationFrame(loop);
    } catch (error) {
        console.error("Failed to initialize model or webcam:", error);
        alert("Error: Could not start the session. Check the model URL and camera permissions.");
        stopSession();
        return;
    }
    const sessionMode = modeTimedRadio.checked ? 'timed' : 'free';
    if (sessionMode === 'timed') {
        const durationInMinutes = parseInt(durationInput.value);
        if (isNaN(durationInMinutes) || durationInMinutes <= 0) {
            alert("Please enter a valid duration in minutes.");
            stopSession();
            return;
        }
        startTimer(durationInMinutes);
        timerDisplay.classList.remove('hidden');
    }
    sessionActive = true;
    instructionsDisplay.textContent = "Session active. Monitoring posture.";
    statusDisplay.textContent = "GOOD";
    statusDisplay.className = 'good';
}

function stopSession() {
    sessionActive = false;
    if (webcam) {
        webcam.stop();
        webcam = null;
    }
    if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
    }
    modal.classList.remove('hidden');
    stopBtn.classList.add('hidden');
    timerDisplay.classList.add('hidden');
    webcamContainer.innerHTML = '';
    statusDisplay.textContent = "AWAITING SESSION START";
    statusDisplay.className = 'away';
    instructionsDisplay.textContent = "Configure your session in the pop-up.";
}

async function loop() {
    if (!sessionActive || !webcam) {
        return;
    }
    webcam.update();
    await predict();
    window.requestAnimationFrame(loop);
}

async function predict() {
    const { pose, posenetOutput } = await model.estimatePose(webcam.canvas);
    const prediction = await model.predict(posenetOutput);
    console.log(prediction);
    const bestPrediction = prediction.reduce((prev, current) => 
        (prev.probability > current.probability) ? prev : current
    );

    if (bestPrediction.className === "Good Posture") {
        statusDisplay.textContent = "GOOD";
        statusDisplay.className = 'good';
        badPostureStartTime = null;
    } else if (bestPrediction.className === "Slouching") {
        statusDisplay.textContent = "SLOUCHING"; // FIX #1
        statusDisplay.className = 'bad';
        if (!badPostureStartTime) {
            badPostureStartTime = Date.now();
        } else if (Date.now() - badPostureStartTime > 3000) {
            alertSound.play();
            badPostureStartTime = Date.now();
        }
    } else if (bestPrediction.className === "Away") { // FIX #2
        statusDisplay.textContent = "AWAY";
        statusDisplay.className = 'away';
        badPostureStartTime = null;
    }
    
    drawPose(pose);
}

function startTimer(durationInMinutes) {
    let seconds = durationInMinutes * 60;
    const updateDisplay = () => {
        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = seconds % 60;
        timeLeftSpan.textContent = `${minutes}:${remainingSeconds < 10 ? '0' : ''}${remainingSeconds}`;
    };
    updateDisplay();
    timerInterval = setInterval(() => {
        seconds--;
        updateDisplay();
        if (seconds <= 0) {
            clearInterval(timerInterval);
            alert("Session complete! Great work.");
            stopSession();
        }
    }, 1000);
}

function drawPose(pose) {
    if (ctx && webcam.canvas) {
        ctx.drawImage(webcam.canvas, 0, 0);
        if (pose) {
            const minPartConfidence = 0.5;
            tmPose.drawKeypoints(pose.keypoints, minPartConfidence, ctx);
            tmPose.drawSkeleton(pose.keypoints, minPartConfidence, ctx);
        }
    }
}