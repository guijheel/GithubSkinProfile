import { describe, expect, it } from "vitest";
import {
  analyzeProfile,
  detectSkills,
  rankProjects,
  type AuditInput,
  type AuditRepo,
} from "@/lib/audit/analyze";
import { generateReadme, README_STYLES, type ReadmeSource } from "@/lib/audit/readme";

const profile = {
  login: "guijheel",
  name: "Guillaume",
  bio: "Software Enginer | React | React Native | UI/UX",
  location: "Paris",
  company: null,
  blog: "",
  twitter: null,
  email: null,
  followers: 0,
  following: 0,
  publicRepos: 21,
  createdAt: "2018-03-14T17:37:46Z",
  avatarUrl: "https://avatars.githubusercontent.com/u/000000",
};

const repos: AuditRepo[] = [
  {
    name: "devguard-cli",
    description: "A developer-focused CLI for auditing JavaScript and TypeScript projects",
    language: "TypeScript",
    topics: ["cli", "typescript", "security"],
    stars: 0,
    forks: 0,
    createdAt: "2025-06-01T00:00:00Z",
    updatedAt: "2026-12-04T00:00:00Z",
    archived: false,
    license: "MIT",
    defaultBranch: "main",
    url: "https://github.com/guijheel/devguard-cli",
    homepage: null,
    hasReadme: true,
    releases: 1,
  },
  {
    name: "react-dashboard",
    description: "React admin dashboard with charts",
    language: "TypeScript",
    topics: ["react", "nextjs"],
    stars: 2,
    forks: 0,
    createdAt: "2025-01-01T00:00:00Z",
    updatedAt: "2026-09-01T00:00:00Z",
    archived: false,
    license: "MIT",
    defaultBranch: "main",
    url: "https://github.com/guijheel/react-dashboard",
    homepage: "https://dashboard.example.com",
    hasReadme: true,
    releases: 0,
  },
];

const input: AuditInput = {
  profile,
  repos,
  readme: {
    repoExists: false,
    exists: false,
    content: "",
    sha: null,
    branch: "main",
    repoUrl: "https://github.com/guijheel/guijheel",
  },
};

const report = analyzeProfile(input);
const source: ReadmeSource = {
  ...input,
  projects: report.projects.length > 0 ? report.projects : rankProjects(repos),
  skills: report.skills.length > 0 ? report.skills : detectSkills(repos),
};

describe("README generation from audit data", () => {
  it("generates every style without inventing content", () => {
    for (const style of README_STYLES) {
      const generated = generateReadme(source, style.id, ["devguard-cli", "react-dashboard"]);
      expect(generated.markdown).toContain("Guillaume");
      expect(generated.markdown).toContain("devguard-cli");
      expect(generated.markdown).not.toContain("undefined");
      expect(generated.markdown).not.toContain("null");
      expect(generated.markdown).not.toContain("Software Enginer");
      expect(generated.style.id).toBe(style.id);
    }
  });

  it("includes only real links", () => {
    const generated = generateReadme(source, "premium-developer", ["devguard-cli"]);
    expect(generated.markdown).toContain("https://github.com/guijheel/devguard-cli");
    expect(generated.markdown).not.toContain("example.com");
    expect(generated.markdown).not.toContain("@gmail");
  });

  it("uses the selected projects and ignores the rest", () => {
    const generated = generateReadme(source, "minimal-developer", ["devguard-cli"]);
    expect(generated.markdown).toContain("devguard-cli");
    expect(generated.markdown).not.toContain("react-dashboard");
  });

  it("keeps the minimal style free of stats cards", () => {
    const generated = generateReadme(source, "minimal-developer");
    expect(generated.markdown).not.toContain("/api?username=");
    expect(generated.config.widgets.languages.enabled).toBe(true);
  });

  it("adds the stats widgets for the futuristic style", () => {
    const generated = generateReadme(source, "futuristic-developer");
    expect(generated.markdown).toContain("github-readme-stats");
    expect(generated.markdown).toContain("github-profile-trophy");
  });

  it("reports missing project descriptions instead of writing one", () => {
    const noDescription: ReadmeSource = {
      ...source,
      projects: [
        {
          ...source.projects[0]!,
          description: null,
          topics: [],
        },
      ],
    };
    const generated = generateReadme(noDescription, "premium-developer", [
      source.projects[0]!.name,
    ]);
    expect(generated.markdown).toContain("No description on GitHub yet");
  });
});
