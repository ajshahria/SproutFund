import { Spinner } from "@/components/ui/Spinner";

export function FullPageSpinner() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center text-primary">
      <Spinner />
    </div>
  );
}
