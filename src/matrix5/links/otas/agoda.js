import { register, validatePax } from "..";
import { currentItin, getCurrentSegs } from "../../../matrix5/parse/itin";
import { getCabin } from "../../settings/appSettings";
import { agodaSearch } from "../../search";

const editions = [
  { name: "English", lang: "en", pos: "US" },
  { name: "한국어", lang: "ko", pos: "KR" },
  { name: "繁體中文 (台灣)", lang: "zh", pos: "TW" },
  { name: "Español", lang: "es", pos: "ES" },
  { name: "简体中文", lang: "zh", pos: "CN" },
  { name: "日本語", lang: "ja", pos: "JP" },
  { name: "繁體中文 (香港)", lang: "zh", pos: "HK" },
  { name: "ภาษาไทย", lang: "th", pos: "TH" },
  { name: "Français", lang: "fr", pos: "FR" },
  { name: "Tiếng Việt", lang: "vi", pos: "VN" },
  { name: "Deutsch", lang: "de", pos: "DE" },
  { name: "Русский", lang: "ru", pos: "RU" },
  { name: "Bahasa Indonesia", lang: "id", pos: "ID" },
  { name: "العربية", lang: "ar", pos: "AE" },
  { name: "Português (PT)", lang: "pt", pos: "PT" },
  { name: "Português (BR)", lang: "pt", pos: "BR" },
  { name: "עברית", lang: "he", pos: "IL" },
  { name: "Język polski", lang: "pl", pos: "PL" },
  { name: "Italiano", lang: "it", pos: "IT" },
  { name: "Nederlands", lang: "nl", pos: "NL" },
  { name: "Română", lang: "ro", pos: "RO" },
  { name: "Svenska", lang: "sv", pos: "SE" },
  { name: "Türkçe", lang: "tr", pos: "TR" },
  { name: "Dansk", lang: "da", pos: "DK" },
  { name: "Українська", lang: "uk", pos: "UA" },
  { name: "Bahasa Malaysia", lang: "ms", pos: "MY" },
  { name: "Norsk", lang: "nb", pos: "NO" },
  { name: "Čeština", lang: "cs", pos: "CZ" },
  { name: "Suomi", lang: "fi", pos: "FI" },
  { name: "Magyar", lang: "hu", pos: "HU" },
  { name: "Ελληνικά", lang: "el", pos: "GR" },
  { name: "Lietuvių", lang: "lt", pos: "LT" },
  { name: "Filipino", lang: "tl", pos: "PH" },
  { name: "Slovenski jezik", lang: "sl", pos: "SI" },
  { name: "Български език", lang: "bg", pos: "BG" },
  { name: "Català", lang: "ca", pos: "ES" },
  { name: "Eesti", lang: "et", pos: "EE" },
  { name: "Latviešu", lang: "lv", pos: "LV" },
  { name: "Hrvatski", lang: "hr", pos: "HR" },
];

register("otas", () => {
  const pax = validatePax({
    maxPaxcount: 9,
    countInf: true,
    childAsAdult: 12,
    sepInfSeat: true,
    childMinAge: 2,
  });
  if (!pax) return;
  const cabin = getCabin(Math.min(...getCurrentSegs().map((seg) => seg.cabin)));
  const url = agodaSearch(currentItin.itin, pax, cabin, currentItin.cur);
  if (!url) return;
  const languages = editions
    .slice(1)
    .map(
      ({ name, lang, pos }) =>
        `<a href="${url}&language=${lang}-${pos.toLowerCase()}" target="_blank">${name}</a>`,
    );
  return {
    title: "Agoda",
    url,
    desc: "Search route and dates",
    extra: ` <span class="pt-hover-container">[+]<span class="pt-hover-menu">${languages.join(
      "<br/>",
    )}</span></span>`,
  };
});
