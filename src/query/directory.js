import { useQuery } from "@tanstack/react-query";
import { useApiService } from "../hooks/useAuthWithAxios";

function useDirectoryList(key, path, enabled = true) {
  const api = useApiService();
  return useQuery({
    queryKey: ["directory", ...key],
    enabled,
    staleTime: key[0] === "search" ? 30000 : 300000,
    queryFn: async ({ signal }) => {
      const result = await api.get(path, null, { signal });
      const data = key[0] === "cities" ? (result?.data?.cities ?? result?.data) : result?.data;
      if (result?.success === false || !Array.isArray(data)) throw new Error("Invalid directory response");
      return data;
    },
  });
}

export const useCatalog = () => useDirectoryList(["specialties"], "/api/public/getSpecialist");
export const useCities = () => useDirectoryList(["cities"], "/api/public/cities");
export const useSpecialistDoctors = (keyword) =>
  useDirectoryList(
    ["search", keyword],
    "/api/public/search?keyword=" + encodeURIComponent(keyword ?? ""),
    Boolean(keyword),
  );

export function usePublicDoctor(id, { checkout = false } = {}) {
  const api = useApiService();
  return useQuery({
    queryKey: ["directory", "doctor", id],
    enabled: Boolean(id),
    staleTime: checkout ? 0 : 30000,
    refetchOnWindowFocus: !checkout,
    refetchOnReconnect: !checkout,
    queryFn: async ({ signal }) => {
      const result = await api.get("/api/public/getDoctor/" + encodeURIComponent(id), null, { signal });
      if (result?.success === false || result?.data?.doctorId !== id)
        throw new Error("Invalid doctor details");
      return result.data;
    },
  });
}
