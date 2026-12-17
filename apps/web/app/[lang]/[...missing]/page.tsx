import { notFound } from "next/navigation";

// Any address no other page has: shows not-found.tsx inside the site instead of Next's bare English screen.
export default function Missing() {
  notFound();
}
