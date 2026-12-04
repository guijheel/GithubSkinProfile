/**
 * GitHub Profile Audit — deterministic analysis.
 *
 * Every value used here comes from the GitHub API or from the user. The engine
 * never invents a job, a skill level, a metric or a project: when a data point
 * is unavailable it is reported as unavailable, not as missing or zero.
 */

export const AUDIT_CATEGORIES = [
  { id: "identity", label: "Professional identity", weight: 15 },
  { id: "description", label: "Profile description", weight: 15 },
  { id: "readme", label: "README quality", weight: 15 },
  { id: "visual", label: "Visual design", weight: 5 },
  { id: "technologies", label: "Technologies", weight: 10 },
  { id: "projects", label: "Projects showcase", weight: 15 },
  { id: "statistics", label: "Statistics", weight: 10 },
  { id: "social", label: "Social links", weight: 5 },
  { id: "responsive", label: "Responsive design", weight: 5 },
  { id: "accessibility", label: "Accessibility", weight: 5 },
] as const;

export type AuditCategoryId = (typeof AUDIT_CATEGORIES)[number]["id"];
export type Severity = "critical" | "improvement" | "good";

export type AuditProfile = {
  login: string;
  name: string | null;
  bio: string | null;
  location: string | null;
  company: string | null;
  blog: string | null;
  twitter: string | null;
  email: string | null;
  followers: number;
  following: number;
  publicRepos: number;
  createdAt: string;
  avatarUrl: string;
};

export type AuditRepo = {
  name: string;
  description: string | null;
  language: string | null;
  topics: string[];
  stars: number;
  forks: number;
  createdAt: string;
  updatedAt: string;
  archived: boolean;
  license: string | null;
  defaultBranch: string;
  url: string;
  homepage: string | null;
  hasReadme: boolean | null;
  releases: number | null;
};

export type AuditReadme = {
  repoExists: boolean;
  exists: boolean;
  content: string;
  sha: string | null;
  branch: string;
  repoUrl: string;
};

export type Finding = {
  id: string;
  category: AuditCategoryId;
  severity: Severity;
  title: string;
  detail: string;
  recommendation: string;
  evidence?: string;
  manualUrl?: string;
  dataUnavailable?: boolean;
};

export type CategoryScore = {
  id: AuditCategoryId;
  label: string;
  weight: number;
  score: number;
  findings: Finding[];
};

export type ProfileFix = {
  id: string;
  field: "bio" | "name" | "location" | "blog" | "company" | "readme";
  label: string;
  before: string;
  after: string;
  reason: string;
  appliesVia: "api" | "readme" | "manual";
  confidence: "safe" | "suggested";
};

export type ProjectCandidate = {
  name: string;
  description: string | null;
  language: string | null;
  topics: string[];
  stars: number;
  forks: number;
  updatedAt: string;
  url: string;
  homepage: string | null;
  score: number;
  reasons: string[];
  pinned: boolean;
};

export type Skill = {
  id: string;
  label: string;
  groups: string[];
  repositories: number;
  confidence: "detected" | "recurring" | "core";
  evidence: string[];
};

export type SkillGroup = {
  id: string;
  label: string;
  skills: Skill[];
};

export type ReadmeAnalysis = {
  repoExists: boolean;
  exists: boolean;
  length: number;
  headings: string[];
  sections: Record<string, boolean>;
  badges: number;
  images: number;
  links: number;
  widgets: string[];
  missingSections: string[];
  imagesWithoutAlt: number;
  htmlTables: number;
  emojiHeadings: number;
  url: string;
};

export type AuditReport = {
  login: string;
  profile: Pick<
    AuditProfile,
    "name" | "bio" | "location" | "company" | "blog" | "twitter" | "email" | "followers" | "publicRepos"
  >;
  score: number;
  grade: "excellent" | "good" | "average" | "weak";
  categories: CategoryScore[];
  findings: Finding[];
  fixes: ProfileFix[];
  projects: ProjectCandidate[];
  skills: SkillGroup[];
  readme: ReadmeAnalysis;
  unavailable: string[];
  generatedAt: string;
};

export type AuditInput = {
  profile: AuditProfile;
  repos: AuditRepo[];
  readme: AuditReadme;
  /** Stated positioning, typed by the user. Never inferred from repositories. */
  positioning?: string;
};

