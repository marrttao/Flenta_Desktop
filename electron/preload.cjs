const { contextBridge, ipcRenderer } = require('electron')

if (process.isMainFrame) {
  contextBridge.exposeInMainWorld('flentaDesktop', {
    back: () => ipcRenderer.invoke('flenta:navigate', 'back'),
    forward: () => ipcRenderer.invoke('flenta:navigate', 'forward'),
    onHistory: callback => {
      if (typeof callback !== 'function') throw new TypeError('Expected a history listener')
      const update = (_event, back, forward) => callback(Boolean(back), Boolean(forward))
      ipcRenderer.on('flenta:history', update)
      ipcRenderer.send('flenta:history-request')
      return () => ipcRenderer.removeListener('flenta:history', update)
    },
  })
}
