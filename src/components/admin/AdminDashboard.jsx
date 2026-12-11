"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle2,
  Clock,
  Cloud,
  Cpu,
  Database,
  Download,
  Edit3,
  ExternalLink,
  GripVertical,
  ImagePlus,
  LayoutDashboard,
  Loader2,
  Lock,
  LogOut,
  MessageSquare,
  Plus,
  RefreshCw,
  Rocket,
  RotateCcw,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  X,
  XCircle,
} from "lucide-react";
import { mapFallbackMissions } from "@/lib/missionsData";
import { BRANCH_META, flattenFallbackSkills } from "@/lib/skillsData";
import { BOARD_AVATARS, RATING_RANKS } from "@/lib/squadBoardConfig";

const CHAMFER_CARD =
  "polygon(14px 0, 100% 0, 100% calc(100% - 14px), calc(100% - 14px) 100%, 0 100%, 0 14px)";
const CHAMFER_BTN =
  "polygon(8px 0, 100% 0, calc(100% - 8px) 100%, 0 100%)";

const EMPTY_MISSION_FORM = {
  id: "",
  title: "",
  subtitle: "",
  description: "",
  tags: [],
  status: "live",
  liveUrl: "",
  repoUrl: "",
  imageUrl: "",
  imagePublicId: "",
  xp: 500,
};

const EMPTY_SKILL_FORM = {
  id: "",
  name: "",
  branchId: "code",
  icon: "code",
  status: "active",
  tier: "rare",
  progress: 65,
  levelLabel: "",
  focus: "",
  description: "",
  items: [],
};

function formatRelativeTime(iso) {
  if (!iso) return "NONE YET";
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return "NONE YET";
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  return `${diffDays}d ago`;
}

function formatShortDate(iso) {
  if (!iso) return "";
  return String(iso).slice(0, 10);
}

function useCountUpNumber(target, duration = 500) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    const start = performance.now();
    const from = 0;
    const to = Math.max(0, Number(target) || 0);
    let rafId = 0;

    const tick = (now) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setValue(Math.round(from + (to - from) * eased));
      if (p < 1) rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [duration, target]);

  return value;
}

function CountUpStat({ value }) {
  const animated = useCountUpNumber(value);
  return <>{animated}</>;
}

