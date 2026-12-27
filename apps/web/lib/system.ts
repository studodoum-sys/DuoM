// Where a tool keeps its config, written the way the reader's own system writes it.
export type System = "win32" | "darwin" | "linux";
export type SystemPath = { default: string; win32?: string; darwin?: string };

export const systemOf = (userAgent: string): System => (/Windows/.test(userAgent) ? "win32" : /Mac/.test(userAgent) ? "darwin" : "linux");

// Windows does not know ~ and puts a backslash between folders.
export const pathOn = (path: SystemPath, system: System): string =>
  system === "win32" ? (path.win32 ?? path.default).replace(/^~\//, "%USERPROFILE%/").replaceAll("/", "\\") : system === "darwin" ? (path.darwin ?? path.default) : path.default;
