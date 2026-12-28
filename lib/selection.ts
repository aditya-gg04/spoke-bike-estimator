import type { Choice } from "./questions.ts";

export function layout(count: number) {
  if (count === 1) return "confirm";
  if (count <= 5) return "buttons";
  return count <= 15 ? "search" : "compact";
}

function normalized(text: string) {
  return text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
}

export function matches(options: Choice[], query: string) {
  const needle = normalized(query);
  if (!needle) return query.trim() ? [] : options;
  const exact: Choice[] = [],
    prefix: Choice[] = [],
    other: Choice[] = [];
  for (const option of options) {
    const name = normalized(option.label);
    if (name === needle) exact.push(option);
    else if (name.startsWith(needle)) prefix.push(option);
    else if (name.includes(needle)) other.push(option);
  }
  return [...exact, ...prefix, ...other];
}
