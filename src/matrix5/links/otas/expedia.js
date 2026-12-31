import { getCabin } from "../../settings/appSettings";
import { printNotification } from "../../utils";
import { validatePax, register } from "..";
import { expediaSearch, isoDate } from "../../search";
import { currentItin, getCurrentSegs } from "../../../matrix5/parse/itin";

const expedia = [
  { name: "expedia.com", host: "www.expedia.com" },
  { name: "expedia.at", host: "www.expedia.at" },
  { name: "expedia.be", host: "www.expedia.be" },
  { name: "expedia.ca", host: "www.expedia.ca" },
  { name: "expedia.ch", host: "www.expedia.ch" },
  { name: "expedia.co.id", host: "www.expedia.co.id" },
  { name: "expedia.co.in", host: "www.expedia.co.in" },
  { name: "expedia.co.jp", host: "www.expedia.co.jp" },
  { name: "expedia.co.kr", host: "www.expedia.co.kr" },
  { name: "expedia.co.nz", host: "www.expedia.co.nz" },
  { name: "expedia.co.th", host: "www.expedia.co.th" },
  { name: "expedia.co.uk", host: "www.expedia.co.uk" },
  { name: "expedia.com.ar", host: "www.expedia.com.ar" },
  { name: "expedia.com.au", host: "www.expedia.com.au" },
  { name: "expedia.com.br", host: "www.expedia.com.br" },
  { name: "expedia.com.hk", host: "www.expedia.com.hk" },
  { name: "expedia.com.my", host: "www.expedia.com.my" },
  { name: "expedia.com.ph", host: "www.expedia.com.ph" },
  { name: "expedia.com.sg", host: "www.expedia.com.sg" },
  { name: "expedia.com.tw", host: "www.expedia.com.tw" },
  { name: "expedia.com.vn", host: "www.expedia.com.vn" },
  { name: "expedia.de", host: "www.expedia.de" },
  { name: "expedia.dk", host: "www.expedia.dk" },
  { name: "expedia.es", host: "www.expedia.es" },
  { name: "expedia.fi", host: "www.expedia.fi" },
  { name: "expedia.fr", host: "www.expedia.fr" },
  { name: "expedia.ie", host: "www.expedia.ie" },
  { name: "expedia.it", host: "www.expedia.it" },
  { name: "expedia.mx", host: "www.expedia.mx" },
  { name: "expedia.nl", host: "www.expedia.nl" },
  { name: "expedia.no", host: "www.expedia.no" },
  { name: "expedia.se", host: "www.expedia.se" },
];

const cheaptickets = [
  { name: "cheaptickets.com", host: "www.cheaptickets.com" },
];

const hotwire = [{ name: "hotwire.com", host: "vacation.hotwire.com" }];

const orbitz = [{ name: "orbitz.com", host: "www.orbitz.com" }];

const travelocity = [
  { name: "travelocity.com", host: "www.travelocity.com" },
  { name: "travelocity.ca", host: "www.travelocity.ca" },
];

const wotif = [
  { name: "wotif.com", host: "www.wotif.com" },
  { name: "wotif.co.nz", host: "www.wotif.co.nz" },
  { name: "lastminute.com.au", host: "www.lastminute.com.au" },
  { name: "lastminute.co.nz", host: "www.lastminute.co.nz" },
];

// Preserve the older flight-number handoff as a secondary option for adults.
function flightDetails(host, adults, cabin) {
  const cabins = ["coach", "premium", "business", "first"];
  const params = new URLSearchParams({
    action: "dl",
    trip: "MultipleDestination",
    adults: String(adults),
    cabinClass: cabins[cabin],
  });
  currentItin.itin.forEach((leg, i) => {
    const prefix = `legs[${i}]`;
    params.set(prefix + ".departureAirport", leg.orig);
    params.set(prefix + ".arrivalAirport", leg.dest);
    params.set(prefix + ".departureDate", isoDate(leg.dep));
    leg.seg.forEach((seg, j) => {
      const fields = [
        isoDate(seg.dep),
        cabins[getCabin(seg.cabin)],
        seg.orig,
        seg.dest,
        seg.carrier,
        seg.fnr,
      ];
      params.set(`${prefix}.segments[${j}]`, fields.join("-").toLowerCase());
    });
  });
  return `https://${host}/Flight-Search-Details?${params}`;
}

function printExpedia(title, editions) {
  const pax = validatePax({
    maxPaxcount: 9,
    countInf: true,
    childAsAdult: 18,
    sepInfSeat: false,
    childMinAge: 2,
  });
  if (!pax) {
    printNotification("Error: Failed to validate Passengers in printExpedia");
    return;
  }
  const cabin = getCabin(Math.min(...getCurrentSegs().map((seg) => seg.cabin)));
  const ExpediaCreateUrl = (host) =>
    expediaSearch(host, currentItin.itin, pax, cabin);
  let container = "";
  if (editions && editions.length > 1) {
    container +=
      ' <span class="pt-hover-container">[+]<span class="pt-hover-menu-flex"><div style="margin-right: 1rem;">';
    container += editions
      .slice(1)
      .map(function (obj, i) {
        return (
          '<a href="' +
          ExpediaCreateUrl(obj.host) +
          '" target="_blank">' +
          obj.name +
          "</a>"
        );
      })
      .join("<br/>");
    container += "</div></span></span>";
  }

  if (!pax.children.length && !pax.infLap) {
    const details = flightDetails(editions[0].host, pax.adults, cabin);
    container += ` <a href="${details}" target="_blank">Try exact flights</a>`;
  }
  return {
    url: ExpediaCreateUrl(editions[0].host),
    title,
    desc: "Search route and dates",
    extra: container,
  };
}

register("otas", () => printExpedia("Expedia", expedia));
register("otas", () => printExpedia("CheapTickets", cheaptickets));
register("otas", () => printExpedia("Hotwire", hotwire));
register("otas", () => printExpedia("Orbitz", orbitz));
register("otas", () => printExpedia("Travelocity", travelocity));
register("otas", () => printExpedia("Wotif", wotif));
