import { register, allCarriers, validatePax } from "..";
import { currentItin, isMulticity } from "../../parse/itin";
import { isoDate, tripType } from "../../search";

register("airlines", () => {
  if (!allCarriers("WN") || isMulticity()) return;
  const pax = validatePax({
    maxPaxcount: 9,
    countInf: true,
    childAsAdult: 12,
    sepInfSeat: true,
    childMinAge: 2,
  });
  if (!pax || pax.children.length || pax.infSeat || pax.infLap) return;
  const [out, back] = currentItin.itin;
  const params = new URLSearchParams({
    originationAirportCode: out.orig,
    destinationAirportCode: out.dest,
    departureDate: isoDate(out.dep),
    tripType: tripType(currentItin.itin),
    adultPassengersCount: String(pax.adults),
    fareType: "USD",
    passengerType: "ADULT",
  });
  if (back) params.set("returnDate", isoDate(back.dep));
  return {
    title: "Southwest",
    url: `https://www.southwest.com/air/booking/select.html?${params}`,
    desc: "Search route and dates",
  };
});
