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

export const LETTER = {
  heading: "Write to me",
  invitation: "If you have a system to build, or one that needs checking, I would like to hear about it.",
  button: "Write to me",
  copy: "Copy address",
  copied: "Copied",
  linkedin: "LinkedIn",
  github: "GitHub",
};

export const STUDIES = {
  heading: "Two studies",
  pragma: {
    name: "PRAGMA",
    lead: "Lenders look hard at a business before the loan, and rarely after. PRAGMA keeps looking.",
    chart: { label: "One business, 12 weeks", note: "Illustrative data", alt: "A line holds steady for seven weeks, then drops sharply. The drop is circled and marked: Sudden drop." },
    points: [
      "Rules flag sudden drops, sustained declines, missed filings and missing data. Each flag carries a severity and a reason.",
      "Scoring runs weekly.",
      "No report goes out without human approval.",
      "Access is role-based and rate-limited.",
    ],
  },
  lifeos: {
    name: "LifeOS",
    lead: "Drag from the sketch to the app.",
    range: "Reveal the sketch or the finished app",
    sketch: "Sketch",
    app: "App",
    closing: "First-time users liked the design but didn’t understand what it was for.",
  },
  vwap: {
    name: "A note on VWAP Terminal",
    body: [
      "A failed login silently fell back to guest access and returned about 18 trading days of data. I traced it, made it stop with a clear error, and wrote down the cause and the fix.",
      "I also checked the holiday calendar against 562 trading days and corrected 13 errors.",
    ],
  },
};

export const INSTRUMENT: { part: "nib" | "feed" | "grip" | "converter" | "ink" | "barrel" | "cap"; label: string; group: string; skills: string }[] = [
  { part: "nib", label: "Nib", group: "Interface", skills: "React, Next.js, HTML, CSS" },
  { part: "feed", label: "Feed", group: "APIs", skills: "FastAPI, Spring Boot, REST, WebSockets, OpenAPI" },
  { part: "grip", label: "Grip", group: "Security", skills: "JWT, role-based access, input validation, row-level security" },
  { part: "converter", label: "Converter", group: "Data", skills: "PostgreSQL, MySQL, Pandas, NumPy" },
  { part: "ink", label: "Ink", group: "AI", skills: "OpenAI and Gemini APIs, evaluation" },
  { part: "barrel", label: "Barrel", group: "Languages", skills: "Python, Java, JavaScript, SQL" },
  { part: "cap", label: "Cap", group: "Shipping", skills: "Docker, Git, CI/CD, Linux, AWS, GCP" },
];

export const RECORD = {
  heading: "The record",
  entries: [
    {
      when: "Apr – Jun 2025",
      what: "Software Engineering Intern",
      where: "Capgemini Technology Services",
      body: "Built an on-demand car-wash booking platform: four Spring Boot microservices (users, cars, bookings, payments), API gateway, service discovery, MySQL and a React front end. JWT login and role-based access. APIs documented with Swagger.",
    },
    {
      when: "Aug 2021 – Nov 2025",
      what: "B.Tech, Computer Science and Engineering",
      where: "Lovely Professional University",
      body: "",
    },
  ],
};
