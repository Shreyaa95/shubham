import { siteData } from "@/data";

export function mapFallbackMissions() {
  return siteData.projects.map((proj, index) => ({
    id: proj.id || `fallback-mission-${index + 1}`,
    title: proj.title,
    subtitle: proj.subtitle || "",
    description: proj.description,
    tags: Array.isArray(proj.tags) ? proj.tags : [],
    status: proj.locked ? "classified" : "live",
    locked: Boolean(proj.locked),
    liveUrl: proj.liveUrl || "",
    repoUrl: proj.githubUrl || "",
    githubUrl: proj.githubUrl || "#",
    imageUrl: proj.previewImage || "",
    previewImage: proj.previewImage || "/images/lexunveil-preview.png",
    mobilePreviewImage: proj.mobilePreviewImage || "",
    xp: 500,
    xpReward: proj.xpReward || "+500 XP",
    projectType: proj.projectType || "Project",
    role: proj.role || "Creator",
    difficulty: proj.difficulty || (proj.locked ? "LOCKED" : "FEATURED DROP"),
    order: index,
  }));
}

export function serializeMissionDoc(doc, index = 0) {
  const isClassified = doc.status === "classified";
  const isLexUnveil = String(doc.title || "")
    .toLowerCase()
    .includes("lexunveil");

  return {
    id: String(doc._id),
    title: String(doc.title || ""),
    subtitle: String(doc.subtitle || ""),
    description: String(doc.description || ""),
    tags: Array.isArray(doc.tags) ? doc.tags : [],
    status: isClassified ? "classified" : "live",
    locked: isClassified,
    liveUrl: String(doc.liveUrl || ""),
    repoUrl: String(doc.repoUrl || ""),
    githubUrl: String(doc.repoUrl || "#"),
    imageUrl: String(doc.imageUrl || ""),
    imagePublicId: String(doc.imagePublicId || ""),
    previewImage: String(doc.imageUrl || "/images/lexunveil-preview.png"),
    mobilePreviewImage: isLexUnveil ? "/images/lexunveil-mobile.png" : "",
    xp: Number(doc.xp) || 500,
    xpReward: `+${Number(doc.xp) || 500} XP`,
    projectType: doc.tags?.[0] || "Project",
    role: isLexUnveil ? "Contributor" : "Developer",
    difficulty: isClassified ? "LOCKED" : "LIVE DEPLOY",
    order: typeof doc.order === "number" ? doc.order : index,
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : "",
  };
}
