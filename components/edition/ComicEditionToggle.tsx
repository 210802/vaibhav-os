import EditionToggle from "./EditionToggle";

/** The comic edition's way into the Signature edition: a panel button beside ThemeToggle. */
export default function ComicEditionToggle() {
  return (
    <EditionToggle
      to="signature"
      className="panel panel-press fixed z-[70] flex h-11 w-11 rotate-2 items-center justify-center right-[4.5rem] bottom-[calc(1.5rem+env(safe-area-inset-bottom))] sm:bottom-auto sm:top-4"
    >
      <svg viewBox="0 0 24 24" aria-hidden className="h-6 w-6 fill-paper stroke-ink" strokeWidth={1.6} strokeLinejoin="round" strokeLinecap="round">
        <path d="M4 20 7.5 9.5 14 5l5 5-4.5 6.5z" />
        <path d="M4 20l6.4-6.4" />
        <circle cx="11.6" cy="12.4" r="1.6" className="fill-accent" />
        <path d="M15 3.6 20.4 9" strokeWidth={2.6} />
      </svg>
    </EditionToggle>
  );
}
