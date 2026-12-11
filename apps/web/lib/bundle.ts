// Most items one bundle holds: keeps the install command a sane length.
export const BUNDLE_MAX = 20;

// Bundle names go into a shell command: only the characters catalog names use.
export const SAFE_NAME = /^[A-Za-z0-9._@/-]{1,300}$/;
