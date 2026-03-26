/**
 * Returns `true` if the current operating system is Linux.
 *
 * @returns `true` on Linux, `false` otherwise.
 */
export function isLinux(): boolean {
  return process.platform === 'linux';
}

/**
 * Returns `true` if the current operating system is macOS.
 *
 * @returns `true` on macOS, `false` otherwise.
 */
export function isMacOS(): boolean {
  return process.platform === 'darwin';
}

/**
 * Returns `true` if the current operating system is Windows.
 *
 * @returns `true` on Windows, `false` otherwise.
 */
export function isWindows(): boolean {
  return process.platform === 'win32';
}

/**
 * Returns `true` if the current session is running under the Wayland display protocol.
 *
 * Wayland sessions are identified by the `XDG_SESSION_TYPE` environment variable
 * being set to `'wayland'` on a Linux system.
 *
 * @returns `true` on Wayland, `false` otherwise.
 */
export function isWayland(): boolean {
  return isLinux() && process.env.XDG_SESSION_TYPE === 'wayland';
}
