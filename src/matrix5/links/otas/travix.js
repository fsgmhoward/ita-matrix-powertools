import { to2digits } from "../../utils";
import { register, validatePax } from "..";
import { travixSearch, tripType } from "../../search";
import {
  currentItin,
  getCurrentSegs,
  getTripType,
} from "../../../matrix5/parse/itin";
import { getCabin } from "../../settings/appSettings";

const cheapTickets = [
  {
    name: "CheapTickets.nl",
    value: "www.cheaptickets.nl",
  },
  {
    name: "CheapTickets.be",
    value: "www.cheaptickets.be",
  },
  {
    name: "CheapTickets.de",
    value: "www.cheaptickets.de",
  },
  {
    name: "CheapTickets.ch",
    value: "www.cheaptickets.ch",
  },
  {
    name: "CheapTickets.sg",
    value: "www.cheaptickets.sg",
  },
  {
    name: "CheapTickets.co.th",
    value: "www.cheaptickets.co.th",
  },
  {
    name: "CheapTickets.hk",
    value: "www.cheaptickets.hk",
  },
];

const travix = [
  {
    name: "Vliegwinkel.nl",
    value: "www.vliegwinkel.nl",
  },
  {
    name: "Vayama Argentina",
    value: "www.vayama.com/es_ar",
  },
  {
    name: "Vayama Chile",
    value: "www.vayama.com/es_cl",
  },
  {
    name: "Vayama Colombia",
    value: "www.vayama.com/es_co",
  },
  { name: "Vayama Ireland", value: "www.vayama.ie" },
  {
    name: "Vayama Mexico",
    value: "www.vayama.com/es_mx",
  },
  {
    name: "Vayama Panama",
    value: "www.vayama.com/es_pa",
  },
  {
    name: "Flugladen Austria",
    value: "www.flugladen.at",
  },
  {
    name: "Flugladen Deutschland",
    value: "www.flugladen.de",
  },
];

const budgetairs = [
  {
    name: "BudgetAir Australia",
    value: "www.budgetair.com.au",
  },
  {
    name: "BudgetAir Belgium",
    value: "www.budgetair.be",
  },
  {
    name: "BudgetAir Canada",
    value: "www.budgetair.com/en_ca",
  },
  {
    name: "BudgetAir Denmark",
    value: "www.budgetair.dk",
  },
  {
    name: "BudgetAir France",
    value: "www.budgetair.fr",
  },
  { name: "BudgetAir India", value: "www.budgetair.in" },
  {
    name: "BudgetAir Indonesia",
    value: "www.budgetair.com/id_id",
  },
  { name: "BudgetAir Italy", value: "www.budgetair.it" },
  {
    name: "BudgetAir Japan",
    value: "www.budgetair.com/jp",
  },
  {
    name: "BudgetAir Korea",
    value: "www.budgetair.com/ko_kr",
  },
  {
    name: "BudgetAir Latvia",
    value: "www.budgetair.lv",
  },
  {
    name: "BudgetAir Malaysia",
    value: "www.budgetair.com/en_my",
  },
  {
    name: "BudgetAir Netherlands",
    value: "www.budgetair.nl",
  },
  {
    name: "BudgetAir New Zealand",
    value: "www.budgetair.com/en_nz",
  },
  {
    name: "BudgetAir Philippines",
    value: "www.budgetair.com/en_ph",
  },
  {
    name: "BudgetAir Poland",
    value: "www.budgetair.com/pl_pl",
  },
  {
    name: "BudgetAir Portugal",
    value: "www.budgetair.pt",
  },
  {
    name: "BudgetAir Saudi Arabia",
    value: "www.budgetair.com/en_sa",
  },
  {
    name: "BudgetAir South Africa",
    value: "www.budgetair.com/en_za",
  },
  { name: "BudgetAir Spain", value: "www.budgetair.es" },
  {
    name: "BudgetAir Sweden",
    value: "www.budgetair.se",
  },
  {
    name: "BudgetAir Arab Emirates",
    value: "www.budgetair.com/en_ae",
  },
  {
    name: "BudgetAir Taiwan",
    value: "www.budgetair.com.tw",
  },
  {
    name: "BudgetAir Turkey",
    value: "www.budgetair.com/tr_tr",
  },
  {
    name: "BudgetAir United Kingdom",
    value: "www.budgetair.co.uk",
  },
  {
    name: "BudgetAir Vietnam",
    value: "www.budgetair.com/vn",
  },
];

