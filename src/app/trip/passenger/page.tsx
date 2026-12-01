import type { Metadata } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import { type SearchParams, toURLSearchParams, tripFromParams } from "@/lib/trip";
import { NoTrip } from "../NoTrip";
import { PassengerView } from "../PassengerView";

export const metadata: Metadata = { title: "Your pickup · Airport Pickup Iceland" };

export default async function PassengerPage({ searchParams }: { searchParams: SearchParams }) {
  const trip = tripFromParams(toURLSearchParams(await searchParams));

  return (
    <>
      <SiteHeader>Passenger</SiteHeader>
      {trip ? <PassengerView trip={trip} /> : <NoTrip />}
    </>
  );
}
