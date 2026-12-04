import { renderReadme } from "@/lib/skin/render";
import { THEME_PRESETS, parseSkinConfig, type SkinConfig } from "@/lib/skin/schema";
import {
  normalizeBio,
  type AuditInput,
  type ProjectCandidate,
  type SkillGroup,
} from "@/lib/audit/analyze";

/**
 * README generation driven by the audit. Every sentence comes from the GitHub
 * profile, the repositories or the user's stated positioning. Nothing is
 * invented: missing descriptions stay missing.
 */

export type ReadmeStyleId =
  | "premium-developer"
  | "minimal-developer"
  | "futuristic-developer"
  | "creative-portfolio"
  | "professional-fullstack";

export type ReadmeStyle = {
  id: ReadmeStyleId;
  label: string;
  description: string;
  themeId: string;
  headerVariant: SkinConfig["header"]["variant"];
  projectCount: number;
  widgets: {
    stats: boolean;
    languages: boolean;
    streak: boolean;
    trophies: boolean;
    activity: boolean;
    visitors: boolean;
  };
  divider: SkinConfig["theme"]["divider"];
};

export const README_STYLES: ReadmeStyle[] = [
  {
    id: "premium-developer",
    label: "Premium Developer",
    description: "Banner, positioning, stack, four projects, stats and contact.",
    themeId: "midnight",
    headerVariant: "banner",
    projectCount: 4,
    widgets: { stats: true, languages: true, streak: true, trophies: false, activity: false, visitors: true },
    divider: "gradient",
  },
  {
    id: "minimal-developer",
    label: "Minimal Developer",
    description: "Short positioning, core stack, three projects, contact.",
    themeId: "light",
    headerVariant: "minimal",
    projectCount: 3,
    widgets: { stats: false, languages: true, streak: false, trophies: false, activity: false, visitors: false },
    divider: "line",
  },
  {
    id: "futuristic-developer",
    label: "Futuristic Developer",
    description: "Gradient header, typing line, every stats widget.",
    themeId: "cyberpunk",
    headerVariant: "gradient",
    projectCount: 5,
    widgets: { stats: true, languages: true, streak: true, trophies: true, activity: true, visitors: true },
    divider: "dots",
  },
  {
    id: "creative-portfolio",
    label: "Creative Portfolio",
    description: "Wide banner, activity graph, visual project cards, socials.",
    themeId: "ocean",
    headerVariant: "banner",
    projectCount: 4,
    widgets: { stats: true, languages: false, streak: false, trophies: false, activity: true, visitors: true },
    divider: "gradient",
  },
  {
    id: "professional-fullstack",
    label: "Professional Full Stack",
    description: "Sober header, full stack list, representative projects, stats.",
    themeId: "apple",
    headerVariant: "gradient",
    projectCount: 4,
    widgets: { stats: true, languages: true, streak: false, trophies: false, activity: false, visitors: false },
    divider: "line",
  },
];

export function getReadmeStyle(id: string): ReadmeStyle {
  return README_STYLES.find((style) => style.id === id) ?? README_STYLES[0]!;
}

function escapeInline(value: string) {
  return value.replace(/\|/g, "\\|").replace(/\n/g, " ");
}

function projectCard(project: ProjectCandidate) {
  const description = project.description?.trim()
    ? escapeInline(project.description.trim())
    : "_No description on GitHub yet — add one to make this project understandable._";

  const facts = [
    project.language ? `\`${project.language}\`` : null,
    ...project.topics.slice(0, 4).map((topic) => `\`${topic}\``),
  ].filter(Boolean);

  const links = [`[Source](${project.url})`];
  if (project.homepage) links.push(`[Live demo](${project.homepage})`);

  return [
    `### [${project.name}](${project.url})`,
    "",
    description,
    "",
    facts.length > 0 ? facts.join(" · ") : null,
    "",
    links.join(" · "),
  ]
    .filter((line) => line !== null)
    .join("\n");
}

