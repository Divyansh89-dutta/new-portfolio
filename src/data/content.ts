// Single source of truth. Every claim comes from the résumé, LinkedIn export or TeamLease relieving letter.
export const links = {
  email: "divyanshduttaroy163@gmail.com",
  linkedin: "https://www.linkedin.com/in/divyanshdutta",
  github: "https://github.com/Divyansh89-dutta",
  resume: "/Divyansh-Duttaroy-Resume.pdf",
};

const gh = (r: string) => ({ label: `GitHub: ${r}`, href: `${links.github}/${r}` });

// Features and stacks come from each repository's README / package.json; metrics come from the résumé.
export type Project = {
  id: string; name: string; short: string; kind: string; bg: string; ink: string; color: string;
  shots: { src: string; alt: string; label: string }[];
  overview: string; problem: string; solution: string; stack: string[];
  flow: [string, string][]; // architecture diagram: [layer, technology]
  decisions: string[]; challenge: string; performance: string; site?: string; features: string[];
  metrics: [string, string][]; links: { label: string; href: string }[];
};

export const projects: Project[] = [
  {
    id: "dental", name: "Dentwise", short: "Dentwise", kind: "AI-powered dental booking SaaS", bg: "#111B2C", ink: "#F5F2EA", color: "#FFCC29",
    site: "dentwise-henna.vercel.app",
    shots: [
      { src: "/dentwise.webp", alt: "Dentwise landing page: your dental questions answered instantly", label: "Landing" },
      { src: "/dentwise-steps.webp", alt: "Dentwise section explaining the three steps: ask, get advice, book", label: "Three steps" },
      { src: "/dentwise-answers.webp", alt: "Dentwise section listing common questions the assistant answers", label: "Assistant" },
      { src: "/dentwise-pricing.webp", alt: "Dentwise pricing with free, basic and pro plans", label: "Plans" },
    ],
    overview: "Dental appointment booking with subscriptions, an admin dashboard and a Vapi AI voice agent.",
    problem: "Booking a dentist means choosing a doctor, a service and a free slot, and the clinic needs to see and manage what was booked.",
    solution: "A three-step booking flow with email confirmations, an admin dashboard for appointments, and a voice agent for paid plans.",
    stack: ["Next.js", "PostgreSQL", "Prisma", "Clerk", "Vapi AI", "Resend", "TanStack Query", "Tailwind CSS"],
    flow: [["Client", "Next.js + TanStack Query"], ["Identity & billing", "Clerk"], ["Data access", "Prisma"], ["Database", "PostgreSQL"], ["Services", "Vapi · Resend"]],
    decisions: [
      "Delegate authentication, email verification and subscription billing to Clerk instead of building them.",
      "Model data relationally in PostgreSQL through Prisma.",
      "Manage server state with TanStack Query.",
    ],
    challenge: "Serving many clinics' data from one database. The platform is modelled as multi-tenant in PostgreSQL, and every account signs in through OAuth 2.0 with a one-time password.",
    performance: "Bookings, plans and appointments live in one relational model, so the admin dashboard reads them through Prisma without a second data store.",
    features: ["Three-step booking: dentist, service and time, confirm", "Email notifications and invoices", "Admin appointment dashboard", "Free plan plus two paid plans", "AI voice agent on Pro plans"],
    metrics: [["200+", "accounts"], ["0", "security breaches"]],
    links: [{ label: "Live demo", href: "https://dentwise-henna.vercel.app" }, gh("dentwise")],
  },
  {
    id: "chat", name: "Real-Time Team Chat", short: "Team Chat", kind: "Slack-style messaging", bg: "#B7C9A4", ink: "#08090B", color: "#111B2C",
    shots: [],
    overview: "Team messaging with channels, threads and video calls, plus an earlier Socket.io chat built from the ground up.",
    problem: "Teams need conversations, files and calls in one place, with history that persists.",
    solution: "A channel and direct-message workspace with threads, reactions, polls, file sharing and group calls.",
    stack: ["React", "Node.js", "Express", "MongoDB", "Stream", "Socket.io", "Clerk", "Inngest", "Sentry"],
    flow: [["Client", "React"], ["Identity", "Clerk"], ["API", "Node.js + Express"], ["Realtime", "Stream (Socket.io in chatapp-mern)"], ["Data & jobs", "MongoDB · Inngest"]],
    decisions: [
      "Use Stream for messaging and calls in the Slack clone; hand-wire Socket.io in the earlier chat app.",
      "Run background work through Inngest and monitor errors with Sentry.",
      "Persist data in MongoDB.",
    ],
    challenge: "Keeping messages in order and on time while many people write at once. Building the WebSocket layer by hand in the first version showed how a multi-tier system behaves under concurrent load.",
    performance: "Strategic MongoDB indexes on the message queries did the heavy lifting.",
    features: ["Threads, reactions and pinned messages", "Direct messages and private channels", "File sharing", "Polls with anonymous mode", "Group video calls with screen sharing and recording"],
    metrics: [["100+", "concurrent users"], ["<100ms", "message latency"], ["40%", "faster queries"]],
    links: [gh("slack-clone"), gh("chatapp-mern")],
  },
  {
    id: "video", name: "Video Meeting Application", short: "Video Meet", kind: "Live conferencing", bg: "#F5F2EA", ink: "#08090B", color: "#8a5a00",
    site: "full-stack-zoom-clone.vercel.app",
    shots: [{ src: "/yoom-signin.webp", alt: "Sign-in screen of the video meeting app", label: "Sign-in screen" }],
    overview: "Video meetings with scheduling, personal rooms and recordings.",
    problem: "Meetings need to start instantly or be scheduled ahead, be joinable by link, and be reviewable afterwards.",
    solution: "A Next.js app with instant and scheduled meetings, a personal room, join-by-link and a recordings list.",
    stack: ["Next.js", "TypeScript", "Stream Video SDK", "Clerk", "shadcn/ui", "Tailwind CSS"],
    flow: [["Client", "Next.js + TypeScript"], ["Identity", "Clerk"], ["Tokens", "Stream Node SDK"], ["Media", "Stream Video (WebRTC)"]],
    decisions: [
      "Build media transport and recording on the Stream Video SDK.",
      "Gate meetings behind Clerk authentication.",
      "Type the application end to end with TypeScript.",
    ],
    challenge: "Real-time media has to survive joins, leaves and device changes. WebSockets carry the signalling, WebRTC carries audio and video, and server-issued tokens decide who gets in.",
    performance: "Media runs over WebRTC through Stream, so the Next.js server only issues tokens and never carries the video itself.",
    features: ["Instant and scheduled meetings", "Personal room", "Join by link", "Meeting controls and screen sharing", "Past meetings and recordings"],
    metrics: [["0", "critical runtime errors in production"]],
    links: [{ label: "Live demo", href: "https://full-stack-zoom-clone.vercel.app" }, gh("Full-Stack-Zoom-Clone")],
  },
];

