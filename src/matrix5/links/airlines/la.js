import mptUserSettings, { registerSetting } from "../../settings/userSettings";
import { getCabin } from "../../settings/appSettings";
import { isoDate, multiCityForm } from "../../search";
import { validatePax, register, anyCarriers } from "..";
import {
  currentItin,
  isMulticity,
  getCurrentSegs,
} from "../../../matrix5/parse/itin";

const laEditions = [
  { value: "es/ar", name: "Argentina / Spanish" },
  { value: "pt/br", name: "Brasil / Portuguese" },
  { value: "es/cl", name: "Chile / Spanish" },
  { value: "es/co", name: "Colombia / Spanish" },
  { value: "es/ec", name: "Ecuador / Spanish" },
  { value: "es/pe", name: "Peru / Spanish" },
  { value: "es/uy", name: "Uruguay / Spanish" },
  { value: "en/us", name: "US / English" },
  { value: "es/mx", name: "Mexico / Spanish" },
  { value: "en/ca", name: "Canada / English" },
  { value: "de/de", name: "Germany / German" },
  { value: "es/es", name: "Spain / Spanish" },
  { value: "fr/fr", name: "France / French" },
  { value: "en/it", name: "Italy / English" },
  { value: "en/uk", name: "UK / English" },
  { value: "en/ue", name: "Rest of Europe / English" },
  { value: "en/au", name: "Australia / English" },
  { value: "en/nz", name: "New Zealand / English" },
  { value: "es/un", name: "Other Countries / Spanish" },
  { value: "en/un", name: "Other Countries / English" },
];

function printLA() {
  if (!anyCarriers("LA")) {
    return;
  }

  if (isMulticity()) {
    const [lang, country] = mptUserSettings.laEdition.split("/");
    return multiCityForm(
      "LATAM",
      `https://www.latamairlines.com/${country}/${lang}`,
      currentItin.itin,
    );
  }
  const pax = validatePax({
    maxPaxcount: 9,
    countInf: true,
    childAsAdult: 12,
    sepInfSeat: true,
    childMinAge: 2,
  });
  if (!pax || pax.infSeat) return;
  const [out, back] = currentItin.itin;
  const cabin = getCabin(Math.min(...getCurrentSegs().map((seg) => seg.cabin)));
  const params = new URLSearchParams({
    origin: out.orig,
    destination: out.dest,
    outbound: isoDate(out.dep) + "T15:00:00.000Z",
    inbound: back ? isoDate(back.dep) + "T15:00:00.000Z" : "null",
    adt: String(pax.adults),
    chd: String(pax.children.length),
    inf: String(pax.infLap),
    trip: back ? "RT" : "OW",
    cabin: ["Economy", "PremiumEconomy", "PremiumBusiness", "PremiumBusiness"][
      cabin
    ],
    redemption: "false",
    sort: "RECOMMENDED",
  });
  const createUrl = (edition) => {
    const [lang, country] = edition.split("/");
    const path =
      { pt: "oferta-voos", es: "oferta-vuelos" }[lang] || "flight-offers";
    return `https://www.latamairlines.com/${country}/${lang}/${path}/?${params}`;
  };
  var url = createUrl(mptUserSettings.laEdition);
  if (!url) {
    return;
  }
  var extra =
    ' <span class="pt-hover-container">[+]<span class="pt-hover-menu">';
  extra += laEditions
    .map(function (obj, i) {
      return (
        '<a href="' +
        createUrl(obj.value) +
        '" target="_blank">' +
        obj.name +
        "</a>"
      );
    })
    .join("<br/>");
  extra += "</span></span>";
  return {
    url,
    title: "LATAM",
    desc: "Search route and dates",
    extra,
  };
}

register("airlines", printLA);
registerSetting("LATAM", "laEdition", laEditions, "en/us");
