import { currentItin, isMulticity } from "../parse/itin";
import { manualEntry } from "../search";
import { anyCarriers, register } from ".";

// These airlines have a booking form but no working public itinerary URL.
function bookingForm(carriers, title, url) {
  register("airlines", () => {
    if (!anyCarriers(...carriers)) return;
    return { title, url, desc: manualEntry(currentItin.itin) };
  });
}

bookingForm(
  ["AZ"],
  "ITA Airways",
  "https://www.ita-airways.com/us/en/book-and-prepare/book-flights",
);
register("airlines", () => {
  if (!anyCarriers("CZ") || currentItin.itin.length > 5) return;
  return {
    title: "China Southern",
    url: isMulticity()
      ? "https://b2c.csair.com/B2C40/newTrips/static/main/page/search/index.html?fl=M&orderChannel=JPSS-YDXC&lang=en"
      : "https://www.csair.com/en/",
    desc: manualEntry(currentItin.itin),
  };
});
bookingForm(["EY"], "Etihad", "https://www.etihad.com/en-us/book");
bookingForm(
  ["OA", "A3"],
  "Olympic Air",
  "https://www.olympicair.com/en/travel-information/book-a-flight/",
);