// Headline figures. Each number appears in this section only; the road and the case studies carry different ones.
export const stats: [number, string, string, string][] = [
  // value, suffix, label, how
  [3, "", "production web applications shipped", "End to end at IWIN with React, Redux, Node.js, Express and MongoDB."],
  [45, "%", "faster API queries", "MongoDB schema and index optimisation."],
  [10000, "+", "API requests a day", "Enterprise React applications at 99.9% uptime."],
  [25, "%", "less time to deployment", "Modular, reusable component architecture."],
  [35, "%", "fewer post-deployment bugs", "Code reviews and system design discussions across teams."],
  [50, "+", "student developers mentored", "Structured code review and best-practice feedback."],
];

/** Practice areas: [title, one-line summary, detail, the path a request or change takes]. */
export const practice: [string, string, string, string[]][] = [
  ["Frontend architecture", "Interfaces built from parts that are safe to reuse.", "Modular React and Redux components shared across applications, responsive by default, with Jest and React Testing Library catching regressions before staging.", ["Component", "State", "Test", "Ship"]],
  ["Backend and APIs", "REST services with clear responsibilities.", "Node.js and Express with layered middleware. Containerised with Docker so the same build runs everywhere.", ["Route", "Middleware", "Service", "Response"]],
  ["Security and access", "Access control designed in, not added later.", "JWT authentication and role-based authorisation on every API route, OAuth 2.0 with one-time passwords, and rule-based detection of fraud and duplicate accounts on a platform handling real money.", ["Request", "JWT", "Role check", "Rules"]],
  ["Data and performance", "Find the slow query first, then fix the model.", "Schema design, indexing and aggregation in MongoDB; relational modelling in PostgreSQL for multi-tenant products.", ["Measure", "Model", "Index", "Verify"]],
  ["Real-time systems", "Messages and media that arrive while they matter.", "WebSocket messaging written from scratch, then video conferencing with WebRTC, scheduling and recording.", ["Socket", "Room", "Broadcast", "Persist"]],
  ["AI integration", "Language models as a product feature.", "An LLM API integrated into a live feature with prompt engineering, and a Vapi voice agent that books appointments.", ["Prompt", "Model", "Validate", "Act"]],
];

