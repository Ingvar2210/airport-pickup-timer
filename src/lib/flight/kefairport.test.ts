import { describe, expect, it } from "vitest";
import { toIataNumber } from "./airlines";
import { parseKefFeed } from "./kefairport";

/** One flight, in the exact format the airport's feed uses. */
function feed(flightno: string, datetime: string, estimated: string, status: string, from = "London Heathrow") {
  return `<?xml version="1.0"?><arrivals>
	<flight>
		<flightno>${flightno}</flightno>
		<from>${from}</from>
		<datetime>${datetime}</datetime>
		<time>00:00</time>
		<estimated>${estimated}</estimated>
		<status>${status}</status>
	</flight>
</arrivals>`;
}

describe("parseKefFeed", () => {
  it("reads a landed flight, with the date as day.month.year", () => {
    const [flight] = parseKefFeed(feed("FI614", "2.12.2026 06:10:00", "05:42", "Landed 05:50", "New York JFK"));
    expect(flight).toMatchObject({
      number: "FI614",
      airline: "Icelandair",
      status: "landed",
      origin: { airport: "New York JFK" },
      arrival: {
        iata: "KEF",
        scheduled: "2026-12-02T06:10:00.000Z", // not 12 February
        estimated: "2026-12-02T05:42:00.000Z",
        actual: "2026-12-02T05:50:00.000Z",
        delayMinutes: 0, // early is not a delay
      },
    });
  });

  it("works out the delay", () => {
    const [flight] = parseKefFeed(feed("SK595", "3.12.2026 14:00:00", "14:45", "Estimated 14:45"));
    expect(flight).toMatchObject({ status: "scheduled", arrival: { delayMinutes: 45, actual: null } });
  });

  it("handles estimated times on the other side of midnight", () => {
    const [late] = parseKefFeed(feed("FI455", "31.12.2026 23:50:00", "00:10", "Estimated 00:10"));
    expect(late.arrival).toMatchObject({ estimated: "2027-01-01T00:10:00.000Z", delayMinutes: 20 });
    const [early] = parseKefFeed(feed("W61539", "2.12.2026 00:15:00", "23:55", "Landed 23:58"));
    expect(early.arrival).toMatchObject({ actual: "2026-12-01T23:58:00.000Z", delayMinutes: 0 });
  });

  it("reads cancelled flights and empty estimated times", () => {
    const [flight] = parseKefFeed(feed("FI644", "2.12.2026 06:30:00", "", "Cancelled"));
    expect(flight).toMatchObject({ status: "cancelled", arrival: { estimated: null, delayMinutes: 0 } });
  });

  it("gives easyJet both of its flight numbers", () => {
    const [flight] = parseKefFeed(feed("EZY3315", "3.12.2026 19:35:00", "", "On time"));
    expect(flight).toMatchObject({ number: "U23315", icaoNumber: "EZY3315", airline: "easyJet" });
  });

  it("fails when the feed has no readable flights", () => {
    expect(() => parseKefFeed("<arrivals></arrivals>")).toThrow(/no readable flights/);
    expect(() => parseKefFeed("<html>Maintenance</html>")).toThrow();
  });
});

describe("toIataNumber", () => {
  it("turns 3-letter codes into 2-character codes", () => {
    expect(toIataNumber("EZY3315")).toBe("U23315");
    expect(toIataNumber("ICE614")).toBe("FI614");
    expect(toIataNumber("FI614")).toBe("FI614");
  });
});
