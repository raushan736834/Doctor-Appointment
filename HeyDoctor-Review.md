# HeyDoctor engineering review

Reviewed the Broadcasts frontend and backend release and the LangChain agent release. Compared the packaged code with the working trees and reran the suites. No application code was changed.

## Release gates

| Priority | Evidence and risk | Change and acceptance check |
|---|---|---|
| 1. Symptom safety | services/symptom_triage.py 53â€“112 and 157â€“182. A missed keyword during a provider outage can produce routine advice. | Require clinical review of emergency escalation, use conservative uncertainty messaging and test paraphrases, negation, mixed symptoms, language variants, provider outages and emergencies during booking. Keep automated routine reassurance disabled until validated. |
| 2. Public doctor data | PublicController.java 87â€“104 and 130â€“136 return entities. Doctor.java 18â€“61 includes personal phone, DOB, email, address, profile image and nested objects. | Use distinct public summary and detail DTOs with approved clinic contacts. Test serialized JSON for every anonymous search and detail route against a field allowlist. Verify the React cards and Python domain models still parse it. |
| 3. Session lifecycle | AuthController.java 114â€“174 sets an HttpOnly cookie and also passes the refresh token to response DTOs. LoginResponse.java 35 includes it in string output. AuthService.java 151â€“175 invalidates refresh tokens without advancing the database session version checked in JWTService.java. | Use cookie-only refresh for browser login. Remove credentials from string representations, logs and React state. After password reset or change, test the old access token, refresh cookie and an existing socket. Require a fresh login. Verify CSRF and origin handling for cookie-based endpoints. |
| 4. Doctor credential changes | DoctorSettingsService.java 25â€“30 and 78 onward edit approved specialization, medical council and education directly. | Stage credential changes for review. Keep the previously verified public profile active. Test approval, rejection and stale decisions. Continue allowing ordinary noncredential edits under the existing policy. |
| 5. AI checkout | main.py 80, booking_state_machine.py 653â€“661 and models/domain.py 162â€“166 define chat and CHECKOUT. No matching React chat client was found. AppointmentDetails.jsx 45â€“58, 150â€“154 and 406 require more reservation state. | Wire a dedicated FastAPI client. On CHECKOUT redeem the existing hold through Spring, receive canonical slot date, time, doctor, ownership and expiry, then open the existing checkout. Never acquire the same hold twice. Test guest-to-login, suspended access, hold expiry, page reload, cash and online booking, repeated confirmation and lost HTTP responses. |
| 6. Full refund rules | DoctorAppointmentService.java 74â€“90 checks ownership and status but allows early completion. A completed visit is permanently ineligible for an admin refund. | Enforce an agreed clinic-time completion rule using the injected Clock. Test before, at and after start, cancellations and concurrent refund versus completion. |
| 7. Refund reconciliation | PaymentService.java 127â€“195 submits a network request while holding a payment lock. RefundRetryScheduler.java 32â€“42 scans failed payments. Known refund IDs are skipped by submission. A lost processed webhook can leave INITIATED unchanged. | Add a reconciliation worker that first reads provider state, matches payment, amount and refund ID, and alerts on stale or exhausted jobs. Use a durable claim with a short database transaction around each state change and retain the same provider idempotency key. Simulate timeout after acceptance, dropped and reordered callbacks, and failed refunds with an ID. |
| 8. Repeatable database startup | application-prod.properties enables Flyway and schema validation. The supplied migrations begin at V2 and alter existing tables. Tests use Hibernate-created H2 tables. | Create a reviewed baseline for new MySQL databases and verify an explicit upgrade path for existing installations. Run V2â€“V10 on representative data. Test schema validation, constraints, row locks and rollback from backup before deployment. |

## Follow-up engineering work

- Replace synchronous Redis calls in the async FastAPI request path with redis.asyncio. Keep ownership and turn-lock checks. Reuse HTTP connection pools, bound requests and test handler cancellation and Redis outages.
- In BroadcastService.java, page queued jobs, monitor oldest queued age, limit repeated failures and add a dead-letter or manual recovery process. Keep the per-recipient uniqueness constraint. Use a shared broker when multiple Spring instances need cross-instance live delivery.
- NotificationRepository.java currently reads an entire inbox. Add cursor pagination ordered by createdAt and id, with a matching database index. Keep unread totals independent of the loaded page. Move admin search from current-page filtering to server-side filtering.
- Split the 1,201.35 kB main JS bundle by patient, doctor and admin route. Measure initial JS and real navigation delay on mobile. Remove source-level password and appointment logging, including SecurityPassword.jsx 106 and Appointments.jsx 121 and 153. Vite currently drops console calls in production.
- Record operational measures for expired checkout holds, captured payments without bookings, stuck refunds, broadcast backlog, triage fallback frequency and AI-to-checkout completion. Use opaque correlation IDs. Exclude credentials, patient names and raw symptoms.
- Keep Java as the single authorization and financial authority. Preserve the Python state machines and provider abstraction. A modular Spring application remains appropriate until measured performance or team ownership justifies splitting services.

## Verification

| Suite | Result |
|---|---|
| Maven clean verify, JDK 21 | 42 passed |
| Vitest with jsdom | 44 passed |
| Python unittest discovery | 58 passed |
| React production build | Passed with bundle size warning |

Additional synthetic probes used SymptomTriageService with no model. The following are observed software outputs, not clinical advice.

| Input | Output |
|---|---|
| I am gasping for air | ROUTINE |
| my face suddenly drooped and my speech is slurred | ROUTINE |
| I have chest pain | EMERGENCY |
| I have no chest pain but a mild rash | EMERGENCY |

These are targeted component probes. They do not validate the live LLM, clinical accuracy or the full chat pipeline. No live MySQL, Redis, Razorpay, Ollama, browser-to-server or cross-instance WebSocket test was run. Review is based on the provided releases and selected workflow traces, not a formal security or clinical audit.