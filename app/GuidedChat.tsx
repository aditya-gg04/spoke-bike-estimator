import QuestionInput from "./QuestionInput";
import type { EntryProps } from "./QuickForm";
import {
  answered,
  answerText,
  type Question,
  type Field,
} from "../lib/questions";
type Props = EntryProps & { active?: Question; edit: (key?: Field) => void };
export default function GuidedChat({
  list,
  draft,
  errors,
  active,
  edit,
  change,
}: Props) {
  const history = list.filter((q) => q !== active && answered(q, draft[q.key]));
  return (
    <>
      <div className="line">
        <small>SPOKE GUIDE</small>
        <span>
          {history.length} / {list.length} answered
        </span>
      </div>
      <progress
        aria-label="Answers completed"
        max={list.length}
        value={history.length}
      />
      {history.length > 0 && (
        <details
          className="history"
          key={"history-" + (active?.key ?? "review")}
          open={!active}
        >
          <summary>
            Review or edit answers{" "}
            <span>{[draft.make, draft.model].filter(Boolean).join(" · ")}</span>
          </summary>
          {history.map((q) => (
            <button
              type="button"
              key={q.key}
              aria-label={"Edit " + q.label}
              onClick={() => edit(q.key)}
            >
              <span>{q.label}</span>
              <b>{answerText(q, draft[q.key])}</b>
              <span>Edit</span>
            </button>
          ))}
        </details>
      )}
      <div
        className="prompt"
        id="question"
        key={active?.key ?? "review"}
        tabIndex={-1}
        aria-live="polite"
      >
        <div className="bubble">
          {active?.prompt ??
            "That’s everything. Check your answers above, then get your estimate."}
        </div>
        {active && (
          <QuestionInput
            guided
            q={active}
            value={draft[active.key]}
            error={errors[active.key]}
            change={(key, value) => {
              change(key, value);
              if ("choices" in active && value !== "excluded") edit();
            }}
          />
        )}
      </div>
    </>
  );
}
