import type { Menubar } from 'menubar';

import { configureWindowEvents } from './window';

vi.mock('../config', () => ({
  WindowConfig: {
    width: 500,
    height: 400,
    resizable: true,
  },
}));

describe('main/lifecycle/window.ts', () => {
  let menubar: Menubar;

  beforeEach(() => {
    menubar = {
      hideWindow: vi.fn(),
      tray: {
        getBounds: vi
          .fn()
          .mockReturnValue({ x: 100, y: 100, width: 22, height: 22 }),
      },
      window: {
        setSize: vi.fn(),
        center: vi.fn(),
        setAlwaysOnTop: vi.fn(),
        webContents: {
          on: vi.fn(),
        },
      },
      positioner: {
        move: vi.fn(),
      },
    } as unknown as Menubar;
  });

  it('configureWindowEvents returns early if no window', () => {
    const mbNoWindow = { ...menubar, window: null };

    expect(() => configureWindowEvents(mbNoWindow as Menubar)).not.toThrow();
  });

  it('configureWindowEvents registers webContents event listeners', () => {
    configureWindowEvents(menubar);

    expect(menubar.window.webContents.on).toHaveBeenCalledWith(
      'before-input-event',
      expect.any(Function),
    );
    expect(menubar.window.webContents.on).toHaveBeenCalledWith(
      'devtools-opened',
      expect.any(Function),
    );
    expect(menubar.window.webContents.on).toHaveBeenCalledWith(
      'devtools-closed',
      expect.any(Function),
    );
  });

  it('restores the configured resizable state when devtools closes', () => {
    configureWindowEvents(menubar);

    const onMock = vi.mocked(menubar.window.webContents.on);
    const devtoolsClosedCall = onMock.mock.calls[2];
    const devtoolsClosedHandler = devtoolsClosedCall?.[1] as
      | (() => void)
      | undefined;

    expect(devtoolsClosedCall?.[0]).toBe('devtools-closed');
    expect(devtoolsClosedHandler).toBeTypeOf('function');

    devtoolsClosedHandler?.();

    expect(menubar.window.setSize).toHaveBeenCalledWith(500, 400);
    expect(menubar.positioner.move).toHaveBeenCalledWith('trayCenter', {
      x: 100,
      y: 100,
      width: 22,
      height: 22,
    });
    expect(menubar.window.resizable).toBe(true);
  });
});