const TYPOS: Record<string, string> = {
  enginer: "Engineer",
  developper: "Developer",
  develper: "Developer",
  developpeur: "Developer",
  javascript: "JavaScript",
  typescript: "TypeScript",
  nodejs: "Node.js",
  "node js": "Node.js",
  reactjs: "React",
  "react js": "React",
  "react native": "React Native",
  uiux: "UI/UX",
  "ui ux": "UI/UX",
  frontend: "front-end",
  backend: "back-end",
  github: "GitHub",
  "full stack": "Full Stack",
  fullstack: "Full Stack",
};

const SECTION_PATTERNS: Record<string, RegExp> = {
  about: /^##+\s*(about|à propos|who am i|présentation|bio)/im,
  skills: /^##+\s*(skills|stack|technologies|tech|compétences)/im,
  projects: /^##+\s*(projects|projets|portfolio|work|réalisations)/im,
  statistics: /^##+\s*(stats|statistics|github stats|activité|activity)/im,
  contact: /^##+\s*(contact|links|connect|socials|réseaux)/im,
  experience: /^##+\s*(experience|expérience|career|parcours)/im,
};

const WIDGET_SIGNATURES: Array<{ id: string; pattern: RegExp }> = [
  { id: "github-readme-stats", pattern: /github-readme-stats|github-readme-streak-stats|streak-stats/i },
  { id: "trophies", pattern: /github-profile-trophy/i },
  { id: "activity-graph", pattern: /github-readme-activity-graph/i },
  { id: "typing-svg", pattern: /readme-typing-svg/i },
  { id: "visitor-counter", pattern: /komarev|visitor-badge|hits\.seeyou\.farm/i },
  { id: "capsule-render", pattern: /capsule-render/i },
  { id: "shields", pattern: /img\.shields\.io/i },
];

const LANGUAGE_GROUPS: Record<string, string[]> = {
  TypeScript: ["frontend", "backend"],
  JavaScript: ["frontend", "backend"],
  Python: ["backend", "tools"],
  PHP: ["backend"],
  C: ["tools"],
  "C++": ["tools"],
  "C#": ["backend"],
  Go: ["backend"],
  Rust: ["backend", "tools"],
  Java: ["backend"],
  Kotlin: ["mobile"],
  Swift: ["mobile"],
  Dart: ["mobile"],
  HTML: ["frontend"],
  CSS: ["frontend", "design"],
  SCSS: ["frontend", "design"],
  Vue: ["frontend"],
  Svelte: ["frontend"],
  Ruby: ["backend"],
  Shell: ["devops", "tools"],
  Dockerfile: ["devops"],
  HCL: ["devops"],
  SQL: ["database"],
};

const TOPIC_SKILLS: Array<{ id: string; label: string; groups: string[]; pattern: RegExp }> = [
  { id: "react", label: "React", groups: ["frontend"], pattern: /\breact\b/i },
  { id: "nextjs", label: "Next.js", groups: ["frontend"], pattern: /\bnext(\.js|js)?\b/i },
  { id: "react-native", label: "React Native", groups: ["mobile"], pattern: /react[- ]native|\bexpo\b/i },
  { id: "vue", label: "Vue", groups: ["frontend"], pattern: /\bvue(\.js|js)?\b/i },
  { id: "tailwind", label: "Tailwind CSS", groups: ["frontend", "design"], pattern: /tailwind/i },
  { id: "node", label: "Node.js", groups: ["backend"], pattern: /node(\.js|js)?\b|express|fastify|nestjs/i },
  { id: "python", label: "Python", groups: ["backend", "tools"], pattern: /python|django|flask|fastapi/i },
  { id: "prisma", label: "Prisma", groups: ["backend", "database"], pattern: /prisma/i },
  { id: "postgres", label: "PostgreSQL", groups: ["database"], pattern: /postgres|supabase|\bneon\b/i },
  { id: "mongodb", label: "MongoDB", groups: ["database"], pattern: /mongo(db)?/i },
  { id: "redis", label: "Redis", groups: ["database", "backend"], pattern: /redis/i },
  { id: "docker", label: "Docker", groups: ["devops"], pattern: /docker|container/i },
  { id: "kubernetes", label: "Kubernetes", groups: ["devops"], pattern: /kubernetes|k8s/i },
  { id: "aws", label: "AWS", groups: ["devops"], pattern: /\baws\b|amazon web services|lambda|s3\b/i },
  { id: "vercel", label: "Vercel", groups: ["devops"], pattern: /vercel/i },
  { id: "figma", label: "Figma", groups: ["design"], pattern: /figma/i },
  { id: "cli", label: "CLI tooling", groups: ["tools"], pattern: /\bcli\b|command[- ]line/i },
  { id: "ai", label: "AI integration", groups: ["backend", "tools"], pattern: /\bai\b|openai|llm|machine learning/i },
];

