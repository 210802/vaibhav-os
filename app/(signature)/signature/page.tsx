import EditionToggle from "@/components/edition/EditionToggle";
import NightToggle from "@/components/signature/NightToggle";
import { FOUNDER } from "@/lib/data";
import { HEADER, HERO, LETTER, PROJECTS, WORKS } from "@/lib/signature";

export default function SignaturePage() {
  return (
    <div className="s-page">
      <header className="s-header">
        <NightToggle />
        <EditionToggle to="comic" className="s-link s-link-quiet">
          {HEADER.comic}
        </EditionToggle>
      </header>

      <main>
        <section id="signature" className="s-sheet s-hero">
          <h1>Vaibhav Tripathi</h1>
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
          <h2>The Works</h2>
          <ol className="s-ledger">
            {PROJECTS.map((p) => (
              <li key={p.id} className="s-entry">
                <h3>{p.name}</h3>
                <div className="s-entry-body">
                  <p>{p.outcome}</p>
                  <p className="s-entry-stack">{p.stack}</p>
                </div>
                <div className="s-entry-links">
                  {p.live && (
                    <a className="s-link" href={p.live} target="_blank" rel="noopener" aria-label={`${WORKS.live}: ${p.name}`}>
                      {WORKS.live}
                    </a>
                  )}
                  {p.source && (
                    <a className="s-link" href={p.source} target="_blank" rel="noopener" aria-label={`${WORKS.source}: ${p.name}`}>
                      {WORKS.source}
                    </a>
                  )}
                  {p.note && <span className="s-entry-note">{p.note}</span>}
                </div>
              </li>
            ))}
          </ol>
          <span className="s-folio" aria-hidden>2</span>
        </section>

        <section id="letter" className="s-sheet s-letter">
          <h2>Write to me</h2>
          <p className="s-letter-links">
            <a className="s-link" href={`mailto:${FOUNDER.email}`}>{FOUNDER.email}</a>
            <a className="s-link" href={FOUNDER.linkedin} target="_blank" rel="noopener">{LETTER.linkedin}</a>
            <a className="s-link" href={FOUNDER.github} target="_blank" rel="noopener">{LETTER.github}</a>
          </p>
        </section>
      </main>
    </div>
  );
}
