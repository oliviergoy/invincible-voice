import { toCardinal as germanCardinal, toOrdinal as germanOrdinal } from "n2words/de-DE";
import { toCardinal as frenchCardinal, toOrdinal as frenchOrdinal } from "n2words/fr-FR";
import type { Lang } from "@/lib/languages";

/**
 * The French and German Pocket TTS models were not trained on digits and mumble them, so numbers
 * are written out before the text reaches them. The English model reads digits by itself.
 */
export function spokenNumbers(text: string, lang: Lang): string {
  if (lang === "en" || !/\d/.test(text)) return text;
  return lang === "de" ? german(text) : french(text);
}

type Cardinal = (value: string) => string;

/** Codes and numbers too long to be a quantity are read digit by digit. */
function whole(digits: string, cardinal: Cardinal): string {
  if (digits.length > 12) return [...digits].map(cardinal).join(" ");
  const zeros = digits.match(/^0+(?=\d)/)?.[0].length ?? 0;
  return [...Array<string>(zeros).fill(cardinal("0")), cardinal(digits.slice(zeros))].join(" ");
}

/** "S25" and "25mg" would glue a word to its neighbours. */
const separate = (text: string) =>
  text.replace(/(\p{L})(?=\d)/gu, "$1 ").replace(/(\d)(?=\p{L})/gu, "$1 ");

