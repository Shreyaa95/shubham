import { SKILLS_DATA } from "../../data/skills";

export const BRANCH_META = {
  code: { id: "code", title: "CODE", accent: "cyan", order: 1 },
  "data-ai": { id: "data-ai", title: "DATA & AI", accent: "blue", order: 2 },
  creative: { id: "creative", title: "CREATIVE", accent: "violet", order: 3 },
};

export function flattenFallbackSkills() {
  const flat = [];
  let runningOrder = 0;

  for (const branch of SKILLS_DATA.branches || []) {
    for (const g of branch.groups || []) {
      const itemsList = Array.isArray(g.items)
        ? g.items.map((it) => ({
            name: it.name,
            status: it.status || "active",
          }))
        : [];

      const subGroups = Array.isArray(g.groups)
        ? g.groups.map((sg) => ({
            title: sg.title,
            items: (sg.items || []).map((si) => ({
              name: si.name,
              rarity: si.rarity || "rare",
            })),
          }))
        : [];

      // For items-less Orbit groups (like Python/Stats/ML), use Loadout sub-items when tools exist or keep empty for Video Editing
      flat.push({
        id: g.id,
        slug: g.id,
        name: g.name,
        branchId: branch.id,
        branchTitle: branch.title,
        branchAccent: branch.accent,
        branchOrder: branch.order,
        icon: g.icon || "code",
        status: g.status || "active",
        tier: g.tier || "rare",
        progress: typeof g.progress === "number" ? g.progress : g.level?.percent || 60,
        levelLabel: g.level?.label || "",
        focus: g.focus || "",
        description: g.description || "",
        summary: g.summary || g.description || "",
        items: itemsList,
        subGroups,
        order: runningOrder,
      });
      runningOrder += 1;
    }
  }

  return flat;
}

export function serializeSkillDoc(doc, idx = 0) {
  const branchMeta = BRANCH_META[doc.branchId] || BRANCH_META.code;
  const pct = typeof doc.progress === "number" ? doc.progress : 60;
  const lvlNum = Math.max(1, Math.min(10, Math.round(pct / 10) || 1));
  const defaultStatusWord =
    doc.status === "learning"
      ? "LEARNING"
      : doc.status === "locked"
      ? "QUEUED"
      : "COMFORTABLE";
  const levelLabel =
    doc.levelLabel || `LVL ${lvlNum} // ${defaultStatusWord}`;

  const rawItems = Array.isArray(doc.items)
    ? doc.items.map((i) => ({
        name: String(i.name || ""),
        status: i.status || "active",
      }))
    : [];

  const rawSubGroups =
    Array.isArray(doc.subGroups) && doc.subGroups.length > 0
      ? doc.subGroups.map((sg) => ({
          title: String(sg.title || "Toolkit"),
          items: (sg.items || []).map((si) => ({
            name: String(si.name || ""),
            rarity: si.rarity || "rare",
          })),
        }))
      : rawItems.length > 0
      ? [
          {
            title: "Tools & Stack",
            items: rawItems.map((it) => ({
              name: it.name,
              rarity: doc.tier || "rare",
            })),
          },
        ]
      : [];

  return {
    id: String(doc._id),
    slug: String(doc.slug || doc._id),
    name: String(doc.name || ""),
    branchId: branchMeta.id,
    branchTitle: doc.branchTitle || branchMeta.title,
    branchAccent: doc.branchAccent || branchMeta.accent,
    branchOrder:
      typeof doc.branchOrder === "number" ? doc.branchOrder : branchMeta.order,
    icon: doc.icon || "code",
    status: doc.status || "active",
    tier: doc.tier || "rare",
    progress: pct,
    levelLabel,
    focus: String(doc.focus || ""),
    description: String(doc.description || ""),
    summary: String(doc.summary || doc.description || ""),
    items: rawItems,
    subGroups: rawSubGroups,
    order: typeof doc.order === "number" ? doc.order : idx,
  };
}

export function buildSkillsConfigFromDocs(docs) {
  const byBranch = new Map();

  for (const doc of docs) {
    const serialized = serializeSkillDoc(doc);
    const meta = BRANCH_META[serialized.branchId] || BRANCH_META.code;
    if (!byBranch.has(serialized.branchId)) {
      byBranch.set(serialized.branchId, {
        id: serialized.branchId,
        title: serialized.branchTitle || meta.title,
        accent: serialized.branchAccent || meta.accent,
        order: serialized.branchOrder || meta.order,
        groups: [],
      });
    }

    byBranch.get(serialized.branchId).groups.push({
      id: serialized.slug || serialized.id,
      name: serialized.name,
      icon: serialized.icon,
      status: serialized.status,
      tier: serialized.tier,
      ...(serialized.status === "learning"
        ? { progress: serialized.progress }
        : {}),
      focus: serialized.focus,
      application: serialized.summary,
      description: serialized.description || serialized.summary,
      items: serialized.items,
      level: {
        label: serialized.levelLabel,
        percent: serialized.progress,
      },
      summary: serialized.summary || serialized.description,
      groups: serialized.subGroups,
      relatedProjects: [],
    });
  }

  const branches = Array.from(byBranch.values()).sort((a, b) => a.order - b.order);

  return {
    sectionLabel: SKILLS_DATA.sectionLabel,
    headline: SKILLS_DATA.headline,
    backgroundWord: SKILLS_DATA.backgroundWord,
    coreLabel: SKILLS_DATA.coreLabel,
    branches,
  };
}
