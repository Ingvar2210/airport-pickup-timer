import type { Metadata } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import { type SearchParams, toURLSearchParams, tripFromParams } from "@/lib/trip";
import { DriverDashboard } from "./DriverDashboard";
import { NoTrip } from "./NoTrip";

export const metadata: Metadata = { title: "Driver dashboard · Airport Pickup Iceland" };

export default async function TripPage({ searchParams }: { searchParams: SearchParams }) {
  const trip = tripFromParams(toURLSearchParams(await searchParams));

  return (
    <>
      <SiteHeader>Driver · Live pickup</SiteHeader>
      {trip ? <DriverDashboard trip={trip} /> : <NoTrip />}
    </>
  );
}
