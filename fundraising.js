// Fundraising settings. This is the only file to change when the total or the yearly link changes.
//
// New total:  update "raised" and "asOf".
// New year:   add the finished year to the top of "past", then set the new year, link and goal,
//             and put "raised" back to 0.
const FUNDRAISING = {
  year: 2027,
  link: 'https://giving.nmdp.org/kybercantina2027',
  goal: 1000,
  raised: 0,
  asOf: '2027-01-01',
  past: [
    { year: 2026, raised: 730.42 },
  ],
};
