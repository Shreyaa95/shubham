export type SkillStatus = "active" | "learning" | "locked";
export type SkillTier = "legendary" | "epic" | "rare" | "common";

export interface SkillItem {
  name: string;
  icon?: string;
  status: SkillStatus;
  description?: string;
}

export interface LoadoutSubSkillItem {
  name: string;
  rarity?: SkillTier;
}

export interface LoadoutSubSkillGroup {
  title: string;
  items: LoadoutSubSkillItem[];
}

export interface RelatedProjectRef {
  id: string;
  title: string;
  href: string;
}

export interface SkillLevelMeta {
  label: string;
  percent: number;
}

export interface SkillGroup {
  id: string;
  name: string;
  icon?: string;
  status: SkillStatus;
  tier?: SkillTier;
  progress?: number;
  focus?: string;
  application?: string;
  description?: string;
  items?: SkillItem[];
  // Unified Loadout View fields (keeps Orbit View & Loadout View synced from one source)
  level: SkillLevelMeta;
  summary: string;
  groups: LoadoutSubSkillGroup[];
  relatedProjects: RelatedProjectRef[];
}

export interface SkillBranch {
  id: string;
  title: string;
  accent: "cyan" | "blue" | "violet";
  order: number;
  groups: SkillGroup[];
}

export interface SkillsConfig {
  sectionLabel: string;
  headline: string;
  backgroundWord: string;
  coreLabel: string;
  branches: SkillBranch[];
}

