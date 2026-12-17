// Match the iOS channel parser. Only a canonical channel URL goes to Bark,
// never the copied event, thread, arbitrary schemes, or a signed link.
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const eventId = /^[0-9a-f]{64}$/i;
function channelUrl(input) {
  if (typeof input !== "string") return "";
  const link = input.trim();
  let id;
  if (link.startsWith("buzz://channel/")) {
    id = link.slice("buzz://channel/".length);
  } else if (/^buzz:\/\/message\?[a-zA-Z0-9=&-]+$/.test(link)) {
    const q = new URLSearchParams(link.slice("buzz://message?".length));
    for (const k of q.keys()) {
      if (!["channel", "id", "thread"].includes(k) || q.getAll(k).length !== 1) return "";
    }
    if (!eventId.test(q.get("id")) || (q.has("thread") && !eventId.test(q.get("thread")))) return "";
    id = q.get("channel");
  }
  return uuid.test(id) ? "buzz://channel/" + id.toLowerCase() : "";
}
module.exports = { channelUrl };