// The road, oldest first. Dates: TeamLease from its relieving letter, the rest from the résumé.
export type Stop = { when: string; tag: string; org: string; role: string; points: string[]; tech: string[]; links?: { label: string; href: string }[] };
export const journey: Stop[] = [
  {
    when: "Sep 2022 — May 2026", tag: "2022", org: "Radharaman Institute", role: "B.Tech, Computer Science · Radharaman Institute of Technology & Science, Bhopal · GPA 6.9/10",
    points: ["Foundations in data structures, algorithms and database systems.", "Distributed systems, cloud computing and software engineering."],
    tech: ["DSA", "System Design", "DBMS", "Distributed Systems"],
  },
  {
    when: "Feb 2025 — May 2025", tag: "Feb 25", org: "Sheryians Coding School", role: "Web Development Mentor, Full Stack MERN · Bhopal",
    points: ["Delivered 15+ technical sessions on system architecture, REST design and API security.", "Turned code review into written best-practice guides for students."],
    tech: ["MERN", "REST APIs", "API Security", "Code Review"],
  },
  {
    when: "Competitions", tag: "Wins", org: "Winner and finalist", role: "Backend Development Competition · Code For Bharat Season 2",
    points: ["Won the Backend Development Competition, recognised for system design and API architecture.", "Selected finalist in Code For Bharat Season 2 from 1,000+ applicants nationally."],
    tech: ["Front-End cert.", "Back-End cert.", "Programming in C", "Code For Bharat S2"],
  },
  {
    when: "Sep 2025 — Sep 2026", tag: "Sep 25", org: "TeamLease Regtech", role: "React Intern, Frontend & Data Systems · Pune",
    points: ["Designed data-entry workflows that raised client efficiency by 40%.", "Built a CSV, Excel and PDF pipeline with validation: 60% fewer ingestion errors.", "Shortened bug resolution with systematic Postman and DevTools debugging."],
    tech: ["React", "Postman", "Chrome DevTools", "File pipelines"],
  },
  {
    when: "Major builds", tag: "Builds", org: "Three products", role: "Designed, built and documented as case studies",
    points: ["Dentwise: multi-tenant dental booking with a voice agent.", "Team Chat: real-time messaging, first from raw WebSockets.", "Video Meet: scheduled and instant calls with recording."],
    tech: ["Next.js", "PostgreSQL", "WebSockets", "WebRTC"],
    links: projects.map((p) => ({ label: p.short, href: `/work/${p.id}` })),
  },
  {
    when: "Dec 2025 — Present", tag: "Now", org: "IWIN Infotech / iWin Labs", role: "Associate Software Engineer, Full Stack (MERN) · Remote",
    points: ["Secured 500+ accounts with JWT and role-based access: zero unauthorised-access incidents.", "Built fraud and duplicate-account detection for a real-money platform, then migrated it out cleanly.", "Containerised the backend and brought an LLM API into a live feature."],
    tech: ["React", "Node.js", "MongoDB", "Docker", "Jest"],
  },
];

