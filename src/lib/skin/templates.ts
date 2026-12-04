import { defaultSkinConfig, parseSkinConfig, type SkinConfig, type SkinSection } from "@/lib/skin/schema";

type TemplateInput = {
  id: string;
  name: string;
  description: string;
  category: "Minimal" | "Bold" | "Professional" | "Creative";
  tags: string[];
  config: Record<string, unknown>;
};

function buildSection(id: string, title: string, body: string): SkinSection {
  return { id, title, body, enabled: true };
}

const TEMPLATE_INPUTS: TemplateInput[] = [
  {
    id: "minimal-developer",
    name: "Minimal Developer",
    description: "Clean typography, no noise. Just your stack, your stats and your work.",
    category: "Minimal",
    tags: ["minimal", "clean", "dark"],
    config: {
      theme: { accent: "#FAFAFA", title: "#FAFAFA", text: "#A1A1AA", badge: "#3F3F46", background: "#09090B", border: "#27272A", divider: "line" },
      header: { variant: "typing", typingLines: ["Backend engineer", "Distributed systems", "Open source"], showAvatar: false },
      identity: { headline: "Software engineer", bio: "I build reliable systems and small tools that make developers faster." },
      about: { title: "About", body: "Software engineer focused on developer tooling, APIs and clean architecture.\n\n- Currently building side projects in TypeScript\n- Interested in distributed systems\n- Ask me about APIs and databases" },
      widgets: { trophies: { enabled: false, columns: 6 }, activity: { enabled: false, days: 30 } },
      techStack: ["typescript", "nodejs", "postgresql", "docker"],
      sections: [
        buildSection("now", "Currently working on", "A CLI that scaffolds production-ready services in seconds."),
      ],
      footer: { enabled: true, text: "Minimal by design." },
    },
  },
  {
    id: "cyberpunk",
    name: "Cyberpunk",
    description: "Neon pink and electric blue, with a terminal attitude.",
    category: "Bold",
    tags: ["neon", "cyberpunk", "colorful"],
    config: {
      theme: { accent: "#F0ABFC", title: "#FDE68A", text: "#67E8F9", badge: "#EC4899", background: "#12071B", border: "#4C1D95", divider: "gradient" },
      header: { variant: "gradient", typingLines: ["Hacking the mainframe", "Shipping after midnight", "println!(\"hello, world\")"] },
      identity: { headline: "Systems tinkerer · night shipper", bio: "I write low-level code, break things on purpose and document it." },
      about: { title: "Whoami", body: "```\n$ whoami\n> developer with a terminal fetish\n$ ls skills\nrust  go  wasm  reverse-engineering\n$ cat coffee.txt\n> 3 cups required\n```" },
      widgets: { trophies: { enabled: true, columns: 6 }, activity: { enabled: true, days: 30 } },
      techStack: ["rust", "cpp", "go", "linux", "docker"],
      sections: [
        buildSection("projects", "Projects", "**neon-cli** — blazing fast dotfiles manager\n\n**packet-lab** — network protocol playground"),
      ],
      footer: { enabled: true, text: "Stay curious, stay dark." },
    },
  },
  {
    id: "midnight-purple",
    name: "Midnight Purple",
    description: "The signature GitHub Skin Studio look: deep violet gradients over near-black.",
    category: "Bold",
    tags: ["purple", "gradient", "premium"],
    config: {
      theme: { accent: "#7C5CFC", title: "#FAFAFA", text: "#A1A1AA", badge: "#7C5CFC", background: "#09090B", border: "#27272A", divider: "gradient" },
      header: { variant: "banner", typingLines: ["Full-stack developer", "Design-minded engineer", "Always shipping"], showAvatar: true, avatarSize: 110 },
      identity: { headline: "Full-stack engineer & product builder", bio: "I design and ship products end to end — from database schema to pixel-perfect UI." },
      about: { title: "About me", body: "Full-stack engineer who cares about the last 10% of the experience.\n\n- 6+ years with TypeScript and React\n- Comfortable across Postgres, queues and edge runtimes\n- Writing about product engineering every month" },
      widgets: { trophies: { enabled: true, columns: 7 }, activity: { enabled: true, days: 45 } },
      techStack: ["typescript", "react", "nextjs", "tailwindcss", "postgresql", "prisma", "vercel"],
      sections: [
        buildSection("stack", "What I work on", "Product engineering, design systems and developer experience tooling."),
        buildSection("contact", "Let's build something", "Open to collaborations on developer tools and open source."),
      ],
      footer: { enabled: true, text: "Designed with GitHub Skin Studio" },
    },
  },
  {
    id: "ocean-blue",
    name: "Ocean Blue",
    description: "Calm gradients and a fresh blue palette for backend and cloud engineers.",
    category: "Professional",
    tags: ["blue", "cloud", "calm"],
    config: {
      theme: { accent: "#38BDF8", title: "#F0F9FF", text: "#94A3B8", badge: "#0EA5E9", background: "#0B1220", border: "#1E293B", divider: "gradient" },
      header: { variant: "banner", typingLines: ["Cloud engineer", "Kubernetes wrangler", "Infrastructure as code"], showAvatar: false },
      identity: { headline: "Cloud & platform engineer", bio: "I make infrastructure boring, observable and reproducible." },
      about: { title: "About", body: "Platform engineer working on Kubernetes, Terraform and CI/CD pipelines.\n\n- AWS certified\n- Maintainer of internal developer platform tooling\n- Advocate for progressive delivery" },
      widgets: { trophies: { enabled: false, columns: 6 }, activity: { enabled: true, days: 30 } },
      techStack: ["aws", "kubernetes", "docker", "go", "linux", "postgresql"],
      sections: [buildSection("certs", "Certifications", "- AWS Solutions Architect — Professional\n- Certified Kubernetes Administrator")],
      footer: { enabled: true, text: "Smooth seas, clean deploys." },
    },
  },
  {
    id: "neon-green",
    name: "Neon Green",
    description: "High-contrast terminal green for open source contributors and CLI authors.",
    category: "Bold",
    tags: ["green", "terminal", "loud"],
    config: {
      theme: { accent: "#22C55E", title: "#F0FDF4", text: "#86EFAC", badge: "#16A34A", background: "#050B07", border: "#14532D", divider: "dots" },
      header: { variant: "typing", typingLines: ["> building in public", "> shipping daily", "> green tests only"], showAvatar: false },
      identity: { headline: "Open source maintainer", bio: "I build developer tools in public and merge healthy pull requests." },
      about: { title: "Mission", body: "Make the developer experience a little better, one small tool at a time.\n\nEvery project I ship is open source and documented." },
      widgets: { trophies: { enabled: true, columns: 6 }, activity: { enabled: true, days: 60 } },
      techStack: ["go", "rust", "typescript", "linux", "git"],
      sections: [buildSection("contrib", "Contribution guide", "Issues tagged `good first issue` are actively mentored.")],
      footer: { enabled: true, text: "// built in the open" },
    },
  },
  {
    id: "terminal-hacker",
    name: "Terminal Hacker",
    description: "Monochrome, ASCII, zero distractions. Pure command line energy.",
    category: "Minimal",
    tags: ["mono", "terminal", "retro"],
    config: {
      theme: { mode: "dark", accent: "#E4E4E7", title: "#FAFAFA", text: "#A1A1AA", badge: "#3F3F46", background: "#0A0A0A", border: "#27272A", divider: "none" },
      header: { variant: "minimal", typingLines: [] },
      identity: { headline: "Systems programmer", bio: "Systems programmer. Terminal enthusiast. I write C, Rust and unreasonable shell scripts." },
      customMarkdown: "```bash\n$ whoami\nsystems programmer\n$ cat focus.txt\nperformance, compilers, tooling\n$ uptime\n> shipping since 2014\n```",
      about: { enabled: true, title: "About", body: "I work close to the metal and keep my tooling minimal." },
      widgets: { visitors: { enabled: true, label: "visitors" }, trophies: { enabled: false, columns: 6 }, activity: { enabled: false, days: 30 } },
      techStack: ["c", "cpp", "rust", "linux", "git", "vim"],
      sections: [buildSection("setup", "My setup", "```\nOS      : Arch Linux\nEditor  : Neovim\nShell   : zsh + tmux\nTerm    : kitty\n```")],
      footer: { enabled: true, text: "no gui, no problem" },
    },
  },
  {
    id: "apple-inspired",
    name: "Apple Inspired",
    description: "Restrained greys, SF-like spacing and soft blue highlights.",
    category: "Minimal",
    tags: ["minimal", "light", "product"],
    config: {
      theme: { mode: "dark", accent: "#0A84FF", title: "#F5F5F7", text: "#86868B", badge: "#0A84FF", background: "#1C1C1E", border: "#38383A", divider: "line" },
      header: { variant: "banner", typingLines: ["Product engineer", "Design systems", "Craft over quantity"], showAvatar: true, avatarSize: 96 },
      identity: { headline: "Product engineer with a designer's eye", bio: "I care about details you feel but never notice." },
      about: { title: "About", body: "Engineer at the intersection of design and performance.\n\n- Building interfaces that feel instant\n- Obsessed with typography, spacing and motion\n- Previously shipped design systems used by 200+ engineers" },
      widgets: { trophies: { enabled: false, columns: 6 }, activity: { enabled: false, days: 30 } },
      techStack: ["swift", "typescript", "react", "figma"],
      sections: [buildSection("work", "Selected work", "**Design system** — component library powering 12 products.\n\n**Motion guidelines** — internal reference for interface animation.")],
      footer: { enabled: true, text: "Simplicity is the ultimate sophistication." },
    },
  },
  {
    id: "creative-designer",
    name: "Creative Designer",
    description: "Expressive palette and big headings for design engineers and creative coders.",
    category: "Creative",
    tags: ["creative", "gradient", "colorful"],
    config: {
      theme: { accent: "#FB7185", title: "#FFF1F2", text: "#FDA4AF", badge: "#F43F5E", background: "#14090D", border: "#4C0519", divider: "gradient" },
      header: { variant: "gradient", typingLines: ["Creative developer", "Motion & interaction", "Design engineering"], showAvatar: true, avatarSize: 130 },
      identity: { headline: "Creative developer · motion designer", bio: "I turn interfaces into experiences people remember." },
      about: { title: "Hello", body: "I blend code and design to build playful, high-craft web experiences.\n\nCurrently exploring generative art, WebGL and micro-interactions." },
      widgets: { trophies: { enabled: true, columns: 5 }, activity: { enabled: true, days: 30 } },
      techStack: ["typescript", "react", "nextjs", "figma", "tailwindcss"],
      sections: [
        buildSection("playground", "Playground", "- WebGL sketches\n- Typography experiments\n- Open source motion utilities"),
        buildSection("contact", "Say hi", "Best reached on social links above — I answer everything."),
      ],
      footer: { enabled: true, text: "Made with curiosity." },
    },
  },
  {
    id: "open-source-contributor",
    name: "Open Source Contributor",
    description: "Showcases contributions, streaks and community work — built for maintainers.",
    category: "Professional",
    tags: ["community", "oss", "stats"],
    config: {
      theme: { accent: "#F59E0B", title: "#FFFBEB", text: "#D6D3D1", badge: "#D97706", background: "#0C0A09", border: "#292524", divider: "line" },
      header: { variant: "banner", typingLines: ["Open source maintainer", "Reviewing PRs", "Mentoring contributors"], showAvatar: false },
      identity: { headline: "OSS maintainer & community builder", bio: "Maintaining tools used by thousands of developers. Mentoring first-time contributors." },
      about: { title: "Community", body: "I maintain widely used libraries and spend most of my open source time reviewing pull requests, writing docs and mentoring new contributors.\n\nIf you want to contribute: start with a `good first issue`." },
      widgets: { stats: { enabled: true, showIcons: true, includeAllCommits: true }, trophies: { enabled: true, columns: 7 }, activity: { enabled: true, days: 90 } },
      techStack: ["typescript", "nodejs", "git", "jest", "pnpm"],
      sections: [
        buildSection("maintained", "Maintained projects", "| Project | Description | Stars |\n| --- | --- | --- |\n| fast-queue | Job queue for Node.js | 2.4k |\n| md-lint | Markdown linter | 800 |"),
        buildSection("support", "Support my work", "Sponsorship keeps maintenance sustainable — every contribution counts."),
      ],
      footer: { enabled: true, text: "Built in the open, with the community." },
    },
  },
  {
    id: "professional-developer",
    name: "Professional Developer",
    description: "Recruiter-friendly structure: experience, stack, projects and contact.",
    category: "Professional",
    tags: ["professional", "career", "clean"],
    config: {
      theme: { accent: "#3B82F6", title: "#F8FAFC", text: "#94A3B8", badge: "#2563EB", background: "#0B1120", border: "#1E293B", divider: "line" },
      header: { variant: "minimal", typingLines: ["Senior software engineer", "Backend & distributed systems"], showAvatar: false },
      identity: { headline: "Senior software engineer", bio: "10 years building backend platforms that stay up." },
      about: { title: "Summary", body: "Senior engineer with a decade of experience designing APIs, data pipelines and platform services.\n\n- Led migration to event-driven architecture (12M events/day)\n- Mentored 8 engineers across 3 teams\n- Strong on PostgreSQL, TypeScript and observability" },
      widgets: { stats: { enabled: true, showIcons: true, includeAllCommits: false }, languages: { enabled: true, layout: "compact", count: 8 }, streak: { enabled: false }, visitors: { enabled: false, label: "Profile views" }, trophies: { enabled: false, columns: 6 }, activity: { enabled: false, days: 30 } },
      techStack: ["typescript", "nodejs", "postgresql", "docker", "aws", "graphql"],
      sections: [
        buildSection("experience", "Experience", "**Senior Engineer** — Payments platform *(2022 — now)*\n\n- Owned the ledger service processing 4M payments/month\n- Cut p99 latency from 900ms to 140ms\n\n**Backend Engineer** — SaaS analytics *(2018 — 2022)*\n\n- Built multi-tenant data pipeline on Postgres + Kafka"),
        buildSection("projects", "Selected projects", "**ledger-kit** — double-entry accounting primitives for TypeScript\n\n**pg-explain** — visual query plan explorer"),
      ],
      footer: { enabled: true, text: "Open to staff-level backend roles." },
    },
  },
];

function withBase(input: TemplateInput["config"]): SkinConfig {
  return parseSkinConfig({ ...defaultSkinConfig, ...input });
}

export type SkinTemplate = {
  id: string;
  name: string;
  description: string;
  category: TemplateInput["category"];
  tags: string[];
  config: SkinConfig;
};

export const SKIN_TEMPLATES: SkinTemplate[] = TEMPLATE_INPUTS.map((input) => ({
  id: input.id,
  name: input.name,
  description: input.description,
  category: input.category,
  tags: input.tags,
  config: withBase(input.config),
}));

export function getTemplate(id: string) {
  return SKIN_TEMPLATES.find((template) => template.id === id);
}

export const DEMO_PROFILE = {
  username: "octocat",
  name: "The Octocat",
  avatar: "https://avatars.githubusercontent.com/u/583231?v=4",
  bio: "GitHub's mascot.",
  location: "San Francisco",
  blog: "github.blog",
  email: null,
};
