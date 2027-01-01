import { fromByteArray } from "base64-js";
import { FlightSearch } from "../generated/google/flights";
import { toUrlSafeBase64 } from "./utils";

// Use the local departure date from Matrix. Converting via UTC can change the day.
const pad = (n) => String(n).padStart(2, "0");
export function isoDate({ year, month, day }) {
  return `${year}-${pad(month)}-${pad(day)}`;
}

export function tripType(legs) {
  if (legs.length === 1) return "oneway";
  const [out, back] = legs;
  return legs.length === 2 && out.orig === back.dest && out.dest === back.orig
    ? "roundtrip"
    : "multicity";
}

export function tripCom(legs, pax, cabin, currency) {
  if (tripType(legs) === "multicity" || pax.infSeat) return;
  const [out, back] = legs;
  const params = new URLSearchParams({
    dcity: out.orig.toLowerCase(),
    acity: out.dest.toLowerCase(),
    ddate: isoDate(out.dep),
    triptype: back ? "rt" : "ow",
    class: ["y", "s", "c", "f"][cabin],
    quantity: String(pax.adults),
    childqty: String(pax.children.length),
    babyqty: String(pax.infLap),
  });
  if (back) params.set("rdate", isoDate(back.dep));
  if (currency) params.set("curr", currency);
  return `https://www.trip.com/flights/showfarefirst?${params}`;
}

export function bookingCom(legs, pax, cabin) {
  if (legs.length > 5 || pax.infSeat) return;
  const type = tripType(legs);
  const multi = type === "multicity";
  // Booking.com pairs each from/to entry with a date at the same index.
  const route = multi ? legs : [legs[0]];
  const from = route.map((leg) => leg.orig + ".AIRPORT").join("|");
  const to = route.map((leg) => leg.dest + ".AIRPORT").join("|");
  const params = new URLSearchParams({
    type: { oneway: "ONEWAY", roundtrip: "ROUNDTRIP", multicity: "MULTISTOP" }[
      type
    ],
    from,
    to,
    adults: String(pax.adults),
    cabinClass: ["ECONOMY", "PREMIUM_ECONOMY", "BUSINESS", "FIRST"][cabin],
  });
  if (multi) {
    params.set("multiStopDates", legs.map((leg) => isoDate(leg.dep)).join("|"));
  } else {
    params.set("depart", isoDate(legs[0].dep));
    if (legs[1]) params.set("return", isoDate(legs[1].dep));
  }
  const ages = [...pax.children, ...Array(pax.infLap).fill(0)];
  if (ages.length) params.set("children", ages.join(","));
  return `https://flights.booking.com/flights/${encodeURIComponent(
    from,
  )}-${encodeURIComponent(to)}/?${params}`;
}

export function googleFlights(legs, pax, cabin, currency) {
  if (legs.length > 5) return;
  const search = FlightSearch.toBinary({
    source: 28,
    mode: 2,
    legs: legs.map((leg) => ({
      date: isoDate(leg.dep),
      origin: { type: 1, code: leg.orig },
      destination: { type: 1, code: leg.dest },
    })),
    passengers: [
      ...Array(pax.adults).fill(1),
      ...Array(pax.children.length).fill(2),
      ...Array(pax.infSeat).fill(3),
      ...Array(pax.infLap).fill(4),
    ],
    cabin: cabin + 1,
    sort: 1,
    priceLimit: { amount: "-1" },
    tripType: { roundtrip: 1, oneway: 2, multicity: 3 }[tripType(legs)],
  });
  const params = new URLSearchParams({
    tfs: toUrlSafeBase64(fromByteArray(search)),
    hl: "en",
  });
  if (currency) params.set("curr", currency);
  return `https://www.google.com/travel/flights/search?${params}`;
}

export function manualEntry(legs) {
  return (
    "Enter manually: " +
    legs.map((leg) => `${leg.orig}–${leg.dest} ${isoDate(leg.dep)}`).join(", ")
  );
}

// Use only when the site's form supports this itinerary but its URL cannot
// carry all legs. Do not offer a partial search or a stale checkout URL.
export function multiCityForm(
  title,
  url,
  legs,
  instruction = "Select Multi-city",
) {
  return { title, url, desc: instruction + " · " + manualEntry(legs) };
}

export function kayakPath(legs, pax, cabin) {
  const parts = legs.map((leg, i) =>
    i === 1 && tripType(legs) === "roundtrip"
      ? isoDate(leg.dep)
      : `${leg.orig}-${leg.dest}/${isoDate(leg.dep)}`,
  );
  if (cabin) parts.push(["", "premium", "business", "first"][cabin]);
  const children = [
    ...pax.children,
    ...Array(pax.infSeat).fill("1S"),
    ...Array(pax.infLap).fill("1L"),
  ];
  if (pax.adults > 1 || children.length) parts.push(`${pax.adults}adults`);
  if (children.length) parts.push("children-" + children.join("-"));
  return parts.join("/");
}

