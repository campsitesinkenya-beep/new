// Freely licensed landscape photos from Wikimedia Commons. The licences need
// the photographer, licence and source to stay visible beside each photo.
const commons = {
  "maasai-mara": [
    "Masai Mara Giraffe.jpg",
    "",
    "CC0",
    "A giraffe crossing the Maasai Mara plains",
  ],
  "lake-naivasha": [
    "Naivasha lake.jpg",
    "undeklinable",
    "CC BY-SA 2.0",
    "Lake Naivasha from the shore",
  ],
  "mount-kenya": [
    "MtKenya.jpg",
    "Don Elvis Muraya",
    "CC BY-SA 4.0",
    "The peaks of Mount Kenya above the trees",
  ],
  diani: [
    "Diani beach,kwale county kenya.jpg",
    "Nicholas maina",
    "CC BY-SA 4.0",
    "Diani Beach from the air",
  ],
  amboseli: [
    "Elephants at Amboseli national park against Mount Kilimanjaro.jpg",
    "Amoghavarsha JS",
    "CC BY-SA 3.0",
    "Elephants in Amboseli below Kilimanjaro",
  ],
  "hells-gate": [
    "Cloudy Hell's Gate Naivasha.jpg",
    "Antony Trivet",
    "CC BY-SA 4.0",
    "Cliffs and open grassland at Hell’s Gate",
  ],
  "lake-nakuru": [
    "Lake-Nakuru-Baboon-Hill-View.JPG",
    "Bjørn Christian Tørrissen",
    "CC BY-SA 3.0",
    "Lake Nakuru from Baboon Cliff",
  ],
  elementaita: [
    "Elementaita2.jpg",
    "Valerius Tygart",
    "CC BY-SA 4.0",
    "The shoreline of Lake Elementaita",
  ],
  "mount-longonot": [
    "2013-01-23 07-24-03 Kenya Rift Valley - Kijabe.jpg",
    "Hansueli Krapf",
    "CC BY-SA 4.0",
    "Mount Longonot across the Rift Valley",
  ],
  "ngong-hills": [
    "Ngong' Hills, Nairobi, Kenya.jpg",
    "Siegmund Kamau",
    "CC BY-SA 3.0",
    "Green slopes below the Ngong Hills",
  ],
  watamu: [
    "Watamu Beach, Kenya.JPG",
    "Alsandro",
    "CC BY-SA 3.0",
    "The beach at Watamu",
  ],
  "chyulu-hills": [
    "Chyulu Hills, Kenya (Unsplash).jpg",
    "Sho Hatakeyama",
    "CC0",
    "Evening light over the Chyulu Hills",
  ],
  "kakamega-forest": [
    "Kakamega forest view.jpg",
    "Rotsee2",
    "CC BY-SA 3.0",
    "The canopy of Kakamega Forest",
  ],
};
const same = {
  naivasha: "lake-naivasha",
  nakuru: "lake-nakuru",
  nanyuki: "mount-kenya",
};
const licences = {
  CC0: "https://creativecommons.org/publicdomain/zero/1.0/",
  "CC BY-SA 2.0": "https://creativecommons.org/licenses/by-sa/2.0/",
  "CC BY-SA 3.0": "https://creativecommons.org/licenses/by-sa/3.0/",
  "CC BY-SA 4.0": "https://creativecommons.org/licenses/by-sa/4.0/",
};
export function placePhoto(slug, width = 960) {
  const item = commons[slug] || commons[same[slug]];
  if (!item) return null;
  const [file, by, licence, alt] = item;
  const name = encodeURIComponent(file.replaceAll(" ", "_"));
  return {
    url:
      "https://commons.wikimedia.org/wiki/Special:FilePath/" +
      name +
      "?width=" +
      width,
    source: "https://commons.wikimedia.org/wiki/File:" + name,
    by: by || "Wikimedia Commons",
    licence,
    licenceUrl: licences[licence],
    alt,
  };
}
