import fs from "node:fs";
import path from "node:path";
import { AVATAR_PATH, HERO_CUTOUT_PHOTO, siteData } from "@/data";
import { getSkills } from "../../data/skills";
import { getRoadmap } from "../../data/roadmap";
import { SmoothScrollEngine } from "@/components/SmoothScrollEngine";
import { SeamlessBackdrop } from "@/components/SectionBackground";
import { TacticalBackdrop } from "@/components/TacticalBackdrop";
import { TacticalCursor } from "@/components/TacticalCursor";
import { ZoneTransitionOverlay } from "@/components/ZoneTransitionOverlay";
import { DropInIntro } from "@/components/DropInIntro";
import { CommandDeckNavbar } from "@/components/CommandDeckNavbar";
import { SocialRail } from "@/components/SocialRail";
import { ScrollAvatarBridge } from "@/components/ScrollAvatarBridge";
import { HeroLobbySection } from "@/components/HeroLobbySection";
import { ProfileSection } from "@/components/ProfileSection";
import { SkillReactorSection } from "@/components/SkillReactorSection";
import { SeasonPassSection } from "@/components/SeasonPassSection";
import { MissionsSection } from "@/components/MissionsSection";
import { SquadBoardSection } from "@/components/SquadBoardSection";
import { SquadUpSection } from "@/components/SquadUpSection";
import { VictoryFooter } from "@/components/VictoryFooter";
import { TargetPracticeModal } from "@/components/TargetPracticeModal";
import { ResumeDossierModal } from "@/components/ResumeDossierModal";

function resolvePublicAsset(assetPath) {
  if (!assetPath || typeof assetPath !== "string") return false;
  if (!assetPath.startsWith("/")) return true;
  const diskPath = path.join(process.cwd(), "public", assetPath.slice(1));
  return fs.existsSync(diskPath);
}

export default async function HomePage() {
  const hasCustomAvatar = resolvePublicAsset(AVATAR_PATH);
  const hasHeroCutout = resolvePublicAsset(HERO_CUTOUT_PHOTO);
  const hasResume = resolvePublicAsset(siteData.links?.resume || "/resume.pdf");
  const skillsData = await getSkills();
  const roadmapData = await getRoadmap();

  return (
    <>
      <SmoothScrollEngine />
      <SeamlessBackdrop />
      <TacticalBackdrop />
      <TacticalCursor />
      <ZoneTransitionOverlay />
      <DropInIntro hasCustomAvatar={hasCustomAvatar} />
      <CommandDeckNavbar hasCustomAvatar={hasCustomAvatar} />
      <SocialRail />
      <ScrollAvatarBridge
        hasCustomAvatar={hasCustomAvatar}
        customHeroCutout={hasHeroCutout ? HERO_CUTOUT_PHOTO : ""}
      />
      <main id="main-content" className="relative z-10 flex-1">
        <HeroLobbySection
          hasCustomAvatar={hasCustomAvatar}
          customHeroCutout={hasHeroCutout ? HERO_CUTOUT_PHOTO : ""}
          hasResume={hasResume}
        />
        <ProfileSection
          hasCustomAvatar={hasCustomAvatar}
          customHeroCutout={hasHeroCutout ? HERO_CUTOUT_PHOTO : ""}
        />
        <SkillReactorSection
          skillsData={skillsData}
          hasCustomAvatar={hasCustomAvatar}
        />
        <SeasonPassSection
          roadmapData={roadmapData}
          hasCustomAvatar={hasCustomAvatar}
        />
        <MissionsSection />
        <SquadBoardSection />
        <SquadUpSection hasCustomAvatar={hasCustomAvatar} />
      </main>
      <VictoryFooter />
      <TargetPracticeModal />
      <ResumeDossierModal />
    </>
  );
}