function units(text: string, names: Record<string, [one: string, many: string]>, one: RegExp) {
  return text.replace(
    /(\d+(?:[.,]\d+)?)\s?(€|\$|%|°C|°|km\/h|km|cm|mm|kg|mg|ml|cl|min|m|g|l|L)(?![\p{L}\d/'’])/gu,
    (all, amount: string, unit: string) => {
      const name = names[unit];
      return name ? `${amount} ${one.test(amount) ? name[0] : name[1]}` : all;
    },
  );
}

const FRENCH_MONTHS = [
  "janvier", "février", "mars", "avril", "mai", "juin",
  "juillet", "août", "septembre", "octobre", "novembre", "décembre",
];
const FRENCH_UNITS: Record<string, [string, string]> = {
  "€": ["euro", "euros"], $: ["dollar", "dollars"], "%": ["pour cent", "pour cent"],
  "°C": ["degré", "degrés"], "°": ["degré", "degrés"],
  "km/h": ["kilomètre heure", "kilomètres heure"], km: ["kilomètre", "kilomètres"],
  m: ["mètre", "mètres"], cm: ["centimètre", "centimètres"], mm: ["millimètre", "millimètres"],
  kg: ["kilo", "kilos"], g: ["gramme", "grammes"], mg: ["milligramme", "milligrammes"],
  l: ["litre", "litres"], L: ["litre", "litres"], cl: ["centilitre", "centilitres"],
  ml: ["millilitre", "millilitres"], min: ["minute", "minutes"],
};
const FRENCH_FEMININE =
  /(\d*1)(?=\s(?:fois|heures?|minutes?|secondes?|journées?|semaines?|années?|personnes?|pages?|phrases?|gouttes?|gélules?|pilules?|doses?|séances?|nuits?|bouteilles?|cuillères?)(?!\p{L}))/gu;

function french(source: string): string {
  const cardinal: Cardinal = (value) => frenchCardinal(value);
  const feminine = (digits: string) => whole(digits, cardinal).replace(/un$/, "une");
  let text = source
    // Phone numbers: read in pairs.
    .replace(/(?<!\d)0\d(?:[ .\u00a0\u202f-]?\d{2}){4}(?!\d)/g, (phone) =>
      (phone.replace(/\D/g, "").match(/\d\d/g) ?? []).map((pair) => whole(pair, cardinal)).join(", "))
    .replace(/(?<![\d/])(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?(?![\d/])/g, (all, day: string, month: string, year?: string) => {
      const name = FRENCH_MONTHS[Number(month) - 1];
      // Without a year only a zero-padded pair is surely a date: "1/2" is not.
      if (!name || Number(day) < 1 || Number(day) > 31 || (!year && !(day.length === 2 && month.length === 2))) return all;
      return `${Number(day) === 1 ? "premier" : Number(day)} ${name}${year ? ` ${year}` : ""}`;
    })
    .replace(/(?<!\d)([01]?\d|2[0-4])\s?(?:[hH]|:)\s?([0-5]\d)(?![\d\p{L}])/gu, (_, hour: string, minute: string) => {
      const minutes = Number(minute);
      return `${feminine(String(Number(hour)))} ${Number(hour) > 1 ? "heures" : "heure"}${minutes ? ` ${feminine(String(minutes))}` : ""}`;
    })
    .replace(/(?<!\d)(\d{1,2})\s?[hH](?![\p{L}\d])/gu, (_, hour: string) =>
      `${feminine(String(Number(hour)))} ${Number(hour) > 1 ? "heures" : "heure"}`)
    .replace(/(?<!\d)1(er|ère|ere|re)(?!\p{L})/gu, (_, end: string) => (end === "er" ? "premier" : "première"))
    .replace(/(?<!\d)(\d{1,6})(?:ième|ème|eme|e)(?!\p{L})/gu, (_, digits: string) => frenchOrdinal(digits))
    .replace(/(?<![\d.,])\d{1,3}(?:[ \u00a0\u202f]\d{3})+(?!\d)/g, (grouped) => grouped.replace(/\D/g, ""));
  text = separate(units(text, FRENCH_UNITS, /^[01](?:[.,]\d+)?$/));
  return text
    .replace(/(^|\s)-(?=\d)/g, "$1moins ")
    .replace(/(\d)\s?[-–]\s?(?=\d)/g, "$1 à ")
    .replace(/(\d+)[.,](\d+)/g, (_, int: string, decimals: string) =>
      `${whole(int, cardinal)} virgule ${whole(decimals, cardinal)}`)
    .replace(FRENCH_FEMININE, (_, digits: string) => feminine(digits))
    .replace(/\d+/g, (digits) => whole(digits, cardinal));
}

const GERMAN_MONTHS = [
  "Januar", "Februar", "März", "April", "Mai", "Juni",
  "Juli", "August", "September", "Oktober", "November", "Dezember",
];
const GERMAN_UNITS: Record<string, [string, string]> = {
  "€": ["Euro", "Euro"], $: ["Dollar", "Dollar"], "%": ["Prozent", "Prozent"],
  "°C": ["Grad", "Grad"], "°": ["Grad", "Grad"],
  "km/h": ["Kilometer pro Stunde", "Kilometer pro Stunde"], km: ["Kilometer", "Kilometer"],
  m: ["Meter", "Meter"], cm: ["Zentimeter", "Zentimeter"], mm: ["Millimeter", "Millimeter"],
  kg: ["Kilo", "Kilo"], g: ["Gramm", "Gramm"], mg: ["Milligramm", "Milligramm"],
  l: ["Liter", "Liter"], L: ["Liter", "Liter"], cl: ["Zentiliter", "Zentiliter"],
  ml: ["Milliliter", "Milliliter"], min: ["Minute", "Minuten"],
};

function german(source: string): string {
  const cardinal: Cardinal = (value) => {
    const number = Number(value);
    // Years are read in hundreds: neunzehnhundertachtundneunzig.
    return number >= 1100 && number < 2000
      ? `${germanCardinal(Math.floor(number / 100))}hundert${number % 100 ? germanCardinal(number % 100) : ""}`
      : germanCardinal(value);
  };
  /** "eins" becomes "ein" in front of a noun. */
  const before = (digits: string) => whole(digits, cardinal).replace(/eins$/, "ein");
  let text = source
    .replace(/(?<![\d.])(\d{1,2})\.(\d{1,2})\.(\d{4})?(?!\d)/g, (all, day: string, month: string, year?: string) => {
      const name = GERMAN_MONTHS[Number(month) - 1];
      return name && Number(day) >= 1 && Number(day) <= 31 ? `${Number(day)}. ${name}${year ? ` ${year}` : ""}` : all;
    })
    .replace(new RegExp(`(\\p{L}+\\s)?(?<!\\d)(\\d{1,2})\\.\\s?(?=(?:${GERMAN_MONTHS.join("|")})(?!\\p{L}))`, "gu"),
      (_, word: string | undefined, day: string) =>
        `${word ?? ""}${germanOrdinal(Number(day))}${!word || /^(?:der|die|das)\s$/i.test(word) ? "" : "n"} `)
    .replace(/(?<!\d)([01]?\d|2[0-4]):([0-5]\d)(?:\s?Uhr)?(?![\d\p{L}])/gu, (_, hour: string, minute: string) =>
      `${before(String(Number(hour)))} Uhr${Number(minute) ? ` ${cardinal(String(Number(minute)))}` : ""}`)
    .replace(/(?<![\d.,])\d{1,3}(?:[.\u00a0\u202f]\d{3})+(?!\d)/g, (grouped) => grouped.replace(/\D/g, ""));
  text = separate(units(text, GERMAN_UNITS, /^1$/));
  return text
    .replace(/(^|\s)-(?=\d)/g, "$1minus ")
    .replace(/(\d)\s?[-–]\s?(?=\d)/g, "$1 bis ")
    .replace(/(\d+)[.,](\d+)/g, (_, int: string, decimals: string) =>
      `${whole(int, cardinal)} Komma ${[...decimals].map(cardinal).join(" ")}`)
    .replace(/(?<!\d)1(?=\s(?:Uhr|Euro|Dollar|Prozent|Grad|Kilo|Kilometer|Meter|Zentimeter|Millimeter|Gramm|Milligramm|Liter|Zentiliter|Milliliter)(?!\p{L}))/gu, () => before("1"))
    .replace(/\d+/g, (digits) => whole(digits, cardinal));
}
