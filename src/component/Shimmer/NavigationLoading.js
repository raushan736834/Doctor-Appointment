import { createContext, useContext, useLayoutEffect } from "react";

// The visible page loader owns the signal. Background refreshes leave navigation intact.
export const NavigationLoading = createContext(null);

export function useNavigationLoading(variant) {
  const setLoading = useContext(NavigationLoading);
  useLayoutEffect(() => {
    if (!setLoading || !["home", "dashboard"].includes(variant)) return;
    setLoading(true);
    return () => setLoading(false);
  }, [variant, setLoading]);
}