// The system map. `at` is [column, row] on the plan: clients → API → data, infrastructure underneath.
export type SystemNode = { id: string; name: string; sym: string; layer: string; color: string; at: [number, number, number]; expertise: string; uses: string[]; projects: string[] };
export const layers: [string, string][] = [["Client", "#FFCC29"], ["API", "#F5F2EA"], ["Security", "#ff9d5c"], ["Data", "#B7C9A4"], ["AI", "#d8a8ff"], ["Infrastructure", "#8fb3e8"]];
const lc = Object.fromEntries(layers);
const n = (id: string, name: string, sym: string, layer: string, at: [number, number, number], expertise: string, uses: string[], projects: string[] = []): SystemNode => ({ id, name, sym, layer, color: lc[layer], at, expertise, uses, projects });
export const system: SystemNode[] = [
  n("react", "React", "Re", "Client", [-4.6, 1.9, 0.4], "Primary UI library at IWIN and TeamLease, with Redux for shared state.", ["Production web applications", "Enterprise data-entry workflows"], ["chat"]),
  n("next", "Next.js", "Nx", "Client", [-4.9, 0, -0.5], "Full-stack React: routing, server rendering and API routes in one codebase.", ["Multi-tenant SaaS", "Video conferencing"], ["dental", "video"]),
  n("ts", "TypeScript", "Ts", "Client", [-4.6, -1.9, 0.5], "End-to-end types from component props to API contracts.", ["Typed application code", "Safer refactoring"], ["video"]),
  n("rest", "REST APIs", "Ra", "API", [-1.9, 1.3, -0.3], "JSON API design and middleware; also taught it to students.", ["Client to server contracts", "Third-party integration"], ["chat", "dental"]),
  n("ws", "WebSockets", "Ws", "API", [-1.9, -1.3, 0.5], "Real-time layer written from scratch, and signalling for WebRTC.", ["Messaging", "Call signalling"], ["chat", "video"]),
  n("auth", "Auth & security", "Au", "Security", [0.1, 2.7, 0.3], "JWT, OAuth 2.0, one-time passwords and role-based access. CORS, CSRF and OWASP Top 10 awareness.", ["Route protection", "Fraud and duplicate-account rules"], ["dental", "chat"]),
  n("express", "Express", "Ex", "API", [0.3, 0.75, -0.7], "Layered middleware: validate, authorise, handle, report.", ["Route handling", "Access checks"], ["chat"]),
  n("node", "Node.js", "No", "API", [0.3, -0.95, 0.3], "Server runtime behind the MERN work.", ["Application services", "Background work"], ["chat"]),
  n("ai", "AI integrations", "Ai", "AI", [2.5, -2.55, 0.6], "LLM APIs with prompt engineering, and Vapi voice agents.", ["A live product feature", "Voice booking"], ["dental"]),
  n("mongo", "MongoDB", "Mo", "Data", [3.1, 1.75, -0.4], "Schema design, indexing and aggregation pipelines.", ["Application data", "Message history"], ["chat"]),
  n("pg", "PostgreSQL", "Pg", "Data", [3.3, -0.35, -0.5], "Relational modelling for multi-tenant products, through Prisma.", ["Bookings and plans", "Tenant data"], ["dental"]),
  n("docker", "Docker", "Dk", "Infrastructure", [-0.9, -3.1, -0.6], "Containerised backends that run the same everywhere.", ["Consistent environments", "Repeatable releases"]),
  n("aws", "AWS", "Aw", "Infrastructure", [5.1, 0.75, 0.3], "EC2 for compute and S3 for files, with GitHub Actions pipelines.", ["Hosting", "File storage"]),
];
/** Data flows from the first node to the second. */
export const cables: [string, string][] = [
  ["react", "rest"], ["next", "rest"], ["ts", "next"], ["ts", "react"], ["react", "ws"], ["next", "ws"], ["rest", "express"], ["ws", "node"], ["rest", "auth"], ["auth", "express"],
  ["express", "node"], ["node", "mongo"], ["node", "pg"], ["node", "ai"], ["docker", "node"], ["mongo", "aws"], ["pg", "aws"], ["docker", "aws"],
];

