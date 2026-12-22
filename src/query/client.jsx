import { useState, useEffect } from "react";
import { QueryClient, QueryClientProvider, useMutation } from "@tanstack/react-query";

// Writes must run only in response to the initiating action. Never queue them
// for a later reconnect or automatically replay a provider response.
export const writePolicy = {
  retry: false,
  networkMode: "always",
  gcTime: 0,
};

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 15000,
        gcTime: 5 * 60_000,
        refetchOnWindowFocus: true,
        refetchOnReconnect: true,
        retry: false,
      },
      mutations: writePolicy,
    },
  });
}

function SessionQueries({ children }) {
  const [client] = useState(createQueryClient);
  useEffect(() => () => client.clear(), [client]);
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

export function AccountQueries({ user, children }) {
  // Never share a patient or administrator cache across identity boundaries.
  // Token rotation within an account should not discard a checkout.
  const identity = JSON.stringify([
    user?.email,
    user?.doctorId,
    user?.userStatus,
    [...(user?.roles || [])].sort(),
  ]);
  return <SessionQueries key={identity}>{children}</SessionQueries>;
}

export function useFinancialWrite(action) {
  const { mutateAsync, reset } = useMutation({
    mutationKey: ["financial", action],
    mutationFn: (operation) => operation(),
    ...writePolicy,
  });
  // Only the operation closure is passed to the mutation. Release it after
  // settlement rather than keeping the patient's form or signature in state.
  return async (operation) => {
    try {
      return await mutateAsync(operation);
    } finally {
      reset();
    }
  };
}

export function invalidateVisits(client) {
  return Promise.all(
    ["bookings", "payments", "slots", "receipt", "doctorSchedule"].map((key) =>
      client.invalidateQueries({ queryKey: [key] }),
    ),
  );
}
