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
  if (tripType(legs) === "multicity" || pax.infSeat) return;
  const [out, back] = legs;
  const params = new URLSearchParams({
    type: back ? "ROUNDTRIP" : "ONEWAY",
    from: out.orig,
    to: out.dest,
    depart: isoDate(out.dep),
    adults: String(pax.adults),
    cabinClass: ["ECONOMY", "PREMIUM_ECONOMY", "BUSINESS", "FIRST"][cabin],
  });
  if (back) params.set("return", isoDate(back.dep));
  const ages = [...pax.children, ...Array(pax.infLap).fill(0)];
  if (ages.length) params.set("children", ages.join(","));
  return `https://flights.booking.com/flights/${out.orig}.AIRPORT-${out.dest}.AIRPORT/?${params}`;
}

export function googleFlights(legs, pax, cabin, currency) {
  if (tripType(legs) === "multicity") return;
  const [out, back] = legs;
  const travelClass = ["economy", "premium economy", "business", "first"][
    cabin
  ];
  let q = `Flights from ${out.orig} to ${out.dest} on ${isoDate(out.dep)}`;
  q += back ? ` returning ${isoDate(back.dep)}` : " one way";
  q += ` for ${pax.adults} adults`;
  if (pax.children.length) q += `, ${pax.children.length} children`;
  if (pax.infLap) q += `, ${pax.infLap} infants on lap`;
  if (pax.infSeat) q += `, ${pax.infSeat} infants in seats`;
  const params = new URLSearchParams({
    q: q + " in " + travelClass + " class",
  });
  if (currency) params.set("curr", currency);
  return `https://www.google.com/travel/flights?${params}`;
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
  legs.forEach(({ orig, dest, dep }, i) => {
    const date = `${pad(dep.month)}/${pad(dep.day)}/${dep.year}`;
    params.set(
      "leg" + (i + 1),
      `from:${orig},to:${dest},departure:${date}TANYT`,
    );
  });
  return `https://${host}/Flights-Search?${params}`;
}
