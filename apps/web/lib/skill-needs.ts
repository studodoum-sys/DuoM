// Skills that hand over to another skill of the same repo ('Call the Skill tool with "grilling"') do nothing without it.
// Only a line that says the other one is required counts; a tip to also try another skill does not, nor an example in a code block.
const REQUIRED = /\bskill tool\b|\bprerequisites?\b.*\bskills?\b|\brequired (sub-?skill|background)\b|\bload `[a-z0-9-]+` with .*\bskill/i;
const NAME = /["'`](?:[a-z0-9-]+:)?([a-z0-9]+(?:-[a-z0-9]+)*)["'`]|\b[a-z0-9-]+:([a-z0-9]+(?:-[a-z0-9]+)+)\b/g;

// The slugs a SKILL.md requires, itself left out. Some may be no skills at all: the caller keeps those that are in the catalog.
export function requiredSkills(md: string, own: string): string[] {
  const found = new Set<string>();
  for (const line of md.replace(/^\s*(```|~~~)[\s\S]*?^\s*\1/gm, "").split("\n")) {
    if (!REQUIRED.test(line)) continue;
    for (const [, quoted, spaced] of line.matchAll(NAME)) {
      const slug = quoted ?? spaced;
      if (slug && slug !== own) found.add(slug);
    }
  }
  return [...found];
}
