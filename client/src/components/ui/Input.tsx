import { useId, type ComponentProps } from "react";
import { controlStyles, Field, type FieldProps } from "./Field";

type InputProps = ComponentProps<"input"> & FieldProps;

export function Input({ label, error, className = "", ...props }: InputProps) {
  const generatedId = useId();
  const id = props.id ?? generatedId;
  return (
    <Field id={id} label={label} error={error}>
      <input
        {...props}
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`${controlStyles(error)} h-11 ${className}`}
      />
    </Field>
  );
}
