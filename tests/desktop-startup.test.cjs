const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { EventEmitter } = require("node:events");
const source = fs.readFileSync(path.join(__dirname, "../desktop/main.cjs"), "utf8");

async function launch(minimized, closeToTray=false) {
  let tray, preferences = { minimizeOnStart: minimized, closeToTray };
  class Tray extends EventEmitter {
    constructor() { super(); tray = this; }
    setToolTip() {}
    setContextMenu(items) { this.items = items; }
    destroy() { tray = null; }
  }
  let window;
  let ready;
  const handlers = new Map();
  class Window extends EventEmitter {
    constructor() {
      super(); window = this; this.visible = false; this.minimized = false; this.messages = [];
      this.webContents = new EventEmitter();
      this.webContents.send = (type) => this.messages.push(type);
      this.webContents.setWindowOpenHandler = () => {};
    }
    show() { this.visible = true; }
    hide() { this.visible = false; }
    focus() { this.emit("focus"); }
    minimize() { this.minimized = true; }
    restore() { this.minimized = false; this.emit("restore"); }
    isVisible() { return this.visible; }
    isMinimized() { return this.minimized; }
    isDestroyed() { return false; }
    removeMenu() { this.noMenu = true; }
    loadFile() {}
  }
  const app = new EventEmitter();
  Object.assign(app, { isPackaged: false, setAppUserModelId() {}, setPath() {}, getPath: () => "C:/qa", requestSingleInstanceLock: () => true, whenReady: () => ({ then(fn) { ready = fn(); } }) });
  const electron = { app, BrowserWindow: Window, shell: { openExternal() {} }, ipcMain: { handle: (name, fn) => handlers.set(name, fn) }, dialog: {} };
  Object.assign(electron,{ Tray, Menu: { buildFromTemplate: items => items } });
  app.quit = () => app.emit("before-quit");
  const nodeFs = { readFile: async () => JSON.stringify(preferences), mkdir: async()=>{},
    writeFile: async(_,data)=>{ preferences=JSON.parse(data); } };
  vm.runInNewContext(source, {
    require: id => id === "electron" ? electron : id === "electron-updater" ? { autoUpdater: {} } : id === "node:fs/promises" ? nodeFs : require(id),
    __dirname: path.join(__dirname, "../desktop"), process: { platform: "win32", execPath: "C:/qa/app.exe" }, console
  });
  await ready;
  return { window, handlers, app, get tray(){return tray;}, get preferences(){return preferences;},
    close(){let prevented=false;window.emit("close",{preventDefault(){prevented=true;}});return prevented;} };
}

test("close to tray is opt-in and persists independently of minimized startup",async()=>{
  const a=await launch(false);
  a.window.emit("ready-to-show");
  assert.equal(a.close(),false);
  await a.handlers.get("minimize-start:set")({},false,true);
  assert.deepEqual(a.preferences,{minimizeOnStart:false,closeToTray:true});
  assert.equal(a.close(),true);
  assert.equal(a.window.visible,false);
  a.tray.emit("click");
  assert.equal(a.window.visible,true);
  assert.equal(a.tray,null);
  await a.handlers.get("minimize-start:set")({},true,false);
  assert.equal(a.close(),false);
});

test("second launch and tray menu restore the window, quit bypasses hiding",async()=>{
  const a=await launch(true,true);
  a.window.emit("ready-to-show");
  assert.equal(a.handlers.get("close-to-tray:get")(),true);
  assert.equal(a.close(),true);
  a.app.emit("second-instance");
  assert.equal(a.window.minimized,false);
  assert.equal(a.window.visible,true);
  a.close();
  a.tray.items[0].click();
  assert.equal(a.tray,null);
  a.close();
  a.tray.items[2].click();
  assert.equal(a.close(),false);
  a.app.emit("will-quit");
  assert.equal(a.tray,null);
});

test("normal Windows launch signals the intro only when its window is shown", async () => {
  const { window, handlers } = await launch(false);
  assert.equal(handlers.get("window:is-visible")({ sender: window.webContents }), false);
  window.emit("ready-to-show");
  assert.deepEqual(window.messages, ["app:visible"]);
  assert.equal(handlers.get("window:is-visible")({ sender: window.webContents }), true);
  assert.equal(handlers.get("window:is-visible")({ sender: {} }), false);
});

test("minimized Windows launch waits for restoration before playing the intro", async () => {
  const { window } = await launch(true);
  window.emit("ready-to-show");
  assert.equal(window.messages.length, 0);
  window.restore();
  assert.deepEqual(window.messages, ["app:visible"]);
});

test("Windows blocks native copy and cut but preserves paste",async()=>{
  const {window}=await launch(false);
  assert.equal(window.noMenu,true);
  for(const [key,control,shift,blocked] of [['c',true,false,true],['x',true,false,true],['Insert',true,false,true],['Delete',false,true,true],['v',true,false,false],['Insert',false,true,false],['c',false,false,false]]){
    let canceled=false;
    window.webContents.emit('before-input-event',{preventDefault(){canceled=true;}},{type:'keyDown',key,control,shift});
    assert.equal(canceled,blocked,key);
  }
});
