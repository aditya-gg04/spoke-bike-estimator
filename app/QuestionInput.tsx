import SearchableSelect from "./SearchableSelect";
import { answered, type Question, type Field } from "../lib/questions";
const inspection =
  "A non-running or seriously damaged bike needs an in-person inspection. We can’t reliably estimate it here.";

type Props = {
  q: Question;
  guided?: boolean;
  value: string;
  error?: string;
  change: (key: Field, value: string) => void;
};
export default function QuestionInput({
  q,
  guided = false,
  value,
  error,
  change,
}: Props) {
  return (
    <div key={q.key}>
      {guided && "choices" in q ? (
        <SearchableSelect
          label={q.label}
          choices={q.choices}
          value={value}
          onSelect={(choice) => {
            change(q.key, choice);
          }}
        />
      ) : (
        <label>
          {q.label}
          {"choices" in q ? (
            <select
              name={q.key}
              required
              disabled={!q.choices.length}
              value={value}
              onChange={(e) => change(q.key, e.target.value)}
            >
              <option value="">Select {q.label.toLowerCase()}</option>
              {q.choices.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          ) : guided && q.key === "registrationYear" ? (
            <select
              name={q.key}
              required
              value={value}
              onChange={(e) => change(q.key, e.target.value)}
            >
              <option value="">Select year</option>
              {Array.from({ length: q.max - q.min + 1 }, (_, i) => (
                <option key={i}>{q.max - i}</option>
              ))}
            </select>
          ) : (
            <input
              required
              type="text"
              inputMode="numeric"
              pattern="[0-9]+"
              name={q.key}
              value={value}
              onChange={(e) => change(q.key, e.target.value)}
            />
          )}
        </label>
      )}
      {guided && "min" in q && q.key === "owners" && (
        <div className="chips owners">
          {[1, 2, 3]
            .filter((n) => n <= q.max)
            .map((n) => (
              <button
                type="button"
                key={n}
                aria-pressed={value === String(n)}
                onClick={() => change("owners", String(n))}
              >
                {n}
              </button>
            ))}
        </div>
      )}
      {q.hint && <p>{q.hint}</p>}
      {q.key === "condition" && value === "excluded" && (
        <p role="alert">{inspection}</p>
      )}
      {error && <p role="alert">{error}</p>}
      {"min" in q && value && !answered(q, value) && (
        <p role="alert">
          Use whole numbers from {q.min} to {q.max}.
        </p>
      )}
    </div>
  );
}
