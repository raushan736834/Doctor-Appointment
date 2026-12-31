import Shimmer from "../Shimmer/Shimmer";
import { useAdmin } from "./AdminAccess";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useApiService } from "../../hooks/useAuthWithAxios";

const root = "/admin/specializations";
const blank = { specialist: "", specialistOf: "", description: "", image: "" };
const labels = {
  specialist: "Name",
  specialistOf: "Category",
  description: "Description",
  image: "Image URL",
};
const button = "rounded-lg border px-4 py-2 font-medium disabled:opacity-40";
export default function Specializations() {
  const api = useApiService();
  const [term, setTerm] = useState(useAdmin().initial);
  const [page, move] = useState(0);
  const client = useQueryClient();
  const catalog = useQuery({
    queryKey: ["admin", "catalog", page, term],
    queryFn: async () => {
      const result = await api.get(root, { page, ...(term.trim() ? { q: term.trim() } : {}) });
      if (result?.success === false || !Array.isArray(result?.data?.content))
        throw new Error("Invalid catalog");
      return result.data;
    },
  });
  const list = catalog.data;
  const [edit, setEdit] = useState(null);
  const [target, setTarget] = useState(null);
  const [busy, saving] = useState(false);
  const [error, fail] = useState("");
  const [notice, success] = useState("");
  function reset() {
    setTarget(null);
    setEdit(null);
    fail("");
    success("");
  }
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    saving(true);
    fail("");
    success("");
    try {
      let response;
      if (target) response = await api.patch(root + "/" + target.id + "/status", { active: !target.active });
      else {
        const body = Object.fromEntries(Object.keys(blank).map((key) => [key, (edit[key] || "").trim()]));
        if (!body.specialist) {
          fail("Enter a name.");
          return;
        }
        response = edit.id ? await api.put(root + "/" + edit.id, body) : await api.post(root, body);
      }
      if (!response.success) throw new Error();
      reset();
      success("Catalog updated.");
      client.invalidateQueries({ queryKey: ["admin", "catalog"] });
      client.invalidateQueries({ queryKey: ["directory"] });
    } catch (err) {
      fail(
        err.status === 409
          ? "This name already exists. Check inactive entries too."
          : "Could not save the change. Please try again.",
      );
    } finally {
      saving(false);
    }
  }
  return (
    <section className="max-w-5xl mx-auto space-y-5">
      <div className="flex flex-wrap gap-3 items-center">
        <h1 className="mr-auto text-2xl font-bold">Specializations</h1>
        <input
          placeholder="Search specializations"
          value={term}
          onChange={(e) => {
            setTerm(e.target.value);
            move(0);
          }}
        />
        <button className={button} disabled={busy} onClick={() => catalog.refetch()}>
          Refresh
        </button>
        <button
          disabled={busy || !!edit || !!target}
          className={button + " bg-indigo-700 text-white"}
          onClick={() => {
            reset();
            setEdit(blank);
          }}
        >
          Add specialization
        </button>
      </div>
      {(edit || target) && (
        <form onSubmit={submit} className="bg-white p-6 rounded-xl space-y-4">
          {target ? (
            <p>
              {target.active ? "Deactivate" : "Activate"} <strong>{target.specialist}</strong>?
              {target.active &&
                " This hides it from public searches and new selections. Existing doctor links and appointments are preserved."}
            </p>
          ) : (
            <>
              <h2 className="font-semibold">{edit.id ? "Edit specialization" : "New specialization"}</h2>
              {Object.entries(labels).map(([key, label]) => (
                <label key={key} className="block">
                  {label}
                  <input
                    className="block w-full border p-2 rounded-md"
                    maxLength={255}
                    required={key === "specialist"}
                    value={edit[key] || ""}
                    disabled={busy}
                    onChange={(e) => setEdit({ ...edit, [key]: e.target.value })}
                  />
                </label>
              ))}
            </>
          )}
          <button className={button + " bg-indigo-700 text-white mr-2"} disabled={busy}>
            {target ? "Confirm" : "Save"}
          </button>
          <button className={button} type="button" disabled={busy} onClick={reset}>
            Cancel
          </button>
        </form>
      )}
      {error && (
        <p role="alert" className="text-red-700">
          {error}
        </p>
      )}
      {notice && <p role="status">{notice}</p>}
      {catalog.isError && <p role="alert">Could not load specializations.</p>}
      {catalog.isPending && <Shimmer variant="list" label="Loading catalog…"/>}
      {list && (
        <fieldset disabled={busy || !!edit || !!target} className="bg-white rounded-xl divide-y">
          {!list.content.length && <p className="p-4">No specializations yet.</p>}
          {list.content.map((row) => (
            <div key={row.id} className="p-4 flex flex-wrap gap-3 items-center">
              <div className="flex-1 min-w-48 break-words">
                <strong>{row.specialist}</strong>
                <p className="text-sm">{row.specialistOf}</p>
                <p className="text-slate-500">{row.description}</p>
              </div>
              <span className={row.active ? "text-emerald-700" : "text-gray-500"}>
                {row.active ? "Active" : "Inactive"}
              </span>
              <button
                className={button}
                onClick={() => {
                  reset();
                  setEdit(row);
                }}
              >
                Edit
              </button>
              <button
                className={button}
                onClick={() => {
                  reset();
                  setTarget(row);
                }}
              >
                {row.active ? "Deactivate" : "Activate"}
              </button>
            </div>
          ))}
          {list.pages > 1 && (
            <div className="p-4">
              <button disabled={!page} onClick={() => move(page - 1)}>
                Previous
              </button>{" "}
              {page + 1} / {list.pages}{" "}
              <button disabled={page + 1 >= list.pages} onClick={() => move(page + 1)}>
                Next
              </button>
            </div>
          )}
        </fieldset>
      )}
    </section>
  );
}