export const SKILLS_DATA: SkillsConfig = {
  sectionLabel: "03 // SKILL REACTOR",
  headline: "SKILLS UNLOCKED.",
  backgroundWord: "SKILLS",
  coreLabel: "SKILL REACTOR",
  branches: [
    {
      id: "code",
      title: "CODE",
      accent: "cyan",
      order: 1,
      groups: [
        {
          id: "python",
          name: "Python",
          icon: "code",
          status: "active",
          tier: "legendary",
          focus: "Primary Language",
          application: "Automation scripts, preprocessing pipelines, and ML experiments.",
          description: "My main weapon.",
          level: { label: "LVL 7 // COMFORTABLE", percent: 72 },
          summary: "Primary weapon for scripting, data exploration, preprocessing, and ML experiments.",
          groups: [
            {
              title: "Libraries",
              items: [
                { name: "NumPy", rarity: "rare" },
                { name: "Pandas", rarity: "epic" },
                { name: "Matplotlib", rarity: "rare" },
                { name: "Seaborn", rarity: "rare" },
              ],
            },
            {
              title: "Used For",
              items: [
                { name: "Data Analysis", rarity: "legendary" },
                { name: "Data Preprocessing", rarity: "epic" },
                { name: "ML Experiments", rarity: "epic" },
              ],
            },
            {
              title: "Tools",
              items: [
                { name: "Jupyter Notebook", rarity: "rare" },
                { name: "Git", rarity: "common" },
                { name: "GitHub", rarity: "rare" },
              ],
            },
          ],
          relatedProjects: [{ id: "lexunveil", title: "lexUnveil (Hackathon)", href: "#missions" }],
        },
        {
          id: "python-libraries",
          name: "Python Libraries",
          icon: "layers",
          status: "active",
          tier: "rare",
          focus: "Data & Plotting",
          application: "NumPy arrays, Pandas dataframes, and Matplotlib / Seaborn charts.",
          description: "Core libraries for data handling and visualization.",
          items: [
            { name: "NumPy", status: "active" },
            { name: "Pandas", status: "active" },
            { name: "Matplotlib", status: "active" },
            { name: "Seaborn", status: "active" },
          ],
          level: { label: "LVL 6 // COMFORTABLE", percent: 66 },
          summary: "Core scientific Python toolkit for arrays, DataFrames, and statistical charts.",
          groups: [
            {
              title: "Libraries",
              items: [
                { name: "NumPy", rarity: "rare" },
                { name: "Pandas", rarity: "epic" },
                { name: "Matplotlib", rarity: "rare" },
                { name: "Seaborn", rarity: "rare" },
              ],
            },
            {
              title: "Used For",
              items: [
                { name: "Tabular DataFrames", rarity: "epic" },
                { name: "Multidimensional Arrays", rarity: "rare" },
                { name: "Visual Diagnostics", rarity: "rare" },
              ],
            },
          ],
          relatedProjects: [],
        },
      ],
    },
    {
      id: "data-ai",
      title: "DATA & AI",
      accent: "blue",
      order: 2,
      groups: [
        {
          id: "statistics",
          name: "Statistics",
          icon: "chart",
          status: "active",
          tier: "rare",
          focus: "Core Theory",
          application: "Distributions, variance, correlation, and data interpretation.",
          description: "Foundational probability, distributions, and inference.",
          level: { label: "LVL 6 // LEARNING", percent: 62 },
          summary: "Distributions, variance, correlation, and statistical reasoning for datasets.",
          groups: [
            {
              title: "Concepts",
              items: [
                { name: "Distributions", rarity: "rare" },
                { name: "Variance", rarity: "rare" },
                { name: "Correlation", rarity: "epic" },
                { name: "Probability Basics", rarity: "common" },
              ],
            },
            {
              title: "Used For",
              items: [
                { name: "Data Analysis", rarity: "epic" },
                { name: "Data Interpretation", rarity: "rare" },
              ],
            },
          ],
          relatedProjects: [],
        },
        {
          id: "machine-learning",
          name: "Machine Learning",
          icon: "brain",
          status: "learning",
          tier: "epic",
          progress: 40,
          focus: "Main Quest",
          application: "Regression, KNN, Decision Trees, Random Forest, and K-Means basics.",
          description: "Currently leveling up.",
          level: { label: "LVL 4 // LEARNING", percent: 40 },
          summary: "Building foundational knowledge of supervised and unsupervised ML algorithms.",
          groups: [
            {
              title: "Paradigms",
              items: [
                { name: "Supervised Learning", rarity: "epic" },
                { name: "Unsupervised Learning", rarity: "rare" },
                { name: "ML Fundamentals", rarity: "epic" },
              ],
            },
            {
              title: "Algorithms",
              items: [
                { name: "Linear Regression", rarity: "rare" },
                { name: "Logistic Regression", rarity: "rare" },
                { name: "KNN", rarity: "common" },
                { name: "Decision Trees", rarity: "common" },
                { name: "Random Forest", rarity: "epic" },
                { name: "K-Means", rarity: "common" },
              ],
            },
          ],
          relatedProjects: [{ id: "lexunveil", title: "lexUnveil (Hackathon)", href: "#missions" }],
        },
      ],
    },
    {
      id: "creative",
      title: "CREATIVE",
      accent: "violet",
      order: 3,
      groups: [
        {
          id: "designing",
          name: "Designing",
          icon: "pen",
          status: "active",
          tier: "rare",
          focus: "Visual Design",
          application: "Interface mockups, component layouts, and visual assets in Photoshop & Figma.",
          description: "UI mockups, visual editing, and asset design in Photoshop and Figma.",
          items: [
            { name: "Photoshop", status: "active" },
            { name: "Figma", status: "active" },
          ],
          level: { label: "LVL 6 // COMFORTABLE", percent: 64 },
          summary: "Visual design systems, UI mockups, prototyping, and image editing using Photoshop and Figma.",
          groups: [
            {
              title: "Tools",
              items: [
                { name: "Figma", rarity: "epic" },
                { name: "Photoshop", rarity: "rare" },
              ],
            },
            {
              title: "Used For",
              items: [
                { name: "Interface Mockups", rarity: "rare" },
                { name: "Component Layouts", rarity: "rare" },
                { name: "Asset Editing", rarity: "common" },
              ],
            },
          ],
          relatedProjects: [{ id: "lexunveil", title: "lexUnveil (Hackathon)", href: "#missions" }],
        },
        {
          id: "video-editing",
          name: "Video Editing",
          icon: "film",
          status: "active",
          tier: "rare",
          focus: "Motion & Cuts",
          application: "Clean cuts, transitions, and showcase reels edited in CapCut.",
          description: "Cuts, transitions, and post-production reels built in CapCut.",
          items: [{ name: "CapCut", status: "active" }],
          level: { label: "LVL 5 // COMFORTABLE", percent: 55 },
          summary: "Motion cuts, transitions, audio sync, and showcase reels edited with CapCut.",
          groups: [
            {
              title: "Tools",
              items: [{ name: "CapCut", rarity: "epic" }],
            },
            {
              title: "Skills",
              items: [
                { name: "Cuts & Pacing", rarity: "rare" },
                { name: "Transitions", rarity: "rare" },
                { name: "Color & Audio Sync", rarity: "common" },
              ],
            },
          ],
          relatedProjects: [],
        },
      ],
    },
  ],
};

/**
 * Single async loader for the Skill Reactor data.
 * Swap the body of this function to fetch from a CMS / admin API later
 * without changing any component UI code.
 */
export async function getSkills(): Promise<SkillsConfig> {
  return SKILLS_DATA;
}
