import Shimmer from "../Shimmer/Shimmer";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useApiService } from "../../hooks/useAuthWithAxios";

export default function PaymentHistory() {
  const api = useApiService();
  const [page, move] = useState(0);
  const { data, isError, refetch } = useQuery({
    queryKey: ["payments", page],
    staleTime: 0,
    queryFn: async () => {
      const response = await api.get("/api/payment/history", { page });
      if (response?.success === false || !Array.isArray(response?.data?.content))
        throw new Error("Invalid payment history");
      return response.data;
    },
  });
  const result = isError ? { error: true } : data;
  return (
    <section className="bg-white border rounded-xl p-4 my-4">
      <h2 className="font-semibold">Online payment history</h2>
      {!result ? (
        <Shimmer variant="table" label="Loading payments…"/>
      ) : result.error ? (
        <p role="alert">
          Could not load payments. <button onClick={() => refetch()}>Retry</button>
        </p>
      ) : (
        <>
          {!result.content.length && <p>No captured online payments.</p>}
          {result.content.map((p) => (
            <div className="flex flex-wrap justify-between gap-3 py-3 border-b" key={p.receiptId}>
              <span>{new Date(p.capturedAtMs).toLocaleDateString("en-IN")}</span>
              <span>{p.receiptId}</span>
              <strong>
                {p.amountPaise == null ? "Amount unavailable" : "₹" + (p.amountPaise / 100).toFixed(2)}
              </strong>
              <span>Refund · {(p.refundStatus || "Unknown").replaceAll("_", " ")}</span>
            </div>
          ))}
          {page > 0 && (
            <button className="mr-4" onClick={() => move(page - 1)}>
              Previous payments
            </button>
          )}
          {!result.last && <button onClick={() => move(page + 1)}>More payments</button>}
        </>
      )}
    </section>
  );
}
