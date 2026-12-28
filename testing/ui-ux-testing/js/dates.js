// Date helpers shared by every file.
// A day is stored as "YYYY-MM-DD" text (a "day key"), so days sort and compare as plain strings.

const pad = (n) => String(n).padStart(2, "0");

// Date -> "2026-12-28"
const key = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());

// "2026-12-28" -> Date at local midnight
const from = (k) => {
  const [y, m, d] = k.split("-").map(Number);
  return new Date(y, m - 1, d);
};

// The date n days after d (n can be negative)
const plus = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

// Today at local midnight
const day = () => plus(new Date(), 0);

// Weekday with Monday = 0 ... Sunday = 6
const wd = (d) => (d.getDay() + 6) % 7;

// The Monday of d's week
const monday = (d) => plus(d, -wd(d));

// The current day. app.js moves it forward when midnight passes.
let today = day();
