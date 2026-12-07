import { hex } from "@/lib/utils";
import { techById } from "@/lib/skin/catalog";
import { effectiveLayout } from "@/lib/skin/layout";
import {
  SOCIAL_PLATFORMS,
  type ProfileBlock,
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

function headerBlock(
  config: SkinConfig,
  profile: RenderProfile,
  includeSocials = true,
) {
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

  const socials =
    includeSocials && config.widgets.socialBadges.enabled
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
  // Visibility is owned by the layout block; this keeps the legacy editor
  // toggle working through defaultLayout().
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

function escapeAttribute(value: string) {
  return value.replace(/[&<>"']/g, (character) => {
    switch (character) {
      case "&":
        return "&amp;";
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case '"':
        return "&quot;";
      default:
        return "&#39;";
    }
  });
}

/** Absolute https URL, or "" when the value cannot be trusted. */
function safeImageUrl(value: string) {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password) return "";
    return escapeAttribute(url.href);
  } catch {
    return "";
  }
}

function shieldPath(value: string) {
  return encodeURIComponent(value.replace(/-/g, "--").replace(/ /g, "_"));
}

function socialsBlock(config: SkinConfig) {
  if (!config.widgets.socialBadges.enabled) return "";
  const links = config.identity.socials.filter((link) => link.url.trim().length > 0);
  if (links.length === 0) return "";
  return `<div align="center">\n\n${links
    .map((link) => socialBadge(link, config.theme))
    .join(" ")}\n\n</div>`;
}

function textBlock(block: Extract<ProfileBlock, { kind: "text" }>) {
  if (!block.title.trim() && !block.body.trim()) return "";
  return `## ${block.title || "Section"}\n\n${block.body.trim()}`;
}

function skillsBlock(
  config: SkinConfig,
  block: Extract<ProfileBlock, { kind: "skills" }>,
) {
  const items = block.items.filter((item) => item.name.trim().length > 0);
  if (items.length === 0) return "";
  const color = hex(config.theme.badge);
  const badges = items.map((item) =>
    block.mode === "tags"
      ? `<img src="${SHIELDS}/${shieldPath(item.name)}-${color}?style=flat-square" alt="${escapeAttribute(
          item.name,
        )}" />`
      : `<img src="${SHIELDS}/${shieldPath(item.name)}-${item.level}%2F5-${color}?style=flat-square&logoColor=white" alt="${escapeAttribute(
          item.name,
        )} ${item.level}/5" />`,
  );
  return `## ${block.title || "Skills"}\n\n<div align="center">\n\n${badges.join(" ")}\n\n</div>`;
}

function reposBlock(
  config: SkinConfig,
  block: Extract<ProfileBlock, { kind: "repos" }>,
  profile: RenderProfile,
) {
  if (block.repos.length === 0) return "";
  const user = encodeURIComponent(profile.username);
  const cards = block.repos.map(
    (repo) =>
      `<a href="https://github.com/${user}/${encodeURIComponent(repo)}"><img src="${README_STATS}/pin/?username=${user}&repo=${encodeURIComponent(
        repo,
      )}&hide_border=true&${statsTheme(config.theme)}" alt="${escapeAttribute(repo)}" /></a>`,
  );
  return `## ${block.title || "Selected repositories"}\n\n<div align="center">\n\n${cards.join(
    "\n",
  )}\n\n</div>`;
}

function badgesBlock(block: Extract<ProfileBlock, { kind: "badges" }>) {
  const items = block.items.filter((item) => item.label.trim().length > 0);
  if (items.length === 0) return "";
  const badges = items.map((item) => {
    const message = item.message.trim() ? `-${shieldPath(item.message)}` : "";
    return `<img src="${SHIELDS}/${shieldPath(item.label)}${message}-${item.color}?style=flat-square" alt="${escapeAttribute(
      item.label,
    )}" />`;
  });
  return `## ${block.title || "Badges"}\n\n<div align="center">\n\n${badges.join(" ")}\n\n</div>`;
}

function bannerBlock(block: Extract<ProfileBlock, { kind: "banner" }>) {
  const url = safeImageUrl(block.url);
  if (!url) return "";
  return `<div align="center">\n<img src="${url}" width="100%" height="${
    block.height
  }" alt="${escapeAttribute(block.alt || "Banner")}" style="object-fit:cover" />\n</div>`;
}

