"use client";

export type Edition = "comic" | "signature";

export default function EditionToggle({ to, className, children }: { to: Edition; className?: string; children?: React.ReactNode }) {
  const label = to === "signature" ? "Signature edition" : "Comic edition";
  return (
    <a
      href={`/?edition=${to}`} // still works without JavaScript
      data-edition-toggle
      data-hot
      className={className}
      aria-label={`Switch to the ${label}`}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        document.cookie = `edition=${to}; path=/; max-age=31536000; samesite=lax`;
        window.location.assign("/"); // full document load: fresh bundle, URL stays "/"
      }}
    >
      {children ?? label}
    </a>
  );
}
