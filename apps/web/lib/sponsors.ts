// Companies that pay for DuoM, shown only by app/sponsor-band.tsx, under a label. Empty: nothing is shown anywhere.
// A sponsor never changes the order of a list, a risk signal or a badge.
export type Sponsor = { name: string; text: string; href: string; logo: string }; // logo: a file in /public, square
export const SPONSORS: Sponsor[] = [];