function gridBlock(block: Extract<ProfileBlock, { kind: "grid" }>) {
  const tiles = block.tiles.filter((tile) => tile.image || tile.title);
  if (tiles.length === 0) return "";
  const cells = (row: typeof tiles) => {
    const rendered = row.map((tile) => {
      const image = safeImageUrl(tile.image);
      const href = safeImageUrl(tile.href);
      const inner = [
        image
          ? `<img src="${image}" width="100%" alt="${escapeAttribute(tile.title || "")}" />`
          : "",
        tile.title ? `<sub><strong>${escapeAttribute(tile.title)}</strong></sub>` : "",
      ]
        .filter(Boolean)
        .join("<br />");
      return `<td align="center">${href ? `<a href="${href}">${inner}</a>` : inner}</td>`;
    });
    while (rendered.length < block.columns) rendered.push("<td></td>");
    return `<tr>\n${rendered.join("\n")}\n</tr>`;
  };

  const rows: string[] = [];
  for (let index = 0; index < tiles.length; index += block.columns) {
    rows.push(cells(tiles.slice(index, index + block.columns)));
  }

  return `## ${block.title || "Projects"}\n\n<table>\n${rows.join("\n")}\n</table>`;
}

function layoutDivider(block: Extract<ProfileBlock, { kind: "divider" }>, colors: SkinTheme) {
  switch (block.variant) {
    case "line":
      return "---";
    case "dots":
      return `<div align="center">• • •</div>`;
    case "animated":
      return `<img src="${CAPSULE}?type=rect&color=0:${hex(colors.accent)},100:${hex(
        colors.text,
      )}&height=2&animation=twinkling" width="100%" height="2" alt="" />`;
    default:
      return `<img src="${CAPSULE}?type=rect&color=0:${hex(colors.accent)},100:${hex(
        colors.text,
      )}&height=2" width="100%" height="2" alt="" />`;
  }
}

function visitorsBlock(config: SkinConfig, profile: RenderProfile) {
  const label = encodeURIComponent(config.widgets.visitors.label || "Profile views");
  return `<div align="center">\n<img src="${VISITOR_COUNTER}/?username=${encodeURIComponent(
    profile.username,
  )}&label=${label}&color=${hex(config.theme.accent)}&style=flat-square" alt="Profile views" />\n</div>`;
}

function footerBlock(config: SkinConfig) {
  const text = config.footer.text || "Designed with GitHub Skin Studio";
  return `<div align="center"><sub>${text}</sub></div>`;
}

/**
 * Builds the final README.md string published to GitHub.
 *
 * The layout drives the order, each block owns its content and the theme only
 * provides colours: editing a theme never rewrites the profile content.
 */
export function renderReadme(config: SkinConfig, profile: RenderProfile): string {
  const layout = effectiveLayout(config);
  const hasSocialsBlock = layout.some((block) => block.enabled && block.kind === "socials");
  const divider = dividerMarkdown(config);

  const parts: { html: string; isDivider: boolean }[] = [];

  for (const block of layout) {
    if (!block.enabled) continue;
    let html = "";
    switch (block.kind) {
      case "header":
        html = headerBlock(config, profile, !hasSocialsBlock);
        break;
      case "about":
        html = aboutBlock(config, profile);
        break;
      case "tech":
        html = techStackBlock(config);
        break;
      case "widgets":
        html = widgetBlocks(config, profile);
        break;
      case "socials":
        html = socialsBlock(config);
        break;
      case "visitors":
        html = visitorsBlock(config, profile);
        break;
      case "footer":
        html = footerBlock(config);
        break;
      case "text":
        html = textBlock(block);
        break;
      case "markdown":
        html = block.body.trim();
        break;
      case "skills":
        html = skillsBlock(config, block);
        break;
      case "repos":
        html = reposBlock(config, block, profile);
        break;
      case "grid":
        html = gridBlock(block);
        break;
      case "badges":
        html = badgesBlock(block);
        break;
      case "banner":
        html = bannerBlock(block);
        break;
      case "divider":
        html = layoutDivider(block, config.theme);
        break;
    }
    if (html.trim()) parts.push({ html: html.trim(), isDivider: block.kind === "divider" });
  }

  const joined: string[] = [];
  parts.forEach((part, index) => {
    const previous = parts[index - 1];
    if (index > 0 && !part.isDivider && !previous?.isDivider) joined.push(divider);
    joined.push(part.html);
  });

  return joined
    .filter(Boolean)
    .join("\n\n")
    .replace(/\n{4,}/g, "\n\n\n");
}
