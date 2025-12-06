// file: electron/main.cjs

const { app, BrowserWindow, ipcMain } = require("electron");
const path = require("path");
const url = require("url");
const { autoUpdater } = require("electron-updater");

let mainWindow;

// ---- FIX DISK_CACHE ERROR ----
app.setPath("userData", path.join(__dirname, "userdata"));
app.setPath("cache", path.join(__dirname, "userdata", "cache"));
// --------------------------------

// Tạo cửa sổ chính
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  const isDev = process.env.NODE_ENV === "development";

  if (isDev) {
    mainWindow.loadURL("http://localhost:3000");
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadURL(
      url.format({
        pathname: path.join(__dirname, "..", "dist", "index.html"),
        protocol: "file:",
        slashes: true,
      })
    );
  }
}

// Khi Electron sẵn sàng
app.whenReady().then(() => {
  createWindow();

  // Chỉ chạy auto-update khi packged
  if (app.isPackaged) {
    autoUpdater.checkForUpdatesAndNotify();
  }
});

// ---------------------------------------------------
// AUTO-UPDATE EVENTS
// ---------------------------------------------------

// Có bản update mới
autoUpdater.on("update-available", () => {
  console.log("Update available!");
  if (mainWindow) mainWindow.webContents.send("update_available");
});

// Đã tải xong update
autoUpdater.on("update-downloaded", () => {
  console.log("Update downloaded!");
  if (mainWindow) mainWindow.webContents.send("update_downloaded");
});

// Lỗi update
autoUpdater.on("error", (err) => {
  console.error("Update error:", err);
});

// Quit & install khi React gửi signal
ipcMain.on("quitAndInstall", () => {
  autoUpdater.quitAndInstall();
});

// Thoát ứng dụng
app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});
