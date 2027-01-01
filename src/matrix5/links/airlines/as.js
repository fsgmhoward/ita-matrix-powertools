import { validatePax, register, anyCarriers } from "..";
import { currentItin, isMulticity } from "../../parse/itin";
import { isoDate } from "../../search";

register("airlines", () => {
  if (!anyCarriers("AS") || currentItin.itin.length > 4) return;
  const pax = validatePax({
    maxPaxcount: 6,
    countInf: true,
    childAsAdult: 18,
    sepInfSeat: true,
    childMinAge: 2,
  });
  if (!pax || pax.infSeat) return;

  const multi = isMulticity();
  const [out, back] = currentItin.itin;
  const params = new URLSearchParams({
    O: out.orig,
    D: out.dest,
    OD: isoDate(out.dep),
  });
  if (multi) {
    currentItin.itin.slice(1).forEach((leg, i) => {
      const n = i + 2;
      params.set("O" + n, leg.orig);
      params.set("D" + n, leg.dest);
      params.set("OD" + n, isoDate(leg.dep));
    });
  } else if (back) {
    params.set("DD", isoDate(back.dep));
  }
  params.set("A", String(pax.adults));
  if (pax.children.length) params.set("C", String(pax.children.length));
  if (pax.infLap) params.set("L", String(pax.infLap));
  params.set("RT", String(!!back && !multi));
  if (multi) params.set("ShoppingMethod", "multicity");
  params.set("locale", "en-us");
  return {
    url: `https://www.alaskaair.com/search/results?${params}`,
    title: "Alaska",
    desc: "Search route and dates · select flights and cabin",
  };
});
