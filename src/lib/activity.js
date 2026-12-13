// The smallest real count worth showing for each activity widget. Below it the widget is
// hidden instead of padded out. Counts always come from the database, never adjusted here.
export const SHOW_AT = {
  members: 10,
  threads: 10,
  posts: 25,
  online: 3,
  buddies: 2,
  newest: 3,
  active: 2,
  contributors: 3,
}
export const enough = (key, n) => Number(n) >= (SHOW_AT[key] ?? 1)
// Statistics worth showing, in their original order.
export const shownStats = (stats) =>
  Object.entries(stats || {}).filter(([key, n]) => enough(key, n))
