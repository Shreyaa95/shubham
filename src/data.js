// ============================================================================
// EDITABLE TACTICAL PLAYER PROFILE & PORTFOLIO CONTENT
// Update your photo, links, stats, loot items, rank tiers, and contact here.
// Note: Ranks, XP, rarity, and match stats are UI flavour only (not real credentials).
// ============================================================================

// Replace with your cartoon avatar path (/public/avatar.png); falls back to cartoon gamer SVG if missing
export const AVATAR_PATH = "/avatar.png";
// Optional transparent-background photo cut-out path for the Hero stage (leave "" to use cartoon avatar)
export const HERO_CUTOUT_PHOTO = "";

export const siteData = {
  // Replace with your own photo in /public/images/ (works with transparent cutout or regular photo)
  photo: "/images/shubham.jpg",
  photoAlt: "Portrait of Shubham",
  avatar: AVATAR_PATH,
  heroCharacter: HERO_CUTOUT_PHOTO,
  logo: AVATAR_PATH,
  logoAlt: "Shubham tactical cartoon avatar",

  name: "Shubham",
  brand: "SHUBHAM",
  tagline: "AI/ML Learner | Python | Machine Learning",
  roleBadge: "AI/ML Learner",

  email: "shreyagautam780@gmail.com",
  phone: "9896229970",

  // Replace "#" placeholders with your actual GitHub, LinkedIn, and Resume URLs
  links: {
    github: "#",
    linkedin: "#",
    resume: "#",
  },

  player: {
    rank: "DIV I",
    level: "01",
    className: "AI/ML Learner",
    stats: [
      { label: "Class", value: "CS & Design Student", meter: 75 },
      { label: "Squad", value: "SVIET (2024–2028)", meter: 70 },
      { label: "Main Mission", value: "Machine Learning", meter: 68 },
      { label: "Side Mission", value: "AI Applications", meter: 62 },
      { label: "Favourite Mode", value: "Gaming", meter: 90 },
    ],
    // Modest, honest learner focus areas for the animated Profile radar chart (0–100)
    radarStats: [
      { label: "Python", value: 72 },
      { label: "ML", value: 60 },
      { label: "Data Analysis", value: 65 },
      { label: "Statistics", value: 62 },
      { label: "Tools", value: 66 },
    ],
  },

  navLinks: [
    { id: "lobby", label: "LOBBY", location: "DROP LOBBY", href: "#lobby" },
    { id: "profile", label: "PROFILE", location: "PLAYER PROFILE", href: "#profile" },
    { id: "loot", label: "LOOT", location: "SKILL LOOT ZONE", href: "#loot" },
    { id: "rank-push", label: "RANK PUSH", location: "RANK PROGRESSION", href: "#rank-push" },
    { id: "missions", label: "MISSIONS", location: "MISSION SELECT", href: "#missions" },
    { id: "career", label: "CAREER", location: "MATCH HISTORY", href: "#career" },
    { id: "squad-up", label: "SQUAD UP", location: "SQUAD LOBBY", href: "#squad-up" },
  ],

  hero: {
    roles: ["AI/ML LEARNER", "PYTHON DEVELOPER", "DATA EXPLORER", "GAMER"],
    subtitle:
      "Learning to build practical machine learning solutions, one match at a time.",
    primaryCta: "START MATCH",
    secondaryCta: "SQUAD UP",
    resumeCta: "LOAD RESUME",
    floatingTags: [
      {
        label: "PYTHON",
        tooltip: "Core language for ML scripts & data workflows",
      },
      {
        label: "MACHINE LEARNING",
        tooltip: "Supervised & unsupervised predictive models",
      },
      {
        label: "DATA",
        tooltip: "Cleaning, preprocessing & visual analysis",
      },
    ],
    characterSelectStats: [
      { label: "PYTHON", status: "COMFORTABLE", value: 70 },
      { label: "MACHINE LEARNING", status: "LEARNING", value: 55 },
      { label: "DATA ANALYSIS", status: "LEARNING", value: 60 },
      { label: "STATISTICS", status: "LEARNING", value: 50 },
    ],
    statChips: ["NUMPY", "PANDAS", "MATPLOTLIB", "SEABORN"],
    currentQuest: {
      label: "CURRENT QUEST",
      title: "Machine Learning basics",
      progress: 60,
    },
    squadSlots: [
      { slot: 1, name: "SHUBHAM", status: "READY", isSelf: true },
      { slot: 2, name: "INVITE", status: "OPEN", isSelf: false },
      { slot: 3, name: "INVITE", status: "OPEN", isSelf: false },
      { slot: 4, name: "INVITE", status: "OPEN", isSelf: false },
    ],
  },

  about: {
    heading: "PLAYER PROFILE",
    label: "02 // PLAYER PROFILE",
    headlineTop: "BUILDING SMARTER THINGS,",
    headlineAccent: "ONE MATCH AT A TIME.",
    text: "Computer Science and Design student with foundational knowledge of Python programming, Machine Learning, Data Analysis and Statistics. Familiar with commonly used Python libraries and basic supervised and unsupervised learning algorithms. Interested in developing practical machine learning solutions, strengthening technical knowledge, and exploring real-world applications of AI.",
    cardPlate: {
      playerLabel: "PLAYER 01 / SHUBHAM",
      level: "LVL 07",
      rank: "GOLD III",
    },
    infoCards: [
      { label: "CLASS", value: "CS & Design (B.Tech)" },
      { label: "GUILD", value: "SVIET" },
      { label: "SEASON", value: "2024 – 2028" },
      { label: "MAIN QUEST", value: "Machine Learning" },
    ],
    skillBars: [
      { name: "Python", level: "COMFORTABLE", percent: 70 },
      { name: "Machine Learning", level: "LEARNING", percent: 55 },
      { name: "Data Analysis", level: "LEARNING", percent: 60 },
      { name: "Statistics", level: "LEARNING", percent: 50 },
    ],
    achievements: [
      "Delta Batch · Apna College",
      "lexUnveil · Hackathon",
      "Class X 95% · XII 83%",
    ],
  },

  // Loot Rarity options: "Common" | "Uncommon" | "Rare" | "Epic" | "Legendary"
  // Modest learner mastery labels only: "Learning" or "Comfortable" (never "Expert")
  skills: [
    // WEAPONS = Programming languages
    {
      name: "Python",
      category: "Programming Language",
      group: "Weapons",
      rarity: "Legendary",
      mastery: 72,
      masteryLabel: "Comfortable",
      description: "Primary weapon for scripting, data exploration, and ML experiments.",
    },
    {
      name: "C",
      category: "Programming Language",
      group: "Weapons",
      rarity: "Uncommon",
      mastery: 55,
      masteryLabel: "Comfortable",
      description: "Foundational procedural programming and core memory concepts.",
    },
    {
      name: "C++",
      category: "Programming Language",
      group: "Weapons",
      rarity: "Rare",
      mastery: 58,
      masteryLabel: "Comfortable",
      description: "Object-oriented programming and structured problem-solving.",
    },
    {
      name: "Java",
      category: "Programming Language",
      group: "Weapons",
      rarity: "Uncommon",
      mastery: 50,
      masteryLabel: "Learning",
      description: "Core syntax, classes, and foundational software concepts.",
    },

    // GRENADES / ABILITIES = ML algorithms
    {
      name: "Supervised Learning",
      category: "Machine Learning",
      group: "Grenades / Abilities",
      rarity: "Epic",
      mastery: 62,
      masteryLabel: "Learning",
      description: "Training predictive models on labeled datasets.",
    },
    {
      name: "Unsupervised Learning",
      category: "Machine Learning",
      group: "Grenades / Abilities",
      rarity: "Rare",
      mastery: 52,
      masteryLabel: "Learning",
      description: "Discovering hidden patterns and clusters in unlabeled data.",
    },
    {
      name: "Linear Regression",
      category: "Machine Learning",
      group: "Grenades / Abilities",
      rarity: "Rare",
      mastery: 65,
      masteryLabel: "Comfortable",
      description: "Predicting continuous outcomes from feature relationships.",
    },
    {
      name: "Logistic Regression",
      category: "Machine Learning",
      group: "Grenades / Abilities",
      rarity: "Rare",
      mastery: 60,
      masteryLabel: "Learning",
      description: "Binary classification via probability thresholds.",
    },
    {
      name: "KNN",
      category: "Machine Learning",
      group: "Grenades / Abilities",
      rarity: "Uncommon",
      mastery: 58,
      masteryLabel: "Learning",
      description: "Distance-based classification using nearest data neighbors.",
    },
    {
      name: "Decision Trees",
      category: "Machine Learning",
      group: "Grenades / Abilities",
      rarity: "Uncommon",
      mastery: 56,
      masteryLabel: "Learning",
      description: "Interpretable tree splits for classification and regression.",
    },
    {
      name: "Random Forest",
      category: "Machine Learning",
      group: "Grenades / Abilities",
      rarity: "Epic",
      mastery: 54,
      masteryLabel: "Learning",
      description: "Ensemble of decision trees boosting prediction stability.",
    },
    {
      name: "K-Means",
      category: "Machine Learning",
      group: "Grenades / Abilities",
      rarity: "Uncommon",
      mastery: 52,
      masteryLabel: "Learning",
      description: "Centroid-based clustering for unlabeled datasets.",
    },

    // ATTACHMENTS = Python libraries
    {
      name: "NumPy",
      category: "Python Library",
      group: "Attachments",
      rarity: "Rare",
      mastery: 64,
      masteryLabel: "Comfortable",
      description: "High-speed multidimensional arrays and numerical operations.",
    },
    {
      name: "Pandas",
      category: "Python Library",
      group: "Attachments",
      rarity: "Epic",
      mastery: 68,
      masteryLabel: "Comfortable",
      description: "Tabular DataFrames, filtering, cleaning, and analysis.",
    },
    {
      name: "Matplotlib",
      category: "Python Library",
      group: "Attachments",
      rarity: "Uncommon",
      mastery: 58,
      masteryLabel: "Learning",
      description: "Custom charts and visual diagnostics for Python datasets.",
    },
    {
      name: "Seaborn",
      category: "Python Library",
      group: "Attachments",
      rarity: "Uncommon",
      mastery: 56,
      masteryLabel: "Learning",
      description: "Statistical data visualization built on Matplotlib.",
    },

    // PASSIVES = Core concepts
    {
      name: "Statistics",
      category: "Core Concept",
      group: "Passives",
      rarity: "Rare",
      mastery: 62,
      masteryLabel: "Learning",
      description: "Distributions, variance, correlation, and statistical reasoning.",
    },
    {
      name: "Data Analysis",
      category: "Core Concept",
      group: "Passives",
      rarity: "Rare",
      mastery: 64,
      masteryLabel: "Comfortable",
      description: "Inspecting real datasets to extract clear signals and trends.",
    },
    {
      name: "Data Preprocessing",
      category: "Core Concept",
      group: "Passives",
      rarity: "Uncommon",
      mastery: 60,
      masteryLabel: "Learning",
      description: "Cleaning missing values, encoding, and scaling features.",
    },
    {
      name: "ML Fundamentals",
      category: "Core Concept",
      group: "Passives",
      rarity: "Epic",
      mastery: 60,
      masteryLabel: "Learning",
      description: "Train/test splits, generalization, and evaluation metrics.",
    },

    // GEAR = Tools
    {
      name: "Jupyter Notebook",
      category: "Tool",
      group: "Gear",
      rarity: "Rare",
      mastery: 68,
      masteryLabel: "Comfortable",
      description: "Interactive notebooks for Python exploration and ML workflows.",
    },
    {
      name: "Git",
      category: "Tool",
      group: "Gear",
      rarity: "Uncommon",
      mastery: 56,
      masteryLabel: "Learning",
      description: "Tracking code versions, branches, and clean commits.",
    },
    {
      name: "GitHub",
      category: "Tool",
      group: "Gear",
      rarity: "Rare",
      mastery: 60,
      masteryLabel: "Comfortable",
      description: "Hosting repositories and collaborating on hackathon projects.",
    },
    {
      name: "AI Tools",
      category: "Tool",
      group: "Gear",
      rarity: "Common",
      mastery: 62,
      masteryLabel: "Comfortable",
      description: "Using modern AI assistants to learn faster and prototype.",
    },
  ],

  learning: {
    heading: "RANK PUSH",
    subtitle: "What I'm learning",
    highlights: [
      "Building foundational knowledge of Machine Learning algorithms and their applications",
      "Learning data analysis, visualization and preprocessing using Python libraries",
      "Exploring practical applications of AI and Machine Learning",
    ],
    // Status options: "CLEARED" | "IN PROGRESS" | "LOCKED"
    tiers: [
      {
        tier: "TIER I",
        emblemType: "shield",
        segments: 1,
        title: "Data analysis",
        status: "CLEARED",
        description:
          "Learning data analysis and visualization using Python libraries like NumPy, Pandas, Matplotlib, and Seaborn.",
      },
      {
        tier: "TIER II",
        emblemType: "chevron",
        segments: 2,
        title: "Preprocessing",
        status: "IN PROGRESS",
        description:
          "Preparing, cleaning, and structuring raw datasets for consistent machine learning pipelines.",
      },
      {
        tier: "TIER III",
        emblemType: "crown",
        segments: 3,
        title: "Machine learning",
        status: "IN PROGRESS",
        description:
          "Building foundational knowledge of supervised and unsupervised ML algorithms and their applications.",
      },
      {
        tier: "TIER IV",
        emblemType: "diamond",
        segments: 4,
        title: "Real applications",
        status: "LOCKED",
        description:
          "Exploring practical applications of AI and Machine Learning to build real-world tools.",
      },
    ],
  },

  projects: [
    {
      id: "lexunveil",
      title: "lexUnveil",
      subtitle: "Legal Document Platform",
      difficulty: "HACKATHON DROP",
      status: "MISSION COMPLETE",
      liveStatus: "LIVE",
      liveUrl: "https://nyayatech-frontend.vercel.app/",
      previewImage: "/images/lexunveil-preview.png",
      mobilePreviewImage: "/images/lexunveil-mobile.png",
      role: "Contributor",
      projectType: "Hackathon",
      xpReward: "+500 XP",
      description:
        "lexUnveil transforms complex Indian legal documents into simple, human-readable language built during a hackathon.",
      tags: ["Hackathon", "Legal Tech", "Platform"],
      githubUrl: "#", // Replace "#" with your GitHub repository link
      locked: false,
    },
    {
      id: "mission-2",
      title: "CLASSIFIED // COMING SOON",
      subtitle: "Upcoming Mission",
      difficulty: "LOCKED",
      status: "CLASSIFIED",
      description:
        "Placeholder for an upcoming Python and Machine Learning build currently in development.",
      tags: ["Placeholder", "Python / ML"],
      githubUrl: "",
      locked: true,
    },
    {
      id: "mission-3",
      title: "CLASSIFIED // COMING SOON",
      subtitle: "Upcoming Mission",
      difficulty: "LOCKED",
      status: "CLASSIFIED",
      description:
        "Placeholder for a future data analysis and AI application mission.",
      tags: ["Placeholder", "Data Analysis"],
      githubUrl: "",
      locked: true,
    },
  ],

  careerHistory: [
    {
      id: "sviet-btech",
      type: "Education",
      period: "2024 – 2028",
      badge: "IN PROGRESS",
      title: "B.Tech in Computer Science and Design (CSD)",
      organization: "Swami Vivekanand Institute of Engineering and Technology (SVIET)",
      detail: "Expected graduation: 2028",
      isMedal: false,
    },
    {
      id: "class-xii",
      type: "Education",
      period: "Class XII",
      badge: "COMPLETED",
      title: "Higher Secondary (Class XII)",
      organization: "Score: 83%",
      detail: "Academic Milestone",
      isMedal: false,
    },
    {
      id: "class-x",
      type: "Education",
      period: "Class X",
      badge: "COMPLETED",
      title: "Secondary School (Class X)",
      organization: "Score: 95%",
      detail: "Academic Milestone",
      isMedal: false,
    },
    {
      id: "delta-batch",
      type: "Certification",
      period: "Certification",
      badge: "VICTORY",
      title: "Delta Batch",
      organization: "Apna College",
      detail: "Certification Medal",
      isMedal: true,
    },
  ],

  contact: {
    heading: "SQUAD UP?",
    subHeading: "Let's build something meaningful.",
    formTitle: "SEND SQUAD INVITE",
  },

  footer: {
    copyright: "© 2026 Shubham. All rights reserved.",
  },
};
