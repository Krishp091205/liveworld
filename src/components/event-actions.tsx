"use client";

import { useState } from "react";

export function ShareButton({ title }: { title: string }) {
  const [message, setMessage] = useState("");

  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setMessage("Link copied");
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setMessage("Could not copy. Copy the address from your browser instead.");
    }
  }

  return (
    <>
      <button type="button" onClick={share} className="button button-quiet">Share</button>
      <span role="status" className="self-center text-sm text-ink-2">{message}</span>
    </>
  );
}
