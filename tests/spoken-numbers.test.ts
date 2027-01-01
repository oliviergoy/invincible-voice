import { expect, test } from "bun:test";
import { spokenNumbers } from "../src/lib/spoken-numbers";

test.each([
  ["J'ai 53 ans et je pèse 78 kg.", "J'ai cinquante-trois ans et je pèse soixante-dix-huit kilos."],
  ["Rendez-vous le 15 mars à 14h30.", "Rendez-vous le quinze mars à quatorze heures trente."],
  ["À 21:00, pas à 1h.", "À vingt et une heures, pas à une heure."],
  ["Le 06 12 34 56 78.", "Le zéro six, douze, trente-quatre, cinquante-six, soixante-dix-huit."],
  ["Le 01/03/2027 et le 24/12.", "Le premier mars deux mille vingt-sept et le vingt-quatre décembre."],
  ["Il fait 21,5° pour 1 250 €.", "Il fait vingt et un virgule cinq degrés pour mille deux cent cinquante euros."],
  ["Le 1er et le 2ème, 1 fois sur 10.", "Le premier et le deuxième, une fois sur dix."],
  ["Mon S25 est à -3 %, 2-3 jours.", "Mon S vingt-cinq est à moins trois pour cent, deux à trois jours."],
  ["Nous étions 234 en 1998.", "Nous étions deux cent trente-quatre en mille neuf cent quatre-vingt-dix-huit."],
  ["Les 3 l'ont vu, 3 l d'eau.", "Les trois l'ont vu, trois litres d'eau."],
  ["Sans chiffre.", "Sans chiffre."],
])("French: %s", (written, spoken) => {
  expect(spokenNumbers(written, "fr")).toBe(spoken);
});

test.each([
  ["Ich bin 53 Jahre alt.", "Ich bin dreiundfünfzig Jahre alt."],
  ["Am 15. März um 14:30 Uhr.", "Am fünfzehnten März um vierzehn Uhr dreißig."],
  ["Um 1:00 Uhr für 2,50 €.", "Um ein Uhr für zwei Komma fünf null Euro."],
  ["Geboren 1998.", "Geboren neunzehnhundertachtundneunzig."],
])("German: %s", (written, spoken) => {
  expect(spokenNumbers(written, "de")).toBe(spoken);
});

test("English, whose voice reads digits, is unchanged", () => {
  expect(spokenNumbers("Room 12 at 14:30.", "en")).toBe("Room 12 at 14:30.");
});
