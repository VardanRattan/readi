"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";
import { Profile } from "@/lib/types";
import { api } from "@/lib/api";
import { StatusBanner } from "@/components/ui/StatusBanner";

interface ToastState {
  message: string;
  type: "success" | "error" | "info";
}

interface WorkspaceContextType {
  profiles: Profile[];
  activeProfileId: string;
  activeProfile: Profile | null;
  isLoadingProfiles: boolean;
  setActiveProfileId: (id: string) => void;
  refreshProfiles: () => Promise<void>;
  toast: ToastState | null;
  showToast: (message: string, type?: "success" | "error" | "info") => void;
}

const WorkspaceContext = createContext<WorkspaceContextType | undefined>(
  undefined,
);

const STORAGE_KEY = "readi_active_profile_id";

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [activeProfileId, setActiveProfileIdState] = useState<string>("");
  const [isLoadingProfiles, setIsLoadingProfiles] = useState<boolean>(true);
  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = useCallback(
    (message: string, type: "success" | "error" | "info" = "success") => {
      setToast({ message, type });
      setTimeout(() => {
        setToast((prev) => (prev?.message === message ? null : prev));
      }, 4000);
    },
    [],
  );

  const setActiveProfileId = useCallback((id: string) => {
    setActiveProfileIdState(id);
    if (typeof window !== "undefined") {
      localStorage.setItem(STORAGE_KEY, id);
    }
  }, []);

  const refreshProfiles = useCallback(async () => {
    try {
      setIsLoadingProfiles(true);
      const data = await api.getProfiles();
      setProfiles(data);

      const savedId =
        typeof window !== "undefined"
          ? localStorage.getItem(STORAGE_KEY)
          : null;
      const exists = data.some((p) => p.id === savedId);

      if (savedId && exists) {
        setActiveProfileIdState(savedId);
      } else if (data.length > 0) {
        // Fall back to first preset or profile
        const firstId = data[0].id;
        setActiveProfileIdState(firstId);
        if (typeof window !== "undefined") {
          localStorage.setItem(STORAGE_KEY, firstId);
        }
      }
    } catch (err: unknown) {
      console.error("Failed to load profiles:", err);
      showToast(
        "Cannot connect to backend at localhost:8002. Start FastAPI server and reload.",
        "error",
      );
    } finally {
      setIsLoadingProfiles(false);
    }
  }, [showToast]);

  useEffect(() => {
    let isMounted = true;
    (async () => {
      try {
        const data = await api.getProfiles();
        if (!isMounted) return;
        setProfiles(data);

        const savedId =
          typeof window !== "undefined"
            ? localStorage.getItem(STORAGE_KEY)
            : null;
        const exists = data.some((p) => p.id === savedId);

        if (savedId && exists) {
          setActiveProfileIdState(savedId);
        } else if (data.length > 0) {
          const firstId = data[0].id;
          setActiveProfileIdState(firstId);
          if (typeof window !== "undefined") {
            localStorage.setItem(STORAGE_KEY, firstId);
          }
        }
      } catch (err: unknown) {
        if (!isMounted) return;
        console.error("Failed to load profiles:", err);
        showToast(
          "Cannot connect to backend at localhost:8002. Start FastAPI server and reload.",
          "error",
        );
      } finally {
        if (isMounted) setIsLoadingProfiles(false);
      }
    })();

    return () => {
      isMounted = false;
    };
  }, [showToast]);

  const activeProfile = profiles.find((p) => p.id === activeProfileId) || null;

  return (
    <WorkspaceContext.Provider
      value={{
        profiles,
        activeProfileId,
        activeProfile,
        isLoadingProfiles,
        setActiveProfileId,
        refreshProfiles,
        toast,
        showToast,
      }}
    >
      {children}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm w-[calc(100vw-2.5rem)] shadow-lg animate-in fade-in slide-in-from-bottom-2">
          <StatusBanner
            type={toast.type}
            message={toast.message}
            onDismiss={() => setToast(null)}
          />
        </div>
      )}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const context = useContext(WorkspaceContext);
  if (!context) {
    throw new Error("useWorkspace must be used within a WorkspaceProvider");
  }
  return context;
}
