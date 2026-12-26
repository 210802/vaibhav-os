import { existsSync } from "node:fs";
import EditionToggle from "@/components/edition/EditionToggle";
import Handwritten from "@/components/signature/Handwritten";
import InkStage from "@/components/signature/InkStage";
import NightToggle from "@/components/signature/NightToggle";
import Portrait from "@/components/signature/Portrait";
import SpiralGallery from "@/components/signature/SpiralGallery";
import { FOUNDER } from "@/lib/data";
import { HEADER, HERO, LETTER, PERSON } from "@/lib/signature";

/** Read at build time: no file, no link. */
const hasCv = existsSync("public/cv.pdf");

export default function SignaturePage() {
  return (
    <div className="s-page">
      <header className="s-header">
        <NightToggle />
        <EditionToggle to="comic" className="s-link s-link-quiet">
          {HEADER.comic}
        </EditionToggle>
        {hasCv && (
          <a className="s-link s-link-quiet" href="/cv.pdf" download="Vaibhav-Tripathi-CV.pdf">
            {HEADER.cv}
          </a>
        )}
      </header>

      <main>
        <section id="signature" className="s-sheet s-hero">
          <Handwritten phrase="Vaibhav Tripathi" as="h1" signing />
          <div className="s-intro">
            <p>{HERO.intro}</p>
            <p className="s-hero-links">
              {HERO.links.map((l) => (
                <a key={l.href} className="s-link" href={l.href}>
                  {l.label}
                </a>
              ))}
            </p>
          </div>
          <span className="s-folio" aria-hidden>1</span>
        </section>

        <section id="works" className="s-sheet">
          <Handwritten phrase="The Works" as="h2" className="s-hand-heading" />
          <SpiralGallery />
          <span className="s-folio" aria-hidden>2</span>
        </section>

        <section id="person" className="s-sheet s-person">
          <Portrait label={PERSON.portrait} />
          <div className="s-person-words">
            <Handwritten phrase="One real user beats fifty nods" as="h2" />
            {PERSON.lines.map((l) => (
              <p key={l}>{l}</p>
            ))}
          </div>
          <span className="s-folio" aria-hidden>3</span>
        </section>

        <section id="letter" className="s-sheet s-letter">
          <Handwritten phrase="Write to me" as="h2" className="s-hand-heading" />
          <p className="s-letter-links">
            <a className="s-link" href={`mailto:${FOUNDER.email}`}>{FOUNDER.email}</a>
            <a className="s-link" href={FOUNDER.linkedin} target="_blank" rel="noopener">{LETTER.linkedin}</a>
            <a className="s-link" href={FOUNDER.github} target="_blank" rel="noopener">{LETTER.github}</a>
          </p>
        </section>
      </main>

      <InkStage />
    </div>
  );
}
