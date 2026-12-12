import { contextBridge } from 'electron';

contextBridge.exposeInMainWorld('verselioDesktop', {
  isDesktopApp: true,
  platform: process.platform,
});
