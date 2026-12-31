// Only recheck a signed payment that Spring reports as awaiting capture.
// Never retry order creation, a provider charge, or the booking itself.
export async function verifyCapture(check, deadline) {
  for (const delay of [0, 1000, 2000, 3000, 4000, 5000]) {
    if (delay) {
      if (deadline && Date.now() + delay >= deadline) break;
      await new Promise(resolve => setTimeout(resolve, delay));
      if (deadline && Date.now() >= deadline) break;
    }
    const result = await check();
    if (result?.status === 202 && result.message === "CAPTURE_PENDING") continue;
    if (result?.success === true && result.status === 200) return;
    throw new Error("Payment verification failed");
  }
  throw new Error("Capture pending");
}
