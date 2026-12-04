import { hex } from "@/lib/utils";
import { techById } from "@/lib/skin/catalog";
import {
  SOCIAL_PLATFORMS,
  type SkinConfig,
  type SkinTheme,
  type SocialLink,
} from "@/lib/skin/schema";

export type RenderProfile = {
  username: string;
  name?: string | null;
  avatar?: string | null;
  bio?: string | null;
  location?: string | null;
  blog?: string | null;
  email?: string | null;
};

const README_STATS = "https://github-readme-stats.vercel.app/api";
const README_STREAK = "https://streak-stats.demolab.com";
const README_TROPHIES = "https://github-profile-trophy.vercel.app";
const README_ACTIVITY = "https://github-readme-activity-graph.vercel.app/graph";
const README_TYPING = "https://readme-typing-svg.demolab.com";
const CAPSULE = "https://capsule-render.vercel.app/api";
const SHIELDS = "https://img.shields.io/badge";
const VISITOR_COUNTER = "https://komarev.com/ghpvc";

function statsTheme(theme: SkinTheme) {
  return [
    `title_color=${hex(theme.accent)}`,
    `text_color=${hex(theme.text)}`,
    `icon_color=${hex(theme.accent)}`,
    `bg_color=${hex(theme.background)}`,
    `border_color=${hex(theme.border)}`,
  ].join("&");
}

function dividerMarkdown(config: SkinConfig) {
  switch (config.theme.divider) {
    case "line":
      return "---";
    case "dots":
      return `<div align="center">• • •</div>`;
    case "gradient":
      return `<img src="https://capsule-render.vercel.app/api?type=rect&color=0:${hex(
        config.theme.accent,
      )},100:${hex(config.theme.text)}&height=2" width="100%" height="2" alt="" />`;
    default:
      return "";
  }
}

function socialBadge(link: SocialLink, theme: SkinTheme) {
  const platform = SOCIAL_PLATFORMS.find((entry) => entry.id === link.platform);
  if (!platform) return "";
  const label = encodeURIComponent(platform.label.replace(/-/g, "--").replace(/ /g, "_"));
  const src = `${SHIELDS}/${label}-${hex(theme.badge)}?style=flat-square&logo=${platform.logo}&logoColor=white`;
  return `<a href="${encodeURI(link.url)}" target="_blank" rel="noreferrer"><img src="${src}" alt="${platform.label}" /></a>`;
}

function headerBlock(config: SkinConfig, profile: RenderProfile) {
  const displayName = config.identity.displayName || profile.name || profile.username;
  const lines: string[] = [];
  const align = `align="center"`;

  if (config.header.variant === "banner" || config.header.variant === "gradient") {
    const bannerUrl =
      config.header.variant === "banner" && config.header.bannerUrl
        ? config.header.bannerUrl
        : `${CAPSULE}?type=waving&color=0:${hex(config.theme.accent)},50:${hex(
            config.theme.badge,
          )},100:${hex(config.theme.accent)}&height=180&section=header&text=${encodeURIComponent(
            displayName,
          )}&fontColor=${hex(config.theme.title)}&fontSize=44&animation=fadeIn&fontAlignY=34`;
    lines.push(`<img src="${bannerUrl}" alt="${displayName}" width="100%" />`);
  }

  lines.push(`<div ${align}>`);
  lines.push("");

  if (config.header.showAvatar && profile.avatar) {
    lines.push(
      `<img src="${profile.avatar}" width="${config.header.avatarSize}" height="${config.header.avatarSize}" style="border-radius:50%" alt="${displayName}" />`,
    );
    lines.push("");
  }

  lines.push(`# Hi, I'm ${displayName} 👋`);
  if (config.identity.headline) lines.push(`### ${config.identity.headline}`);
  if (config.header.subtitle) lines.push(config.header.subtitle);

  if (config.header.typingLines.length > 0) {
    const typingLines = config.header.typingLines.map((line) => encodeURIComponent(line)).join(";");
    lines.push(
      `<a href="https://github.com/${profile.username}"><img src="${README_TYPING}?lines=${typingLines}&font=Inter&center=true&width=640&height=45&vCenter=true&color=${hex(
        config.theme.accent,
      )}&size=22&pause=1200" alt="Typing animation" /></a>`,
    );
  }

  const meta: string[] = [];
  const location = config.identity.location || profile.location;
  if (location) meta.push(`📍 ${location}`);
  const website = config.identity.website || profile.blog;
  if (website) {
    const href = website.startsWith("http") ? website : `https://${website}`;
    meta.push(`🔗 [${website.replace(/^https?:\/\//, "")}](${href})`);
  }
  const email = config.identity.email || profile.email;
  if (email) meta.push(`✉️ [${email}](mailto:${email})`);
  if (meta.length) {
    lines.push("");
    lines.push(meta.join(" &nbsp;·&nbsp; "));
  }

  const socials = config.widgets.socialBadges.enabled
    ? config.identity.socials.filter((link) => link.url.trim().length > 0)
    : [];
  if (socials.length) {
    lines.push("");
    lines.push(socials.map((link) => socialBadge(link, config.theme)).join(" "));
  }

  lines.push("");
  lines.push(`</div>`);
  return lines.join("\n");
}

function aboutBlock(config: SkinConfig, profile: RenderProfile) {
  if (!config.about.enabled) return "";
  const body = config.about.body.trim() || config.identity.bio.trim() || profile.bio || "";
  if (!body) return "";
  return `## ${config.about.title || "About me"}\n\n${body}`;
}