// Iberia, Justfly and FlightHub use the same partner booking format.
export function buildPartnerUrl(endpoint, cur, pos, lang) {
  const cabins = ["Economy", "Economy", "Business", "First"];
  var pax = validatePax({
    maxPaxcount: 9,
    countInf: true,
    childAsAdult: 12,
    sepInfSeat: false,
    childMinAge: 2,
  });
  if (!pax) return;

  let url = `PointOfSaleCountry=${pos}&UserCurrency=${cur}&DisplayedPrice=${
    currentItin.price
  }&DisplayedPriceCurrency=${
    currentItin.cur || cur
  }&UserLanguage=${lang}&TripType=${getTripType(
    "OneWay",
    "RoundTrip",
    "MultiCity",
  )}`;
  url += "&Adult=" + pax.adults;
  url += "&Child=" + pax.children.length;
  url += "&InfantLap=" + pax.infLap;

  let j = 0;
  currentItin.itin.forEach((itin, i) => {
    const slices = [];

    itin.seg.forEach((seg) => {
      j++;
      slices.push(j);

      url += `&Cabin${j}=` + cabins[getCabin(seg.cabin)];
      url += `&Carrier${j}=` + seg.carrier;
      url += `&Origin${j}=` + seg.orig;
      url += `&Destination${j}=` + seg.dest;
      url += `&BookingCode${j}=` + seg.bookingclass;
      url += `&FlightNumber${j}=` + seg.fnr;
      url += `&DepartureDate${j}=${seg.dep.year}-${to2digits(
        seg.dep.month,
      )}-${to2digits(seg.dep.day)}`;
      url += `&FareBasis${j}=` + encodeURIComponent(seg.farebase);
    });

    url += `&Slice${i + 1}=` + slices.join(",");
  });

  return endpoint + "?" + url;
}

// The checkout endpoint needs a live offer. Construct the same public search
// as the Travix booking form, keeping airport-specific searches explicit.
function print(displayName, editions, host) {
  if (currentItin.itin.length > 3) return;
  const pax = validatePax({
    maxPaxcount: 9,
    countInf: true,
    childAsAdult: 12,
    sepInfSeat: true,
    childMinAge: 2,
  });
  if (!pax || pax.infSeat) return;
  const legs = currentItin.itin;
  const cabin = getCabin(Math.min(...getCurrentSegs().map((seg) => seg.cabin)));
  const path = travixSearch(legs, pax, cabin, currentItin.carriers);
  const createUrl = (value) => `https://${value}${path}`;
  const alternatives = editions
    .filter((e) => e.value !== host)
    .map(
      ({ value, name }) =>
        `<a href="${createUrl(value)}" target="_blank">${name}</a>`,
    );
  return {
    url: createUrl(host),
    title: displayName,
    desc:
      currentItin.carriers.length === 1 && tripType(legs) === "roundtrip"
        ? "Search route and dates · try the “Same airline both ways” filter"
        : "Search route and dates",
    extra: alternatives.length
      ? ` <span class="pt-hover-container">[+]<span class="pt-hover-menu">${alternatives.join(
          "<br/>",
        )}</span></span>`
      : "",
  };
}

register("otas", () => print("Vayama", travix, "www.vayama.ie"));
register("otas", () =>
  print("CheapTickets.nl", cheapTickets, "www.cheaptickets.nl"),
);
register("otas", () =>
  print(
    "BudgetAir",
    budgetairs,
    currentItin.cur === "AUD" ? "www.budgetair.com.au" : "www.budgetair.nl",
  ),
);
