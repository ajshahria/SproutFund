import { useId, type ComponentProps } from "react";
import { controlStyles, Field, type FieldProps } from "./Field";

type SelectProps = ComponentProps<"select"> & FieldProps;

export function Select({ label, error, className = "", ...props }: SelectProps) {
  const generatedId = useId();
  const id = props.id ?? generatedId;
  return (
    <Field id={id} label={label} error={error}>
      <select
        {...props}
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`${controlStyles(error)} h-11 ${className}`}
      />
    </Field>
  );
}