function SkeletonRows({ count = 3 }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading content">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="h-24 animate-pulse border border-[#00f0ff]/15 bg-[#070a18]/75 p-4"
          style={{ clipPath: CHAMFER_CARD }}
        >
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 bg-[#12183a]" />
            <div className="flex-1 space-y-2">
              <div className="h-3.5 w-1/3 bg-[#12183a]" />
              <div className="h-3 w-2/3 bg-[#0e1330]" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function ErrorRetryPanel({ message, onRetry }) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center gap-3 border border-[#ff2e93]/55 bg-[#1b0813]/70 p-6 text-center"
      style={{ clipPath: CHAMFER_CARD }}
    >
      <AlertTriangle className="h-6 w-6 text-[#ff2e93]" aria-hidden="true" />
      <p className="font-mono text-xs font-bold tracking-[0.14em] text-[#ff8ac2] uppercase">
        {message || "FAILED TO LOAD DATA"}
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="font-orbitron inline-flex cursor-pointer items-center gap-2 border border-[#00f0ff]/60 bg-[#070a18] px-4 py-2 text-xs font-bold tracking-wider text-[#00f0ff] uppercase hover:bg-[#00f0ff]/15"
        style={{ clipPath: CHAMFER_BTN }}
      >
        <RefreshCw className="h-3.5 w-3.5" />
        <span>RETRY</span>
      </button>
    </div>
  );
}

export function AdminDashboard({ adminEmail }) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("dashboard"); // "dashboard" | "reviews" | "missions" | "settings"

  // Health, Dashboard stats & Activity
  const [health, setHealth] = useState(null);
  const [healthLoading, setHealthLoading] = useState(true);
  const [healthError, setHealthError] = useState("");

  // Reviews state
  const [reviewFilter, setReviewFilter] = useState("pending");
  const [reviewQuery, setReviewQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [reviews, setReviews] = useState([]);
  const [reviewCounts, setReviewCounts] = useState({
    pending: 0,
    approved: 0,
    rejected: 0,
    total: 0,
  });
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [reviewsError, setReviewsError] = useState("");
  const [selectedReviewIds, setSelectedReviewIds] = useState([]);

  // Missions state
  const [missions, setMissions] = useState([]);
  const [missionsLoading, setMissionsLoading] = useState(true);
  const [missionsError, setMissionsError] = useState("");
  const [importingId, setImportingId] = useState("");
  const [missionDrawerOpen, setMissionDrawerOpen] = useState(false);
  const [missionForm, setMissionForm] = useState(EMPTY_MISSION_FORM);
  const [tagDraft, setTagDraft] = useState("");
  const [missionSaving, setMissionSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [dragOverUpload, setDragOverUpload] = useState(false);
  const [draggedMissionId, setDraggedMissionId] = useState(null);
  const fileInputRef = useRef(null);

  // Skills state
  const [skills, setSkills] = useState([]);
  const [skillsLoading, setSkillsLoading] = useState(true);
  const [skillsError, setSkillsError] = useState("");
  const [skillBranchFilter, setSkillBranchFilter] = useState("all");
  const [importingSkillId, setImportingSkillId] = useState("");
  const [skillDrawerOpen, setSkillDrawerOpen] = useState(false);
  const [skillForm, setSkillForm] = useState(EMPTY_SKILL_FORM);
  const [toolDraft, setToolDraft] = useState("");
  const [skillSaving, setSkillSaving] = useState(false);
  const [draggedSkillId, setDraggedSkillId] = useState(null);

  // About Profile Photo state
  const [profilePhoto, setProfilePhoto] = useState({
    imageUrl: "/avatar.png",
    imagePublicId: "",
    isCustom: false,
  });
  const [profilePhotoLoading, setProfilePhotoLoading] = useState(true);
  const [profileUploading, setProfileUploading] = useState(false);
  const [profileDragOver, setProfileDragOver] = useState(false);
  const profileFileInputRef = useRef(null);

  // Keyboard G -> D/R/M/K/S prefix tracker
  const gPrefixTimeRef = useRef(0);

  // Confirm delete modal
  const [confirmState, setConfirmState] = useState(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  // Toast feedback
  const [toasts, setToasts] = useState([]);
  const pushToast = useCallback((text, tone = "cyan") => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3400);
  }, []);

  const fallbackMissions = useMemo(() => mapFallbackMissions(), []);
  const fallbackSkills = useMemo(() => flattenFallbackSkills(), []);

  // Debounce search query
  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(reviewQuery.trim()), 240);
    return () => clearTimeout(t);
  }, [reviewQuery]);

  // Keyboard shortcuts: G then D/R/M/S
  useEffect(() => {
    const onKeyDown = (e) => {
      const target = e.target;
      if (target && target instanceof HTMLElement) {
        const tag = target.tagName.toLowerCase();
        if (
          tag === "input" ||
          tag === "textarea" ||
          tag === "select" ||
          target.isContentEditable
        ) {
          return;
        }
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const key = e.key.toLowerCase();
      const now = Date.now();
      if (key === "g") {
        gPrefixTimeRef.current = now;
        return;
      }

      if (now - gPrefixTimeRef.current <= 1200) {
        if (key === "d") {
          setActiveTab("dashboard");
          gPrefixTimeRef.current = 0;
        } else if (key === "r") {
          setActiveTab("reviews");
          gPrefixTimeRef.current = 0;
        } else if (key === "m") {
          setActiveTab("missions");
          gPrefixTimeRef.current = 0;
        } else if (key === "k") {
          setActiveTab("skills");
          gPrefixTimeRef.current = 0;
        } else if (key === "s") {
          setActiveTab("settings");
          gPrefixTimeRef.current = 0;
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const fetchHealth = useCallback(async () => {
    setHealthLoading(true);
    setHealthError("");
    try {
      const res = await fetch("/api/admin/health", { cache: "no-store" });
      if (res.status === 401) {
        router.replace("/admin/login");
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Health check failed");
      setHealth(data);
      if (data?.reviewsCounts) {
        setReviewCounts(data.reviewsCounts);
      }
    } catch {
      setHealthError("Could not reach system diagnostics endpoint.");
    } finally {
      setHealthLoading(false);
    }
  }, [router]);

  const fetchReviews = useCallback(
    async (status = reviewFilter, q = debouncedQuery) => {
      setReviewsLoading(true);
      setReviewsError("");
      try {
        const params = new URLSearchParams({ status });
        if (q) params.set("q", q);
        const res = await fetch(`/api/admin/reviews?${params.toString()}`, {
          cache: "no-store",
        });
        if (res.status === 401) {
          router.replace("/admin/login");
          return;
        }
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error || "Could not fetch reviews");
        setReviews(Array.isArray(data.reviews) ? data.reviews : []);
        if (data.counts) setReviewCounts(data.counts);
        setSelectedReviewIds([]);
      } catch (err) {
        setReviewsError(err?.message || "Failed to load reviews queue.");
      } finally {
        setReviewsLoading(false);
      }
    },
    [debouncedQuery, reviewFilter, router]
  );

  const fetchMissions = useCallback(async () => {
    setMissionsLoading(true);
    setMissionsError("");
    try {
      const res = await fetch("/api/admin/missions", { cache: "no-store" });
      if (res.status === 401) {
        router.replace("/admin/login");
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Could not fetch missions");
      setMissions(Array.isArray(data.missions) ? data.missions : []);
    } catch (err) {
      setMissionsError(err?.message || "Failed to load missions registry.");
    } finally {
      setMissionsLoading(false);
    }
  }, [router]);

  const fetchSkills = useCallback(async () => {
    setSkillsLoading(true);
    setSkillsError("");
    try {
      const res = await fetch("/api/admin/skills", { cache: "no-store" });
      if (res.status === 401) {
        router.replace("/admin/login");
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Could not fetch skills");
      setSkills(Array.isArray(data.skills) ? data.skills : []);
    } catch (err) {
      setSkillsError(err?.message || "Failed to load skills reactor.");
    } finally {
      setSkillsLoading(false);
    }
  }, [router]);

  const fetchProfilePhoto = useCallback(async () => {
    setProfilePhotoLoading(true);
    try {
      const res = await fetch("/api/admin/profile", { cache: "no-store" });
      if (res.status === 401) {
        router.replace("/admin/login");
        return;
      }
      const data = await res.json();
      if (res.ok && data?.imageUrl) {
        setProfilePhoto({
          imageUrl: data.imageUrl,
          imagePublicId: data.imagePublicId || "",
          isCustom: Boolean(data.isCustom),
        });
      }
    } catch {
      // Keep current photo preview on transient failure
    } finally {
      setProfilePhotoLoading(false);
    }
  }, [router]);

  useEffect(() => {
    const t = setTimeout(() => {
      fetchHealth();
      fetchMissions();
      fetchSkills();
      fetchProfilePhoto();
    }, 0);
    return () => clearTimeout(t);
  }, [fetchHealth, fetchMissions, fetchProfilePhoto, fetchSkills]);

  useEffect(() => {
    const t = setTimeout(() => {
      fetchReviews(reviewFilter, debouncedQuery);
    }, 0);
    return () => clearTimeout(t);
  }, [debouncedQuery, fetchReviews, reviewFilter]);

  async function handleLogout() {
    await fetch("/api/admin/logout", { method: "POST" }).catch(() => {});
    router.replace("/admin/login");
    router.refresh();
  }

  // About Profile Photo Upload & Reset (Cloudinary portfolio/profile -> MongoDB SiteSetting)
  async function handleProfilePhotoFile(file) {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      pushToast("ONLY JPEG, PNG OR WEBP ALLOWED", "pink");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      pushToast("IMAGE MUST BE UNDER 5 MB", "pink");
      return;
    }

    setProfileUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "portfolio/profile");
      const upRes = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const upData = await upRes.json();
      if (!upRes.ok || !upData?.secure_url) {
        throw new Error(upData?.error || "Upload failed");
      }

      const saveRes = await fetch("/api/admin/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageUrl: upData.secure_url,
          imagePublicId: upData.public_id || "",
        }),
      });
      const saveData = await saveRes.json();
      if (!saveRes.ok) {
        throw new Error(saveData?.error || "Could not save profile photo");
      }

      setProfilePhoto({
        imageUrl: saveData.imageUrl,
        imagePublicId: saveData.imagePublicId || "",
        isCustom: true,
      });
      pushToast("ABOUT PROFILE PHOTO UPDATED", "green");
      fetchHealth();
    } catch (err) {
      pushToast(err?.message || "PROFILE PHOTO UPDATE FAILED", "pink");
    } finally {
      setProfileUploading(false);
    }
  }

  async function handleResetProfilePhoto() {
    setProfileUploading(true);
    try {
      const res = await fetch("/api/admin/profile", { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Reset failed");
      setProfilePhoto({
        imageUrl: data.imageUrl || "/avatar.png",
        imagePublicId: "",
        isCustom: false,
      });
      pushToast("ABOUT PHOTO RESET TO DEFAULT", "cyan");
      fetchHealth();
    } catch (err) {
      pushToast(err?.message || "RESET FAILED", "pink");
    } finally {
      setProfileUploading(false);
    }
  }

  // Review Moderation Actions (optimistic)
  async function handleReviewAction(ids, action) {
    if (!ids || ids.length === 0) return;

    const prevReviews = reviews;
    const prevCounts = reviewCounts;
    const targetStatus =
      action === "approve"
        ? "approved"
        : action === "reject"
        ? "rejected"
        : "pending";

    setReviews((curr) =>
      reviewFilter === "all"
        ? curr.map((r) => (ids.includes(r.id) ? { ...r, status: targetStatus } : r))
        : curr.filter((r) => !ids.includes(r.id))
    );
    setSelectedReviewIds([]);

    try {
      const res = await fetch("/api/admin/reviews", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids, action }),
      });

      if (!res.ok) throw new Error("Update failed");

      const labelMap = {
        approve:
          ids.length > 1
            ? `${ids.length} NOTES APPROVED // LIVE ON BOARD`
            : "NOTE APPROVED // LIVE ON BOARD",
        reject:
          ids.length > 1 ? `${ids.length} NOTES REJECTED` : "NOTE REJECTED",
        pending: "NOTE MOVED TO PENDING // HIDDEN FROM BOARD",
      };
      pushToast(labelMap[action], action === "approve" ? "green" : "cyan");
      fetchReviews(reviewFilter, debouncedQuery);
      fetchHealth();
    } catch {
      setReviews(prevReviews);
      setReviewCounts(prevCounts);
      pushToast("ACTION FAILED // REVERTED", "pink");
    }
  }

  async function executeDeleteReviews(ids) {
    setConfirmBusy(true);
    try {
      const res = await fetch("/api/admin/reviews", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids }),
      });
      if (!res.ok) throw new Error("Delete failed");

      setReviews((curr) => curr.filter((r) => !ids.includes(r.id)));
      setSelectedReviewIds([]);
      setConfirmState(null);
      pushToast(
        ids.length > 1 ? `${ids.length} NOTES DELETED` : "NOTE DELETED",
        "pink"
      );
      fetchReviews(reviewFilter, debouncedQuery);
      fetchHealth();
    } catch {
      pushToast("DELETE FAILED", "pink");
    } finally {
      setConfirmBusy(false);
    }
  }

  // Import Fallback Mission to MongoDB
  async function handleImportFallback(proj, idx) {
    setImportingId(proj.id);
    try {
      const res = await fetch("/api/admin/missions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: proj.title,
          subtitle: proj.subtitle || "",
          description: proj.description,
          tags: Array.isArray(proj.tags) ? proj.tags : [],
          status: proj.locked ? "classified" : "live",
          liveUrl: proj.liveUrl || "",
          repoUrl: proj.githubUrl && proj.githubUrl !== "#" ? proj.githubUrl : "",
          imageUrl: proj.previewImage || "",
          imagePublicId: "",
          xp: Number(proj.xp) || 500,
          order: idx,
          isImport: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Import failed");
      pushToast(`IMPORTED ${proj.title.toUpperCase()} TO DATABASE`, "green");
      await Promise.all([fetchMissions(), fetchHealth()]);
    } catch (err) {
      pushToast(err?.message || "IMPORT FAILED", "pink");
    } finally {
      setImportingId("");
    }
  }

  async function handleImportAllFallbacks() {
    setImportingId("ALL");
    try {
      for (let i = 0; i < fallbackMissions.length; i += 1) {
        const proj = fallbackMissions[i];
        await fetch("/api/admin/missions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: proj.title,
            subtitle: proj.subtitle || "",
            description: proj.description,
            tags: Array.isArray(proj.tags) ? proj.tags : [],
            status: proj.locked ? "classified" : "live",
            liveUrl: proj.liveUrl || "",
            repoUrl: proj.githubUrl && proj.githubUrl !== "#" ? proj.githubUrl : "",
            imageUrl: proj.previewImage || "",
            imagePublicId: "",
            xp: Number(proj.xp) || 500,
            order: i,
            isImport: true,
          }),
        });
      }
      pushToast("ALL FALLBACK MISSIONS IMPORTED", "green");
      await Promise.all([fetchMissions(), fetchHealth()]);
    } catch {
      pushToast("IMPORT ALL FAILED", "pink");
    } finally {
      setImportingId("");
    }
  }

  // Cloudinary Image Upload
  async function handleImageFile(file) {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      pushToast("ONLY JPEG, PNG OR WEBP ALLOWED", "pink");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      pushToast("IMAGE MUST BE UNDER 5 MB", "pink");
      return;
    }

    setUploadingImage(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok || !data?.secure_url) {
        throw new Error(data?.error || "Upload failed");
      }
      setMissionForm((prev) => ({
        ...prev,
        imageUrl: data.secure_url,
        imagePublicId: data.public_id || "",
      }));
      pushToast("IMAGE UPLOADED TO CLOUDINARY", "green");
    } catch (err) {
      pushToast(err?.message || "UPLOAD FAILED", "pink");
    } finally {
      setUploadingImage(false);
    }
  }

  function openAddMission() {
    setMissionForm(EMPTY_MISSION_FORM);
    setTagDraft("");
    setMissionDrawerOpen(true);
  }

  function openEditMission(m) {
    setMissionForm({
      id: m.id,
      title: m.title || "",
      subtitle: m.subtitle || "",
      description: m.description || "",
      tags: Array.isArray(m.tags) ? m.tags : [],
      status: m.status === "classified" ? "classified" : "live",
      liveUrl: m.liveUrl || "",
      repoUrl: m.repoUrl && m.repoUrl !== "#" ? m.repoUrl : "",
      imageUrl: m.imageUrl || "",
      imagePublicId: m.imagePublicId || "",
      xp: Number(m.xp) || 500,
    });
    setTagDraft("");
    setMissionDrawerOpen(true);
  }

  function addTagChip() {
    const clean = tagDraft.trim();
    if (!clean) return;
    setMissionForm((prev) => {
      if (prev.tags.includes(clean) || prev.tags.length >= 8) return prev;
      return { ...prev, tags: [...prev.tags, clean] };
    });
    setTagDraft("");
  }

  async function handleSaveMission(e) {
    e.preventDefault();
    if (missionSaving) return;
    setMissionSaving(true);

    const isEdit = Boolean(missionForm.id);
    try {
      const res = await fetch("/api/admin/missions", {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(isEdit ? { id: missionForm.id } : {}),
          title: missionForm.title,
          subtitle: missionForm.subtitle,
          description: missionForm.description,
          tags: missionForm.tags,
          status: missionForm.status,
          liveUrl: missionForm.liveUrl,
          repoUrl: missionForm.repoUrl,
          imageUrl: missionForm.imageUrl,
          imagePublicId: missionForm.imagePublicId,
          xp: Number(missionForm.xp) || 500,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Failed to save mission");

      setMissionDrawerOpen(false);
      pushToast(isEdit ? "MISSION UPDATED" : "MISSION DEPLOYED", "green");
      fetchMissions();
      fetchHealth();
    } catch (err) {
      pushToast(err?.message || "SAVE FAILED", "pink");
    } finally {
      setMissionSaving(false);
    }
  }

  async function executeDeleteMission(id) {
    setConfirmBusy(true);
    try {
      const res = await fetch(`/api/admin/missions?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Delete failed");

      setConfirmState(null);
      setMissions((prev) => prev.filter((m) => m.id !== id));
      pushToast("MISSION DELETED", "pink");
      fetchHealth();
    } catch {
      pushToast("DELETE FAILED", "pink");
    } finally {
      setConfirmBusy(false);
    }
  }

  async function persistMissionOrder(nextList) {
    const prevList = missions;
    setMissions(nextList);

    try {
      const res = await fetch("/api/admin/missions", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderedIds: nextList.map((m) => m.id) }),
      });
      if (!res.ok) throw new Error("Reorder failed");
      pushToast("MISSION ORDER SAVED", "cyan");
      fetchHealth();
    } catch {
      setMissions(prevList);
      pushToast("ORDER SAVE FAILED", "pink");
    }
  }

  function handleMissionDrop(targetId) {
    if (!draggedMissionId || draggedMissionId === targetId) return;
    const fromIdx = missions.findIndex((m) => m.id === draggedMissionId);
    const toIdx = missions.findIndex((m) => m.id === targetId);
    if (fromIdx === -1 || toIdx === -1) return;

    const copy = [...missions];
    const [moved] = copy.splice(fromIdx, 1);
    copy.splice(toIdx, 0, moved);
    setDraggedMissionId(null);
    persistMissionOrder(copy);
  }

  function moveMissionStep(index, delta) {
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= missions.length) return;
    const copy = [...missions];
    const [moved] = copy.splice(index, 1);
    copy.splice(nextIdx, 0, moved);
    persistMissionOrder(copy);
  }

  // Skills Import & CRUD
  async function handleImportFallbackSkill(sk, idx) {
    setImportingSkillId(sk.slug);
    try {
      const res = await fetch("/api/admin/skills", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: sk.slug,
          name: sk.name,
          branchId: sk.branchId,
          icon: sk.icon,
          status: sk.status,
          tier: sk.tier,
          progress: sk.progress,
          levelLabel: sk.levelLabel,
          focus: sk.focus,
          description: sk.description,
          summary: sk.summary,
          items: sk.items,
          subGroups: sk.subGroups,
          order: idx,
          isImport: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Import failed");
      pushToast(`IMPORTED ${sk.name.toUpperCase()}`, "green");
      await Promise.all([fetchSkills(), fetchHealth()]);
    } catch (err) {
      pushToast(err?.message || "SKILL IMPORT FAILED", "pink");
    } finally {
      setImportingSkillId("");
    }
  }

  async function handleImportAllSkills() {
    setImportingSkillId("ALL");
    try {
      for (let i = 0; i < fallbackSkills.length; i += 1) {
        const sk = fallbackSkills[i];
        await fetch("/api/admin/skills", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            slug: sk.slug,
            name: sk.name,
            branchId: sk.branchId,
            icon: sk.icon,
            status: sk.status,
            tier: sk.tier,
            progress: sk.progress,
            levelLabel: sk.levelLabel,
            focus: sk.focus,
            description: sk.description,
            summary: sk.summary,
            items: sk.items,
            subGroups: sk.subGroups,
            order: i,
            isImport: true,
          }),
        });
      }
      pushToast("ALL FALLBACK SKILLS IMPORTED", "green");
      await Promise.all([fetchSkills(), fetchHealth()]);
    } catch {
      pushToast("SKILL IMPORT ALL FAILED", "pink");
    } finally {
      setImportingSkillId("");
    }
  }

  function openAddSkill() {
    setSkillForm(EMPTY_SKILL_FORM);
    setToolDraft("");
    setSkillDrawerOpen(true);
  }

  function openEditSkill(sk) {
    setSkillForm({
      id: sk.id,
      name: sk.name || "",
      branchId: sk.branchId || "code",
      icon: sk.icon || "code",
      status: sk.status || "active",
      tier: sk.tier || "rare",
      progress: typeof sk.progress === "number" ? sk.progress : 60,
      levelLabel: sk.levelLabel || "",
      focus: sk.focus || "",
      description: sk.description || sk.summary || "",
      items: Array.isArray(sk.items) ? sk.items : [],
    });
    setToolDraft("");
    setSkillDrawerOpen(true);
  }

  function addToolChip() {
    const clean = toolDraft.trim();
    if (!clean) return;
    setSkillForm((prev) => {
      if (prev.items.some((i) => i.name.toLowerCase() === clean.toLowerCase()) || prev.items.length >= 16) {
        return prev;
      }
      return {
        ...prev,
        items: [...prev.items, { name: clean, status: prev.status === "locked" ? "locked" : "active" }],
      };
    });
    setToolDraft("");
  }

  async function handleSaveSkill(e) {
    e.preventDefault();
    if (skillSaving) return;
    setSkillSaving(true);
    const isEdit = Boolean(skillForm.id);

    try {
      const res = await fetch("/api/admin/skills", {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(isEdit ? { id: skillForm.id } : {}),
          name: skillForm.name,
          branchId: skillForm.branchId,
          icon: skillForm.icon,
          status: skillForm.status,
          tier: skillForm.tier,
          progress: Number(skillForm.progress) || 0,
          levelLabel: skillForm.levelLabel,
          focus: skillForm.focus,
          description: skillForm.description,
          summary: skillForm.description,
          items: skillForm.items,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Failed to save skill");

      setSkillDrawerOpen(false);
      pushToast(isEdit ? "SKILL UPDATED" : "SKILL ADDED", "green");
      fetchSkills();
      fetchHealth();
    } catch (err) {
      pushToast(err?.message || "SAVE FAILED", "pink");
    } finally {
      setSkillSaving(false);
    }
  }

  async function executeDeleteSkill(id) {
    setConfirmBusy(true);
    try {
      const res = await fetch(`/api/admin/skills?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Delete failed");

      setConfirmState(null);
      setSkills((prev) => prev.filter((s) => s.id !== id));
      pushToast("SKILL DELETED", "pink");
      fetchHealth();
    } catch {
      pushToast("DELETE FAILED", "pink");
    } finally {
      setConfirmBusy(false);
    }
  }

  async function persistSkillOrder(nextList) {
    const prevList = skills;
    setSkills(nextList);

    try {
      const res = await fetch("/api/admin/skills", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderedIds: nextList.map((s) => s.id) }),
      });
      if (!res.ok) throw new Error("Reorder failed");
      pushToast("SKILL ORDER SAVED", "cyan");
      fetchHealth();
    } catch {
      setSkills(prevList);
      pushToast("ORDER SAVE FAILED", "pink");
    }
  }

  function handleSkillDrop(targetId) {
    if (!draggedSkillId || draggedSkillId === targetId) return;
    const fromIdx = skills.findIndex((s) => s.id === draggedSkillId);
    const toIdx = skills.findIndex((s) => s.id === targetId);
    if (fromIdx === -1 || toIdx === -1) return;

    const copy = [...skills];
    const [moved] = copy.splice(fromIdx, 1);
    copy.splice(toIdx, 0, moved);
    setDraggedSkillId(null);
    persistSkillOrder(copy);
  }

  function moveSkillStep(index, delta) {
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= skills.length) return;
    const copy = [...skills];
    const [moved] = copy.splice(index, 1);
    copy.splice(nextIdx, 0, moved);
    persistSkillOrder(copy);
  }

  const allSelected = useMemo(
    () =>
      reviews.length > 0 &&
      reviews.every((r) => selectedReviewIds.includes(r.id)),
    [reviews, selectedReviewIds]
  );

  function toggleSelectAll() {
    if (allSelected) setSelectedReviewIds([]);
    else setSelectedReviewIds(reviews.map((r) => r.id));
  }

  function toggleSelectOne(id) {
    setSelectedReviewIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  const pendingCount = reviewCounts.pending || 0;
  const approvedCount = reviewCounts.approved || 0;
  const rejectedCount = reviewCounts.rejected || 0;
  const dbMissionsCount = health?.missionsCount ?? missions.length;

  const navItems = [
    { id: "dashboard", label: "DASHBOARD", shortLabel: "Home", icon: LayoutDashboard, badge: null },
    { id: "reviews", label: "REVIEWS", shortLabel: "Reviews", icon: MessageSquare, badge: pendingCount },
    { id: "missions", label: "MISSIONS", shortLabel: "Missions", icon: Rocket, badge: missions.length || null },
    { id: "skills", label: "SKILLS", shortLabel: "Skills", icon: Cpu, badge: skills.length || null },
    { id: "settings", label: "SETTINGS", shortLabel: "Settings", icon: Settings, badge: null },
  ];

  const displayedFallbackSkills =
    skillBranchFilter === "all"
      ? fallbackSkills
      : fallbackSkills.filter((s) => s.branchId === skillBranchFilter);

  const displayedDbSkills =
    skillBranchFilter === "all"
      ? skills
      : skills.filter((s) => s.branchId === skillBranchFilter);

  return (
    <div className="min-h-screen bg-[#05060f] text-[#eaf6ff]">
      {/* Aligned Sticky Header */}
      <header className="sticky top-0 z-30 border-b border-[#00f0ff]/25 bg-[#070a18]/92 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center border border-[#00f0ff]/55 bg-[#05060f] text-[#00f0ff]">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h1 className="font-display text-base font-bold tracking-[0.14em] text-[#eaf6ff] uppercase italic sm:text-lg">
                COMMAND CENTER
              </h1>
              <p className="font-mono text-[10px] tracking-[0.16em] text-[#8a96b8] uppercase">
                OPERATOR // {adminEmail}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
            <span
              title="Keyboard navigation"
              className="hidden border border-white/10 bg-[#05060f] px-2 py-1 font-mono text-[10px] tracking-wider text-[#8a96b8] xl:inline-block"
            >
              G → D/R/M/K/S
            </span>

            <button
              type="button"
              onClick={() => {
                setActiveTab("reviews");
                setReviewFilter("pending");
              }}
              className={`font-orbitron inline-flex cursor-pointer items-center gap-2 border px-3 py-1.5 text-[11px] font-extrabold tracking-[0.16em] uppercase transition-colors ${
                pendingCount > 0
                  ? "animate-pulse border-[#ff2e93]/80 bg-[#ff2e93]/14 text-[#ff8ac2]"
                  : "border-[#00f0ff]/35 bg-[#090d26] text-[#9fb2d4]"
              }`}
              style={{ clipPath: CHAMFER_BTN }}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  pendingCount > 0 ? "bg-[#ff2e93]" : "bg-[#8a96b8]"
                }`}
              />
              <span>PENDING: {pendingCount}</span>
            </button>

            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-orbitron inline-flex items-center gap-1.5 border border-[#00f0ff]/40 bg-[#090d26] px-3 py-1.5 text-[11px] font-bold tracking-[0.14em] text-[#00f0ff] uppercase transition-colors hover:border-[#00f0ff] hover:bg-[#00f0ff]/12"
              style={{ clipPath: CHAMFER_BTN }}
            >
              <span className="hidden sm:inline">VIEW SITE</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>

            <button
              type="button"
              onClick={() => {
                fetchHealth();
                fetchReviews(reviewFilter, debouncedQuery);
                fetchMissions();
                fetchSkills();
                fetchProfilePhoto();
                pushToast("SYNCED COMMAND CENTER", "cyan");
              }}
              aria-label="Refresh dashboard data"
              className="inline-flex cursor-pointer items-center justify-center border border-[#00f0ff]/30 bg-[#090d26] p-2 text-[#8a96b8] transition-colors hover:border-[#00f0ff] hover:text-[#00f0ff]"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Full-Height Centered Shell (240px Sticky Left Sidebar + Main Workspace) */}
      <div className="mx-auto flex max-w-[1280px] flex-col gap-6 px-4 py-6 pb-24 sm:px-6 lg:flex-row lg:gap-8 lg:px-8 lg:py-8">
        {/* Desktop Sticky Left Sidebar (240px) */}
        <aside className="hidden lg:flex lg:w-[240px] lg:shrink-0 lg:sticky lg:top-[84px] lg:self-start lg:flex-col">
          <div
            className="flex flex-col justify-between border border-[#00f0ff]/25 bg-[#070a18]/92 p-3 backdrop-blur-md"
            style={{ clipPath: CHAMFER_CARD }}
          >
            <nav aria-label="Admin sections" className="space-y-1.5">
              {navItems.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`font-orbitron flex w-full cursor-pointer items-center justify-between gap-2 border px-3.5 py-2.5 text-[11px] font-bold tracking-[0.14em] uppercase transition-colors ${
                      active
                        ? "border-[#00f0ff]/85 bg-[#00f0ff]/14 text-[#00f0ff]"
                        : "border-transparent bg-[#05060f]/60 text-[#8a96b8] hover:border-[#00f0ff]/30 hover:text-[#eaf6ff]"
                    }`}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{tab.label}</span>
                    </span>
                    {tab.badge !== null && (
                      <span
                        className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${
                          tab.id === "reviews" && pendingCount > 0
                            ? "bg-[#ff2e93]/25 text-[#ff8ac2]"
                            : "bg-[#05060f] text-[#cbd5f5]"
                        }`}
                      >
                        {tab.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="mt-4 border-t border-[#00f0ff]/15 pt-3">
              <button
                type="button"
                onClick={handleLogout}
                className="font-orbitron flex w-full cursor-pointer items-center justify-center gap-2 border border-[#ff2e93]/45 bg-[#ff2e93]/10 px-3 py-2 text-[11px] font-bold tracking-[0.16em] text-[#ff8ac2] uppercase transition-colors hover:border-[#ff2e93] hover:bg-[#ff2e93]/20"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>LOGOUT</span>
              </button>
            </div>
          </div>
        </aside>

        {/* Main Workspace Panel */}
        <main className="min-w-0 flex-1 space-y-6">
          {/* ==================== TAB 1: DASHBOARD ==================== */}
          {activeTab === "dashboard" && (
            <div className="space-y-6">
              {healthError ? (
                <ErrorRetryPanel message={healthError} onRetry={fetchHealth} />
              ) : healthLoading && !health ? (
                <SkeletonRows count={3} />
              ) : (
                <>
                  {/* Row of 4 Count-Up Stat Cards */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab("reviews");
                        setReviewFilter("pending");
                      }}
                      className={`group cursor-pointer border bg-[#070a18]/92 p-5 text-left transition-transform duration-150 hover:-translate-y-0.5 ${
                        pendingCount > 0
                          ? "border-[#ff2e93]/75 shadow-[0_0_24px_-10px_rgba(255,46,147,0.45)]"
                          : "border-[#ff2e93]/35 hover:border-[#ff2e93]/70"
                      }`}
                      style={{ clipPath: CHAMFER_CARD }}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#ff8ac2] uppercase">
                          PENDING REVIEWS
                        </span>
                        <span
                          className={`h-2.5 w-2.5 rounded-full bg-[#ff2e93] ${
                            pendingCount > 0 ? "animate-pulse" : "opacity-40"
                          }`}
                        />
                      </div>
                      <p className="font-orbitron mt-3 text-3xl font-black tabular-nums text-[#ff2e93]">
                        <CountUpStat value={pendingCount} />
                      </p>
                      <p className="mt-1 font-rajdhani text-xs text-[#8a96b8] group-hover:text-[#cbd5f5]">
                        Click to inspect moderation queue →
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab("reviews");
                        setReviewFilter("approved");
                      }}
                      className="group cursor-pointer border border-[#19f5b0]/35 bg-[#070a18]/92 p-5 text-left transition-transform duration-150 hover:-translate-y-0.5 hover:border-[#19f5b0]/75"
                      style={{ clipPath: CHAMFER_CARD }}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#19f5b0] uppercase">
                          APPROVED REVIEWS
                        </span>
                        <CheckCircle2 className="h-4 w-4 text-[#19f5b0]" />
                      </div>
                      <p className="font-orbitron mt-3 text-3xl font-black tabular-nums text-[#19f5b0]">
                        <CountUpStat value={approvedCount} />
                      </p>
                      <p className="mt-1 font-rajdhani text-xs text-[#8a96b8] group-hover:text-[#cbd5f5]">
                        Visible live on public Squad Board
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab("reviews");
                        setReviewFilter("rejected");
                      }}
                      className="group cursor-pointer border border-[#8a96b8]/30 bg-[#070a18]/92 p-5 text-left transition-transform duration-150 hover:-translate-y-0.5 hover:border-[#ff2e93]/55"
                      style={{ clipPath: CHAMFER_CARD }}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#8a96b8] uppercase">
                          REJECTED
                        </span>
                        <XCircle className="h-4 w-4 text-[#8a96b8]" />
                      </div>
                      <p className="font-orbitron mt-3 text-3xl font-black tabular-nums text-[#cbd5f5]">
                        <CountUpStat value={rejectedCount} />
                      </p>
                      <p className="mt-1 font-rajdhani text-xs text-[#8a96b8] group-hover:text-[#cbd5f5]">
                        Hidden from public visitors
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab("missions")}
                      className="group cursor-pointer border border-[#00f0ff]/35 bg-[#070a18]/92 p-5 text-left transition-transform duration-150 hover:-translate-y-0.5 hover:border-[#00f0ff]/75"
                      style={{ clipPath: CHAMFER_CARD }}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[10px] font-bold tracking-[0.18em] text-[#00f0ff] uppercase">
                          MISSIONS (IN DB)
                        </span>
                        <Rocket className="h-4 w-4 text-[#00f0ff]" />
                      </div>
                      <p className="font-orbitron mt-3 text-3xl font-black tabular-nums text-[#00f0ff]">
                        <CountUpStat value={dbMissionsCount} />
                      </p>
                      <p className="mt-1 font-rajdhani text-xs text-[#8a96b8] group-hover:text-[#cbd5f5]">
                        {dbMissionsCount === 0
                          ? "Serving fallback LexUnveil data"
                          : "Serving live projects from MongoDB"}
                      </p>
                    </button>
                  </div>

                  {/* Row 2: System Status + Quick Actions */}
                  <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                    {/* SYSTEM STATUS Card */}
                    <div
                      className="border border-[#00f0ff]/25 bg-[#070a18]/92 p-5"
                      style={{ clipPath: CHAMFER_CARD }}
                    >
                      <div className="flex items-center gap-2 border-b border-[#00f0ff]/15 pb-3">
                        <Activity className="h-4 w-4 text-[#00f0ff]" />
                        <h2 className="font-orbitron text-xs font-extrabold tracking-[0.18em] text-[#eaf6ff] uppercase">
                          SYSTEM STATUS
                        </h2>
                      </div>

                      <div className="mt-4 space-y-3">
                        <div className="flex items-center justify-between border border-white/10 bg-[#05060f] px-3.5 py-2.5">
                          <span className="inline-flex items-center gap-2 font-mono text-xs text-[#cbd5f5]">
                            <Database className="h-4 w-4 text-[#00f0ff]" />
                            <span>MONGODB ATLAS</span>
                          </span>
                          <span
                            className={`border px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                              health?.dbConnected
                                ? "border-[#19f5b0]/60 bg-[#19f5b0]/12 text-[#19f5b0]"
                                : "border-[#ff2e93]/60 bg-[#ff2e93]/12 text-[#ff8ac2]"
                            }`}
                          >
                            {health?.dbConnected ? "CONNECTED" : "OFFLINE"}
                          </span>
                        </div>

                        <div className="flex items-center justify-between border border-white/10 bg-[#05060f] px-3.5 py-2.5">
                          <span className="inline-flex items-center gap-2 font-mono text-xs text-[#cbd5f5]">
                            <Cloud className="h-4 w-4 text-[#8b5cf6]" />
                            <span>CLOUDINARY CDN</span>
                          </span>
                          <span
                            className={`border px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                              health?.cloudinaryConnected
                                ? "border-[#19f5b0]/60 bg-[#19f5b0]/12 text-[#19f5b0]"
                                : "border-[#ff2e93]/60 bg-[#ff2e93]/12 text-[#ff8ac2]"
                            }`}
                          >
                            {health?.cloudinaryConnected ? "CONNECTED" : "OFFLINE"}
                          </span>
                        </div>

                        <div className="flex items-center justify-between border border-white/10 bg-[#05060f] px-3.5 py-2.5">
                          <span className="inline-flex items-center gap-2 font-mono text-xs text-[#cbd5f5]">
                            <Clock className="h-4 w-4 text-[#ffd54a]" />
                            <span>LAST REVIEW RECEIVED</span>
                          </span>
                          <span className="font-mono text-xs font-bold text-[#eaf6ff]">
                            {formatRelativeTime(health?.lastReviewAt)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* QUICK ACTIONS Card */}
                    <div
                      className="border border-[#00f0ff]/25 bg-[#070a18]/92 p-5"
                      style={{ clipPath: CHAMFER_CARD }}
                    >
                      <div className="flex items-center gap-2 border-b border-[#00f0ff]/15 pb-3">
                        <Sparkles className="h-4 w-4 text-[#8b5cf6]" />
                        <h2 className="font-orbitron text-xs font-extrabold tracking-[0.18em] text-[#eaf6ff] uppercase">
                          QUICK ACTIONS
                        </h2>
                      </div>

                      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveTab("reviews");
                            setReviewFilter("pending");
                          }}
                          className="font-orbitron flex min-h-[46px] cursor-pointer items-center justify-center gap-2 border border-[#ff2e93]/65 bg-[#ff2e93]/14 px-3 py-2.5 text-[11px] font-bold tracking-wider text-[#ff8ac2] uppercase transition-colors hover:bg-[#ff2e93]/24"
                          style={{ clipPath: CHAMFER_BTN }}
                        >
                          <MessageSquare className="h-4 w-4" />
                          <span>Review pending notes</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setActiveTab("missions");
                            openAddMission();
                          }}
                          className="font-orbitron flex min-h-[46px] cursor-pointer items-center justify-center gap-2 bg-gradient-to-r from-[#00f0ff] via-[#38bdf8] to-[#8b5cf6] px-3 py-2.5 text-[11px] font-black tracking-wider text-[#05060f] uppercase transition-transform hover:brightness-110"
                          style={{ clipPath: CHAMFER_BTN }}
                        >
                          <Plus className="h-4 w-4" />
                          <span>Add mission</span>
                        </button>

                        <a
                          href="/"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-orbitron flex min-h-[46px] items-center justify-center gap-2 border border-[#00f0ff]/45 bg-[#05060f] px-3 py-2.5 text-[11px] font-bold tracking-wider text-[#00f0ff] uppercase transition-colors hover:bg-[#00f0ff]/12"
                          style={{ clipPath: CHAMFER_BTN }}
                        >
                          <ExternalLink className="h-4 w-4" />
                          <span>Open live site</span>
                        </a>

                        <a
                          href="/#board"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-orbitron flex min-h-[46px] items-center justify-center gap-2 border border-[#8b5cf6]/55 bg-[#05060f] px-3 py-2.5 text-[11px] font-bold tracking-wider text-[#c4b5fd] uppercase transition-colors hover:bg-[#8b5cf6]/16"
                          style={{ clipPath: CHAMFER_BTN }}
                        >
                          <ExternalLink className="h-4 w-4" />
                          <span>Open Squad Board</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => setActiveTab("settings")}
                          className="font-orbitron flex min-h-[46px] cursor-pointer items-center justify-center gap-2 border border-[#19f5b0]/55 bg-[#05060f] px-3 py-2.5 text-[11px] font-bold tracking-wider text-[#19f5b0] uppercase transition-colors hover:bg-[#19f5b0]/12 sm:col-span-2"
                          style={{ clipPath: CHAMFER_BTN }}
                        >
                          <ImagePlus className="h-4 w-4" />
                          <span>Change About Profile Photo</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Row 3: RECENT ACTIVITY Feed */}
                  <div
                    className="border border-[#00f0ff]/25 bg-[#070a18]/92 p-5"
                    style={{ clipPath: CHAMFER_CARD }}
                  >
                    <div className="flex items-center justify-between border-b border-[#00f0ff]/15 pb-3">
                      <h2 className="font-orbitron text-xs font-extrabold tracking-[0.18em] text-[#eaf6ff] uppercase">
                        RECENT ACTIVITY
                      </h2>
                      <span className="font-mono text-[10px] text-[#8a96b8] uppercase">
                        LAST 5 EVENTS
                      </span>
                    </div>

                    {!health?.recentActivity || health.recentActivity.length === 0 ? (
                      <p className="py-6 text-center font-rajdhani text-sm text-[#8a96b8]">
                        No recorded activity yet. Submit a review or import/edit a mission to see telemetry events here.
                      </p>
                    ) : (
                      <ul className="mt-3 divide-y divide-white/5">
                        {health.recentActivity.map((ev) => (
                          <li
                            key={ev.id}
                            className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                className={`h-2 w-2 shrink-0 rounded-full ${
                                  ev.type.includes("approved") || ev.type.includes("created") || ev.type.includes("imported")
                                    ? "bg-[#19f5b0]"
                                    : ev.type.includes("rejected") || ev.type.includes("deleted")
                                    ? "bg-[#ff2e93]"
                                    : "bg-[#00f0ff]"
                                }`}
                              />
                              <span className="truncate font-rajdhani text-sm font-medium text-[#cbd5f5]">
                                {ev.text}
                              </span>
                            </div>
                            <span className="font-mono text-[10px] text-[#8a96b8] shrink-0">
                              {formatRelativeTime(ev.createdAt)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          {/* ==================== TAB 2: REVIEWS ==================== */}
          {activeTab === "reviews" && (
            <div className="space-y-4">
              {/* Filter Tabs & Search */}
              <div
                className="border border-[#00f0ff]/25 bg-[#070a18]/92 p-4"
                style={{ clipPath: CHAMFER_CARD }}
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-wrap gap-2">
                    {[
                      { id: "pending", label: "PENDING", count: pendingCount },
                      { id: "approved", label: "APPROVED", count: approvedCount },
                      { id: "rejected", label: "REJECTED", count: rejectedCount },
                    ].map((f) => {
                      const isCurr = reviewFilter === f.id;
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setReviewFilter(f.id)}
                          className={`font-orbitron cursor-pointer border px-3 py-2 text-[11px] font-bold tracking-[0.14em] uppercase transition-colors ${
                            isCurr
                              ? "border-[#00f0ff] bg-[#00f0ff]/16 text-[#00f0ff]"
                              : "border-[#8a96b8]/25 bg-[#05060f] text-[#8a96b8] hover:border-[#00f0ff]/45 hover:text-[#eaf6ff]"
                          }`}
                          style={{ clipPath: CHAMFER_BTN }}
                        >
                          {f.label} ({f.count})
                        </button>
                      );
                    })}
                  </div>

                  <div className="relative w-full sm:w-64">
                    <Search
                      className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#8a96b8]"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={reviewQuery}
                      onChange={(e) => setReviewQuery(e.target.value)}
                      placeholder="Search name or message..."
                      className="w-full border border-[#00f0ff]/30 bg-[#05060f] py-2 pr-3 pl-9 font-rajdhani text-sm font-medium text-[#eaf6ff] placeholder-[#8a96b8]/60 focus:border-[#00f0ff] focus:outline-none"
                    />
                  </div>
                </div>

                {/* Bulk Selection Action Bar */}
                {reviews.length > 0 && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[#00f0ff]/15 pt-3">
                    <label className="inline-flex cursor-pointer items-center gap-2 font-mono text-xs text-[#cbd5f5]">
                      <input
                        type="checkbox"
                        checked={allSelected}
                        onChange={toggleSelectAll}
                        className="h-4 w-4 accent-[#00f0ff]"
                      />
                      <span>
                        {selectedReviewIds.length > 0
                          ? `${selectedReviewIds.length} selected`
                          : "Select all"}
                      </span>
                    </label>

                    {selectedReviewIds.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            handleReviewAction(selectedReviewIds, "approve")
                          }
                          className="font-orbitron cursor-pointer border border-[#19f5b0]/65 bg-[#19f5b0]/15 px-3 py-1.5 text-[10px] font-bold tracking-wider text-[#19f5b0] uppercase hover:bg-[#19f5b0]/25"
                        >
                          Approve Selected
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleReviewAction(selectedReviewIds, "reject")
                          }
                          className="font-orbitron cursor-pointer border border-[#ff2e93]/65 bg-[#ff2e93]/15 px-3 py-1.5 text-[10px] font-bold tracking-wider text-[#ff8ac2] uppercase hover:bg-[#ff2e93]/25"
                        >
                          Reject Selected
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmState({
                              type: "reviews",
                              ids: selectedReviewIds,
                              label: `${selectedReviewIds.length} selected review(s)`,
                            })
                          }
                          className="font-orbitron cursor-pointer border border-white/20 bg-[#05060f] px-3 py-1.5 text-[10px] font-bold tracking-wider text-[#cbd5f5] uppercase hover:border-[#ff2e93] hover:text-[#ff8ac2]"
                        >
                          Delete Selected
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Reviews Cards List / Skeleton / Helpful Empty State */}
              {reviewsError ? (
                <ErrorRetryPanel
                  message={reviewsError}
                  onRetry={() => fetchReviews(reviewFilter, debouncedQuery)}
                />
              ) : reviewsLoading ? (
                <SkeletonRows count={3} />
              ) : reviews.length === 0 ? (
                <div
                  className="flex min-h-[240px] flex-col items-center justify-center border border-dashed border-[#00f0ff]/35 bg-[#070a18]/80 p-8 text-center"
                  style={{ clipPath: CHAMFER_CARD }}
                >
                  <p className="font-orbitron text-sm font-extrabold tracking-[0.16em] text-[#eaf6ff] uppercase sm:text-base">
                    {reviewFilter === "pending"
                      ? "NO PENDING NOTES // YOU'RE ALL CAUGHT UP"
                      : `NO ${reviewFilter.toUpperCase()} REVIEWS`}
                  </p>
                  <p className="mt-2 max-w-md font-rajdhani text-sm text-[#9aa8c8]">
                    {reviewQuery
                      ? "No notes match your search filter."
                      : "Post a test note on the public Squad Board to try the flow."}
                  </p>
                  {!reviewQuery && (
                    <a
                      href="/#board"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-orbitron mt-4 inline-flex items-center gap-2 border border-[#00f0ff]/60 bg-[#00f0ff]/12 px-4 py-2 text-xs font-bold tracking-wider text-[#00f0ff] uppercase hover:bg-[#00f0ff]/22"
                      style={{ clipPath: CHAMFER_BTN }}
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>OPEN SQUAD BOARD</span>
                    </a>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  {reviews.map((review) => {
                    const preset =
                      BOARD_AVATARS.find((a) => a.id === review.avatar) ||
                      BOARD_AVATARS[0];
                    const checked = selectedReviewIds.includes(review.id);

                    return (
                      <article
                        key={review.id}
                        className="border border-[#00f0ff]/25 bg-[#070a18]/92 p-4 transition-colors hover:border-[#00f0ff]/55"
                        style={{ clipPath: CHAMFER_CARD }}
                      >
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                          <div className="flex items-start gap-3">
                            <input
                              type="checkbox"
                              aria-label={`Select review by ${review.name}`}
                              checked={checked}
                              onChange={() => toggleSelectOne(review.id)}
                              className="mt-1 h-4 w-4 shrink-0 accent-[#00f0ff]"
                            />

                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className="inline-block h-2.5 w-2.5 rounded-full"
                                  style={{ backgroundColor: preset.accent }}
                                />
                                <h3 className="font-orbitron text-sm font-bold text-[#eaf6ff] uppercase">
                                  {review.name}
                                </h3>
                                {review.role && (
                                  <span className="font-rajdhani text-xs font-semibold text-[#8a96b8]">
                                    ({review.role})
                                  </span>
                                )}
                                <span
                                  className={`border px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                                    review.status === "approved"
                                      ? "border-[#19f5b0]/50 bg-[#19f5b0]/12 text-[#19f5b0]"
                                      : review.status === "rejected"
                                      ? "border-[#ff2e93]/50 bg-[#ff2e93]/12 text-[#ff8ac2]"
                                      : "border-[#00f0ff]/50 bg-[#00f0ff]/12 text-[#00f0ff]"
                                  }`}
                                >
                                  {review.status}
                                </span>
                              </div>

                              <div className="mt-1.5 flex flex-wrap items-center gap-3">
                                <div className="flex items-center gap-1">
                                  {Array.from({ length: 5 }).map((_, i) => (
                                    <Star
                                      key={i}
                                      className="h-3.5 w-3.5"
                                      fill={i < review.rating ? "#ffd54a" : "none"}
                                      stroke={
                                        i < review.rating ? "#ffd54a" : "#4b5575"
                                      }
                                    />
                                  ))}
                                  <span className="ml-1 font-mono text-[10px] font-bold text-[#ffd54a]">
                                    {RATING_RANKS[review.rating] || "GOLD"}
                                  </span>
                                </div>
                                <span className="font-mono text-[10px] text-[#8a96b8]">
                                  {formatShortDate(review.createdAt)}
                                </span>
                              </div>

                              <p className="mt-2 font-rajdhani text-base leading-relaxed text-[#cbd5f5]">
                                {review.message}
                              </p>
                            </div>
                          </div>

                          {/* Large Mobile-Friendly Action Buttons */}
                          <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0 sm:flex-wrap sm:items-center">
                            {review.status !== "approved" && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleReviewAction([review.id], "approve")
                                }
                                className="font-orbitron inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 border border-[#19f5b0]/70 bg-[#19f5b0]/14 px-3.5 py-2 text-[11px] font-bold tracking-wider text-[#19f5b0] uppercase transition-colors hover:bg-[#19f5b0]/28"
                                style={{ clipPath: CHAMFER_BTN }}
                              >
                                <Check className="h-4 w-4" />
                                <span>APPROVE</span>
                              </button>
                            )}

                            {review.status !== "rejected" && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleReviewAction([review.id], "reject")
                                }
                                className="font-orbitron inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 border border-[#ff2e93]/70 bg-[#ff2e93]/14 px-3.5 py-2 text-[11px] font-bold tracking-wider text-[#ff8ac2] uppercase transition-colors hover:bg-[#ff2e93]/28"
                                style={{ clipPath: CHAMFER_BTN }}
                              >
                                <XCircle className="h-4 w-4" />
                                <span>REJECT</span>
                              </button>
                            )}

                            {review.status !== "pending" && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleReviewAction([review.id], "pending")
                                }
                                title="Un-approve / Move back to pending"
                                className="font-orbitron inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 border border-[#8b5cf6]/65 bg-[#8b5cf6]/15 px-3.5 py-2 text-[11px] font-bold tracking-wider text-[#c4b5fd] uppercase transition-colors hover:bg-[#8b5cf6]/28"
                                style={{ clipPath: CHAMFER_BTN }}
                              >
                                <RotateCcw className="h-3.5 w-3.5" />
                                <span>UN-APPROVE</span>
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() =>
                                setConfirmState({
                                  type: "reviews",
                                  ids: [review.id],
                                  label: `review by "${review.name}"`,
                                })
                              }
                              aria-label={`Delete review by ${review.name}`}
                              className="inline-flex min-h-[42px] cursor-pointer items-center justify-center border border-white/15 bg-[#05060f] px-3 text-[#8a96b8] transition-colors hover:border-[#ff2e93] hover:text-[#ff2e93]"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ==================== TAB 3: MISSIONS ==================== */}
          {activeTab === "missions" && (
            <div className="space-y-4">
              <div
                className="flex flex-wrap items-center justify-between gap-3 border border-[#00f0ff]/25 bg-[#070a18]/92 p-4"
                style={{ clipPath: CHAMFER_CARD }}
              >
                <div>
                  <h2 className="font-orbitron text-sm font-bold tracking-[0.16em] text-[#eaf6ff] uppercase">
                    MISSIONS REGISTRY ({missions.length})
                  </h2>
                  <p className="font-rajdhani text-sm text-[#8a96b8]">
                    {missions.length === 0
                      ? "Showing public fallback projects below. Import into MongoDB to edit, reorder, or upload custom art."
                      : "Drag rows (or use arrows on mobile) to reorder live portfolio projects."}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {missions.length === 0 && !missionsLoading && (
                    <button
                      type="button"
                      disabled={importingId === "ALL"}
                      onClick={handleImportAllFallbacks}
                      className="font-orbitron inline-flex cursor-pointer items-center gap-2 border border-[#ffd54a]/70 bg-[#ffd54a]/12 px-3.5 py-2 text-xs font-bold tracking-wider text-[#ffd54a] uppercase hover:bg-[#ffd54a]/22 disabled:opacity-60"
                      style={{ clipPath: CHAMFER_BTN }}
                    >
                      {importingId === "ALL" ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Download className="h-3.5 w-3.5" />
                      )}
                      <span>IMPORT ALL</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={openAddMission}
                    className="font-orbitron inline-flex cursor-pointer items-center gap-2 bg-gradient-to-r from-[#00f0ff] via-[#38bdf8] to-[#8b5cf6] px-4 py-2 text-xs font-black tracking-[0.16em] text-[#05060f] uppercase transition-transform hover:brightness-110"
                    style={{ clipPath: CHAMFER_BTN }}
                  >
                    <Plus className="h-4 w-4" />
                    <span>ADD MISSION</span>
                  </button>
                </div>
              </div>

              {missionsError ? (
                <ErrorRetryPanel message={missionsError} onRetry={fetchMissions} />
              ) : missionsLoading ? (
                <SkeletonRows count={3} />
              ) : missions.length === 0 ? (
                /* Fallback Rows with IMPORT TO DATABASE / IMPORT buttons */
                <div className="space-y-3">
                  {fallbackMissions.map((proj, idx) => {
                    const isPrimary = !proj.locked;
                    const busy = importingId === proj.id || importingId === "ALL";
                    return (
                      <div
                        key={proj.id}
                        className="flex flex-col gap-4 border border-[#ffd54a]/45 bg-[#070a18]/92 p-4 sm:flex-row sm:items-center sm:justify-between"
                        style={{ clipPath: CHAMFER_CARD }}
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div className="relative h-16 w-24 shrink-0 overflow-hidden border border-[#ffd54a]/35 bg-[#05060f]">
                            {isPrimary && proj.previewImage ? (
                              <Image
                                src={proj.previewImage}
                                alt={proj.title}
                                fill
                                sizes="96px"
                                className="object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-[#8b5cf6]">
                                <Lock className="h-5 w-5" />
                              </div>
                            )}
                          </div>

                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="border border-[#ffd54a]/75 bg-[#ffd54a]/15 px-2 py-0.5 font-mono text-[10px] font-bold text-[#ffd54a] uppercase">
                                FALLBACK // NOT IN DATABASE
                              </span>
                              <span
                                className={`border px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                                  isPrimary
                                    ? "border-[#19f5b0]/55 bg-[#19f5b0]/12 text-[#19f5b0]"
                                    : "border-[#8b5cf6]/55 bg-[#8b5cf6]/12 text-[#c4b5fd]"
                                }`}
                              >
                                {isPrimary ? "LIVE" : "CLASSIFIED"}
                              </span>
                            </div>

                            <h3 className="font-orbitron mt-1.5 truncate text-sm font-bold text-[#eaf6ff] uppercase">
                              {proj.title}
                            </h3>
                            <p className="truncate font-rajdhani text-sm text-[#9fb2d4]">
                              {proj.subtitle || proj.description}
                            </p>
                            <div className="mt-1.5 flex flex-wrap gap-1.5">
                              {(proj.tags || []).map((tag) => (
                                <span
                                  key={tag}
                                  className="border border-white/10 bg-[#05060f] px-2 py-0.5 font-mono text-[10px] text-[#8a96b8]"
                                >
                                  {tag}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleImportFallback(proj, idx)}
                          className={`font-orbitron inline-flex min-h-[42px] shrink-0 cursor-pointer items-center justify-center gap-2 px-4 py-2 text-xs font-black tracking-wider uppercase transition-transform disabled:opacity-60 ${
                            isPrimary
                              ? "bg-gradient-to-r from-[#ffd54a] to-[#00f0ff] text-[#05060f] hover:brightness-110"
                              : "border border-[#ffd54a]/60 bg-[#ffd54a]/12 text-[#ffd54a] hover:bg-[#ffd54a]/22"
                          }`}
                          style={{ clipPath: CHAMFER_BTN }}
                        >
                          {busy ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Download className="h-4 w-4" />
                          )}
                          <span>
                            {isPrimary ? "IMPORT TO DATABASE" : "IMPORT"}
                          </span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : (
                /* Editable & Reorderable DB Mission Rows */
                <div className="space-y-3">
                  {missions.map((mission, idx) => (
                    <div
                      key={mission.id}
                      draggable
                      onDragStart={() => setDraggedMissionId(mission.id)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => handleMissionDrop(mission.id)}
                      onDragEnd={() => setDraggedMissionId(null)}
                      className={`flex flex-col gap-4 border bg-[#070a18]/92 p-4 transition-all sm:flex-row sm:items-center sm:justify-between ${
                        draggedMissionId === mission.id
                          ? "border-[#00f0ff] opacity-60"
                          : "border-[#00f0ff]/25 hover:border-[#00f0ff]/60"
                      }`}
                      style={{ clipPath: CHAMFER_CARD }}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          title="Drag to reorder"
                          className="hidden cursor-grab text-[#8a96b8] hover:text-[#00f0ff] sm:inline-flex"
                        >
                          <GripVertical className="h-5 w-5" />
                        </span>

                        <div className="relative h-16 w-24 shrink-0 overflow-hidden border border-[#00f0ff]/30 bg-[#05060f]">
                          {mission.imageUrl ? (
                            <Image
                              src={mission.imageUrl}
                              alt={mission.title}
                              fill
                              sizes="96px"
                              className="object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center font-mono text-[10px] text-[#8a96b8]">
                              {mission.status === "classified" ? "LOCKED" : "NO IMG"}
                            </div>
                          )}
                        </div>

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-bold text-[#00f0ff]">
                              0{idx + 1}
                            </span>
                            <h3 className="font-orbitron truncate text-sm font-bold text-[#eaf6ff] uppercase">
                              {mission.title}
                            </h3>
                            <span
                              className={`border px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                                mission.status === "live"
                                  ? "border-[#19f5b0]/55 bg-[#19f5b0]/12 text-[#19f5b0]"
                                  : "border-[#8b5cf6]/55 bg-[#8b5cf6]/12 text-[#c4b5fd]"
                              }`}
                            >
                              {mission.status}
                            </span>
                            <span className="font-mono text-[10px] text-[#ffd54a]">
                              +{mission.xp} XP
                            </span>
                          </div>
                          {mission.subtitle && (
                            <p className="truncate font-rajdhani text-sm font-semibold text-[#9fb2d4]">
                              {mission.subtitle}
                            </p>
                          )}
                          <div className="mt-1 flex flex-wrap gap-1.5">
                            {(mission.tags || []).map((tag) => (
                              <span
                                key={tag}
                                className="border border-white/10 bg-[#05060f] px-2 py-0.5 font-mono text-[10px] text-[#8a96b8]"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
                        <button
                          type="button"
                          onClick={() => moveMissionStep(idx, -1)}
                          disabled={idx === 0}
                          aria-label="Move up"
                          className="min-h-[38px] min-w-[38px] cursor-pointer border border-white/15 bg-[#05060f] p-2 text-[#8a96b8] hover:border-[#00f0ff] hover:text-[#00f0ff] disabled:opacity-30"
                        >
                          <ArrowUp className="mx-auto h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveMissionStep(idx, 1)}
                          disabled={idx === missions.length - 1}
                          aria-label="Move down"
                          className="min-h-[38px] min-w-[38px] cursor-pointer border border-white/15 bg-[#05060f] p-2 text-[#8a96b8] hover:border-[#00f0ff] hover:text-[#00f0ff] disabled:opacity-30"
                        >
                          <ArrowDown className="mx-auto h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditMission(mission)}
                          aria-label={`Edit ${mission.title}`}
                          className="min-h-[38px] min-w-[38px] cursor-pointer border border-[#00f0ff]/45 bg-[#00f0ff]/10 p-2 text-[#00f0ff] hover:bg-[#00f0ff]/20"
                        >
                          <Edit3 className="mx-auto h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmState({
                              type: "mission",
                              id: mission.id,
                              label: mission.title,
                            })
                          }
                          aria-label={`Delete ${mission.title}`}
                          className="min-h-[38px] min-w-[38px] cursor-pointer border border-white/15 bg-[#05060f] p-2 text-[#8a96b8] hover:border-[#ff2e93] hover:text-[#ff2e93]"
                        >
                          <Trash2 className="mx-auto h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ==================== TAB 4: SKILLS ==================== */}
          {activeTab === "skills" && (
            <div className="space-y-4">
              <div
                className="flex flex-col gap-3 border border-[#00f0ff]/25 bg-[#070a18]/92 p-4 sm:flex-row sm:items-center sm:justify-between"
                style={{ clipPath: CHAMFER_CARD }}
              >
                <div>
                  <h2 className="font-orbitron text-sm font-bold tracking-[0.16em] text-[#eaf6ff] uppercase">
                    SKILLS REACTOR ({skills.length})
                  </h2>
                  <p className="font-rajdhani text-sm text-[#8a96b8]">
                    {skills.length === 0
                      ? "Showing public fallback Skill Reactor groups. Import into MongoDB to customize skills and tools live."
                      : "Manage Skill Reactor branches, progress percentages, tiers, and equipped tools."}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {skills.length === 0 && !skillsLoading && (
                    <button
                      type="button"
                      disabled={importingSkillId === "ALL"}
                      onClick={handleImportAllSkills}
                      className="font-orbitron inline-flex cursor-pointer items-center gap-2 border border-[#ffd54a]/70 bg-[#ffd54a]/12 px-3.5 py-2 text-xs font-bold tracking-wider text-[#ffd54a] uppercase hover:bg-[#ffd54a]/22 disabled:opacity-60"
                      style={{ clipPath: CHAMFER_BTN }}
                    >
                      {importingSkillId === "ALL" ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Download className="h-3.5 w-3.5" />
                      )}
                      <span>IMPORT ALL</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={openAddSkill}
                    className="font-orbitron inline-flex cursor-pointer items-center gap-2 bg-gradient-to-r from-[#00f0ff] via-[#38bdf8] to-[#8b5cf6] px-4 py-2 text-xs font-black tracking-[0.16em] text-[#05060f] uppercase transition-transform hover:brightness-110"
                    style={{ clipPath: CHAMFER_BTN }}
                  >
                    <Plus className="h-4 w-4" />
                    <span>ADD SKILL</span>
                  </button>
                </div>
              </div>

              {/* Branch Filter Strip */}
              <div className="flex flex-wrap gap-2">
                {[
                  { id: "all", label: "ALL BRANCHES" },
                  { id: "code", label: "CODE" },
                  { id: "data-ai", label: "DATA & AI" },
                  { id: "creative", label: "CREATIVE" },
                ].map((bf) => (
                  <button
                    key={bf.id}
                    type="button"
                    onClick={() => setSkillBranchFilter(bf.id)}
                    className={`font-orbitron cursor-pointer border px-3 py-1.5 text-[10px] font-bold tracking-[0.14em] uppercase transition-colors ${
                      skillBranchFilter === bf.id
                        ? "border-[#00f0ff] bg-[#00f0ff]/16 text-[#00f0ff]"
                        : "border-[#8a96b8]/25 bg-[#05060f] text-[#8a96b8] hover:border-[#00f0ff]/45 hover:text-[#eaf6ff]"
                    }`}
                    style={{ clipPath: CHAMFER_BTN }}
                  >
                    {bf.label}
                  </button>
                ))}
              </div>

              {skillsError ? (
                <ErrorRetryPanel message={skillsError} onRetry={fetchSkills} />
              ) : skillsLoading ? (
                <SkeletonRows count={3} />
              ) : skills.length === 0 ? (
                <div className="space-y-3">
                  {displayedFallbackSkills.map((sk, idx) => {
                    const busy =
                      importingSkillId === sk.slug || importingSkillId === "ALL";
                    return (
                      <div
                        key={sk.id}
                        className="flex flex-col gap-3 border border-[#ffd54a]/45 bg-[#070a18]/92 p-4 sm:flex-row sm:items-center sm:justify-between"
                        style={{ clipPath: CHAMFER_CARD }}
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="border border-[#ffd54a]/75 bg-[#ffd54a]/15 px-2 py-0.5 font-mono text-[10px] font-bold text-[#ffd54a] uppercase">
                              FALLBACK // NOT IN DATABASE
                            </span>
                            <span className="border border-[#00f0ff]/45 bg-[#00f0ff]/10 px-2 py-0.5 font-mono text-[10px] font-bold text-[#00f0ff] uppercase">
                              {sk.branchTitle}
                            </span>
                            <span className="border border-white/15 bg-[#05060f] px-2 py-0.5 font-mono text-[10px] text-[#cbd5f5] uppercase">
                              {sk.status} • {sk.progress}%
                            </span>
                          </div>
                          <h3 className="font-orbitron mt-1.5 text-sm font-bold text-[#eaf6ff] uppercase">
                            {sk.name}
                          </h3>
                          <p className="font-rajdhani text-sm text-[#9fb2d4]">
                            {sk.description || sk.summary}
                          </p>
                        </div>

                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleImportFallbackSkill(sk, idx)}
                          className="font-orbitron inline-flex min-h-[40px] shrink-0 cursor-pointer items-center justify-center gap-2 border border-[#ffd54a]/65 bg-[#ffd54a]/14 px-4 py-2 text-xs font-bold tracking-wider text-[#ffd54a] uppercase hover:bg-[#ffd54a]/24 disabled:opacity-60"
                          style={{ clipPath: CHAMFER_BTN }}
                        >
                          {busy ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Download className="h-4 w-4" />
                          )}
                          <span>IMPORT</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : displayedDbSkills.length === 0 ? (
                <div className="border border-dashed border-[#00f0ff]/30 bg-[#070a18]/75 p-6 text-center font-mono text-xs text-[#8a96b8] uppercase">
                  NO SKILLS IN THIS BRANCH YET
                </div>
              ) : (
                <div className="space-y-3">
                  {displayedDbSkills.map((sk) => {
                    const globalIdx = skills.findIndex((s) => s.id === sk.id);
                    return (
                      <div
                        key={sk.id}
                        draggable={skillBranchFilter === "all"}
                        onDragStart={() => setDraggedSkillId(sk.id)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => handleSkillDrop(sk.id)}
                        onDragEnd={() => setDraggedSkillId(null)}
                        className={`flex flex-col gap-3 border bg-[#070a18]/92 p-4 transition-all sm:flex-row sm:items-center sm:justify-between ${
                          draggedSkillId === sk.id
                            ? "border-[#00f0ff] opacity-60"
                            : "border-[#00f0ff]/25 hover:border-[#00f0ff]/60"
                        }`}
                        style={{ clipPath: CHAMFER_CARD }}
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          {skillBranchFilter === "all" && (
                            <span
                              title="Drag to reorder"
                              className="mt-1 hidden cursor-grab text-[#8a96b8] hover:text-[#00f0ff] sm:inline-flex"
                            >
                              <GripVertical className="h-5 w-5" />
                            </span>
                          )}
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="border border-[#00f0ff]/45 bg-[#00f0ff]/10 px-2 py-0.5 font-mono text-[10px] font-bold text-[#00f0ff] uppercase">
                                {sk.branchTitle}
                              </span>
                              <span
                                className={`border px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                                  sk.status === "active"
                                    ? "border-[#19f5b0]/55 bg-[#19f5b0]/12 text-[#19f5b0]"
                                    : sk.status === "learning"
                                    ? "border-[#8b5cf6]/55 bg-[#8b5cf6]/12 text-[#c4b5fd]"
                                    : "border-white/20 bg-[#05060f] text-[#8a96b8]"
                                }`}
                              >
                                {sk.status} • {sk.progress}%
                              </span>
                              <span className="border border-[#ffd54a]/45 bg-[#ffd54a]/10 px-2 py-0.5 font-mono text-[10px] font-bold text-[#ffd54a] uppercase">
                                {sk.tier}
                              </span>
                            </div>

                            <h3 className="font-orbitron mt-1.5 truncate text-sm font-bold text-[#eaf6ff] uppercase">
                              {sk.name}
                            </h3>
                            <p className="font-rajdhani text-sm text-[#9fb2d4]">
                              {sk.description || sk.summary}
                            </p>

                            {sk.items && sk.items.length > 0 && (
                              <div className="mt-1.5 flex flex-wrap gap-1.5">
                                {sk.items.map((tool) => (
                                  <span
                                    key={tool.name}
                                    className="border border-white/10 bg-[#05060f] px-2 py-0.5 font-mono text-[10px] text-[#8a96b8]"
                                  >
                                    {tool.name}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
                          {skillBranchFilter === "all" && (
                            <>
                              <button
                                type="button"
                                onClick={() => moveSkillStep(globalIdx, -1)}
                                disabled={globalIdx <= 0}
                                aria-label="Move skill up"
                                className="min-h-[38px] min-w-[38px] cursor-pointer border border-white/15 bg-[#05060f] p-2 text-[#8a96b8] hover:border-[#00f0ff] hover:text-[#00f0ff] disabled:opacity-30"
                              >
                                <ArrowUp className="mx-auto h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => moveSkillStep(globalIdx, 1)}
                                disabled={globalIdx >= skills.length - 1}
                                aria-label="Move skill down"
                                className="min-h-[38px] min-w-[38px] cursor-pointer border border-white/15 bg-[#05060f] p-2 text-[#8a96b8] hover:border-[#00f0ff] hover:text-[#00f0ff] disabled:opacity-30"
                              >
                                <ArrowDown className="mx-auto h-4 w-4" />
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => openEditSkill(sk)}
                            aria-label={`Edit ${sk.name}`}
                            className="min-h-[38px] min-w-[38px] cursor-pointer border border-[#00f0ff]/45 bg-[#00f0ff]/10 p-2 text-[#00f0ff] hover:bg-[#00f0ff]/20"
                          >
                            <Edit3 className="mx-auto h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmState({
                                type: "skill",
                                id: sk.id,
                                label: sk.name,
                              })
                            }
                            aria-label={`Delete ${sk.name}`}
                            className="min-h-[38px] min-w-[38px] cursor-pointer border border-white/15 bg-[#05060f] p-2 text-[#8a96b8] hover:border-[#ff2e93] hover:text-[#ff2e93]"
                          >
                            <Trash2 className="mx-auto h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ==================== TAB 5: SETTINGS ==================== */}
          {activeTab === "settings" && (
            <div className="space-y-6">
              {/* ABOUT SECTION PROFILE PHOTO MANAGER */}
              <div
                className="border border-[#00f0ff]/30 bg-[#070a18]/92 p-5"
                style={{ clipPath: CHAMFER_CARD }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#00f0ff]/15 pb-3">
                  <div className="flex items-center gap-2">
                    <ImagePlus className="h-4 w-4 text-[#00f0ff]" />
                    <h2 className="font-orbitron text-sm font-bold tracking-[0.16em] text-[#eaf6ff] uppercase">
                      ABOUT SECTION PROFILE PHOTO
                    </h2>
                  </div>
                  <span
                    className={`border px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                      profilePhoto.isCustom
                        ? "border-[#19f5b0]/60 bg-[#19f5b0]/12 text-[#19f5b0]"
                        : "border-[#00f0ff]/45 bg-[#00f0ff]/10 text-[#00f0ff]"
                    }`}
                  >
                    {profilePhoto.isCustom ? "CUSTOM UPLOAD" : "DEFAULT PHOTO"}
                  </span>
                </div>

                <div className="mt-4 flex flex-col gap-5 sm:flex-row sm:items-center">
                  {/* Live Hologram Pod Preview */}
                  <div className="relative mx-auto h-40 w-40 shrink-0 overflow-hidden border border-[#00f0ff]/40 bg-[#05060f] shadow-[0_0_24px_rgba(0,240,255,0.18)] sm:mx-0">
                    {profilePhotoLoading ? (
                      <div className="h-full w-full animate-pulse bg-[#101634]" />
                    ) : (
                      <Image
                        src={profilePhoto.imageUrl || "/avatar.png"}
                        alt="About section profile preview"
                        fill
                        sizes="160px"
                        className="object-cover object-[50%_18%]"
                      />
                    )}
                  </div>

                  {/* Upload Controls + Reset */}
                  <div className="flex-1 space-y-3">
                    <p className="font-rajdhani text-sm leading-relaxed text-[#cbd5f5]">
                      Upload any portrait (JPEG, PNG, or WebP up to 5 MB). It updates the Hologram Spawn Pod in the public <strong>02 // PLAYER PROFILE</strong> section immediately via Cloudinary.
                    </p>

                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        setProfileDragOver(true);
                      }}
                      onDragLeave={() => setProfileDragOver(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setProfileDragOver(false);
                        const f = e.dataTransfer.files?.[0];
                        if (f) handleProfilePhotoFile(f);
                      }}
                      className={`flex flex-wrap items-center gap-3 border border-dashed p-3.5 transition-colors ${
                        profileDragOver
                          ? "border-[#00f0ff] bg-[#00f0ff]/12"
                          : "border-[#00f0ff]/35 bg-[#05060f]"
                      }`}
                    >
                      <button
                        type="button"
                        disabled={profileUploading}
                        onClick={() => profileFileInputRef.current?.click()}
                        className="font-orbitron inline-flex min-h-[40px] cursor-pointer items-center gap-2 bg-gradient-to-r from-[#00f0ff] via-[#38bdf8] to-[#8b5cf6] px-4 py-2 text-xs font-black tracking-wider text-[#05060f] uppercase transition-transform hover:brightness-110 disabled:opacity-60"
                        style={{ clipPath: CHAMFER_BTN }}
                      >
                        {profileUploading ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <ImagePlus className="h-4 w-4" />
                        )}
                        <span>
                          {profileUploading ? "UPLOADING..." : "UPLOAD NEW PHOTO"}
                        </span>
                      </button>

                      {profilePhoto.isCustom && (
                        <button
                          type="button"
                          disabled={profileUploading}
                          onClick={handleResetProfilePhoto}
                          className="font-orbitron inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 border border-[#ff2e93]/60 bg-[#ff2e93]/12 px-3.5 py-2 text-[11px] font-bold tracking-wider text-[#ff8ac2] uppercase hover:bg-[#ff2e93]/24 disabled:opacity-60"
                          style={{ clipPath: CHAMFER_BTN }}
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>RESET TO DEFAULT</span>
                        </button>
                      )}

                      <span className="font-mono text-[10px] text-[#8a96b8] uppercase">
                        OR DRAG & DROP IMAGE HERE
                      </span>

                      <input
                        ref={profileFileInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) handleProfilePhotoFile(f);
                          e.target.value = "";
                        }}
                        className="hidden"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Health Checks & Collection Counts */}
              <div
                className="border border-[#00f0ff]/25 bg-[#070a18]/92 p-5"
                style={{ clipPath: CHAMFER_CARD }}
              >
                <div className="flex items-center justify-between border-b border-[#00f0ff]/15 pb-3">
                  <div className="flex items-center gap-2">
                    <Activity className="h-4 w-4 text-[#00f0ff]" />
                    <h2 className="font-orbitron text-sm font-bold tracking-[0.16em] text-[#eaf6ff] uppercase">
                      HEALTH CHECKS & COUNTS
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={fetchHealth}
                    disabled={healthLoading}
                    className="font-orbitron inline-flex cursor-pointer items-center gap-1.5 border border-[#00f0ff]/55 bg-[#00f0ff]/12 px-3 py-1.5 text-[11px] font-bold tracking-wider text-[#00f0ff] uppercase hover:bg-[#00f0ff]/22 disabled:opacity-60"
                    style={{ clipPath: CHAMFER_BTN }}
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${healthLoading ? "animate-spin" : ""}`}
                    />
                    <span>RUN CHECK</span>
                  </button>
                </div>

                {healthError ? (
                  <div className="mt-4">
                    <ErrorRetryPanel message={healthError} onRetry={fetchHealth} />
                  </div>
                ) : (
                  <>
                    <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="border border-white/10 bg-[#05060f] p-4">
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-2 font-orbitron text-xs font-bold tracking-wider uppercase">
                            <Database className="h-4 w-4 text-[#00f0ff]" />
                            MONGODB ATLAS
                          </span>
                          <span
                            className={`border px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                              health?.dbConnected
                                ? "border-[#19f5b0]/60 bg-[#19f5b0]/12 text-[#19f5b0]"
                                : "border-[#ff2e93]/60 bg-[#ff2e93]/12 text-[#ff8ac2]"
                            }`}
                          >
                            {health?.dbConnected ? "CONNECTED" : "OFFLINE"}
                          </span>
                        </div>
                        <p className="mt-2 font-rajdhani text-sm text-[#8a96b8]">
                          Collections: reviews, missions, activity
                        </p>
                      </div>

                      <div className="border border-white/10 bg-[#05060f] p-4">
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-2 font-orbitron text-xs font-bold tracking-wider uppercase">
                            <Cloud className="h-4 w-4 text-[#8b5cf6]" />
                            CLOUDINARY CDN
                          </span>
                          <span
                            className={`border px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                              health?.cloudinaryConnected
                                ? "border-[#19f5b0]/60 bg-[#19f5b0]/12 text-[#19f5b0]"
                                : "border-[#ff2e93]/60 bg-[#ff2e93]/12 text-[#ff8ac2]"
                            }`}
                          >
                            {health?.cloudinaryConnected ? "CONNECTED" : "OFFLINE"}
                          </span>
                        </div>
                        <p className="mt-2 font-rajdhani text-sm text-[#8a96b8]">
                          Signed uploads → portfolio/missions
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                      {[
                        { label: "PENDING", value: pendingCount, color: "#ff2e93" },
                        { label: "APPROVED", value: approvedCount, color: "#19f5b0" },
                        { label: "REJECTED", value: rejectedCount, color: "#9aa8c8" },
                        { label: "MISSIONS", value: health?.missionsCount ?? 0, color: "#00f0ff" },
                        { label: "SKILLS", value: health?.skillsCount ?? 0, color: "#a78bfa" },
                        { label: "ACTIVITY", value: health?.activityCount ?? 0, color: "#ffd54a" },
                      ].map((stat) => (
                        <div
                          key={stat.label}
                          className="border border-white/10 bg-[#05060f] p-3 text-center"
                        >
                          <span
                            className="font-orbitron block text-xl font-black tabular-nums"
                            style={{ color: stat.color }}
                          >
                            {stat.value}
                          </span>
                          <span className="font-mono text-[10px] tracking-wider text-[#8a96b8] uppercase">
                            {stat.label}
                          </span>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>

              {/* Read-Only Env Var Status List (Names only, NEVER values) */}
              <div
                className="border border-[#00f0ff]/25 bg-[#070a18]/92 p-5"
                style={{ clipPath: CHAMFER_CARD }}
              >
                <div className="flex items-center justify-between border-b border-[#00f0ff]/15 pb-3">
                  <h2 className="font-orbitron text-sm font-bold tracking-[0.16em] text-[#eaf6ff] uppercase">
                    ENVIRONMENT VARIABLES
                  </h2>
                  <span className="font-mono text-[10px] text-[#8a96b8] uppercase">
                    NAMES ONLY // READ-ONLY
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {(health?.envStatus || []).map((env) => (
                    <div
                      key={env.key}
                      className="flex items-center justify-between border border-white/10 bg-[#05060f] px-3 py-2"
                    >
                      <code className="font-mono text-xs text-[#cbd5f5]">
                        {env.key}
                      </code>
                      <span
                        className={`border px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                          env.present
                            ? "border-[#19f5b0]/55 bg-[#19f5b0]/12 text-[#19f5b0]"
                            : "border-[#ff2e93]/55 bg-[#ff2e93]/12 text-[#ff8ac2]"
                        }`}
                      >
                        {env.present ? "SET" : "MISSING"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Logout Card */}
              <div
                className="flex flex-wrap items-center justify-between gap-4 border border-[#ff2e93]/35 bg-[#070a18]/92 p-5"
                style={{ clipPath: CHAMFER_CARD }}
              >
                <div>
                  <h2 className="font-orbitron text-sm font-bold tracking-[0.14em] text-[#eaf6ff] uppercase">
                    OPERATOR SESSION
                  </h2>
                  <p className="font-rajdhani text-sm text-[#8a96b8]">
                    Signed in as {adminEmail}. End your session before leaving a shared device.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="font-orbitron inline-flex min-h-[42px] cursor-pointer items-center gap-2 border border-[#ff2e93] bg-[#ff2e93]/15 px-5 py-2 text-xs font-bold tracking-[0.16em] text-[#ff8ac2] uppercase hover:bg-[#ff2e93] hover:text-white"
                  style={{ clipPath: CHAMFER_BTN }}
                >
                  <LogOut className="h-4 w-4" />
                  <span>LOGOUT</span>
                </button>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* ==================== MOBILE BOTTOM TAB BAR (< lg) ==================== */}
      <nav
        aria-label="Mobile admin navigation"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-[#00f0ff]/35 bg-[#070a18]/95 backdrop-blur-xl lg:hidden"
      >
        {navItems.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`relative flex min-h-[58px] cursor-pointer flex-col items-center justify-center gap-1 px-1 py-2 text-[10px] font-bold tracking-wider uppercase transition-colors ${
                active ? "text-[#00f0ff]" : "text-[#8a96b8]"
              }`}
            >
              <div className="relative">
                <Icon className="h-5 w-5" aria-hidden="true" />
                {tab.id === "reviews" && pendingCount > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#ff2e93] px-1 font-mono text-[9px] font-bold text-white">
                    {pendingCount}
                  </span>
                )}
              </div>
              <span className="font-orbitron text-[9px]">{tab.shortLabel}</span>
            </button>
          );
        })}
      </nav>

      {/* ==================== SLIDE-OVER ADD / EDIT MISSION DRAWER ==================== */}
      {missionDrawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={missionForm.id ? "Edit mission" : "Add new mission"}
          className="fixed inset-0 z-50 flex justify-end bg-[#02030a]/80 backdrop-blur-sm"
        >
          <div className="flex h-full w-full max-w-2xl flex-col overflow-y-auto border-l border-[#00f0ff]/45 bg-[#070a18] p-5 shadow-2xl sm:p-6">
            <div className="flex items-center justify-between border-b border-[#00f0ff]/20 pb-3">
              <h2 className="font-orbitron text-sm font-extrabold tracking-[0.16em] text-[#00f0ff] uppercase">
                {missionForm.id ? "EDIT MISSION" : "DEPLOY NEW MISSION"}
              </h2>
              <button
                type="button"
                onClick={() => setMissionDrawerOpen(false)}
                aria-label="Close slide-over"
                className="cursor-pointer p-1.5 text-[#8a96b8] hover:text-[#eaf6ff]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Live Card Preview Inside Slide-Over */}
            <div className="mt-4 border border-[#8b5cf6]/40 bg-[#05060f] p-3.5" style={{ clipPath: CHAMFER_CARD }}>
              <p className="mb-2 font-mono text-[10px] font-bold tracking-[0.18em] text-[#8b5cf6] uppercase">
                LIVE CARD PREVIEW
              </p>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="relative h-24 w-full shrink-0 overflow-hidden border border-[#00f0ff]/35 bg-[#070a18] sm:w-40">
                  {missionForm.imageUrl ? (
                    <Image
                      src={missionForm.imageUrl}
                      alt="Preview"
                      fill
                      sizes="160px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center font-mono text-[10px] text-[#8a96b8]">
                      NO PREVIEW IMAGE
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`border px-2 py-0.5 font-mono text-[9px] font-bold uppercase ${
                        missionForm.status === "live"
                          ? "border-[#19f5b0]/55 bg-[#19f5b0]/12 text-[#19f5b0]"
                          : "border-[#8b5cf6]/55 bg-[#8b5cf6]/12 text-[#c4b5fd]"
                      }`}
                    >
                      {missionForm.status}
                    </span>
                    <span className="font-mono text-[10px] font-bold text-[#ffd54a]">
                      +{Number(missionForm.xp) || 500} XP
                    </span>
                  </div>
                  <h3 className="font-orbitron mt-1 truncate text-base font-extrabold text-[#00f0ff] uppercase">
                    {missionForm.title || "MISSION TITLE"}
                  </h3>
                  <p className="truncate font-mono text-[10px] text-[#9fb2d4] uppercase">
                    {missionForm.subtitle || "SUBTITLE"}
                  </p>
                  <p className="mt-1 line-clamp-2 font-rajdhani text-xs text-[#cbd5f5]">
                    {missionForm.description || "Mission briefing will appear here."}
                  </p>
                </div>
              </div>
            </div>

            <form onSubmit={handleSaveMission} className="mt-5 space-y-4 pb-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="font-orbitron mb-1 block text-[10px] font-bold tracking-wider text-[#cbd5f5] uppercase">
                    TITLE *
                  </label>
                  <input
                    required
                    maxLength={80}
                    value={missionForm.title}
                    onChange={(e) =>
                      setMissionForm((p) => ({ ...p, title: e.target.value }))
                    }
                    className="w-full border border-[#00f0ff]/30 bg-[#05060f] px-3 py-2 font-rajdhani text-sm font-semibold text-[#eaf6ff] focus:border-[#00f0ff] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="font-orbitron mb-1 block text-[10px] font-bold tracking-wider text-[#cbd5f5] uppercase">
                    SUBTITLE
                  </label>
                  <input
                    maxLength={120}
                    value={missionForm.subtitle}
                    onChange={(e) =>
                      setMissionForm((p) => ({ ...p, subtitle: e.target.value }))
                    }
                    className="w-full border border-[#00f0ff]/30 bg-[#05060f] px-3 py-2 font-rajdhani text-sm font-semibold text-[#eaf6ff] focus:border-[#00f0ff] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="font-orbitron mb-1 block text-[10px] font-bold tracking-wider text-[#cbd5f5] uppercase">
                  DESCRIPTION *
                </label>
                <textarea
                  required
                  rows={3}
                  maxLength={500}
                  value={missionForm.description}
                  onChange={(e) =>
                    setMissionForm((p) => ({ ...p, description: e.target.value }))
                  }
                  className="w-full resize-none border border-[#00f0ff]/30 bg-[#05060f] px-3 py-2 font-rajdhani text-sm font-medium text-[#eaf6ff] focus:border-[#00f0ff] focus:outline-none"
                />
              </div>

              {/* Tags Chip Input */}
              <div>
                <label className="font-orbitron mb-1 block text-[10px] font-bold tracking-wider text-[#cbd5f5] uppercase">
                  TAGS (PRESS ENTER TO ADD)
                </label>
                <div className="flex gap-2">
                  <input
                    value={tagDraft}
                    onChange={(e) => setTagDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addTagChip();
                      }
                    }}
                    placeholder="e.g. Python, ML, Legal Tech"
                    className="flex-1 border border-[#00f0ff]/30 bg-[#05060f] px-3 py-2 font-rajdhani text-sm text-[#eaf6ff] focus:border-[#00f0ff] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={addTagChip}
                    className="cursor-pointer border border-[#00f0ff]/55 bg-[#00f0ff]/12 px-3 py-2 font-mono text-xs font-bold text-[#00f0ff]"
                  >
                    ADD
                  </button>
                </div>
                {missionForm.tags.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {missionForm.tags.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1 border border-[#8b5cf6]/55 bg-[#8b5cf6]/15 px-2.5 py-0.5 font-mono text-xs text-[#eaf6ff]"
                      >
                        {tag}
                        <button
                          type="button"
                          onClick={() =>
                            setMissionForm((p) => ({
                              ...p,
                              tags: p.tags.filter((t) => t !== tag),
                            }))
                          }
                          aria-label={`Remove ${tag}`}
                          className="cursor-pointer text-[#8a96b8] hover:text-[#ff2e93]"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="font-orbitron mb-1 block text-[10px] font-bold tracking-wider text-[#cbd5f5] uppercase">
                    STATUS
                  </label>
                  <select
                    value={missionForm.status}
                    onChange={(e) =>
                      setMissionForm((p) => ({ ...p, status: e.target.value }))
                    }
                    className="w-full border border-[#00f0ff]/30 bg-[#05060f] px-3 py-2 font-rajdhani text-sm font-semibold text-[#eaf6ff] focus:border-[#00f0ff] focus:outline-none"
                  >
                    <option value="live">LIVE</option>
                    <option value="classified">CLASSIFIED</option>
                  </select>
                </div>

                <div>
                  <label className="font-orbitron mb-1 block text-[10px] font-bold tracking-wider text-[#cbd5f5] uppercase">
                    XP REWARD
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100000}
                    value={missionForm.xp}
                    onChange={(e) =>
                      setMissionForm((p) => ({ ...p, xp: e.target.value }))
                    }
                    className="w-full border border-[#00f0ff]/30 bg-[#05060f] px-3 py-2 font-rajdhani text-sm font-semibold text-[#eaf6ff] focus:border-[#00f0ff] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="font-orbitron mb-1 block text-[10px] font-bold tracking-wider text-[#cbd5f5] uppercase">
                    LIVE URL
                  </label>
                  <input
                    type="url"
                    value={missionForm.liveUrl}
                    onChange={(e) =>
                      setMissionForm((p) => ({ ...p, liveUrl: e.target.value }))
                    }
                    placeholder="https://..."
                    className="w-full border border-[#00f0ff]/30 bg-[#05060f] px-3 py-2 font-rajdhani text-sm text-[#eaf6ff] focus:border-[#00f0ff] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="font-orbitron mb-1 block text-[10px] font-bold tracking-wider text-[#cbd5f5] uppercase">
                  REPOSITORY URL
                </label>
                <input
                  type="url"
                  value={missionForm.repoUrl}
                  onChange={(e) =>
                    setMissionForm((p) => ({ ...p, repoUrl: e.target.value }))
                  }
                  placeholder="https://github.com/..."
                  className="w-full border border-[#00f0ff]/30 bg-[#05060f] px-3 py-2 font-rajdhani text-sm text-[#eaf6ff] focus:border-[#00f0ff] focus:outline-none"
                />
              </div>

              {/* Cloudinary Drag & Drop Upload Zone */}
              <div>
                <label className="font-orbitron mb-1 block text-[10px] font-bold tracking-wider text-[#cbd5f5] uppercase">
                  MISSION PREVIEW IMAGE (JPEG/PNG/WEBP, MAX 5MB)
                </label>
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOverUpload(true);
                  }}
                  onDragLeave={() => setDragOverUpload(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOverUpload(false);
                    const file = e.dataTransfer.files?.[0];
                    if (file) handleImageFile(file);
                  }}
                  className={`flex flex-col items-center justify-center border border-dashed p-4 text-center transition-colors ${
                    dragOverUpload
                      ? "border-[#00f0ff] bg-[#00f0ff]/10"
                      : "border-[#00f0ff]/35 bg-[#05060f]"
                  }`}
                >
                  {missionForm.imageUrl ? (
                    <div className="w-full space-y-2">
                      <div className="flex justify-center gap-3">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="cursor-pointer font-mono text-xs text-[#00f0ff] hover:underline"
                        >
                          REPLACE IMAGE
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setMissionForm((p) => ({
                              ...p,
                              imageUrl: "",
                              imagePublicId: "",
                            }))
                          }
                          className="cursor-pointer font-mono text-xs text-[#ff8ac2] hover:underline"
                        >
                          CLEAR IMAGE
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={uploadingImage}
                      onClick={() => fileInputRef.current?.click()}
                      className="flex cursor-pointer flex-col items-center gap-1.5 text-sm text-[#9fb2d4] hover:text-[#00f0ff]"
                    >
                      {uploadingImage ? (
                        <Loader2 className="h-6 w-6 animate-spin text-[#00f0ff]" />
                      ) : (
                        <ImagePlus className="h-6 w-6 text-[#00f0ff]" />
                      )}
                      <span className="font-mono text-xs uppercase">
                        {uploadingImage
                          ? "UPLOADING TO CLOUDINARY..."
                          : "DRAG & DROP OR CLICK TO UPLOAD"}
                      </span>
                    </button>
                  )}

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleImageFile(file);
                      e.target.value = "";
                    }}
                    className="hidden"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-white/10 pt-4">
                <button
                  type="button"
                  onClick={() => setMissionDrawerOpen(false)}
                  className="cursor-pointer border border-white/20 px-4 py-2 font-mono text-xs text-[#cbd5f5] uppercase"
                >
                  CANCEL
                </button>
                <button
                  type="submit"
                  disabled={missionSaving || uploadingImage}
                  className="font-orbitron inline-flex cursor-pointer items-center gap-2 bg-gradient-to-r from-[#00f0ff] to-[#8b5cf6] px-5 py-2.5 text-xs font-black tracking-wider text-[#05060f] uppercase disabled:opacity-60"
                  style={{ clipPath: CHAMFER_BTN }}
                >
                  {missionSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>{missionForm.id ? "SAVE CHANGES" : "CREATE MISSION"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== SLIDE-OVER ADD / EDIT SKILL DRAWER ==================== */}
      {skillDrawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={skillForm.id ? "Edit skill" : "Add new skill"}
          className="fixed inset-0 z-50 flex justify-end bg-[#02030a]/80 backdrop-blur-sm"
        >
          <div className="flex h-full w-full max-w-xl flex-col overflow-y-auto border-l border-[#00f0ff]/45 bg-[#070a18] p-5 shadow-2xl sm:p-6">
            <div className="flex items-center justify-between border-b border-[#00f0ff]/20 pb-3">
              <h2 className="font-orbitron text-sm font-extrabold tracking-[0.16em] text-[#00f0ff] uppercase">
                {skillForm.id ? "EDIT SKILL" : "ADD SKILL NODE"}
              </h2>
              <button
                type="button"
                onClick={() => setSkillDrawerOpen(false)}
                aria-label="Close skill drawer"
                className="cursor-pointer p-1.5 text-[#8a96b8] hover:text-[#eaf6ff]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Live Skill Preview Card */}
            <div
              className="mt-4 border border-[#8b5cf6]/40 bg-[#05060f] p-4"
              style={{ clipPath: CHAMFER_CARD }}
            >
              <p className="mb-1.5 font-mono text-[10px] font-bold tracking-[0.18em] text-[#8b5cf6] uppercase">
                LIVE REACTOR PREVIEW
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <span className="border border-[#00f0ff]/45 bg-[#00f0ff]/10 px-2 py-0.5 font-mono text-[9px] font-bold text-[#00f0ff] uppercase">
                  {(BRANCH_META[skillForm.branchId] || BRANCH_META.code).title}
                </span>
                <span className="border border-[#ffd54a]/45 bg-[#ffd54a]/10 px-2 py-0.5 font-mono text-[9px] font-bold text-[#ffd54a] uppercase">
                  {skillForm.tier}
                </span>
                <span className="font-mono text-[10px] font-bold text-[#19f5b0] uppercase">
                  {skillForm.status} • {skillForm.progress}%
                </span>
              </div>
              <h3 className="font-orbitron mt-1.5 text-base font-extrabold text-[#eaf6ff] uppercase">
                {skillForm.name || "SKILL NAME"}
              </h3>
              <p className="mt-1 font-rajdhani text-xs text-[#cbd5f5]">
                {skillForm.description || "Skill summary will display in Orbit & Loadout Inspect."}
              </p>
            </div>

            <form onSubmit={handleSaveSkill} className="mt-5 space-y-4 pb-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="font-orbitron mb-1 block text-[10px] font-bold tracking-wider text-[#cbd5f5] uppercase">
                    SKILL NAME *
                  </label>
                  <input
                    required
                    maxLength={60}
                    value={skillForm.name}
                    onChange={(e) =>
                      setSkillForm((p) => ({ ...p, name: e.target.value }))
                    }
                    placeholder="e.g. Scikit-Learn"
                    className="w-full border border-[#00f0ff]/30 bg-[#05060f] px-3 py-2 font-rajdhani text-sm font-semibold text-[#eaf6ff] focus:border-[#00f0ff] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="font-orbitron mb-1 block text-[10px] font-bold tracking-wider text-[#cbd5f5] uppercase">
                    BRANCH
                  </label>
                  <select
                    value={skillForm.branchId}
                    onChange={(e) =>
                      setSkillForm((p) => ({ ...p, branchId: e.target.value }))
                    }
                    className="w-full border border-[#00f0ff]/30 bg-[#05060f] px-3 py-2 font-rajdhani text-sm font-semibold text-[#eaf6ff] focus:border-[#00f0ff] focus:outline-none"
                  >
                    <option value="code">CODE (Cyan)</option>
                    <option value="data-ai">DATA & AI (Blue)</option>
                    <option value="creative">CREATIVE (Violet)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="font-orbitron mb-1 block text-[10px] font-bold tracking-wider text-[#cbd5f5] uppercase">
                    STATUS
                  </label>
                  <select
                    value={skillForm.status}
                    onChange={(e) =>
                      setSkillForm((p) => ({ ...p, status: e.target.value }))
                    }
                    className="w-full border border-[#00f0ff]/30 bg-[#05060f] px-3 py-2 font-rajdhani text-sm font-semibold text-[#eaf6ff] focus:border-[#00f0ff] focus:outline-none"
                  >
                    <option value="active">ACTIVE</option>
                    <option value="learning">LEARNING</option>
                    <option value="locked">LOCKED</option>
                  </select>
                </div>

                <div>
                  <label className="font-orbitron mb-1 block text-[10px] font-bold tracking-wider text-[#cbd5f5] uppercase">
                    RARITY TIER
                  </label>
                  <select
                    value={skillForm.tier}
                    onChange={(e) =>
                      setSkillForm((p) => ({ ...p, tier: e.target.value }))
                    }
                    className="w-full border border-[#00f0ff]/30 bg-[#05060f] px-3 py-2 font-rajdhani text-sm font-semibold text-[#eaf6ff] focus:border-[#00f0ff] focus:outline-none"
                  >
                    <option value="legendary">LEGENDARY</option>
                    <option value="epic">EPIC</option>
                    <option value="rare">RARE</option>
                    <option value="common">COMMON</option>
                  </select>
                </div>

                <div>
                  <label className="font-orbitron mb-1 block text-[10px] font-bold tracking-wider text-[#cbd5f5] uppercase">
                    PROGRESS ({skillForm.progress}%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={skillForm.progress}
                    onChange={(e) =>
                      setSkillForm((p) => ({ ...p, progress: e.target.value }))
                    }
                    className="w-full border border-[#00f0ff]/30 bg-[#05060f] px-3 py-2 font-rajdhani text-sm font-semibold text-[#eaf6ff] focus:border-[#00f0ff] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="font-orbitron mb-1 block text-[10px] font-bold tracking-wider text-[#cbd5f5] uppercase">
                    ICON GLYPH
                  </label>
                  <select
                    value={skillForm.icon}
                    onChange={(e) =>
                      setSkillForm((p) => ({ ...p, icon: e.target.value }))
                    }
                    className="w-full border border-[#00f0ff]/30 bg-[#05060f] px-3 py-2 font-rajdhani text-sm font-semibold text-[#eaf6ff] focus:border-[#00f0ff] focus:outline-none"
                  >
                    <option value="code">Code</option>
                    <option value="layers">Libraries / Layers</option>
                    <option value="chart">Statistics / Chart</option>
                    <option value="brain">AI / Brain</option>
                    <option value="pen">Design / Pen</option>
                    <option value="film">Video / Film</option>
                  </select>
                </div>

                <div>
                  <label className="font-orbitron mb-1 block text-[10px] font-bold tracking-wider text-[#cbd5f5] uppercase">
                    LEVEL LABEL (OPTIONAL)
                  </label>
                  <input
                    maxLength={60}
                    value={skillForm.levelLabel}
                    onChange={(e) =>
                      setSkillForm((p) => ({ ...p, levelLabel: e.target.value }))
                    }
                    placeholder="e.g. LVL 7 // COMFORTABLE"
                    className="w-full border border-[#00f0ff]/30 bg-[#05060f] px-3 py-2 font-rajdhani text-sm text-[#eaf6ff] focus:border-[#00f0ff] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="font-orbitron mb-1 block text-[10px] font-bold tracking-wider text-[#cbd5f5] uppercase">
                  DESCRIPTION / SUMMARY
                </label>
                <textarea
                  rows={2}
                  maxLength={220}
                  value={skillForm.description}
                  onChange={(e) =>
                    setSkillForm((p) => ({ ...p, description: e.target.value }))
                  }
                  placeholder="Short description shown in Skill Reactor Inspect panel..."
                  className="w-full resize-none border border-[#00f0ff]/30 bg-[#05060f] px-3 py-2 font-rajdhani text-sm text-[#eaf6ff] focus:border-[#00f0ff] focus:outline-none"
                />
              </div>

              {/* Equipped Tools / Orbit Gems Input */}
              <div>
                <label className="font-orbitron mb-1 block text-[10px] font-bold tracking-wider text-[#cbd5f5] uppercase">
                  TOOLS / ORBIT GEMS (PRESS ENTER TO ADD)
                </label>
                <div className="flex gap-2">
                  <input
                    value={toolDraft}
                    onChange={(e) => setToolDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addToolChip();
                      }
                    }}
                    placeholder="e.g. NumPy, Pandas, PyTorch"
                    className="flex-1 border border-[#00f0ff]/30 bg-[#05060f] px-3 py-2 font-rajdhani text-sm text-[#eaf6ff] focus:border-[#00f0ff] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={addToolChip}
                    className="cursor-pointer border border-[#00f0ff]/55 bg-[#00f0ff]/12 px-3 py-2 font-mono text-xs font-bold text-[#00f0ff]"
                  >
                    ADD
                  </button>
                </div>

                {skillForm.items.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {skillForm.items.map((tool) => (
                      <span
                        key={tool.name}
                        className="inline-flex items-center gap-1 border border-[#00f0ff]/45 bg-[#00f0ff]/10 px-2.5 py-0.5 font-mono text-xs text-[#eaf6ff]"
                      >
                        {tool.name}
                        <button
                          type="button"
                          onClick={() =>
                            setSkillForm((p) => ({
                              ...p,
                              items: p.items.filter((i) => i.name !== tool.name),
                            }))
                          }
                          aria-label={`Remove ${tool.name}`}
                          className="cursor-pointer text-[#8a96b8] hover:text-[#ff2e93]"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-3 border-t border-white/10 pt-4">
                <button
                  type="button"
                  onClick={() => setSkillDrawerOpen(false)}
                  className="cursor-pointer border border-white/20 px-4 py-2 font-mono text-xs text-[#cbd5f5] uppercase"
                >
                  CANCEL
                </button>
                <button
                  type="submit"
                  disabled={skillSaving}
                  className="font-orbitron inline-flex cursor-pointer items-center gap-2 bg-gradient-to-r from-[#00f0ff] to-[#8b5cf6] px-5 py-2.5 text-xs font-black tracking-wider text-[#05060f] uppercase disabled:opacity-60"
                  style={{ clipPath: CHAMFER_BTN }}
                >
                  {skillSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>{skillForm.id ? "SAVE SKILL" : "CREATE SKILL"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== CONFIRM DELETE MODAL ==================== */}
      {confirmState && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm deletion"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#02030a]/85 p-4 backdrop-blur-sm"
        >
          <div
            className="w-full max-w-md border border-[#ff2e93]/70 bg-[#070a18] p-6"
            style={{ clipPath: CHAMFER_CARD }}
          >
            <div className="flex items-center gap-2 font-mono text-xs font-bold tracking-[0.16em] text-[#ff2e93] uppercase">
              <AlertTriangle className="h-4 w-4" />
              <span>CONFIRM PERMANENT DELETE</span>
            </div>
            <p className="mt-3 font-rajdhani text-base text-[#cbd5f5]">
              Are you sure you want to delete{" "}
              <strong className="text-[#eaf6ff]">{confirmState.label}</strong>?
              This action cannot be undone.
            </p>
            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                disabled={confirmBusy}
                onClick={() => setConfirmState(null)}
                className="cursor-pointer border border-white/20 px-4 py-2 font-mono text-xs text-[#cbd5f5] uppercase"
              >
                CANCEL
              </button>
              <button
                type="button"
                disabled={confirmBusy}
                onClick={() => {
                  if (confirmState.type === "reviews") {
                    executeDeleteReviews(confirmState.ids);
                  } else if (confirmState.type === "mission") {
                    executeDeleteMission(confirmState.id);
                  } else if (confirmState.type === "skill") {
                    executeDeleteSkill(confirmState.id);
                  }
                }}
                className="font-orbitron inline-flex cursor-pointer items-center gap-1.5 border border-[#ff2e93] bg-[#ff2e93] px-4 py-2 text-xs font-black tracking-wider text-white uppercase disabled:opacity-60"
                style={{ clipPath: CHAMFER_BTN }}
              >
                {confirmBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>DELETE</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== HUD TOAST STACK ==================== */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed right-4 bottom-20 z-50 flex flex-col gap-2 lg:bottom-4"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-center gap-2 border px-3.5 py-2.5 font-mono text-xs font-bold tracking-[0.12em] uppercase shadow-xl backdrop-blur-md ${
              toast.tone === "green"
                ? "border-[#19f5b0]/75 bg-[#071814]/95 text-[#19f5b0]"
                : toast.tone === "pink"
                ? "border-[#ff2e93]/75 bg-[#1b0813]/95 text-[#ff8ac2]"
                : "border-[#00f0ff]/75 bg-[#070a18]/95 text-[#00f0ff]"
            }`}
            style={{ clipPath: CHAMFER_BTN }}
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{toast.text}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
