import { useId, type ComponentProps } from "react";
import { controlStyles, Field, type FieldProps } from "./Field";

type TextareaProps = ComponentProps<"textarea"> & FieldProps;

export function Textarea({ label, error, className = "", ...props }: TextareaProps) {
  const generatedId = useId();
  const id = props.id ?? generatedId;
  return (
    <Field id={id} label={label} error={error}>
      <textarea
        {...props}
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`${controlStyles(error)} min-h-28 py-2 ${className}`}
      />
    </Field>
  );
}
