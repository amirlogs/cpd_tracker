import { Skeleton } from "@/components/data/Skeleton";

export default function Loading() {
  return (
    <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 md:px-6 py-5 md:py-6 flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <div className="h-3.5 w-28 rounded-[4px] bg-tint animate-pulse" />
        <div className="h-7 w-56 rounded-[6px] bg-tint animate-pulse" />
      </div>
      <Skeleton rows={7} />
    </main>
  );
}
