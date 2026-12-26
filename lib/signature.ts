/** Every word of the Signature edition. Facts only: nothing here may be a placeholder. */

export const META = {
  url: "https://vaibhav-os.vercel.app",
  title: "Vaibhav Tripathi — Software Engineer",
  description:
    "Software engineer working in Python, Java and React. Full-stack systems, and the checks that prove they work.",
};

export const HEADER = { comic: "Comic edition", toNight: "Night", toDay: "Day", cv: "Download CV" };

export const HERO = {
  name: "Vaibhav Tripathi",
  intro:
    "Software engineer working in Python, Java and React. I build full-\u2060stack systems, and the checks that prove they work.",
  links: [
    { label: "See the work", href: "#works" },
    { label: "Write to me", href: "#letter" },
  ],
};

export type Project = {
  id: string;
  name: string;
  outcome: string;
  stack: string;
  /** Set only when the thing itself is running and public. */
  live?: string;
  source?: string;
  /** Screenshot in public/work. Without one, the gallery shows an ink drawing. */
  image?: string;
  /** Shown when there is nothing to open. */
  note?: string;
};

/** Deployed work first, then the rest. This is the order on the spiral. */
export const PROJECTS: Project[] = [
  {
    id: "lifeos",
    name: "LifeOS",
    outcome:
      "A deployed app for habits, goals and nutrition, with database rules that keep each person’s data private.",
    stack: "Next.js, Supabase, LLM advisor",
    live: "https://lifeos-app-usli.vercel.app/",
    image: "/work/lifeos.webp",
  },
  {
    id: "clutch",
    name: "Clutch Under Pressure",
    outcome:
      "Ranks T20 batters and bowlers by how they perform under pressure, and lets you re-weight the 11 rating factors yourself.",
    stack: "JavaScript, D3, HTML, CSS",
    live: "https://210802.github.io/clutch-under-pressure/",
    image: "/work/clutch.webp",
    source: "https://github.com/210802/clutch-under-pressure",
  },
  {
    id: "lumiere",
    name: "Lumiere Studio",
    outcome: "A prototype that learns a photo-editing style from samples and applies it to a whole batch.",
    stack: "Python, FastAPI, OpenCV, React",
    live: "https://lumiere-frontend-wine.vercel.app",
    image: "/work/lumiere.webp",
    source: "https://github.com/210802/Lumiere-Frontend",
  },
  {
    id: "beean-there",
    name: "beean there",
    outcome:
      "A site for a street coffee cart in Kanpur, with the menu on film and a sign that knows when the cart is open.",
    stack: "Next.js, TypeScript, Framer Motion",
    live: "https://beean-there.vercel.app",
    image: "/work/beean-there.webp",
    source: "https://github.com/210802/beean-there",
  },
  {
    id: "pragma",
    name: "PRAGMA",
    outcome:
      "Watches small-business loans after the money goes out, and says in plain English why one is slipping.",
    stack: "Python, FastAPI, PostgreSQL, React",
    note: "Walkthrough on request",
  },
  {
    id: "vwap",
    name: "VWAP Terminal",
    outcome: "Live market data, a backtesting engine and 40 automated tests.",
    stack: "Python, FastAPI, Next.js, WebSockets, Docker",
    source: "https://github.com/210802/VWAP",
  },
  {
    id: "fixture",
    name: "Fixture",
    outcome:
      "Turns messy security-report PDFs into structured findings, and fails its own run if it misses or invents one.",
    stack: "Python, OpenAI API, Pydantic",
    source: "https://github.com/210802/fixture",
  },
];

export const WORKS = { heading: "The Works", live: "Open it", source: "Read the source", index: "Projects" };

/** Both sentences are his, from THINKING_CARDS in lib/data.ts. */
export const PERSON = {
  portrait: "Portrait of Vaibhav Tripathi, drawn in dots of ink",
  lines: [
    "I look for someone changing what they do because the thing exists.",
    "Ship the skeleton, instrument everything, let usage tell me where the muscle goes.",
  ],
};

export const LETTER = { heading: "Write to me", linkedin: "LinkedIn", github: "GitHub" };