function techStackBlock(config: SkinConfig) {
  if (config.techStack.length === 0) return "";
  const badges = config.techStack
    .map((id) => techById(id))
    .filter((tech): tech is NonNullable<typeof tech> => Boolean(tech))
    .map(
      (tech) =>
        `<img src="${SHIELDS}/${encodeURIComponent(
          tech.label.replace(/-/g, "--").replace(/ /g, "_"),
        )}-${tech.color}?style=flat-square&logo=${tech.logo}&logoColor=white" alt="${tech.label}" />`,
    );
  if (badges.length === 0) return "";
  return `## Tech Stack\n\n<div align="center">\n\n${badges.join(" ")}\n\n</div>`;
}

function widgetBlocks(config: SkinConfig, profile: RenderProfile) {
  const blocks: string[] = [];
  const { theme, widgets } = config;
  const user = encodeURIComponent(profile.username);

  if (widgets.stats.enabled && widgets.languages.enabled) {
    blocks.push(
      [
        `<div align="center">`,
        `<img height="165" src="${README_STATS}?username=${user}&show_icons=${
          widgets.stats.showIcons
        }&include_all_commits=${widgets.stats.includeAllCommits}&count_private=true&hide_border=true&${statsTheme(
          theme,
        )}" alt="GitHub stats" />`,
        `<img height="165" src="${README_STATS}/top-langs/?username=${user}&layout=${
          widgets.languages.layout
        }&langs_count=${widgets.languages.count}&hide_border=true&${statsTheme(theme)}" alt="Top languages" />`,
        `</div>`,
      ].join("\n"),
    );
  } else if (widgets.stats.enabled) {
    blocks.push(
      `<div align="center">\n<img src="${README_STATS}?username=${user}&show_icons=${
        widgets.stats.showIcons
      }&include_all_commits=${widgets.stats.includeAllCommits}&count_private=true&hide_border=true&${statsTheme(
        theme,
      )}" alt="GitHub stats" />\n</div>`,
    );
  } else if (widgets.languages.enabled) {
    blocks.push(
      `<div align="center">\n<img src="${README_STATS}/top-langs/?username=${user}&layout=${
        widgets.languages.layout
      }&langs_count=${widgets.languages.count}&hide_border=true&${statsTheme(
        theme,
      )}" alt="Top languages" />\n</div>`,
    );
  }

  if (widgets.streak.enabled) {
    blocks.push(
      `<div align="center">\n<img src="${README_STREAK}/?user=${user}&theme=${theme.mode === "dark" ? "dark" : "default"}&background=${hex(
        theme.background,
      )}&border=${hex(theme.border)}&stroke=${hex(theme.border)}&ring=${hex(
        theme.accent,
      )}&fire=${hex(theme.accent)}&currStreakNum=${hex(theme.title)}&sideNums=${hex(
        theme.title,
      )}&currStreakLabel=${hex(theme.accent)}&sideLabels=${hex(theme.text)}&dates=${hex(
        theme.text,
      )}&hide_border=true" alt="GitHub streak" />\n</div>`,
    );
  }

  if (widgets.trophies.enabled) {
    blocks.push(
      `<div align="center">\n<img src="${README_TROPHIES}/?username=${user}&theme=${
        theme.mode === "dark" ? "onedark" : "flat"
      }&column=${widgets.trophies.columns}&margin-w=8&no-frame=true&no-bg=true" alt="GitHub trophies" />\n</div>`,
    );
  }

  if (widgets.activity.enabled) {
    blocks.push(
      `<div align="center">\n<img width="100%" src="${README_ACTIVITY}?username=${user}&bg_color=${hex(
        theme.background,
      )}&color=${hex(theme.text)}&line=${hex(theme.accent)}&point=${hex(theme.badge)}&area=true&hide_border=true&days=${
        widgets.activity.days
      }" alt="Activity graph" />\n</div>`,
    );
  }

  return blocks.join("\n\n");
}

/** Builds the final README.md string published to GitHub. */
export function renderReadme(config: SkinConfig, profile: RenderProfile): string {
  const parts: string[] = [];
  const divider = dividerMarkdown(config);

  parts.push(headerBlock(config, profile));

  const about = aboutBlock(config, profile);
  if (about) parts.push(about);

  const tech = techStackBlock(config);
  if (tech) parts.push(tech);

  const widgets = widgetBlocks(config, profile);
  if (widgets) parts.push(widgets);

  for (const section of config.sections) {
    if (!section.enabled) continue;
    if (!section.title.trim() && !section.body.trim()) continue;
    parts.push(`## ${section.title || "Section"}\n\n${section.body.trim()}`);
  }

  if (config.customMarkdown.trim()) {
    parts.push(config.customMarkdown.trim());
  }

  if (config.widgets.visitors.enabled) {
    const label = encodeURIComponent(config.widgets.visitors.label || "Profile views");
    parts.push(
      `<div align="center">\n<img src="${VISITOR_COUNTER}/?username=${encodeURIComponent(
        profile.username,
      )}&label=${label}&color=${hex(themeAccent(config))}&style=flat-square" alt="Profile views" />\n</div>`,
    );
  }

  if (config.footer.enabled) {
    const text = config.footer.text || "Designed with GitHub Skin Studio";
    parts.push(`<div align="center"><sub>${text}</sub></div>`);
  }

  return parts.filter(Boolean).join(`\n\n${divider}\n\n`).replace(/\n{4,}/g, "\n\n\n");
}

function themeAccent(config: SkinConfig) {
  return config.theme.accent;
}
