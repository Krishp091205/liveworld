"use client";

import Image from "next/image";
import { useState } from "react";

function fallbackHue(name: string): number {
  let hash = 0;
  for (let index = 0; index < name.length; index += 1) {
    hash = (hash * 31 + name.charCodeAt(index)) % 360;
  }
  return hash;
}

export function EventImage({ src, name }: { src: string | null; name: string }) {
  const [failed, setFailed] = useState(false);
  const hue = fallbackHue(name);

  if (!src || failed) {
    return (
      <div
        className="grid h-full w-full place-items-center"
        style={{ background: `linear-gradient(135deg, hsl(${hue} 42% 22%), hsl(${(hue + 48) % 360} 38% 13%))` }}
        aria-hidden="true"
      >
        <span className="font-display text-4xl text-fog-300/50">{name.slice(0, 1).toUpperCase()}</span>
      </div>
    );
  }

  return (
    <Image
      src={src}
      alt=""
      fill
      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 320px"
      className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
      onError={() => setFailed(true)}
    />
  );
}
