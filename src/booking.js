// Keep the retry key in memory for the lifetime of a checkout.
export function createBookingSubmitter(api) {
  const keys = new Map()
  return async function submit(slotId, formData, orderId) {
    const body = { slotId, formData }
    if (orderId) body.payment = { orderId }
    const fingerprint = JSON.stringify(body)
    if (!keys.has(fingerprint)) keys.set(fingerprint, crypto.randomUUID())
    const result = await api.post('/appointment/user/book-appointment', body, {
      headers: { 'Idempotency-Key': keys.get(fingerprint) }
    })
    if (!result?.success || typeof result.data !== 'string' || !result.data.trim()) {
      throw new Error('Booking was not confirmed. Check My Appointments.')
    }
    return result.data
  }
}
