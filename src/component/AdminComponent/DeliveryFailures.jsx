import Shimmer from "../Shimmer/Shimmer";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useApiService } from "../../hooks/useAuthWithAxios";

export default function DeliveryFailures({ refresh }) {
  const api = useApiService();
  const client = useQueryClient();
  const [page, setPage] = useState(0);
  const jobs = useQuery({
    queryKey: ["admin", "broadcast-failures", page],
    refetchInterval: 30000,
    queryFn: async () => {
      const result = await api.get("/admin/broadcasts/failures", { page });
      if (!Array.isArray(result.data)) throw new Error();
      return result.data;
    },
  });
  const resume = useMutation({
    retry: false,
    mutationFn: async (id) => {
      const result = await api.post("/admin/broadcasts/" + id + "/resume");
      if (!result?.success) throw new Error();
    },
    onSettled: () => {
      refresh();
      client.invalidateQueries({ queryKey: ["admin", "broadcast-failures"] });
    },
  });
  return (
    <section className="border-t pt-4 space-y-3">
      <div className="flex justify-between">
        <h2 className="font-bold">Delivery issues</h2>
        <button onClick={() => jobs.refetch()}>Refresh issues</button>
      </div>
      {jobs.isPending ? (
        <Shimmer variant="text" label="Checking delivery…"/>
      ) : jobs.isError ? (
        <p role="alert">Could not load delivery issues.</p>
      ) : !jobs.data.length ? (
        <p>No issues on this page.</p>
      ) : (
        jobs.data.map((job) => (
          <div key={job.id} className="rounded-xl bg-amber-50 p-3">
            <strong>{job.title}</strong> · {job.stored}/{job.recipients} saved
            {job.failures > 0 && (
              <p>
                Inbox batch failed {job.failures} time(s) · {new Date(job.failedAt).toLocaleString()}
              </p>
            )}
            {job.state === "QUEUED" && job.failures > 0 && (
              <p>Next attempt {new Date(job.dueAt).toLocaleString()}</p>
            )}
            {job.externalFailures > 0 && (
              <p>
                {job.externalFailures} email or SMS deliveries failed or unconfirmed. Check the provider
                before resending.
              </p>
            )}
            {job.state === "FAILED" && (
              <button
                className="mt-2 px-3 py-2 text-white bg-indigo-700 rounded-lg"
                disabled={resume.isPending}
                onClick={() => resume.mutate(job.id)}
              >
                Resume remaining inbox deliveries
              </button>
            )}
          </div>
        ))
      )}
      {resume.isError && <p role="alert">Could not confirm resume. Refresh issues to check status.</p>}
      {(page > 0 || jobs.data?.length === 20) && (
        <div className="flex gap-4">
          <button disabled={!page} onClick={() => setPage(page - 1)}>
            Previous issues
          </button>
          <button disabled={jobs.data?.length !== 20} onClick={() => setPage(page + 1)}>
            Next issues
          </button>
        </div>
      )}
    </section>
  );
}
