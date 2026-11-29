"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useStore } from "@/context/store-context";

/**
 * Sends visitors to /login when they are not signed in, and non-admins away from /admin.
 * The API routes enforce the same rules on the server; this only keeps the UI tidy.
 */
export function useAuthGuard(role: "admin" | "customer") {
  const { user, userLoading } = useStore();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (userLoading) return;
    if (!user) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    } else if (role === "admin" && user.role !== "admin") {
      router.replace("/dashboard");
    }
  }, [user, userLoading, role, router, pathname]);

  const allowed = !!user && (role === "customer" || user.role === "admin");
  return { user, ready: !userLoading && allowed };
}
