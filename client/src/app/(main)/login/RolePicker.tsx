import type { ComponentProps } from "react";

const roles = [
  {
    value: "supporter",
    title: "Supporter",
    text: "Back campaigns. Starts with 50 credits.",
  },
  {
    value: "creator",
    title: "Creator",
    text: "Raise support. Starts with 20 credits.",
  },
];

interface RolePickerProps
  extends Omit<ComponentProps<"input">, "type" | "value" | "checked"> {
  /** The chosen role. Leave it out when React Hook Form controls the field. */
  selected?: string;
  error?: string;
}

/** Two radio cards. Input props such as name and onChange go to both. */
export function RolePicker({ selected, error, ...props }: RolePickerProps) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-medium text-slate-700">
        I want to join as
      </legend>
      <div className="grid gap-3 sm:grid-cols-2">
        {roles.map(({ value, title, text }) => (
          <label
            key={value}
            className="flex cursor-pointer gap-3 rounded-lg border border-slate-300 bg-white p-4 has-checked:border-primary has-checked:bg-primary-light has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary"
          >
            <input
              {...props}
              type="radio"
              value={value}
              checked={selected ? selected === value : undefined}
              className="mt-1 size-4 shrink-0 accent-primary"
            />
            <span>
              <span className="block font-semibold">{title}</span>
              <span className="text-sm text-slate-600">{text}</span>
            </span>
          </label>
        ))}
      </div>
      {error && (
        <p role="alert" className="mt-1.5 text-sm text-red-700">
          {error}
        </p>
      )}
    </fieldset>
  );
}
