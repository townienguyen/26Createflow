// file: electron/main.cjs

const { app, BrowserWindow } = require("electron");
const path = require("path");
const url = require("url");

// ---- FIX DICSK_CACHE ERROR ----
// Tạo thư mục cache và userData trong project
app.setPath("userData", path.join(__dirname, "userdata"));
app.setPath("cache", path.join(__dirname, "userdata", "cache"));
// --------------------------------

// 1. Tạo cửa sổ chính
function createWindow() {
  const mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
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

// 3. Sự kiện ứng dụng
app.whenReady().then(createWindow);

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
