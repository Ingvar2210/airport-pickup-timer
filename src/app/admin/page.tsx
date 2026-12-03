import type { Metadata } from "next";
import { cookies } from "next/headers";
import { SiteHeader } from "@/components/SiteHeader";
import { SESSION_COOKIE, sessionIsValid } from "@/lib/admin/auth";
import { AdminLogin } from "./AdminLogin";
import { PickupPointsAdmin } from "./PickupPointsAdmin";

export const metadata: Metadata = {
  title: "Pickup points · Airport Pickup Iceland",
  robots: { index: false }, // not for search engines
};

/** The CMS. The server checks the sign-in before it sends anything. */
export default async function AdminPage() {
  const signedIn = sessionIsValid((await cookies()).get(SESSION_COOKIE)?.value);
  return (
    <>
      <SiteHeader>For companies</SiteHeader>
      {signedIn ? <PickupPointsAdmin /> : <AdminLogin />}
    </>
  );
}
