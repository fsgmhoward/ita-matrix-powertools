import type { matrixPassengers } from "../parse/itin";
import { clearNotification, printNotification } from "../utils";
import { processPassengers } from "../print/settings";

// General settings
const appSettings = {
  isUserscript: !(typeof GM === "undefined" || typeof GM.info === "undefined"), // is using tamper or greasemonkey
  itaLanguage: "en",
  version: __VERSION__,
  retrycount: 1,
  laststatus: "",
  scriptrunning: 1,
  cabin: "Auto",
};

let lastPassengers: string;
export function syncPassengers(pax: ReturnType<typeof matrixPassengers>) {
  // Preserve manual age/count corrections while comparing similar itineraries.
  if (!pax || JSON.stringify(pax) === lastPassengers) return;
  lastPassengers = JSON.stringify(pax);
  const set = (id: string, value: number) => {
    (document.getElementById(id) as HTMLSelectElement).value = String(value);
  };
  set("numAdults", pax.adults);
  set("numInfantsLap", pax.lap);
  set("numInfantsSeat", pax.seat);
  for (let i = 0; i < 8; i++) set("child" + (i + 1) + "age", pax.ages[i] ?? -1);
  processPassengers();
  clearNotification();
  if (pax.estimated || pax.ages.length) {
    printNotification(
      "Check passenger types and child ages in Passengers before booking.",
    );
  }
}

export function getCabin(autoCabin) {
  return appSettings.cabin === "Auto" ? autoCabin : getForcedCabin();
}

export function getForcedCabin() {
  switch (appSettings.cabin) {
    case "Y":
      return 0;
    case "Y+":
      return 1;
    case "C":
      return 2;
    case "F":
      return 3;
    default:
      return 0;
  }
}

export default appSettings;
