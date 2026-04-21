const URL = "https://teachablemachine.withgoogle.com/models/x87Z495cV/";

let model, webcam;
let isWorkerActive = false;
let loopRequest;

// Listen for the command to start from the main process
window.ipc.on('start-worker', async () => {
    if (isWorkerActive) return;
    console.log("Worker received command: start-worker");
    
    try {
        await init();
        isWorkerActive = true;
        loop(); // Start the prediction loop
    } catch (error) {
        console.error("Worker initialization failed:", error);
    }
});

// Listen for the command to stop
window.ipc.on('stop-worker', () => {
    console.log("Worker received command: stop-worker");
    isWorkerActive = false;
    if (webcam) webcam.stop();
    if (loopRequest) cancelAnimationFrame(loopRequest);
});

async function init() {
    const modelURL = URL + "model.json";
    const metadataURL = URL + "metadata.json";
    model = await tmPose.load(modelURL, metadataURL);
    
    const flip = true;
    const webcamSize = 224;
    webcam = new tmPose.Webcam(webcamSize, webcamSize, flip);
    await webcam.setup();
    await webcam.play();
}

async function loop() {
    if (!isWorkerActive) return;
    
    webcam.update();
    await predict();
    
    // Use requestAnimationFrame for efficiency
    loopRequest = requestAnimationFrame(loop);
}

async function predict() {
    const { posenetOutput } = await model.estimatePose(webcam.canvas);
    const prediction = await model.predict(posenetOutput);
    const bestPrediction = prediction.reduce((prev, current) =>
        (prev.probability > current.probability) ? prev : current
    );

    // Send the result to the main process instead of updating a UI
    window.ipc.send('posture-update', bestPrediction.className);
}