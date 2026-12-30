import { SkeletonCard } from "@/components/shared/skeleton-card";
import { Skeleton } from "@/components/ui/skeleton";

export default function ProtectedLoading() {
  return (
    <div className="space-y-8">
      <div className="space-y-3">
        <Skeleton className="h-6 w-36 rounded-lg" />
        <Skeleton className="h-9 w-80 max-w-full rounded-xl" />
      </div>

      <Skeleton className="h-40 w-full rounded-[22px]" />

      <div className="grid gap-4 sm:grid-cols-3">
        <Skeleton className="h-28 rounded-[22px]" />
        <Skeleton className="h-28 rounded-[22px]" />
        <Skeleton className="h-28 rounded-[22px]" />
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </div>
    </div>
  );
}
