import { Skeleton } from "@/components/ui/skeleton";

export default function ProjectHealthLoading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-live="polite">
      <div className="space-y-2">
        <Skeleton className="h-3 w-28" />
        <Skeleton className="h-8 w-60" />
        <Skeleton className="h-3 w-96" />
      </div>
      <div className="grid gap-5 xl:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
        <Skeleton className="h-[420px] rounded-2xl" />
        <div className="space-y-4">
          <Skeleton className="h-[160px] rounded-2xl" />
          <Skeleton className="h-[240px] rounded-2xl" />
        </div>
      </div>
      <span className="sr-only">Loading repository health…</span>
    </div>
  );
}
