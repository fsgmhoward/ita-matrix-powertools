import { currentItin } from "../parse/itin";
import { isoDate } from "../search";
import { anyCarriers, register } from ".";

// These airlines have a booking form but no working public itinerary URL.
function bookingForm(carrier, title, url) {
  register("airlines", () => {
    if (!anyCarriers(carrier)) return;
    const itinerary = currentItin.itin
      .map((leg) => `${leg.orig}–${leg.dest} ${isoDate(leg.dep)}`)
      .join(", ");
    return { title, url, desc: "Enter manually: " + itinerary };
  });
}

bookingForm(
  "AZ",
  "ITA Airways",
  "https://www.ita-airways.com/us/en/book-and-prepare/book-flights",
);
bookingForm("CZ", "China Southern", "https://www.csair.com/en/");
bookingForm("EY", "Etihad", "https://www.etihad.com/en-us/book");
