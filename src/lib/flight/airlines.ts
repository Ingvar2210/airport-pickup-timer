/**
 * Airlines that fly to KEF. Each airline has a 3-letter (ICAO) and a
 * 2-character (IATA) code. The airport's feed uses both kinds ("EZY3315",
 * "FI614"), so we turn every number into the IATA kind before comparing.
 *
 * An airline that isn't listed still works with the code the feed uses.
 */
const AIRLINES: { icao: string; iata: string; name: string }[] = [
  { icao: "ICE", iata: "FI", name: "Icelandair" },
  { icao: "EZY", iata: "U2", name: "easyJet" },
  { icao: "EJU", iata: "EC", name: "easyJet Europe" },
  { icao: "WZZ", iata: "W6", name: "Wizz Air" },
  { icao: "WMT", iata: "W4", name: "Wizz Air Malta" },
  { icao: "SAS", iata: "SK", name: "SAS" },
  { icao: "TRA", iata: "HV", name: "Transavia" },
  { icao: "FIN", iata: "AY", name: "Finnair" },
  { icao: "BAW", iata: "BA", name: "British Airways" },
  { icao: "OCN", iata: "4Y", name: "Discover Airlines" },
  { icao: "UAL", iata: "UA", name: "United Airlines" },
  { icao: "DLH", iata: "LH", name: "Lufthansa" },
  { icao: "DAL", iata: "DL", name: "Delta Air Lines" },
];

/** "EZY3315" → "U23315". Numbers that are already IATA stay the same. */
export function toIataNumber(number: string): string {
  const airline = AIRLINES.find(({ icao }) => number.startsWith(icao));
  return airline ? airline.iata + number.slice(3) : number;
}

/** "U23315" → "easyJet", or null if we don't know the airline. */
export function airlineName(iataNumber: string): string | null {
  return AIRLINES.find(({ iata }) => iataNumber.startsWith(iata))?.name ?? null;
}
