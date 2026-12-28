import type { Reference } from "./data.ts";
import type { Submission } from "./validation.ts";

export type Field = keyof Submission;
export type Draft = Record<Field, string>;
export type Settings = {
  options: Pick<
    Reference,
    "make" | "model" | "variant" | "variantId" | "proxyFor"
  >[];
  year: number;
  maxAge: number;
  maxKm: number;
  maxOwners: number;
};
export const empty: Draft = {
  make: "",
  model: "",
  variantId: "",
  registrationYear: "",
  kmDriven: "",
  owners: "",
  condition: "",
  serviceHistory: "",
};
export type Choice = { value: string; label: string };
export type Question = {
  key: Field;
  label: string;
  prompt: string;
  hint?: string;
} & ({ choices: Choice[] } | { min: number; max: number });
function choices(values: string[]) {
  return [...new Set(values)]
    .sort((a, b) => a.localeCompare(b, "en", { numeric: true }))
    .map((value) => ({ value, label: value }));
}
export function questions(
  { options, year, maxAge, maxKm, maxOwners }: Settings,
  d: Draft,
): Question[] {
  const models = options.filter((o) => o.make === d.make);
  return [
    {
      key: "make",
      label: "Make",
      prompt: "Hi! Let’s estimate your ride. Who made it?",
      choices: choices(options.map((o) => o.make)),
    },
    {
      key: "model",
      label: "Model",
      prompt: `Which ${d.make} do you ride?`,
      choices: choices(models.map((o) => o.model)),
    },
    {
      key: "variantId",
      label: "Variant",
      prompt: `Which version of the ${d.model} do you have?`,
      hint: "Only listed variants are supported. We don’t check historical availability by year.",
      choices: models
        .filter((o) => o.model === d.model)
        .map((o) => ({
          value: o.variantId,
          label: o.proxyFor ? o.proxyFor + " via " + o.variant : o.variant,
        })),
    },
    {
      key: "registrationYear",
      label: "Registration year",
      prompt: `When was your ${d.model} first registered?`,
      min: year - maxAge,
      max: year,
      hint: `Enter ${year - maxAge}–${year}. Older bikes need an individual inspection.`,
    },
    {
      key: "kmDriven",
      label: "Distance (km)",
      prompt: `How many kilometres has your ${d.registrationYear} ${d.model} covered?`,
      min: 0,
      max: maxKm,
      hint: `Enter a whole number from 0 to ${maxKm.toLocaleString("en-IN")}.`,
    },
    {
      key: "owners",
      label: "Owners",
      prompt: "How many owners has it had, including the current owner?",
      min: 1,
      max: maxOwners,
      hint: `Include the current owner. Enter 1–${maxOwners}.`,
    },
    {
      key: "condition",
      label: "Condition",
      prompt: "Which description fits the bike today?",
      choices: [
        { value: "good", label: "Good · minor marks only" },
        { value: "average", label: "Average · ordinary scuffs" },
        { value: "worn", label: "Worn · visible wear, running" },
        { value: "excluded", label: "Major damage or not running" },
      ],
    },
    {
      key: "serviceHistory",
      label: "Service history",
      prompt: "What service records do you have?",
      choices: [
        { value: "documented", label: "Documented · consistent records" },
        { value: "partial", label: "Partial · some gaps" },
        { value: "unknown", label: "Unknown · no records" },
      ],
    },
  ];
}
export function update(d: Draft, key: Field, value: string): Draft {
  const next = { ...d, [key]: value };
  if (value !== d[key]) {
    if (key === "make") next.model = "";
    if (key === "make" || key === "model") next.variantId = "";
  }
  return next;
}
export function answered(q: Question, value: string) {
  if ("choices" in q)
    return q.choices.some((c) => c.value === value) && value !== "excluded";
  return (
    /^\d+$/.test(value) && Number(value) >= q.min && Number(value) <= q.max
  );
}
export function answerText(q: Question, value: string) {
  if ("choices" in q)
    return q.choices.find((c) => c.value === value)?.label ?? value;
  return q.key === "kmDriven"
    ? Number(value).toLocaleString("en-IN") + " km"
    : value;
}
export function payload(d: Draft) {
  return {
    ...d,
    registrationYear: Number(d.registrationYear),
    kmDriven: Number(d.kmDriven),
    owners: Number(d.owners),
  };
}
