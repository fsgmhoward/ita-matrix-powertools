import { register, validatePax } from "..";
import { currentItin, getCurrentSegs } from "../../parse/itin";
import { getCabin } from "../../settings/appSettings";
import { bookingCom, googleFlights, tripCom } from "../../search";

function searchLink(title, buildUrl) {
  const pax = validatePax({
    maxPaxcount: 9,
    countInf: true,
    childAsAdult: buildUrl === tripCom ? 12 : 18,
    sepInfSeat: true,
    childMinAge: 2,
  });
  if (!pax || !pax.adults) return;
  const cabin = getCabin(Math.min(...getCurrentSegs().map((seg) => seg.cabin)));
  const url = buildUrl(currentItin.itin, pax, cabin, currentItin.cur);
  if (url)
    return {
      title,
      url,
      desc: "Search route and dates · check flights and passengers",
    };
}

register("otas", () => searchLink("Trip.com", tripCom));
register("otas", () => searchLink("Booking.com Flights", bookingCom));
register("meta", () => searchLink("Google Flights", googleFlights));
