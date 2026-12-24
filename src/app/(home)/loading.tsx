import { RowSkeletons } from "@/components/states";

export default function Loading() {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-7 sm:px-6 sm:pt-10" role="status">
      <span className="sr-only">Loading shows</span>
      <div className="skeleton h-24 w-full max-w-lg sm:h-40" />
      <div className="skeleton mt-6 h-[32rem] md:h-[34rem] w-full" />
      <div className="mt-8"><RowSkeletons /></div>
    </div>
  );
}
