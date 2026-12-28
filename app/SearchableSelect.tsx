import { useId, useRef, useState } from "react";
import type { Choice } from "../lib/questions";
import { layout, matches } from "../lib/selection";

type Props = {
  label: string;
  choices: Choice[];
  value: string;
  onSelect: (value: string) => void;
};

export default function SearchableSelect({
  label,
  choices,
  value,
  onSelect,
}: Props) {
  const mode = layout(choices.length);
  const [search, setSearch] = useState(false);
  if (!choices.length)
    return <p>No supported options. Edit the preceding answer.</p>;
  if (mode === "confirm")
    return (
      <button
        type="button"
        className="confirm"
        onClick={() => onSelect(choices[0].value)}
      >
        Confirm {choices[0].label} →
      </button>
    );
  if (mode === "buttons" && !search)
    return (
      <>
        <div className="chips">
          {choices.map((c) => (
            <button
              type="button"
              key={c.value}
              aria-pressed={value === c.value}
              onClick={() => onSelect(c.value)}
            >
              {c.label}
            </button>
          ))}
        </div>
        {label === "Model" && (
          <button
            type="button"
            className="link"
            onClick={() => setSearch(true)}
          >
            Search models
          </button>
        )}
      </>
    );
  return (
    <>
      <SearchBox
        choices={choices}
        label={label}
        onSelect={onSelect}
        compact={mode === "compact"}
      />
      {search && (
        <button type="button" className="link" onClick={() => setSearch(false)}>
          Back to choices
        </button>
      )}
    </>
  );
}

function SearchBox({
  choices,
  label,
  onSelect,
  compact,
}: Omit<Props, "value"> & { compact: boolean }) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(-1);
  const [open, setOpen] = useState(true);
  const [all, setAll] = useState(false);
  const found = matches(choices, query);
  const visible = compact && !all ? found.slice(0, 6) : found;
  function move(next: number) {
    setOpen(true);
    setIndex(next);
    requestAnimationFrame(() =>
      document
        .getElementById(id + "-" + next)
        ?.scrollIntoView({ block: "nearest" }),
    );
  }
  return (
    <div
      className="picker"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <label>
        Search {label.toLowerCase()}
        <input
          type="text"
          ref={input}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={id}
          aria-activedescendant={
            open && index >= 0 ? id + "-" + index : undefined
          }
          autoComplete="off"
          placeholder={`Type to filter ${choices.length} options`}
          value={query}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setIndex(-1);
            setOpen(true);
            setAll(false);
          }}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing) return;
            if (e.key === "Escape") {
              e.preventDefault();
              setOpen(false);
              setIndex(-1);
            }
            if (e.key === "Enter") {
              e.preventDefault();
              if (!open) setOpen(true);
              else if (index >= 0 || found.length === 1)
                onSelect(visible[Math.max(index, 0)].value);
            }
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              if (!visible.length) return;
              const last = visible.length - 1;
              move(
                e.key === "ArrowDown"
                  ? Math.min(last, index + 1)
                  : index < 0
                    ? last
                    : Math.max(0, index - 1),
              );
            }
          }}
        />
      </label>
      <div id={id} role="listbox" aria-label={label} hidden={!open}>
        {visible.map((c, i) => (
          <div
            key={c.value}
            id={id + "-" + i}
            role="option"
            aria-selected={index === i}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => onSelect(c.value)}
          >
            {c.label}
          </div>
        ))}
      </div>
      {open && (
        <>
          <p role="status">
            {!found.length
              ? "No match. Check the spelling or clear your search. Only listed options can be priced."
              : visible.length < found.length
                ? `Showing ${visible.length} of ${found.length} matches`
                : found.length === 1
                  ? "1 match"
                  : `${found.length} matches · Scroll or type to filter`}
          </p>
          {visible.length < found.length && (
            <button
              type="button"
              className="link"
              onClick={() => {
                input.current?.focus();
                setAll(true);
                move(visible.length);
              }}
            >
              See all {found.length} matches
            </button>
          )}
          {query && (
            <button
              type="button"
              className="link"
              onClick={() => {
                setQuery("");
                setAll(false);
                setIndex(-1);
                input.current?.focus();
              }}
            >
              Clear search
            </button>
          )}
        </>
      )}
    </div>
  );
}
