import { useState } from "react";
import { useApiService } from "../../hooks/useAuthWithAxios";
import { useAuth } from "../GlobalComponent/AuthProvider";
import { button, panel } from "./ReportControls";

export default function AdminSettings() {
  const { user, logout } = useAuth();
  const api = useApiService();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(e) {
    e.preventDefault();
    const { oldPassword, newPassword, confirm } = Object.fromEntries(new FormData(e.currentTarget));
    if (newPassword !== confirm) return setError("Passwords must match.");
    if (new TextEncoder().encode(newPassword).length > 72) return setError("Use at most 72 bytes.");
    setBusy(true);
    setError("");
    try {
      const result = await api.put("/auth/change-password", { oldPassword, newPassword });
      if (!result.success) throw new Error();
      await logout();
    } catch {
      setError("Could not change password. Check your current password and try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className={panel + " max-w-lg space-y-4"} onSubmit={submit}>
      <h1 className="text-xl font-bold">Administrator settings</h1>
      <p>{user?.email}</p>
      {Object.entries({
        oldPassword: "Current password",
        newPassword: "New password",
        confirm: "Confirm new password",
      }).map(([name, label]) => (
        <label className="block" key={name}>
          {label}
          <input
            className="block w-full p-2 border rounded-lg"
            name={name}
            type="password"
            required
            autoComplete={name === "oldPassword" ? "current-password" : "new-password"}
            minLength={name === "oldPassword" ? 1 : 8}
          />
        </label>
      ))}
      {error && <p role="alert">{error}</p>}
      <button className={button} disabled={busy}>
        Change password and sign out
      </button>
    </form>
  );
}
