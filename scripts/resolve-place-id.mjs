// Finds the Google Place ID of the hospital listing so it can be checked by eye before it is used.
//   GOOGLE_PLACES_API_KEY=... node scripts/resolve-place-id.mjs ["search text"]
// Uses Places API (New) Text Search: one billable request per run.
// Compare the printed name, address and Maps link with the listing the hospital supplied
// (https://share.google/hOSHEKhvrUMxDCtwH), then set GOOGLE_PLACE_ID to the matching id.
const key = process.env.GOOGLE_PLACES_API_KEY;
if (!key) { console.error("Set GOOGLE_PLACES_API_KEY first."); process.exit(1); }
const query = process.argv[2] ?? "Pankaj ENT Hospital, Singar Nagar, Alambagh, Lucknow";
const res = await fetch("https://places.googleapis.com/v1/places:searchText", {
  method: "POST",
  headers: { "Content-Type": "application/json", "X-Goog-Api-Key": key, "X-Goog-FieldMask": "places.id,places.displayName,places.formattedAddress,places.googleMapsUri" },
  body: JSON.stringify({ textQuery: query, regionCode: "IN", locationBias: { circle: { center: { latitude: 26.8080041, longitude: 80.8964313 }, radius: 3000 } } }),
});
if (!res.ok) { console.error(`Places API error ${res.status}: ${await res.text()}`); process.exit(1); }
const { places = [] } = await res.json();
if (!places.length) console.log("No match. Try another search text.");
for (const p of places) console.log(`${p.id}\n  ${p.displayName?.text}\n  ${p.formattedAddress}\n  ${p.googleMapsUri}\n`);
