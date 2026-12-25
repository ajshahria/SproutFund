const sizes = {
  sm: "size-4 border-2",
  md: "size-8 border-4",
};

export function Spinner({ size = "md" }: { size?: keyof typeof sizes }) {
  return (
    <span role="status" className="inline-flex">
      <span
        className={`animate-spin rounded-full border-current border-t-transparent ${sizes[size]}`}
      />
      <span className="sr-only">Loading</span>
    </span>
  );
}
