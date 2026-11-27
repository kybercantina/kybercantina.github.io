/*
  KYBER CANTINA GAME SCHEDULE
  ---------------------------
  Add one { ... } block per game night. Dates are YYYY-MM-DD.
  Past dates still show on the calendar but drop off the "Upcoming" list automatically.

  type: "home"  -> held at the Nesmith residence (address is NOT shown on the site)
        "store" -> held at a public game store
        "con"   -> a convention / charity event

  Delete "sample: true" (or the whole entry) once you replace these with real dates.
*/
const EVENTS = [
  {
    date: "2026-12-05",
    time: "7:00 PM",
    title: "Sabacc Night",
    location: "Home cantina",
    type: "home",
    sample: true
  },
  {
    date: "2026-12-13",
    time: "2:00 PM",
    title: "Sabacc at Odin's Place",
    location: "Odin's Place",
    type: "store",
    sample: true
  },
  {
    date: "2026-12-20",
    time: "1:00 PM",
    title: "Sabacc & Pazaak",
    location: "Atomic Gaming and Comics",
    type: "store",
    sample: true
  }
];
