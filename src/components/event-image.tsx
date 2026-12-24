"use client";

import Image from "next/image";
import { useState } from "react";
import type { CategoryKey } from "@/lib/types";
import { CategoryIcon } from "./icons";

export function EventImage({
  src, category, sizes, priority = false,
}: { src: string | null; category: CategoryKey | null; sizes: string; priority?: boolean }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className="grid h-full w-full place-items-center bg-night text-lamp">
        <CategoryIcon category={category} className="h-2/5 max-h-24 w-2/5" />
      </div>
    );
  }
  return (
    <Image src={src} alt="" fill sizes={sizes} preload={priority} className="object-cover" onError={() => setFailed(true)} />
  );
}
