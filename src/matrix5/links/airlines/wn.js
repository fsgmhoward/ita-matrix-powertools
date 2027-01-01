import { register, allCarriers } from "..";
import { currentItin, isMulticity } from "../../parse/itin";
import { manualEntry, multiCityForm } from "../../search";

register("airlines", () => {
  if (!allCarriers("WN")) return;
  const url = "https://www.southwest.com/air/booking/";
  if (isMulticity()) {
    // The form has one departure city and two successive destinations.
    const legs = currentItin.itin;
    if (legs.length !== 2 || legs[0].dest !== legs[1].orig) return;
    return multiCityForm("Southwest", url, legs);
  }
  return {
    title: "Southwest",
    url,
    desc: manualEntry(currentItin.itin),
  };
});
