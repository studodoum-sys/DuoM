// Which licenses let DUOM list a skill, show its text and install a copy. Anything unknown is left out.
const TEXT: [RegExp, string][] = [
  [/MIT License|Permission is hereby granted, free of charge/i, "MIT"],
  [/Apache License[\s\S]{0,200}Version 2\.0/i, "Apache-2.0"],
  [/Redistribution and use in source and binary forms/i, "BSD"],
  [/ISC License|Permission to use, copy, modify, and\/or distribute this software/i, "ISC"],
  [/This is free and unencumbered software released into the public domain/i, "Unlicense"],
  [/CC0 1\.0|Creative Commons Zero/i, "CC0-1.0"],
  [/Mozilla Public License[\s\S]{0,40}2\.0/i, "MPL-2.0"],
  [/Attribution-ShareAlike 4\.0/i, "CC-BY-SA-4.0"],
  [/Attribution 4\.0 International/i, "CC-BY-4.0"],
];
const ALLOWED = new Set(["MIT", "Apache-2.0", "BSD", "BSD-2-Clause", "BSD-3-Clause", "ISC", "Unlicense", "CC0-1.0", "MPL-2.0", "CC-BY-4.0", "CC-BY-SA-4.0", "0BSD"]);

// SPDX id from a LICENSE file; proprietary text matches nothing. ("All rights reserved" also appears in BSD, so it is not a signal.)
export function licenseFromText(text: string): string | null {
  if (/NonCommercial|non-commercial use only/i.test(text)) return null;
  return TEXT.find(([re]) => re.test(text))?.[1] ?? null;
}

// A SKILL.md `license:` field, when it is a plain SPDX id.
export const licenseFromField = (v: string | undefined) => (v && ALLOWED.has(v.trim()) ? v.trim() : null);

export const allowed = (spdx: string | null): spdx is string => !!spdx && ALLOWED.has(spdx);
