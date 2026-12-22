import http from "../../config/axiosConfig";
const root = "/api/notifications";
const user = (email) => root + "/user/" + encodeURIComponent(email);
async function read(path, options) {
  const { data } = await http.get(path, options);
  if (!data?.success) throw new Error("Notification request failed");
  return data.data;
}
export const notificationAPI = {
  page: async (before, signal) => {
    const page = await read(root, { params: { size: 20, before: before ?? undefined }, signal });
    if (!Array.isArray(page?.items)) throw new Error("Invalid inbox");
    return page;
  },
  count: async (email, signal) => {
    const count = await read(user(email) + "/unread-count", { signal });
    if (!Number.isSafeInteger(count) || count < 0) throw new Error("Invalid count");
    return count;
  },
  markAsRead: (id) => http.put(root + "/" + id + "/read"),
  markAllAsRead: (email) => http.put(user(email) + "/mark-all-read"),
  preferences: () => read(root + "/preferences"),
  save: async (input) => {
    const { data } = await http.put(root + "/preferences", input);
    if (!data?.success || !data.data) throw new Error("Cannot save preferences");
    return data.data;
  },
};
