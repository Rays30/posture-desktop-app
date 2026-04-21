const { app, BrowserWindow, session, ipcMain } = require('electron');
const path = require('path');

let mainWindow;
let workerWindow;

// Function to create the main application window
function createMainWindow() {
    mainWindow = new BrowserWindow({
        width: 1280,
        height: 820,
        show: false, // Start hidden, will be shown after the splash screen
        icon: path.join(__dirname, 'icon.ico'),
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            nodeIntegration: false,
            contextIsolation: true,
        }
    });

    mainWindow.loadFile('index.html');

    // HIDE THE DEFAULT MENU BAR for a cleaner, more custom look
    mainWindow.setMenuBarVisibility(false);

    // FIX: When the main window is closed, quit the entire app.
    // This prevents the "Object has been destroyed" error.
    mainWindow.on('closed', () => {
        app.quit();
    });
}

// Function to create the splash screen window
function createSplashWindow() {
    const splashWindow = new BrowserWindow({
        width: 400,
        height: 300,
        transparent: true,
        frame: false,
        alwaysOnTop: true,
    });
    splashWindow.loadFile(path.join(__dirname, 'splash.html'));
    return splashWindow;
}

// Function to create the hidden worker window for background processing
function createWorkerWindow() {
    workerWindow = new BrowserWindow({
        show: false, // The worker is always hidden
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
        }
    });
    workerWindow.loadFile('worker.html');
}

// --- App Lifecycle ---
app.whenReady().then(() => {
    const splashWindow = createSplashWindow();
    createMainWindow();
    createWorkerWindow();
    
    // After 3 seconds, close the splash screen and show the main app
    setTimeout(() => {
        splashWindow.close();
        if (mainWindow && !mainWindow.isDestroyed()) {
            mainWindow.show();
        }
    }, 3000); // 3-second splash screen

    // Grant camera permission for all windows
    session.defaultSession.setPermissionRequestHandler((webContents, permission, callback) => {
        if (permission === 'media') {
            callback(true);
        } else {
            callback(false);
        }
    });
});

// --- IPC Messaging Hub (The App's "Switchboard") ---

// When the UI is ready, tell the worker to start processing.
ipcMain.on('ui-ready', () => {
    if (workerWindow && !workerWindow.isDestroyed()) {
        workerWindow.webContents.send('start-worker');
    }
});

// When the worker has a posture update, relay it to the UI.
ipcMain.on('posture-update', (event, postureStatus) => {
    // FIX: Add a robust check to ensure the window exists before sending a message.
    if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('update-status', postureStatus);
    }
});

// When the UI stops the session, tell the worker to stop processing.
ipcMain.on('stop-session', () => {
    if (workerWindow && !workerWindow.isDestroyed()) {
        workerWindow.webContents.send('stop-worker');
    }
});

// This is the standard way to quit an app on Windows/Linux when all windows are closed.
app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});