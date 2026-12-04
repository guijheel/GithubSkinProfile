import { describe, expect, it } from "vitest";
import {
  analyzeProfile,
  analyzeReadme,
  detectSkills,
  detectTypos,
  normalizeBio,
  rankProjects,
  type AuditInput,
  type AuditRepo,
} from "@/lib/audit/analyze";

/**
 * Fixtures mirror the public data returned by the GitHub REST API for
 * @guijheel on 2026-12-04 (bio, counts, repository names, languages).
 */
const profile = {
  login: "guijheel",
  name: "Guillaume",
  bio: "Software Enginer | React | React Native | UI/UX\r\n",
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

function repo(overrides: Partial<AuditRepo> & Pick<AuditRepo, "name">): AuditRepo {
  return {
    description: null,
    language: null,
    topics: [],
    stars: 0,
    forks: 0,
    createdAt: "2025-01-01T00:00:00Z",
    updatedAt: "2026-08-03T00:00:00Z",
    archived: false,
    license: null,
    defaultBranch: "main",
    url: `https://github.com/guijheel/${overrides.name}`,
    homepage: null,
    hasReadme: null,
    releases: null,
    ...overrides,
  };
}

const repos: AuditRepo[] = [
  repo({
    name: "GithubSkinProfile",
    description: "Personalise your profile github as you want",
    updatedAt: "2026-12-04T00:00:00Z",
    hasReadme: true,
  }),
  repo({
    name: "devguard-cli",
    description: "A developer-focused CLI for auditing JavaScript and TypeScript projects",
    language: "TypeScript",
    topics: ["cli", "typescript", "security"],
    updatedAt: "2026-12-04T00:00:00Z",
    license: "MIT",
    hasReadme: true,
  }),
  repo({
    name: "Github-Account-Creator",
    language: "Python",
    stars: 1,
    updatedAt: "2026-08-03T00:00:00Z",
  }),
  repo({
    name: "InstantGaming-AutoParticipateAndClose",
    language: "JavaScript",
    updatedAt: "2026-05-08T00:00:00Z",
  }),
  repo({ name: "testPortfolio", language: "TypeScript", updatedAt: "2025-07-31T00:00:00Z" }),
  repo({
    name: "py-epicgamesbotfreegames",
    description: "python epic games bot free games once per month",
    updatedAt: "2024-11-09T00:00:00Z",
  }),
  repo({ name: "testApi", updatedAt: "2026-02-10T00:00:00Z" }),
  repo({
    name: "SimpleLoginBot",
    description: "SimpleLogin aliases generator",
    language: "Python",
    topics: ["python", "cli"],
    updatedAt: "2026-03-24T00:00:00Z",
  }),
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

describe("bio normalization", () => {
  it("fixes the real typo and strips the trailing line break", () => {
    const normalized = normalizeBio(profile.bio);
    expect(normalized).toBe("Software Engineer | React | React Native | UI/UX");
    expect(normalized).not.toMatch(/\r|\n/);
  });

  it("is idempotent", () => {
    const once = normalizeBio(profile.bio);
    expect(normalizeBio(once)).toBe(once);
  });

  it("detects the misspelling with its correction", () => {
    expect(detectTypos(profile.bio)).toEqual([{ from: "Enginer", to: "Engineer" }]);
  });
});

describe("profile audit on real public data", () => {
  const report = analyzeProfile(input);

  it("scores a bare profile below the good threshold", () => {
    expect(report.score).toBeLessThan(70);
    expect(["weak", "average"]).toContain(report.grade);
    expect(report.categories).toHaveLength(10);
  });

  it("flags the typo as critical and proposes a safe fix", () => {
    const typo = report.findings.find((finding) => finding.id === "description-typos");
    expect(typo?.severity).toBe("critical");

    const fix = report.fixes.find((entry) => entry.id === "fix-bio-normalized");
    expect(fix?.after).toBe("Software Engineer | React | React Native | UI/UX");
    expect(fix?.appliesVia).toBe("api");
    expect(fix?.confidence).toBe("safe");
  });

  it("reports the missing profile repository instead of assuming it exists", () => {
    const finding = report.findings.find((entry) => entry.id === "readme-repo-missing");
    expect(finding?.severity).toBe("critical");
    expect(report.readme.repoExists).toBe(false);
    expect(report.readme.exists).toBe(false);
  });

  it("marks data the REST API cannot provide as unavailable", () => {
    const unavailable = report.findings.filter((finding) => finding.dataUnavailable);
    expect(unavailable.some((finding) => finding.id === "stats-contributions")).toBe(true);
    expect(unavailable.some((finding) => finding.id === "identity-company")).toBe(true);
    expect(report.findings.some((finding) => finding.id === "stats-contributions")).toBe(true);
  });

  it("does not invent a positioning bio without user input", () => {
    expect(report.fixes.some((fix) => fix.id === "fix-bio-positioning")).toBe(false);
  });

  it("uses the positioning only when the user provides it", () => {
    const withPositioning = analyzeProfile({
      ...input,
      positioning: "Full Stack Developer | React & React Native | Node.js | UI/UX Designer",
    });
    const fix = withPositioning.fixes.find((entry) => entry.id === "fix-bio-positioning");
    expect(fix?.confidence).toBe("suggested");
    expect(fix?.after).toContain("Full Stack Developer");
  });
});

describe("project ranking", () => {
  it("ranks described, recent, documented projects first", () => {
    const ranked = rankProjects(repos);
    expect(ranked[0]?.name).toBe("devguard-cli");
    const noDescription = ranked.find((project) => project.name === "testApi");
    expect(ranked.indexOf(noDescription!)).toBeGreaterThan(3);
    expect(ranked[0]?.reasons.join(" ")).toMatch(/description|topics|README/i);
  });

  it("never assigns a score above 100", () => {
    expect(rankProjects(repos).every((project) => project.score <= 100)).toBe(true);
  });
});

describe("skill detection", () => {
  it("groups languages and topics without claiming mastery", () => {
    const groups = detectSkills([
      ...repos,
      repo({
        name: "react-dashboard",
        description: "React admin dashboard",
        language: "TypeScript",
        topics: ["react", "nextjs", "tailwind"],
      }),
    ]);
    const frontend = groups.find((group) => group.id === "frontend");
    expect(frontend?.skills.some((skill) => skill.label === "React")).toBe(true);
    expect(groups.find((group) => group.id === "backend")?.skills.some((skill) => skill.label === "Python")).toBe(true);
    for (const group of groups) {
      for (const skill of group.skills) {
        expect(["detected", "recurring", "core"]).toContain(skill.confidence);
        expect(skill.repositories).toBeGreaterThan(0);
      }
    }
  });

  it("ignores archived repositories", () => {
    const groups = detectSkills([
      repo({ name: "old", language: "COBOL", archived: true }),
    ]);
    expect(groups).toHaveLength(0);
  });
});

describe("README analysis", () => {
  it("detects sections, widgets and accessibility issues", () => {
    const analysis = analyzeReadme({
      repoExists: true,
      exists: true,
      sha: "abc",
      branch: "main",
      repoUrl: "https://github.com/guijheel/guijheel",
      content: [
        "# Guillaume",
        "## About",
        "Hello",
        "## Projects",
        '<img src="https://example.com/shot.png">',
        "<table><tr><td>x</td></tr></table>",
        "## Stats",
        "![GitHub stats](https://github-readme-stats.vercel.app/api?username=guijheel)",
        "## 🚀",
      ].join("\n"),
    });
    expect(analysis.sections.about).toBe(true);
    expect(analysis.sections.projects).toBe(true);
    expect(analysis.sections.contact).toBe(false);
    expect(analysis.widgets).toContain("github-readme-stats");
    expect(analysis.imagesWithoutAlt).toBe(1);
    expect(analysis.htmlTables).toBe(1);
    expect(analysis.emojiHeadings).toBe(1);
    expect(analysis.missingSections).toContain("contact");
  });
});