const GROUP_LABELS: Record<string, string> = {
  frontend: "Frontend",
  backend: "Backend",
  mobile: "Mobile",
  database: "Database",
  devops: "DevOps",
  design: "Design",
  tools: "Tools",
};

const SEVERITY_PENALTY: Record<Exclude<Severity, "good">, number> = {
  critical: 35,
  improvement: 12,
};

function clampScore(value: number) {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function cleanText(value: string | null | undefined) {
  return (value ?? "").replace(/\s+/g, " ").trim();
}

function daysSince(iso: string) {
  const time = new Date(iso).getTime();
  if (!Number.isFinite(time)) return Number.POSITIVE_INFINITY;
  return Math.max(0, Math.floor((Date.now() - time) / 86_400_000));
}

/** Normalizes spacing, separator duplicates and known misspellings. */
export function normalizeBio(raw: string) {
  const segments = raw
    .replace(/\r/g, " ")
    .split(/[|·•]/)
    .map((segment) => segment.replace(/\s+/g, " ").trim())
    .filter(Boolean);

  const seen = new Set<string>();
  const normalized = segments
    .map((segment) =>
      segment
        .split(" ")
        .map((word) => {
          const key = word.toLowerCase().replace(/[.,]$/, "");
          return TYPOS[key] ?? word;
        })
        .join(" "),
    )
    .filter((segment) => {
      const key = segment.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

  return normalized.join(" | ");
}

export function detectTypos(raw: string) {
  const found: Array<{ from: string; to: string }> = [];
  for (const [typo, correction] of Object.entries(TYPOS)) {
    if (typo.length <= 3) continue;
    const pattern = new RegExp(`\\b${typo.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "gi");
    const match = pattern.exec(raw);
    if (match && match[0] !== correction) {
      found.push({ from: match[0], to: correction });
    }
  }
  return found;
}

export function analyzeReadme(readme: AuditReadme): ReadmeAnalysis {
  const content = readme.content || "";
  const headings = Array.from(content.matchAll(/^#{1,6}\s+(.+)$/gm)).map((match) =>
    (match[1] ?? "").trim(),
  );
  const sections: Record<string, boolean> = {};
  const missingSections: string[] = [];
  for (const [id, pattern] of Object.entries(SECTION_PATTERNS)) {
    const present = pattern.test(content);
    sections[id] = present;
    if (!present) missingSections.push(id);
  }

  const images = (content.match(/!\[[^\]]*\]\([^)]*\)|<img\b/gi) ?? []).length;
  const imagesWithoutAlt =
    (content.match(/<img\b(?![^>]*\balt=)[^>]*>/gi) ?? []).length +
    (content.match(/!\[\]\([^)]*\)/g) ?? []).length;
  const links = (content.match(/\[[^\]]+\]\(https?:\/\/[^)]+\)/g) ?? []).length;
  const badges = (content.match(/img\.shields\.io|badge\/static|badgen\.net/gi) ?? []).length;
  const widgets = WIDGET_SIGNATURES.filter((widget) => widget.pattern.test(content)).map(
    (widget) => widget.id,
  );
  const htmlTables = (content.match(/<table\b/gi) ?? []).length;
  const emojiHeadings = headings.filter((heading) => /^[\p{Emoji}\s]+$/u.test(heading)).length;

  return {
    repoExists: readme.repoExists,
    exists: readme.exists,
    length: content.length,
    headings,
    sections,
    badges,
    images,
    links,
    widgets,
    missingSections,
    imagesWithoutAlt,
    htmlTables,
    emojiHeadings,
    url: readme.repoUrl,
  };
}

export function detectSkills(repos: AuditRepo[]): SkillGroup[] {
  const total = repos.length || 1;
  const counts = new Map<string, { skill: Omit<Skill, "repositories" | "confidence">; repos: Set<string> }>();

  const register = (
    id: string,
    label: string,
    groups: string[],
    repo: AuditRepo,
    evidence: string,
  ) => {
    const existing = counts.get(id);
    if (existing) {
      existing.repos.add(repo.name);
      if (!existing.skill.evidence.includes(evidence)) existing.skill.evidence.push(evidence);
      return;
    }
    counts.set(id, {
      skill: { id, label, groups, evidence: [evidence] },
      repos: new Set([repo.name]),
    });
  };

  for (const repo of repos) {
    if (repo.archived) continue;
    if (repo.language) {
      const group = LANGUAGE_GROUPS[repo.language];
      if (group) register(`lang:${repo.language}`, repo.language, group, repo, "Primary language");
    }
    const haystack = `${repo.name} ${repo.description ?? ""} ${repo.topics.join(" ")}`;
    for (const entry of TOPIC_SKILLS) {
      if (entry.pattern.test(haystack)) {
        register(entry.id, entry.label, entry.groups, repo, "Repository name, description or topics");
      }
    }
  }

  const groups = new Map<string, Skill[]>();
  for (const entry of counts.values()) {
    const repositories = entry.repos.size;
    const ratio = repositories / total;
    const confidence: Skill["confidence"] =
      ratio >= 0.5 ? "core" : ratio >= 0.2 ? "recurring" : "detected";
    const skill: Skill = { ...entry.skill, repositories, confidence };
    for (const group of skill.groups) {
      const list = groups.get(group) ?? [];
      list.push(skill);
      groups.set(group, list);
    }
  }

  return Array.from(groups.entries())
    .map(([id, skills]) => ({
      id,
      label: GROUP_LABELS[id] ?? id,
      skills: skills.sort(
        (left, right) =>
          right.repositories - left.repositories || left.label.localeCompare(right.label),
      ),
    }))
    .sort((left, right) => left.label.localeCompare(right.label));
}

/** Ranks repositories by professional signal, not just stars. */
export function rankProjects(
  repos: AuditRepo[],
  options: { language?: string | null } = {},
): ProjectCandidate[] {
  const total = repos.length || 1;
  return repos
    .filter((repo) => !repo.archived)
    .map((repo) => {
      const reasons: string[] = [];
      let score = 0;

      const description = cleanText(repo.description);
      if (description.length >= 40) {
        score += 22;
        reasons.push("Description explains the project");
      } else if (description.length >= 12) {
        score += 12;
        reasons.push("Short description");
      } else {
        reasons.push("No usable description");
      }

      const age = daysSince(repo.updatedAt);
      if (age <= 90) {
        score += 20;
        reasons.push("Updated in the last 3 months");
      } else if (age <= 365) {
        score += 12;
        reasons.push("Updated in the last year");
      } else {
        reasons.push(`Last update ${Math.floor(age / 365)}y ago`);
      }

      if (repo.topics.length >= 3) {
        score += 12;
        reasons.push(`${repo.topics.length} topics`);
      } else if (repo.topics.length > 0) {
        score += 6;
        reasons.push("Some topics");
      }

      const stack = `${repo.name} ${description} ${repo.topics.join(" ")} ${repo.language ?? ""}`;
      const relevant =
        options.language && new RegExp(`\\b${options.language}\\b`, "i").test(stack);
      if (relevant) {
        score += 14;
        reasons.push(`Matches ${options.language}`);
      }

      if (repo.stars > 0) {
        score += Math.min(10, 4 + Math.log2(repo.stars + 1) * 3);
        reasons.push(`${repo.stars} stars`);
      }
      if (repo.hasReadme) {
        score += 8;
        reasons.push("Has a README");
      }
      if (repo.license) {
        score += 4;
        reasons.push(`License: ${repo.license}`);
      }
      if (repo.homepage) {
        score += 5;
        reasons.push("Live demo link");
      }

      // Repos with no language and no description are almost never a showcase.
      if (!repo.language && description.length < 12) score -= 10;

      const diversity = 1 - 1 / Math.max(total, 1);
      score += diversity * 0;

      return {
        name: repo.name,
        description: repo.description,
        language: repo.language,
        topics: repo.topics,
        stars: repo.stars,
        forks: repo.forks,
        updatedAt: repo.updatedAt,
        url: repo.url,
        homepage: repo.homepage,
        score: clampScore(score),
        reasons,
        pinned: false,
      };
    })
    .sort((left, right) => right.score - left.score || right.stars - left.stars);
}

export function analyzeProfile(input: AuditInput): AuditReport {
  const { profile, repos, readme, positioning } = input;
  const readmeAnalysis = analyzeReadme(readme);
  const findings: Finding[] = [];
  const unavailable: string[] = [];

  const categories = new Map<AuditCategoryId, CategoryScore>(
    AUDIT_CATEGORIES.map((entry) => [
      entry.id,
      { ...entry, score: 100, findings: [] },
    ]),
  );

  const add = (
    category: AuditCategoryId,
    severity: Severity,
    finding: Omit<Finding, "category" | "severity">,
  ) => {
    const entry: Finding = { ...finding, category, severity };
    findings.push(entry);
    const target = categories.get(category);
    if (!target) return;
    target.findings.push(entry);
    if (severity !== "good") {
      target.score -= SEVERITY_PENALTY[severity];
    }
  };

  const bio = cleanText(profile.bio);
  const name = cleanText(profile.name);
  const typos = detectTypos(profile.bio ?? "");

  /* ---------------------------- identity ---------------------------- */
  if (!name) {
    add("identity", "critical", {
      id: "identity-name",
      title: "No display name",
      detail: "GitHub shows only the username, which reads as an anonymous account.",
      recommendation: "Add your full name in Profile settings.",
      manualUrl: "https://github.com/settings/profile",
    });
  } else {
    add("identity", "good", {
      id: "identity-name-ok",
      title: `Display name: ${name}`,
      detail: "Your name is visible on your profile and on every pull request.",
      recommendation: "Keep it consistent with your CV and LinkedIn.",
    });
  }

  if (!cleanText(profile.location)) {
    add("identity", "improvement", {
      id: "identity-location",
      title: "Location is empty",
      detail: "Recruiters and collaborators cannot see where you are based.",
      recommendation: "Add a city (or “Remote”) in Profile settings.",
      manualUrl: "https://github.com/settings/profile",
    });
  }

  if (!cleanText(profile.company)) {
    add("identity", "improvement", {
      id: "identity-company",
      title: "No company or status",
      detail:
        "The REST API does not expose the GitHub status. Company is empty, so no affiliation is displayed.",
      recommendation:
        "Add a company, or set a status such as “Open to work” in Profile settings (status is not editable through the API).",
      manualUrl: "https://github.com/settings/profile",
      dataUnavailable: true,
    });
  }

  if (!profile.avatarUrl) {
    add("identity", "critical", {
      id: "identity-avatar",
      title: "No avatar",
      detail: "Profiles without an avatar look abandoned.",
      recommendation: "Upload a professional photo.",
      manualUrl: "https://github.com/settings/profile",
    });
  }

  /* --------------------------- description -------------------------- */
  if (!bio) {
    add("description", "critical", {
      id: "description-empty",
      title: "Bio is empty",
      detail: "The bio is the first line recruiters read under your name.",
      recommendation:
        "Write one line with your role, main stack and what you build. Use the README generator to draft it from your repositories.",
    });
  } else {
    if (typos.length > 0) {
      add("description", "critical", {
        id: "description-typos",
        title: `Spelling issue${typos.length > 1 ? "s" : ""} in the bio`,
        detail: typos.map((entry) => `“${entry.from}” → “${entry.to}”`).join(", "),
        recommendation: "Apply the corrected bio from the Fixes panel.",
        evidence: bio,
      });
    }
    if (bio.length < 40) {
      add("description", "improvement", {
        id: "description-short",
        title: "Bio is very short",
        detail: `The bio is ${bio.length} characters. It does not say what you build or which role you target.`,
        recommendation: "Add a role, your main technologies and one concrete outcome.",
      });
    }
    const separatorCount = (profile.bio ?? "").split(/[|·•]/).length;
    const duplicateTokens = Array.from(new Set(bio.toLowerCase().split(/[|\s,]+/))).length;
    if (separatorCount > 4 && duplicateTokens < separatorCount + 2) {
      add("description", "improvement", {
        id: "description-repetition",
        title: "Bio is a list of keywords",
        detail: "Too many separators for very few distinct words; it reads like a tag list.",
        recommendation: "Keep the positioning plus three technologies maximum.",
      });
    }
    if (/(passionate|code lover|geek|ninja|rockstar|wizard)/i.test(bio)) {
      add("description", "improvement", {
        id: "description-cliches",
        title: "Generic wording",
        detail: "Words like “passionate” or “ninja” carry no information.",
        recommendation: "Replace them with what you actually build and the impact.",
      });
    }
    const mentionsStack = TOPIC_SKILLS.some((entry) => entry.pattern.test(bio));
    if (!mentionsStack) {
      add("description", "improvement", {
        id: "description-stack",
        title: "No technology named",
        detail: "The bio does not mention a single technology or role.",
        recommendation: "Name your main stack or the role you target.",
      });
    }
  }

  /* ----------------------------- README ----------------------------- */
  if (!readmeAnalysis.repoExists) {
    add("readme", "critical", {
      id: "readme-repo-missing",
      title: "No profile README repository",
      detail: `GitHub looks for a public repository named “${profile.login}” containing a README.md. It does not exist.`,
      recommendation:
        "Create it from the README Builder: the app creates the repository, writes the README and commits it with your confirmation.",
      manualUrl: `https://github.com/new?name=${encodeURIComponent(profile.login)}`,
    });
  } else if (!readmeAnalysis.exists) {
    add("readme", "critical", {
      id: "readme-missing",
      title: "Profile repository exists without README.md",
      detail: `The repository ${profile.login}/${profile.login} exists but has no README.md on branch ${readme.branch}.`,
      recommendation: "Generate and publish a README; nothing is displayed on your profile today.",
      manualUrl: readmeAnalysis.url,
    });
  } else {
    if (readmeAnalysis.length < 400) {
      add("readme", "improvement", {
        id: "readme-short",
        title: "README is thin",
        detail: `Only ${readmeAnalysis.length} characters. It does not present a positioning, a stack and projects.`,
        recommendation: "Use the Premium or Full Stack style to add projects and stats.",
      });
    }
    if (readmeAnalysis.missingSections.length > 0) {
      add("readme", "improvement", {
        id: "readme-sections",
        title: "Missing sections",
        detail: `Not detected: ${readmeAnalysis.missingSections.join(", ")}.`,
        recommendation: "Generate a README with About, Stack, Projects and Contact.",
      });
    } else {
      add("readme", "good", {
        id: "readme-sections-ok",
        title: "Core sections present",
        detail: "About, stack, projects, stats and contact were detected.",
        recommendation: "Keep the order stable when you update it.",
      });
    }
    if (readmeAnalysis.widgets.length === 0) {
      add("readme", "improvement", {
        id: "readme-widgets",
        title: "No dynamic widget",
        detail: "No stats, streak, trophy or typing widget was found.",
        recommendation: "Add GitHub stats or a streak widget; it updates by itself.",
      });
    }
    add("readme", "good", {
      id: "readme-detected",
      title: "Profile README detected",
      detail: `${readmeAnalysis.headings.length} headings, ${readmeAnalysis.badges} badges, ${readmeAnalysis.images} images, ${readmeAnalysis.links} links.`,
      recommendation: "Preview the regenerated README before publishing.",
    });
  }

  /* ----------------------------- visual ----------------------------- */
  const visualSignals =
    (readmeAnalysis.images > 0 ? 1 : 0) +
    (readmeAnalysis.badges > 0 ? 1 : 0) +
    (readmeAnalysis.widgets.length > 0 ? 1 : 0) +
    (readmeAnalysis.headings.length >= 3 ? 1 : 0);
  if (visualSignals <= 1) {
    add("visual", "critical", {
      id: "visual-weak",
      title: "No visual identity",
      detail: "The README (or its absence) shows no banner, badge or widget.",
      recommendation: "Pick a theme in Theme Studio; banners and badges are generated from it.",
    });
  } else if (visualSignals <= 2) {
    add("visual", "improvement", {
      id: "visual-partial",
      title: "Partial visual identity",
      detail: "Some badges or images are present, but the layout is inconsistent.",
      recommendation: "Align badges, banner and dividers on one theme.",
    });
  } else {
    add("visual", "good", {
      id: "visual-ok",
      title: "Consistent visual layer",
      detail: `Banner/images: ${readmeAnalysis.images}, badges: ${readmeAnalysis.badges}, widgets: ${readmeAnalysis.widgets.length}.`,
      recommendation: "Keep contrast readable in both GitHub light and dark themes.",
    });
  }

  /* -------------------------- technologies -------------------------- */
  const skills = detectSkills(repos);
  const skillCount = skills.reduce((total, group) => total + group.skills.length, 0);
  const languages = new Set(repos.map((repo) => repo.language).filter(Boolean));
  if (repos.length === 0) {
    add("technologies", "critical", {
      id: "tech-no-repos",
      title: "No public repository",
      detail: "Nothing can be detected from your code.",
      recommendation: "Publish at least one project you can talk about.",
    });
  } else if (languages.size < 2) {
    add("technologies", "improvement", {
      id: "tech-narrow",
      title: "Narrow detectable stack",
      detail: `Only ${languages.size} language detected across ${repos.length} repositories.`,
      recommendation: "Add repository topics and descriptions so your stack is visible.",
    });
  } else {
    add("technologies", "good", {
      id: "tech-detected",
      title: `${skillCount} technologies detected`,
      detail: `${languages.size} languages, ${repos.length} repositories analysed.`,
      recommendation:
        "Detection is not mastery: uncheck anything you would not defend in an interview.",
    });
  }

  /* ---------------------------- projects ---------------------------- */
  const projects = rankProjects(repos, {});
  const withDescription = repos.filter((repo) => cleanText(repo.description).length >= 12).length;
  const archived = repos.filter((repo) => repo.archived).length;
  if (repos.length > 0 && withDescription / repos.length < 0.4) {
    add("projects", "critical", {
      id: "projects-descriptions",
      title: "Most repositories have no description",
      detail: `${withDescription} of ${repos.length} repositories have a usable description.`,
      recommendation: "Describe each project in one sentence: problem, stack, result.",
      manualUrl: "https://github.com/settings/repositories",
    });
  }
  if (archived > 0) {
    add("projects", "improvement", {
      id: "projects-archived",
      title: `${archived} archived repositories`,
      detail: "Archived projects appear in your list but cannot receive fixes or stars.",
      recommendation: "Archive or pin deliberately: keep only projects you want to be judged on.",
      manualUrl: "https://github.com/settings/repositories",
    });
  }
  if (projects.length > 0) {
    add("projects", "good", {
      id: "projects-ranked",
      title: `Suggested showcase: ${projects[0]?.name}`,
      detail: "Ranking uses description quality, recency, topics, stack relevance and documentation.",
      recommendation: "Select the projects to feature in the generated README.",
    });
  }

  /* --------------------------- statistics --------------------------- */
  add("statistics", "improvement", {
    id: "stats-contributions",
    title: "Contribution count is not available",
    detail:
      "The REST API does not expose the contribution calendar or total commits for a user. No number is guessed.",
    recommendation:
      "Use the GitHub stats widget (it reads public activity) or check your contribution graph manually.",
    dataUnavailable: true,
    manualUrl: `https://github.com/${profile.login}`,
  });
  if (profile.followers === 0 && profile.following === 0) {
    add("statistics", "improvement", {
      id: "stats-social-proof",
      title: "No followers yet",
      detail: "A brand-new network is normal, but it gives no social proof.",
      recommendation: "Share projects where your audience is, and follow people you learn from.",
    });
  }
  if (repos.length > 0) {
    add("statistics", "good", {
      id: "stats-public",
      title: `${profile.publicRepos} public repositories`,
      detail: `${repos.length} analysed, ${repos.filter((repo) => repo.stars > 0).length} with stars.`,
      recommendation: "Pin projects before optimizing anything else.",
    });
  }

  /* ----------------------------- social ----------------------------- */
  if (!cleanText(profile.blog)) {
    add("social", "critical", {
      id: "social-website",
      title: "No website or portfolio",
      detail: "There is no link to a portfolio, a demo or a writing profile.",
      recommendation: "Add a URL in Profile settings or in the README contact section.",
      manualUrl: "https://github.com/settings/profile",
    });
  }
  if (!cleanText(profile.twitter)) {
    add("social", "improvement", {
      id: "social-twitter",
      title: "No X/Twitter handle",
      detail: "The social field is empty.",
      recommendation: "Add it only if you actually use it.",
      manualUrl: "https://github.com/settings/profile",
    });
  }
  if (!profile.email) {
    add("social", "improvement", {
      id: "social-email",
      title: "No public email",
      detail: "No public email is exposed by the API.",
      recommendation: "Prefer a contact link in the README over publishing a raw address.",
      manualUrl: "https://github.com/settings/emails",
    });
  }

  /* --------------------------- responsive --------------------------- */
  add("responsive", "improvement", {
    id: "responsive-heuristic",
    title: "Responsive rendering cannot be fully verified",
    detail:
      "GitHub renders Markdown responsively, but HTML blocks, fixed widths and tables can break on mobile. This check only inspects the README source.",
    recommendation: "Avoid fixed-width tables; prefer shields badges and full-width images.",
    dataUnavailable: true,
  });
  if (readmeAnalysis.htmlTables > 0) {
    add("responsive", "improvement", {
      id: "responsive-tables",
      title: "HTML tables may overflow on mobile",
      detail: `${readmeAnalysis.htmlTables} <table> block(s) detected.`,
      recommendation: "Replace tables with bullet lists or badges.",
    });
  }

  /* -------------------------- accessibility ------------------------- */
  if (readmeAnalysis.imagesWithoutAlt > 0) {
    add("accessibility", "improvement", {
      id: "a11y-alt",
      title: "Images without alt text",
      detail: `${readmeAnalysis.imagesWithoutAlt} image(s) have no alt attribute.`,
      recommendation: "Add a short alt text; it is also indexed by search engines.",
    });
  } else if (readmeAnalysis.exists) {
    add("accessibility", "good", {
      id: "a11y-alt-ok",
      title: "Images have alt text",
      detail: "No image without alt was detected.",
      recommendation: "Keep alt text descriptive, not decorative.",
    });
  }
  if (readmeAnalysis.emojiHeadings > 0) {
    add("accessibility", "improvement", {
      id: "a11y-emoji-headings",
      title: "Emoji-only headings",
      detail: `${readmeAnalysis.emojiHeadings} heading(s) contain only emojis, which screen readers read poorly.`,
      recommendation: "Add a word next to the emoji.",
    });
  }
  if (readmeAnalysis.headings.length === 0 && readmeAnalysis.exists) {
    add("accessibility", "improvement", {
      id: "a11y-headings",
      title: "No Markdown heading",
      detail: "The README has no heading structure.",
      recommendation: "Use ## sections; GitHub builds the table of contents from them.",
    });
  }

  /* ------------------------------- fixes ---------------------------- */
  const fixes: ProfileFix[] = [];

  if (profile.bio && normalizeBio(profile.bio) !== profile.bio) {
    fixes.push({
      id: "fix-bio-normalized",
      field: "bio",
      label: "Correct and clean the bio",
      before: profile.bio,
      after: normalizeBio(profile.bio),
      reason:
        "Fixes misspellings and casing (Engineer, React Native, UI/UX), removes duplicated separators and trailing whitespace. No content is added.",
      appliesVia: "api",
      confidence: "safe",
    });
  }

  const targetPositioning = cleanText(positioning);
  if (targetPositioning && targetPositioning !== normalizeBio(profile.bio ?? "")) {
    fixes.push({
      id: "fix-bio-positioning",
      field: "bio",
      label: "Positioning bio (your own wording)",
      before: profile.bio ?? "",
      after: targetPositioning.slice(0, 160),
      reason:
        "Uses the positioning you typed. It is not inferred from your repositories, and nothing is applied without confirmation.",
      appliesVia: "api",
      confidence: "suggested",
    });
  }

  // A category cannot be rated highly when the thing it evaluates does not
  // exist. Without a README, visual, responsive and accessibility are capped
  // instead of silently scoring 100 from the absence of errors.
  const cap = (id: AuditCategoryId, max: number) => {
    const target = categories.get(id);
    if (target) target.score = Math.min(target.score, max);
  };
  if (!readmeAnalysis.exists) {
    cap("readme", 10);
    cap("visual", 35);
    cap("responsive", 60);
    cap("accessibility", 55);
  }
  if (!bio) cap("description", 30);
  if (repos.length === 0) {
    cap("technologies", 30);
    cap("projects", 20);
  }

  const weightTotal = AUDIT_CATEGORIES.reduce((total, entry) => total + entry.weight, 0);
  const categoryList = AUDIT_CATEGORIES.map((entry) => {
    const value = categories.get(entry.id)!;
    return { ...value, score: clampScore(value.score) };
  });
  const score = clampScore(
    categoryList.reduce((total, entry) => total + entry.score * entry.weight, 0) / weightTotal,
  );

  // Findings are stable in the UI: critical first, then improvements, then positives.
  const order: Record<Severity, number> = { critical: 0, improvement: 1, good: 2 };
  findings.sort((left, right) => order[left.severity] - order[right.severity]);

  return {
    login: profile.login,
    profile: {
      name: profile.name,
      bio: profile.bio,
      location: profile.location,
      company: profile.company,
      blog: profile.blog,
      twitter: profile.twitter,
      email: profile.email,
      followers: profile.followers,
      publicRepos: profile.publicRepos,
    },
    score,
    grade: score >= 85 ? "excellent" : score >= 70 ? "good" : score >= 50 ? "average" : "weak",
    categories: categoryList,
    findings,
    fixes,
    projects,
    skills,
    readme: readmeAnalysis,
    unavailable,
    generatedAt: new Date().toISOString(),
  };
}

/** Score for a single fix, used by tests and the UI preview. */
export function fixImpact(report: AuditReport) {
  return report.fixes.reduce((total, fix) => total + (fix.confidence === "safe" ? 12 : 6), 0);
}
