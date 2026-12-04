export type Tech = { id: string; label: string; color: string; logo: string };

/** Curated catalog of technologies rendered as shields.io badges. */
export const TECH_CATALOG: Tech[] = [
  { id: "typescript", label: "TypeScript", color: "3178C6", logo: "typescript" },
  { id: "javascript", label: "JavaScript", color: "F7DF1E", logo: "javascript" },
  { id: "react", label: "React", color: "61DAFB", logo: "react" },
  { id: "nextjs", label: "Next.js", color: "000000", logo: "nextdotjs" },
  { id: "vue", label: "Vue.js", color: "4FC08D", logo: "vuedotjs" },
  { id: "svelte", label: "Svelte", color: "FF3E00", logo: "svelte" },
  { id: "nodejs", label: "Node.js", color: "5FA04E", logo: "nodedotjs" },
  { id: "bun", label: "Bun", color: "000000", logo: "bun" },
  { id: "python", label: "Python", color: "3776AB", logo: "python" },
  { id: "go", label: "Go", color: "00ADD8", logo: "go" },
  { id: "rust", label: "Rust", color: "000000", logo: "rust" },
  { id: "java", label: "Java", color: "ED8B00", logo: "openjdk" },
  { id: "kotlin", label: "Kotlin", color: "7F52FF", logo: "kotlin" },
  { id: "swift", label: "Swift", color: "F05138", logo: "swift" },
  { id: "php", label: "PHP", color: "777BB4", logo: "php" },
  { id: "ruby", label: "Ruby", color: "CC342D", logo: "ruby" },
  { id: "csharp", label: "C#", color: "512BD4", logo: "sharp" },
  { id: "cpp", label: "C++", color: "00599C", logo: "cplusplus" },
  { id: "graphql", label: "GraphQL", color: "E10098", logo: "graphql" },
  { id: "postgresql", label: "PostgreSQL", color: "4169E1", logo: "postgresql" },
  { id: "prisma", label: "Prisma", color: "2D3748", logo: "prisma" },
  { id: "mongodb", label: "MongoDB", color: "47A248", logo: "mongodb" },
  { id: "redis", label: "Redis", color: "DC382D", logo: "redis" },
  { id: "docker", label: "Docker", color: "2496ED", logo: "docker" },
  { id: "kubernetes", label: "Kubernetes", color: "326CE5", logo: "kubernetes" },
  { id: "aws", label: "AWS", color: "232F3E", logo: "amazonwebservices" },
  { id: "vercel", label: "Vercel", color: "000000", logo: "vercel" },
  { id: "tailwindcss", label: "Tailwind CSS", color: "06B6D4", logo: "tailwindcss" },
  { id: "figma", label: "Figma", color: "F24E1E", logo: "figma" },
  { id: "git", label: "Git", color: "F05032", logo: "git" },
  { id: "linux", label: "Linux", color: "FCC624", logo: "linux" },
  { id: "supabase", label: "Supabase", color: "3ECF8E", logo: "supabase" },
  { id: "firebase", label: "Firebase", color: "FFCA28", logo: "firebase" },
  { id: "flutter", label: "Flutter", color: "02569B", logo: "flutter" },
  { id: "reactnative", label: "React Native", color: "61DAFB", logo: "react" },
  { id: "vite", label: "Vite", color: "646CFF", logo: "vite" },
  { id: "jest", label: "Jest", color: "C21325", logo: "jest" },
  { id: "vitest", label: "Vitest", color: "6E9F18", logo: "vitest" },
  { id: "stripe", label: "Stripe", color: "635BFF", logo: "stripe" },
  { id: "openai", label: "OpenAI", color: "412991", logo: "openai" },
];

export function techById(id: string) {
  return TECH_CATALOG.find((tech) => tech.id === id);
}

export const WIDGET_CATALOG = [
  {
    id: "stats",
    name: "GitHub Stats",
    description: "Commits, stars, pull requests and issues in a single themeable card.",
    source: "github-readme-stats",
    defaultEnabled: true,
  },
  {
    id: "languages",
    name: "Top Languages",
    description: "Language distribution computed from your public repositories.",
    source: "github-readme-stats",
    defaultEnabled: true,
  },
  {
    id: "streak",
    name: "Streak Stats",
    description: "Current and longest contribution streaks with custom colors.",
    source: "streak-stats",
    defaultEnabled: true,
  },
  {
    id: "trophies",
    name: "Trophies",
    description: "Achievement shelf generated from your GitHub activity.",
    source: "github-profile-trophy",
    defaultEnabled: false,
  },
  {
    id: "activity",
    name: "Activity Graph",
    description: "Contribution intensity over the last N days.",
    source: "github-readme-activity-graph",
    defaultEnabled: false,
  },
  {
    id: "visitors",
    name: "Visitor Counter",
    description: "A lightweight profile view counter badge.",
    source: "komarev",
    defaultEnabled: true,
  },
  {
    id: "socialBadges",
    name: "Social Badges",
    description: "Linked badges for every social platform in your identity.",
    source: "shields.io",
    defaultEnabled: true,
  },
] as const;

export type WidgetId = (typeof WIDGET_CATALOG)[number]["id"];