function contactSection(input: AuditInput) {
  const links: string[] = [`- [GitHub](https://github.com/${input.profile.login})`];
  if (input.profile.blog) links.push(`- [Website](${input.profile.blog})`);
  if (input.profile.twitter) {
    links.push(`- [X / Twitter](https://x.com/${input.profile.twitter.replace(/^@/, "")})`);
  }
  if (input.profile.email) links.push(`- Email: ${input.profile.email}`);
  return links.join("\n");
}

/** Audit input plus the analysis results needed to write the README. */
export type ReadmeSource = AuditInput & {
  projects: ProjectCandidate[];
  skills: SkillGroup[];
};

export function buildAuditSkinConfig(
  input: ReadmeSource,
  styleId: string,
  selectedProjects?: string[],
): { config: SkinConfig; style: ReadmeStyle; projects: ProjectCandidate[] } {
  const style = getReadmeStyle(styleId);
  const theme = THEME_PRESETS.find((preset) => preset.id === style.themeId) ?? THEME_PRESETS[0]!;
  const bio = normalizeBio(input.profile.bio ?? "");
  const positioning = (input.positioning ?? "").trim();

  const projects = selectedProjects?.length
    ? input.projects.filter((project) => selectedProjects.includes(project.name))
    : input.projects.slice(0, style.projectCount);

  const skills = input.skills
    .flatMap((group) => group.skills)
    .filter((skill) => skill.confidence !== "detected")
    .slice(0, 14)
    .map((skill) => skill.label);

  const techStack = Array.from(new Set(skills));

  const socials: SkinConfig["identity"]["socials"] = [
    { platform: "github", url: `https://github.com/${input.profile.login}` },
  ];
  if (input.profile.twitter) {
    socials.push({
      platform: "x",
      url: `https://x.com/${input.profile.twitter.replace(/^@/, "")}`,
    });
  }

  const sections: SkinConfig["sections"] = [
    {
      id: "featured-projects",
      title: "Featured projects",
      body:
        projects.length > 0
          ? projects.map(projectCard).join("\n\n")
          : "_No repository is selected yet: pick projects in the audit to fill this section._",
      enabled: true,
    },
    {
      id: "contact",
      title: "Contact",
      body: contactSection(input),
      enabled: true,
    },
  ];

  const config = parseSkinConfig({
    identity: {
      displayName: input.profile.name ?? input.profile.login,
      headline: positioning || bio.split("|")[0]?.trim() || "",
      bio: bio || positioning,
      location: input.profile.location ?? "",
      website: input.profile.blog ?? "",
      email: input.profile.email ?? "",
      socials,
    },
    theme: {
      mode: "dark",
      ...theme.colors,
      divider: style.divider,
    },
    header: {
      variant: style.headerVariant,
      bannerUrl: "",
      typingLines: style.headerVariant === "gradient" && positioning ? [positioning] : [],
      showAvatar: false,
      avatarSize: 110,
      subtitle: "",
    },
    about: {
      enabled: Boolean(bio || positioning),
      title: "About me",
      body: bio || positioning,
    },
    widgets: {
      stats: { enabled: style.widgets.stats, showIcons: true, includeAllCommits: true },
      languages: { enabled: style.widgets.languages, layout: "compact", count: 8 },
      streak: { enabled: style.widgets.streak },
      trophies: { enabled: style.widgets.trophies, columns: 6 },
      activity: { enabled: style.widgets.activity, days: 30 },
      visitors: { enabled: style.widgets.visitors, label: "Profile views" },
      socialBadges: { enabled: true },
    },
    techStack,
    sections,
    footer: { enabled: true, text: "Designed with GitHub Skin Studio" },
  });

  return { config, style, projects };
}

export function generateReadme(
  input: ReadmeSource,
  styleId: string,
  selectedProjects?: string[],
) {
  const { config, style, projects } = buildAuditSkinConfig(input, styleId, selectedProjects);
  return {
    markdown: renderReadme(config, {
      username: input.profile.login,
      name: input.profile.name,
      avatar: input.profile.avatarUrl,
      bio: input.profile.bio,
      location: input.profile.location,
      blog: input.profile.blog,
      email: input.profile.email,
    }),
    config,
    style,
    projects,
  };
}

