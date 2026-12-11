export type RoadmapTierStatus = "cleared" | "in_progress" | "locked";
export type RoadmapBadgeType = "shield" | "chevrons" | "chip" | "diamond";

export interface RoadmapTier {
  id: string;
  number: number;
  name: string;
  badge: RoadmapBadgeType;
  description: string;
  status: RoadmapTierStatus;
  progress?: number;
  rewards: string[];
  requires?: string;
}

export interface RoadmapConfig {
  season: {
    title: string;
    subtitle: string;
  };
  ui: {
    sectionLabel: string;
    headline: string;
    subtitle: string;
    backgroundWord: string;
    legend: {
      cleared: string;
      inProgress: string;
      locked: string;
    };
    seasonProgressLabel: string;
    youAreHere: string;
    gateLabel: string;
    gateTarget: string;
    gateOpenTooltip: string;
    gateReadyTooltip: string;
    rewardsLabel: string;
    claimedStamp: string;
    levelingUpTag: string;
    nextRewardLabel: string;
    classifiedTag: string;
    requiresPrefix: string;
    lockedHoverTooltip: string;
  };
  tiers: RoadmapTier[];
}

export const ROADMAP_DATA: RoadmapConfig = {
  season: {
    title: "SEASON 2026",
    subtitle: "LEARNING PASS",
  },
  ui: {
    sectionLabel: "04 // RANKED",
    headline: "MY LEARNING PASS.",
    subtitle:
      "My roadmap from data basics to real-world AI. Click any tier podium to inspect details — cleared tiers are locked in, active tiers are grinding XP, and locked tiers come next.",
    backgroundWord: "RANKED",
    legend: {
      cleared: "CLEARED",
      inProgress: "GRINDING",
      locked: "LOCKED",
    },
    seasonProgressLabel: "LADDER PROGRESS",
    youAreHere: "YOU ARE HERE",
    gateLabel: "NEXT: MISSIONS",
    gateTarget: "missions",
    gateOpenTooltip: "Missions are open now. Keep leveling up!",
    gateReadyTooltip: "All tiers cleared! Proceed to Missions.",
    rewardsLabel: "LOOT REWARDS",
    claimedStamp: "CLEARED",
    levelingUpTag: "GRINDING",
    nextRewardLabel: "NEXT DROP",
    classifiedTag: "LOCKED",
    requiresPrefix: "REQUIRES",
    lockedHoverTooltip: "LOCKED // REACH TIER 03 FIRST",
  },
  tiers: [
    {
      id: "data-analysis",
      number: 1,
      name: "Data Analysis",
      badge: "shield",
      status: "cleared",
      description:
        "Learning data analysis and visualization using Python libraries like NumPy, Pandas, Matplotlib and Seaborn.",
      rewards: ["NumPy", "Pandas", "Matplotlib", "Seaborn"],
    },
    {
      id: "preprocessing",
      number: 2,
      name: "Preprocessing",
      badge: "chevrons",
      status: "in_progress",
      progress: 60,
      description:
        "Preparing, cleaning and structuring raw datasets for consistent machine learning pipelines.",
      rewards: ["Data Cleaning", "Feature Engineering"],
    },
    {
      id: "machine-learning",
      number: 3,
      name: "Machine Learning",
      badge: "chip",
      status: "in_progress",
      progress: 35,
      description:
        "Building foundational knowledge of supervised and unsupervised ML algorithms and their applications.",
      rewards: ["Regression", "Classification", "Clustering"],
    },
    {
      id: "real-applications",
      number: 4,
      name: "Real Applications",
      badge: "diamond",
      status: "locked",
      description:
        "Exploring practical applications of AI and machine learning to build real-world tools.",
      rewards: ["Real-world projects"],
      requires: "Tier III",
    },
  ],
};

/**
 * Single async loader for the Season Pass roadmap data.
 * Swap the body of this function to fetch from a CMS / admin API later
 * without changing any component UI code.
 */
export async function getRoadmap(): Promise<RoadmapConfig> {
  return ROADMAP_DATA;
}
