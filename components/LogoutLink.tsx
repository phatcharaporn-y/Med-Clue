"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { MouseEvent } from "react";
import { createSupabaseClient } from "../lib/supabase";

export default function LogoutLink({ className = "logout-link" }: { className?: string }) {
  const router = useRouter();

  async function logout(event: MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    try {
      await createSupabaseClient().auth.signOut();
    } catch {
      // Always leave the current page even if Supabase is temporarily unavailable.
    } finally {
      router.push("/login");
      router.refresh();
    }
  }

  return <Link className={className} href="/login" onClick={logout}>↪ <span>ออกจากระบบ</span></Link>;
}
