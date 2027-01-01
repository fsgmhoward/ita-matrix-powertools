import { register } from "..";
import { currentItin } from "../../../matrix5/parse/itin";
import { buildPartnerUrl } from "./travix";

function print() {
  const url = buildPartnerUrl(
    "https://www.flighthub.com/checkout/gdeeplink",
    currentItin.cur || "USD",
    "US",
    "en",
  );
  if (!url) {
    return;
  }

  return {
    url,
    title: "FlightHub",
  };
}

register("otas", print);
