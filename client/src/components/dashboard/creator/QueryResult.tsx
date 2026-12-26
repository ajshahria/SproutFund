import type { UseQueryResult } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Spinner } from "@/components/ui/Spinner";

interface QueryResultProps<T> {
  query: UseQueryResult<T>;
  children: (data: T) => ReactNode;
}

/** Shows the loading and error states, then the data. */
export function QueryResult<T>({ query, children }: QueryResultProps<T>) {
  if (query.data !== undefined) return children(query.data);
  if (query.error) {
    return (
      <EmptyState
        title="We could not load this"
        message={query.error.message}
        action={
          <Button loading={query.isFetching} onClick={() => query.refetch()}>
            Try again
          </Button>
        }
      />
    );
  }
  return (
    <div className="flex justify-center py-12 text-primary">
      <Spinner />
    </div>
  );
}