// [symbol, name, what it was used for, related skills]
export type Skill = [string, string, string, string[]];
export const skillGroups: { name: string; color: string; skills: Skill[] }[] = [
  { name: "Frontend development", color: "#FFCC29", skills: [
    ["Re", "React", "Primary UI library; enterprise apps at IWIN and TeamLease.", ["Redux", "Next.js", "Jest & RTL"]],
    ["Nx", "Next.js", "Dental SaaS and video meeting app.", ["React", "TypeScript", "PostgreSQL"]],
    ["Ts", "TypeScript", "Typed application code.", ["Next.js", "React"]],
    ["Rx", "Redux", "State management in production web apps.", ["React"]],
    ["Tw", "Tailwind CSS", "Responsive styling.", ["React", "Next.js"]],
    ["Rn", "React Native", "Cross-platform apps published on Google Play and the App Store.", ["React", "TypeScript"]],
  ]},
  { name: "Backend engineering", color: "#F5F2EA", skills: [
    ["No", "Node.js", "Server runtime for MERN work.", ["Express", "MongoDB"]],
    ["Ex", "Express", "APIs and middleware design.", ["Node.js", "REST APIs"]],
    ["Ra", "REST APIs", "JSON-based API design; taught it too.", ["Express", "JWT & OAuth"]],
    ["Ws", "WebSockets", "Real-time chat and conferencing.", ["Node.js", "WebRTC"]],
    ["Rt", "WebRTC", "Real-time video.", ["WebSockets", "Next.js"]],
    ["Jw", "JWT & OAuth", "Auth with RBAC, OAuth 2.0 and OTP.", ["Express", "Security"]],
  ]},
  { name: "Databases", color: "#B7C9A4", skills: [
    ["Mo", "MongoDB", "Schema design, indexing, aggregation.", ["Node.js", "Express"]],
    ["Pg", "PostgreSQL", "Relational modelling for multi-tenant SaaS.", ["Next.js"]],
    ["Rd", "Redis", "Basics.", ["Node.js"]],
  ]},
  { name: "Cloud & infrastructure", color: "#8fb3e8", skills: [
    ["Dk", "Docker", "Containerised backend services.", ["Node.js", "CI/CD"]],
    ["Aw", "AWS", "EC2 and S3.", ["Docker"]],
    ["Ci", "CI/CD", "Pipelines with GitHub Actions.", ["Docker", "Jest & RTL"]],
  ]},
  { name: "AI integration", color: "#ff9d5c", skills: [
    ["Ll", "LLM APIs", "Integrated into a live feature.", ["Prompt Engineering", "Node.js"]],
    ["Pe", "Prompt Engineering", "Improving LLM output quality.", ["LLM APIs"]],
  ]},
  { name: "Testing & architecture", color: "#d9b3a0", skills: [
    ["Sd", "System Design", "API architecture and code review.", ["REST APIs", "MongoDB"]],
    ["Je", "Jest & RTL", "Unit and component tests.", ["React", "Node.js"]],
    ["Po", "Postman", "API debugging.", ["REST APIs"]],
    ["Se", "Security", "CORS, CSRF, HTTPS, RBAC, OWASP awareness.", ["JWT & OAuth"]],
  ]},
];
