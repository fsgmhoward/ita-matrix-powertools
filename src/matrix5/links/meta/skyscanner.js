import { skyscanner } from "../../search";
import { getCabin } from "../../settings/appSettings";
import { register, validatePax } from "..";
import { currentItin, getCurrentSegs } from "../../../matrix5/parse/itin";
import { printNotification } from "../../utils";

const editions = [
  { name: "www.skyscanner.com", market: "US" },
  { name: "www.skyscanner.ae", market: "AE" },
  { name: "www.skyscanner.at", market: "AT" },
  { name: "www.skyscanner.com.au", market: "AU" },
  { name: "www.skyscanner.com.br", market: "BR" },
  { name: "www.skyscanner.ca", market: "CA" },
  { name: "www.skyscanner.ch", market: "CH" },
  { name: "www.tianxun.com", market: "CN" },
  { name: "www.espanol.skyscanner.com", market: "CO" },
  { name: "www.skyscanner.cz", market: "CZ" },
  { name: "www.skyscanner.de", market: "DE" },
  { name: "www.skyscanner.dk", market: "DK" },
  { name: "www.skyscanner.es", market: "ES" },
  { name: "www.skyscanner.fi", market: "FI" },
  { name: "www.skyscanner.fr", market: "FR" },
  { name: "www.skyscanner.gg", market: "GG" },
  { name: "gr.skyscanner.com", market: "GR" },
  { name: "www.skyscanner.com.hk", market: "HK" },
  { name: "www.skyscanner.hu", market: "HU" },
  { name: "www.skyscanner.co.id", market: "ID" },
  { name: "www.skyscanner.ie", market: "IE" },
  { name: "www.skyscanner.co.il", market: "IL" },
  { name: "www.skyscanner.co.in", market: "IN" },
  { name: "www.skyscanner.it", market: "IT" },
  { name: "www.skyscanner.jp", market: "JP" },
  { name: "www.skyscanner.co.kr", market: "KR" },
  { name: "www.skyscanner.com.mx", market: "MX" },
  { name: "www.skyscanner.com.my", market: "MY" },
  { name: "www.skyscanner.nl", market: "NL" },
  { name: "www.skyscanner.no", market: "NO" },
  { name: "www.skyscanner.co.nz", market: "NZ" },
  { name: "www.skyscanner.com.ph", market: "PH" },
  { name: "www.skyscanner.pl", market: "PL" },
  { name: "www.skyscanner.pt", market: "PT" },
  { name: "www.skyscanner.ro", market: "RO" },
  { name: "ru.skyscanner.com", market: "RU" },
  { name: "www.skyscanner.com.sa", market: "SA" },
  { name: "www.skyscanner.se", market: "SE" },
  { name: "www.skyscanner.com.sg", market: "SG" },
  { name: "www.skyscanner.co.th", market: "TH" },
  { name: "www.skyscanner.com.tr", market: "TR" },
  { name: "www.skyscanner.com.tw", market: "TW" },
  { name: "www.skyscanner.com.ua", market: "UA" },
  { name: "www.skyscanner.net", market: "GB" },
  { name: "www.skyscanner.com.vn", market: "VN" },
];

function print(method) {
  // method: 0 = based on leg; 1 = based on segment
  const segs = !method ? currentItin.itin : getCurrentSegs();
  if (method && currentItin.itin.length === segs.length) return;

  var pax = validatePax({
    maxPaxcount: 8,
    countInf: false,
    childAsAdult: 18,
    sepInfSeat: true,
    childMinAge: 2,
  });
  if (!pax) {
    printNotification("Error: Failed to validate Passengers in skyscanner");
    return;
  }

  if (segs.length > 6 || pax.infSeat || pax.infLap) return;
  const cabin = getCabin(Math.min(...getCurrentSegs().map((seg) => seg.cabin)));
  const createUrl = (edition) => skyscanner(edition, segs, pax, cabin);
  var url = createUrl(editions[0]);
  var extra =
    ' <span class="pt-hover-container">[+]<span class="pt-hover-menu">';
  extra += editions
    .map(function (obj, i) {
      return (
        '<a href="' + createUrl(obj) + '" target="_blank">' + obj.name + "</a>"
      );
    })
    .join("<br/>");
  extra += "</span></span>";

  return {
    url,
    title: "Skyscanner",
    desc: `Based on ${segs.length} segment(s)`,
    extra,
  };
}

register("meta", () => print(0));
register("meta", () => print(1));
