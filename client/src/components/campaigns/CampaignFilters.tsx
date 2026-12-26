"use client";

import { useEffect, useState, type ComponentProps } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { CATEGORIES } from "@/constants/categories";
import { SORTS, type CampaignFilterValues } from "@/hooks/useCampaigns";

interface TypedFilterProps
  extends Omit<ComponentProps<typeof Input>, "value" | "onChange"> {
  value: string;
  digitsOnly?: boolean;
  onCommit: (value: string) => void;
}

/** Reports what was typed once the person pauses. */
function TypedFilter({
  value,
  digitsOnly,
  onCommit,
  ...props
}: TypedFilterProps) {
  const [text, setText] = useState(value);
  const [committed, setCommitted] = useState(value);
  const [previous, setPrevious] = useState(value);

  // Follow the URL, for example after Back, but never undo newer typing.
  if (value !== previous) {
    setPrevious(value);
    if (value !== committed) {
      setCommitted(value);
      setText(value);
    }
  }

  useEffect(() => {
    const next = text.trim();
    if (next === committed) return;
    const timer = setTimeout(() => {
      setCommitted(next);
      onCommit(next);
    }, 400);
    return () => clearTimeout(timer);
  }, [text, committed, onCommit]);

  return (
    <Input
      {...props}
      value={text}
      onChange={({ target }) =>
        setText(digitsOnly ? target.value.replace(/\D/g, "") : target.value)
      }
    />
  );
}

interface CampaignFiltersProps {
  filters: CampaignFilterValues;
  /** `typing` changes should not add a step to the Back button. */
  onChange: (key: string, value: string, typing?: boolean) => void;
  onClear: () => void;
}

export function CampaignFilters({
  filters,
  onChange,
  onClear,
}: CampaignFiltersProps) {
  // Changing the key also drops text that was typed but not yet applied.
  const [clears, setClears] = useState(0);

  const typed = (key: "search" | "minGoal" | "maxGoal") => ({
    value: String(filters[key] ?? ""),
    onCommit: (value: string) => onChange(key, value, true),
  });
  const chosen = (key: "category" | "deadlineBefore" | "sort") => ({
    value: filters[key] ?? "",
    onChange: ({ target }: { target: { value: string } }) =>
      onChange(key, target.value),
  });

  return (
    <search
      key={clears}
      className="grid items-end gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-2 lg:grid-cols-4"
    >
      <div className="sm:col-span-2">
        <TypedFilter
          label="Search"
          type="search"
          placeholder="Title, story or creator"
          maxLength={100}
          {...typed("search")}
        />
      </div>
      <Select label="Category" {...chosen("category")}>
        <option value="">All categories</option>
        {CATEGORIES.map((category) => (
          <option key={category}>{category}</option>
        ))}
      </Select>
      <Select label="Sort by" {...chosen("sort")} value={filters.sort ?? "newest"}>
        {Object.entries(SORTS).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </Select>
      <TypedFilter
        label="Minimum goal"
        inputMode="numeric"
        maxLength={9}
        placeholder="Credits"
        digitsOnly
        {...typed("minGoal")}
      />
      <TypedFilter
        label="Maximum goal"
        inputMode="numeric"
        maxLength={9}
        placeholder="Credits"
        digitsOnly
        {...typed("maxGoal")}
      />
      <Input label="Ends before" type="date" {...chosen("deadlineBefore")} />
      <Button
        variant="secondary"
        onClick={() => {
          setClears(clears + 1);
          onClear();
        }}
      >
        Clear filters
      </Button>
    </search>
  );
}
