// New names and captions for the first 17 gallery items (January 2027).
// Runs at every start, but changes an item only while it still has the title
// and caption it was uploaded with, so later edits in Admin > Gallery are safe.
// [id, title before, caption before, new title, new caption]
const NAMES = [
  [1, "Jawai Sky", null,
    "Sun over a granite hill in Jawai", "Strong winter sun and white clouds above one of Jawai's bare granite hills."],
  [2, "A highlight of our India trip was spending 4 days on safari in the heart of Jawaii.", "Jawai Dam Safari",
    "Golden sunset over Jawai Dam", "Evening light on the water, with rocky islands and trees along the shore."],
  [3, "Its Green Time in Jawai", "Jawai Morning Safari",
    "Jeep trail through green trees", "A morning drive along a narrow track, under thick green trees."],
  [4, "sunset.webp", "The perfect spot at Jawai during sunset",
    "Orange sunset over the water", "The sun going down behind the clouds, with golden light on the waves."],
  [5, "Breakfast", "Jawai Safari Morning Breakfast",
    "Breakfast break on the jeep by Jawai Dam", "Flasks, glasses and binoculars on the bonnet, with the water and the Jawai hills behind."],
  [6, "greater flamingo", null,
    "Greater flamingos in blue water", "A line of greater flamingos wading, with more birds resting on the bank behind them."],
  [7, "Birds in Jawai", null,
    "Flamingo flock and waterbirds in Jawai", "Pale pink flamingos resting in the shallows, with smaller waterbirds in front of them."],
  [8, "A clear weather with blue sky near Jawai dam", null,
    "Blue sky over the rocks near Jawai Dam", "Thin white clouds above a wide, smooth granite hilltop near the dam."],
  [9, "Sky in Jawai", null,
    "White clouds above the Jawai rocks", "A bright winter day over the granite slopes of Jawai."],
  [10, "The perfect hill where we can see the whole native Village", "Sena - Jawai ❤️",
    "Sena village seen from a Jawai hilltop", "The houses of Sena below a big granite hill. From up here you can see the whole village."],
  [11, "Sunset in Jawai ✨🫶", null,
    "Hazy sunset behind the Jawai hills", "The last light of the day above a dark line of hills."],
  [13, "Leopard in Jawai Crossing Hills", "A Leopard was seen making its own path over the hills in Jawai",
    "Leopard crossing a hilltop in Jawai", "A leopard walks over the top of a rock, then climbs down behind the tall euphorbia bushes."],
  [14, "Leopard attacking a dog in Jawai during safari", "A laopard was seen attacking a dog for the hunger",
    "Leopard hunting a dog on the rocks, Jawai", "A hungry leopard catches a dog on the open rocks, close to a safari jeep. This is wild nature, and some viewers may find it upsetting."],
  [15, "Clear Sky in Jawai", "It’s the best time when sky gets clear and most visible",
    "Jawai hills and fields under a big sky", "A slow turn from the green fields to the granite hills, filmed from the top of a rock on a clear day."],
  [16, "Clear land in Jawai", "It’s time to reach back doors of Jawai adding through amazing agricultural fields",
    "Jeep ride past green fields in Jawai", "On a dirt track beside the farm fields, on the way to the quiet back side of Jawai."],
  [17, "Safari Time", null,
    "Open jeep drive towards the Jawai hills", "A dirt track through open fields, with a rocky hill and a wide blue sky ahead."],
];

module.exports = async function renameFirstUploads({ db, slugsAfterRename }) {
  let n = 0;
  for (const [id, title, caption, newTitle, newCaption] of NAMES) {
    const row = (await db.query("SELECT title, caption, old_slugs FROM gallery_items WHERE id=?", [id])).rows[0];
    if (!row || row.title !== title || (row.caption || null) !== caption) continue;
    await db.query("UPDATE gallery_items SET title=?, caption=?, old_slugs=? WHERE id=?", [newTitle, newCaption, slugsAfterRename(row, newTitle), id]);
    n += 1;
  }
  if (n) console.log(`🖼️ Gallery: ${n} item(s) got a better name and caption.`);
};
module.exports.NAMES = NAMES;
