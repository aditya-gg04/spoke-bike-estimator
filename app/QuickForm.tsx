import QuestionInput from "./QuestionInput";
import type { Draft, Field, Question } from "../lib/questions";
export type EntryProps = {
  list: Question[];
  draft: Draft;
  errors: Record<string, string>;
  change: (key: Field, value: string) => void;
};
export default function QuickForm({ list, draft, errors, change }: EntryProps) {
  return list.map((q) => (
    <QuestionInput
      key={q.key}
      q={q}
      value={draft[q.key]}
      error={errors[q.key]}
      change={change}
    />
  ));
}
