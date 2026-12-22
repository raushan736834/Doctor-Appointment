import { lazy } from "react";

// Only screens that render Chakra toasts need its provider. Fetch it in parallel
// with the screen and keep the site's Tailwind base styles on every route.
export function lazyWithToasts(load) {
  return lazy(async () => {
    const [{ default: Page }, { default: ToastProvider }] = await Promise.all([
      load(),
      import("./ToastProvider"),
    ]);
    return {
      default: function ToastPage(props) {
        return (
          <ToastProvider>
            <Page {...props} />
          </ToastProvider>
        );
      },
    };
  });
}
