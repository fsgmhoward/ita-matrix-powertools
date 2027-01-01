import { register, validatePax } from "..";
import { currentItin, getCurrentSegs, isMulticity } from "../../parse/itin";
import { getCabin } from "../../settings/appSettings";
import {
  bookingCom,
  googleFlights,
  tripCom,
  multiCityForm,
} from "../../search";

function searchLink(title, buildUrl) {
  const pax = validatePax({
    maxPaxcount: 9,
    countInf: true,
    childAsAdult: buildUrl === bookingCom ? 18 : 12,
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
      desc:
        buildUrl === googleFlights
          ? "If airports are blank, enter them using the flight list above"
          : "Search route and dates · check flights and passengers",
    };
}

register("otas", () => {
  if (!isMulticity()) return searchLink("Trip.com", tripCom);
  if (currentItin.itin.length <= 6)
    return multiCityForm(
      "Trip.com",
      "https://www.trip.com/flights/",
      currentItin.itin,
    );
});
register("otas", () => searchLink("Booking.com Flights", bookingCom));
register("meta", () => searchLink("Google Flights", googleFlights));
