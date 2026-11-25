import { CardSkeletons } from "@/components/states";

export default function Loading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="skeleton h-3 w-40 rounded" />
      <div className="skeleton mt-5 h-12 w-full max-w-2xl rounded" />
      <div className="skeleton mt-4 h-4 w-full max-w-xl rounded" />
      <div className="skeleton mt-8 h-24 w-full rounded-2xl" />
      <div className="mt-8"><CardSkeletons count={8} /></div>
    </div>
  );
}
