import Link from "next/link";

export function Notice({ title, detail, children }: { title: string; detail: string; children?: React.ReactNode }) {
  return (
    <div className="rounded-lg bg-paper px-5 py-10 sm:px-8">
      <h2 className="poster text-3xl">{title}</h2>
      <p className="mt-3 max-w-prose text-pretty text-ink-2">{detail}</p>
      {children ? <div className="mt-6 flex flex-wrap gap-3">{children}</div> : null}
    </div>
  );
}

export function ErrorState({ title, detail, retry }: { title: string; detail: string; retry: string }) {
  return (
    <div role="alert">
      <Notice title={title} detail={detail}>
        {/* A plain link forces a fresh request. */}
        <a href={retry} className="button">Try again</a>
        <Link href="/" className="button button-quiet">Tonight&apos;s shows</Link>
      </Notice>
    </div>
  );
}

export function RowSkeletons({ count = 5 }: { count?: number }) {
  return (
    <div className="rounded-lg bg-paper" aria-hidden="true">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="grid grid-cols-[4.25rem_1fr] gap-4 border-t border-line px-4 py-4 first:border-t-0">
          <div className="skeleton h-7" />
          <div><div className="skeleton h-5 w-3/4" /><div className="skeleton mt-2 h-4 w-1/2" /></div>
        </div>
      ))}
    </div>
  );
}
