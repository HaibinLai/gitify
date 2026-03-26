import type { Menubar } from 'menubar';

import { APPLICATION } from '../../shared/constants';
import { EVENTS } from '../../shared/events';

import { handleProtocolURL, initializeAppLifecycle } from './startup';

const requestSingleInstanceLockMock = vi.fn(() => true);
const appOnMock = vi.fn();
const appQuitMock = vi.fn();
const globalShortcutRegisterMock = vi.fn();

vi.mock('electron', () => ({
  app: {
    requestSingleInstanceLock: () => requestSingleInstanceLockMock(),
    on: (...a: unknown[]) => appOnMock(...a),
    quit: () => appQuitMock(),
  },
  globalShortcut: {
    register: (...a: unknown[]) => globalShortcutRegisterMock(...a),
  },
}));

const sendRendererEventMock = vi.fn();
vi.mock('../events', () => ({
  sendRendererEvent: (...a: unknown[]) => sendRendererEventMock(...a),
}));

const logInfoMock = vi.fn();
const logWarnMock = vi.fn();
vi.mock('../../shared/logger', () => ({
  logInfo: (...a: unknown[]) => logInfoMock(...a),
  logWarn: (...a: unknown[]) => logWarnMock(...a),
}));

const isWaylandMock = vi.fn();
vi.mock('../../shared/platform', () => ({
  isWayland: () => isWaylandMock(),
}));

function createMb() {
  return {
    on: vi.fn(),
    showWindow: vi.fn(),
    hideWindow: vi.fn(),
    window: {
      isVisible: vi.fn().mockReturnValue(false),
    },
    app: { setAppUserModelId: vi.fn(), quit: vi.fn() },
    tray: {
      setToolTip: vi.fn(),
      setIgnoreDoubleClickEvents: vi.fn(),
      on: vi.fn(),
      popUpContextMenu: vi.fn(),
    },
  };
}

describe('main/lifecycle/startup.ts', () => {
  beforeEach(() => {
    isWaylandMock.mockReturnValue(false);
  });

  describe('initializeAppLifecycle', () => {
    it('registers menubar ready handler', () => {
      const mb = createMb();
      const contextMenu = {} as Electron.Menu;

      initializeAppLifecycle(mb as unknown as Menubar, contextMenu, 'gitify');

      expect(mb.on).toHaveBeenCalledWith('ready', expect.any(Function));
    });

    it('quits and warns when second instance detected', () => {
      requestSingleInstanceLockMock.mockReturnValueOnce(false);
      const mb = createMb();
      const contextMenu = {} as Electron.Menu;

      initializeAppLifecycle(mb as unknown as Menubar, contextMenu, 'gitify');

      expect(appQuitMock).toHaveBeenCalled();
      expect(logWarnMock).toHaveBeenCalled();
    });

    describe('Wayland workaround', () => {
      it('registers global keyboard shortcut on Wayland', () => {
        isWaylandMock.mockReturnValue(true);
        const mb = createMb();
        const contextMenu = {} as Electron.Menu;

        initializeAppLifecycle(mb as unknown as Menubar, contextMenu, 'gitify');

        // Trigger the 'ready' callback
        const readyCallback = mb.on.mock.calls.find(
          (call: [string]) => call[0] === 'ready',
        )?.[1];
        expect(readyCallback).toBeDefined();
        readyCallback();

        expect(globalShortcutRegisterMock).toHaveBeenCalledWith(
          APPLICATION.DEFAULT_KEYBOARD_SHORTCUT,
          expect.any(Function),
        );
        expect(logInfoMock).toHaveBeenCalledWith(
          'main:startup',
          expect.stringContaining('Wayland'),
        );
      });

      it('does not register global keyboard shortcut on non-Wayland', () => {
        isWaylandMock.mockReturnValue(false);
        const mb = createMb();
        const contextMenu = {} as Electron.Menu;

        initializeAppLifecycle(mb as unknown as Menubar, contextMenu, 'gitify');

        // Trigger the 'ready' callback
        const readyCallback = mb.on.mock.calls.find(
          (call: [string]) => call[0] === 'ready',
        )?.[1];
        expect(readyCallback).toBeDefined();
        readyCallback();

        expect(globalShortcutRegisterMock).not.toHaveBeenCalled();
      });

      it('shortcut callback toggles window visibility', () => {
        isWaylandMock.mockReturnValue(true);
        const mb = createMb();
        const contextMenu = {} as Electron.Menu;

        initializeAppLifecycle(mb as unknown as Menubar, contextMenu, 'gitify');

        // Trigger the 'ready' callback
        const readyCallback = mb.on.mock.calls.find(
          (call: [string]) => call[0] === 'ready',
        )?.[1];
        readyCallback();

        // Get the shortcut callback
        const shortcutCallback = globalShortcutRegisterMock.mock.calls[0][1];

        // Window is not visible -> should show
        mb.window.isVisible.mockReturnValue(false);
        shortcutCallback();
        expect(mb.showWindow).toHaveBeenCalled();

        // Window is visible -> should hide
        mb.window.isVisible.mockReturnValue(true);
        shortcutCallback();
        expect(mb.hideWindow).toHaveBeenCalled();
      });
    });
  });

  describe('handleProtocolURL', () => {
    it('forwards matching protocol URL to renderer as AUTH_CALLBACK', () => {
      const mb = createMb();
      const url = 'gitify://callback?code=abc123';
      handleProtocolURL(mb as unknown as Menubar, url, 'gitify');
      expect(sendRendererEventMock).toHaveBeenCalledWith(
        mb,
        EVENTS.AUTH_CALLBACK,
        url,
      );
    });

    it('ignores URLs that do not match the protocol', () => {
      const mb = createMb();
      handleProtocolURL(
        mb as unknown as Menubar,
        'https://github.com',
        'gitify',
      );
      expect(sendRendererEventMock).not.toHaveBeenCalled();
    });
  });
});
