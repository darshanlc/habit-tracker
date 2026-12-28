// Back up and restore: every record as one JSON file, in the same shape as data.json on GitHub.
// Restoring adds the file's records to what is here (nothing is deleted), and they sync like any change.

document.getElementById("backup").onclick = () => {
  const file = new Blob([JSON.stringify({ records: Object.fromEntries(records) }, null, 1)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(file);
  a.download = `habit-tracker-${key(today)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};

document.getElementById("restorebtn").onclick = () => document.getElementById("restore").click();

document.getElementById("restore").onchange = async (e) => {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (!isObject(data?.records)) throw new Error("this isn't a habit tracker backup");
    const list = Object.entries(data.records);
    for (const [id, r] of list) check(id, r); // refuse the whole file if any record is bad
    if (!confirm(`Restore ${list.length} records from ${file.name}? They are added to what's here; nothing is deleted.`)) return;
    for (const [id, r] of list) await write(id, r);
    syncMsg(`Restored ${list.length} records.`);
  } catch (err) {
    syncMsg(`Couldn't restore: ${err.message}.`);
  }
};
