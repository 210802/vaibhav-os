import { existsSync } from "node:fs";
import EditionToggle from "@/components/edition/EditionToggle";
import Handwritten from "@/components/signature/Handwritten";
import InkStage from "@/components/signature/InkStage";
import Instrument from "@/components/signature/Instrument";
import { CopyAddress, WriteButton } from "@/components/signature/LetterActions";
import NightToggle from "@/components/signature/NightToggle";
import Portrait from "@/components/signature/Portrait";
import Seal from "@/components/signature/Seal";
import SpiralGallery from "@/components/signature/SpiralGallery";
import Studies from "@/components/signature/Studies";
import { FOUNDER } from "@/lib/data";
import { HEADER, HERO, LETTER, PERSON, RECORD } from "@/lib/signature";

/** Read at build time: no file, no link. */
const hasCv = existsSync("public/cv.pdf");

const cv = hasCv && (
  <a className="s-link s-link-quiet" href="/cv.pdf" download="Vaibhav-Tripathi-CV.pdf">
    {HEADER.cv}
  </a>
);

export default function SignaturePage() {
  return (
    <div className="s-page">
      <header className="s-header">
        <NightToggle />
        <EditionToggle to="comic" className="s-link s-link-quiet">
          {HEADER.comic}
        </EditionToggle>
        {cv}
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

        <section id="studies" className="s-sheet s-studies">
          <Studies />
          <span className="s-folio" aria-hidden>3</span>
        </section>

        <section id="instrument" className="s-sheet">
          <Handwritten phrase="The Instrument" as="h2" className="s-hand-heading" />
          <Instrument />
          <span className="s-folio" aria-hidden>4</span>
        </section>

        <section id="record" className="s-sheet s-record">
          <h2 className="s-title">{RECORD.heading}</h2>
          <ol className="s-ledger">
            {RECORD.entries.map((e) => (
              <li key={e.what} className="s-entry">
                <p className="s-entry-when">{e.when}</p>
                <div className="s-record-body">
                  <h3>{e.what}</h3>
                  <p className="s-entry-stack">{e.where}</p>
                  {e.body && <p>{e.body}</p>}
                </div>
              </li>
            ))}
          </ol>
          {cv && <p className="s-record-cv">{cv}</p>}
          <span className="s-folio" aria-hidden>5</span>
        </section>

        <section id="person" className="s-sheet s-person">
          <Portrait label={PERSON.portrait} />
          <div className="s-person-words">
            <Handwritten phrase="One real user beats fifty nods" as="h2" />
            {PERSON.lines.map((l) => (
              <p key={l}>{l}</p>
            ))}
          </div>
          <span className="s-folio" aria-hidden>6</span>
        </section>

        <section id="letter" className="s-sheet s-letter">
          <Handwritten phrase="Write to me" as="h2" className="s-hand-heading" />
          <p className="s-invitation">{LETTER.invitation}</p>
          <WriteButton email={FOUNDER.email} />
          <p className="s-letter-links">
            <span>{FOUNDER.email}</span>
            <CopyAddress email={FOUNDER.email} />
            <a className="s-link" href={FOUNDER.linkedin} target="_blank" rel="noopener">{LETTER.linkedin}</a>
            <a className="s-link" href={FOUNDER.github} target="_blank" rel="noopener">{LETTER.github}</a>
          </p>
          <div className="s-signoff" aria-hidden>
            <Handwritten phrase="V" as="p" budget={1700} />
            <Seal />
          </div>
          <span className="s-folio" aria-hidden>7</span>
        </section>
      </main>

      <InkStage />
    </div>
  );
}