export function skyscanner(edition, legs, pax, cabin) {
  const [out, back] = legs;
  const date = (leg) => isoDate(leg.dep).slice(2).replace(/-/g, "");
  const path =
    tripType(legs) === "multicity"
      ? "d/" +
        legs
          .map((leg) => `${leg.orig}/${isoDate(leg.dep)}/${leg.dest}`)
          .join("/")
      : `flights/${out.orig}/${out.dest}/${date(out)}` +
        (back ? "/" + date(back) : "");
  const params = new URLSearchParams({
    adultsv2: String(pax.adults),
    childrenv2: pax.children.join("|"),
    cabinclass: ["economy", "premiumeconomy", "business", "first"][cabin],
    market: edition.market,
    ref: "day-view",
  });
  return `https://${edition.name}/transport/${path.toLowerCase()}/?${params}`;
}

export function expediaSearch(host, legs, pax, cabin) {
  const ages = [...pax.children, ...Array(pax.infLap).fill(0)];
  let passengers = "adults:" + pax.adults;
  if (ages.length)
    passengers += `,children:${ages
      .map((age) => "1_" + age)
      .join(";")},infantinlap:${pax.infLap ? "Y" : "N"}`;
  const params = new URLSearchParams({
    mode: "search",
    trip: tripType(legs),
    passengers,
    options:
      "cabinclass:" + ["economy", "premiumeconomy", "business", "first"][cabin],
  });
  // These storefronts parse leg dates in local day/month order.
  const dayFirst = [
    "www.expedia.com.au",
    "www.expedia.co.nz",
    "www.expedia.co.uk",
  ].includes(host);
  legs.forEach(({ orig, dest, dep }, i) => {
    const date = dayFirst
      ? `${dep.day}/${dep.month}/${dep.year}`
      : `${pad(dep.month)}/${pad(dep.day)}/${dep.year}`;
    params.set(
      "leg" + (i + 1),
      `from:${orig},to:${dest},departure:${date}TANYT`,
    );
  });
  return `https://${host}/Flights-Search?${params}`;
}

export function agodaSearch(legs, pax, cabin, currency) {
  if (tripType(legs) === "multicity" || pax.infSeat) return;
  const [out, back] = legs;
  const params = new URLSearchParams({
    departureFrom: out.orig,
    departureFromType: "1",
    arrivalTo: out.dest,
    arrivalToType: "1",
    departDate: isoDate(out.dep),
    searchType: back ? "2" : "1",
    cabinType: ["Economy", "PremiumEconomy", "Business", "First"][cabin],
    adults: String(pax.adults),
  });
  if (back) params.set("returnDate", isoDate(back.dep));
  if (pax.children.length) params.set("children", String(pax.children.length));
  if (pax.infLap) params.set("infants", String(pax.infLap));
  if (currency) params.set("currency", currency);
  return `https://www.agoda.com/flights/results?${params}`;
}

export function travixSearch(legs, pax, cabin, carriers) {
  const params = new URLSearchParams({
    adt: String(pax.adults),
    chd: String(pax.children.length),
    cls: ["Y", "W", "B", "F"][cabin],
    inf: String(pax.infLap),
  });
  if (tripType(legs) === "multicity") {
    legs.forEach((leg, i) => {
      const n = i + 1;
      params.set("date" + n, isoDate(leg.dep));
      params.set("dep" + n, leg.orig);
      params.set("arr" + n, leg.dest);
      params.set("dep" + n + "_all", "false");
      params.set("arr" + n + "_all", "false");
    });
  } else {
    const [out, back] = legs;
    params.set("out0_dep_all", "false");
    params.set("out0_arr_all", "false");
    params.set("out0_dep", out.orig);
    params.set("out0_arr", out.dest);
    params.set("out0_date", isoDate(out.dep));
    if (back) params.set("in0_date", isoDate(back.dep));
  }
  if (carriers.length === 1) params.set("airline", carriers[0].toLowerCase());
  return `/flightresults?${params}`;
}

export function edreamsSearch(legs, pax, cabin) {
  const cabins = ["TOURIST", "PREMIUM_ECONOMY", "BUSINESS", "FIRST"];
  const [out, back] = legs;
  const type = tripType(legs);
  const route =
    type === "multicity"
      ? "type=M;" +
        legs
          .map(
            (leg, i) =>
              `dep${i}=${isoDate(leg.dep)};from${i}=${leg.orig};to${i}=${
                leg.dest
              }`,
          )
          .join(";")
      : `type=${back ? "R" : "O"};from=${out.orig};to=${out.dest};dep=${isoDate(
          out.dep,
        )}` + (back ? `;ret=${isoDate(back.dep)}` : "");
  return `/travel/#/results/${route};class=${cabins[cabin]};adults=${pax.adults};children=${pax.children.length};infants=${pax.infLap};internalSearch=true`;
}
