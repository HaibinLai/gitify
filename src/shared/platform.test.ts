import { isLinux, isMacOS, isWayland, isWindows } from './platform';

describe('shared/platform.ts', () => {
  const originalPlatform = process.platform;
  const originalEnv = process.env.XDG_SESSION_TYPE;

  function mockPlatform(value: NodeJS.Platform) {
    Object.defineProperty(process, 'platform', {
      value,
    });
  }

  afterAll(() => {
    mockPlatform(originalPlatform as NodeJS.Platform);
    if (originalEnv !== undefined) {
      process.env.XDG_SESSION_TYPE = originalEnv;
    } else {
      delete process.env.XDG_SESSION_TYPE;
    }
  });

  it('isLinux returns true only for linux', () => {
    mockPlatform('linux');
    expect(isLinux()).toBe(true);

    mockPlatform('darwin');
    expect(isLinux()).toBe(false);

    mockPlatform('win32');
    expect(isLinux()).toBe(false);
  });

  it('isMacOS returns true only for darwin', () => {
    mockPlatform('linux');
    expect(isMacOS()).toBe(false);

    mockPlatform('darwin');
    expect(isMacOS()).toBe(true);

    mockPlatform('win32');
    expect(isMacOS()).toBe(false);
  });

  it('isWindows returns true only for win32', () => {
    mockPlatform('linux');
    expect(isWindows()).toBe(false);

    mockPlatform('darwin');
    expect(isWindows()).toBe(false);

    mockPlatform('win32');
    expect(isWindows()).toBe(true);
  });

  describe('isWayland', () => {
    afterEach(() => {
      delete process.env.XDG_SESSION_TYPE;
    });

    it('returns true on Linux with XDG_SESSION_TYPE=wayland', () => {
      mockPlatform('linux');
      process.env.XDG_SESSION_TYPE = 'wayland';
      expect(isWayland()).toBe(true);
    });

    it('returns false on Linux with XDG_SESSION_TYPE=x11', () => {
      mockPlatform('linux');
      process.env.XDG_SESSION_TYPE = 'x11';
      expect(isWayland()).toBe(false);
    });

    it('returns false on Linux without XDG_SESSION_TYPE', () => {
      mockPlatform('linux');
      delete process.env.XDG_SESSION_TYPE;
      expect(isWayland()).toBe(false);
    });

    it('returns false on macOS even with XDG_SESSION_TYPE=wayland', () => {
      mockPlatform('darwin');
      process.env.XDG_SESSION_TYPE = 'wayland';
      expect(isWayland()).toBe(false);
    });

    it('returns false on Windows even with XDG_SESSION_TYPE=wayland', () => {
      mockPlatform('win32');
      process.env.XDG_SESSION_TYPE = 'wayland';
      expect(isWayland()).toBe(false);
    });
  });
});
