import Shimmer from "../Shimmer/Shimmer";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { notificationAPI as api } from "./NotificationAPI";

export default function AnnouncementPreferences() {
  const client = useQueryClient();
  const queryKey = ["announcementPreferences"];
  const pref = useQuery({ queryKey, queryFn: api.preferences });
  const save = useMutation({
    mutationFn: api.save,
    retry: false,
    onSuccess: (value) => client.setQueryData(queryKey, value),
  });
  const p = pref.data;
  function toggle(key) {
    const next = {
      announcements: p.announcements,
      emailAlert: p.emailAlert,
      smsAlert: p.smsAvailable && p.smsAlert,
    };
    next[key] = !next[key];
    if (!next.announcements) next.smsAlert = next.emailAlert = false;
    save.mutate(next);
  }
  return (
    <details className="my-4 rounded-xl border p-4 text-sm">
      <summary className="cursor-pointer font-semibold">Announcement preferences</summary>
      <p className="my-2">
        Appointment and security notices stay on. Email and SMS alerts ask you to open your inbox.
      </p>
      {pref.isError ? (
        <button onClick={() => pref.refetch()}>Retry loading preferences</button>
      ) : !p ? (
        <Shimmer variant="text" label="Loading preferences…"/>
      ) : (
        <fieldset disabled={save.isPending} className="space-y-2">
          {[
            ["announcements", "Receive announcements in my inbox"],
            ["emailAlert", "Email alerts"],
            ["smsAlert", "SMS alerts"],
          ].map(([key, label]) => (
            <label key={key} className="block">
              <input
                type="checkbox"
                checked={Boolean(p[key])}
                onChange={() => toggle(key)}
                disabled={
                  (key !== "announcements" && !p.announcements) || (key === "smsAlert" && !p.smsAvailable)
                }
              />{" "}
              {label}
              {key === "smsAlert" && !p.smsAvailable && " (unavailable)"}
            </label>
          ))}
        </fieldset>
      )}
      {save.isError && <p role="alert">Preferences could not be saved.</p>}
      {save.isSuccess && <p role="status">Preferences saved.</p>}
      {window.Notification?.permission === "default" && (
        <button className="mt-3 text-blue-700" onClick={() => Notification.requestPermission()}>
          Allow desktop notifications
        </button>
      )}
    </details>
  );
}
