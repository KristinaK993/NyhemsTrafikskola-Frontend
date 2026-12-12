# Booking API

`bookingApi.ts` and `types.ts` contain the frontend contract for the future Nyhems .NET API. Screens use these methods and types rather than defining booking payloads or URLs.

Configure the API base URL with `VITE_DOTNET_API_BASE_URL` (for local development, `https://localhost:7181`). Never put secrets in frontend environment variables.

`client.ts` sends cookies with `credentials: "include"`. The auth API returns the antiforgery request token in the `X-XSRF-TOKEN` response header; the frontend keeps that request token in memory and sends it in the same named header on write requests. It is distinct from the `NyhemsTrafikskola.XSRF` cookie. The browser manages both cookies, including the HttpOnly authentication cookie.

Authentication state is refreshed from `/api/auth/me` on app startup. Staff only routes require an `Admin` or `Instructor` role in that response. These client-side checks support navigation; the API remains responsible for authorization.

Riskettan sessions are read from `GET /api/course-sessions?courseType=RiskettanBil|RiskettanMC` (`courseSessionsApi.ts`). A signed-in student books with `POST /api/course-sessions/{id}/bookings` and the body `{ "termsAccepted": true }`; the API identifies the student from the authentication cookie, so no profile id or contact details are sent. A booking is presented as confirmed only after the API returns status `Confirmed`.

The inquiry forms (test lesson, MC training, Risktvåan MC) send `POST /api/inquiries` through `bookingApi.ts`, with `type` set to `TestLesson`, `McTraining` or `RisktvaanMc`. No login is needed. The API answers `201` with `{ "status": "received" }` and no id, so a submission caught by the hidden `website` honeypot field (`components/InquiryHoneypot.tsx`) looks the same as a saved one. Validation errors come back as `{ field, message }` and are shown under the matching field; the rate limit (5 per 10 minutes per IP) returns `429` with a message that the form shows as is. The client-side contact rules are in `validation/inquiryForm.ts` and use the same Swedish phone rule as registration (`validation/swedishPhone.ts`).

Staff manage inquiries on `/admin/forfragningar` (`pages/AdminInquiriesPage.tsx`) through `adminInquiriesApi.ts`: `GET /api/admin/inquiries` loads all inquiries once (newest first) and the page groups them into new versus handled (`Contacted`/`Closed`), and into car (test lesson) versus MC (MC training, Risktvåan MC). `POST /api/admin/inquiries/{id}/status` with `{ "status": "New" | "Contacted" | "Closed" }` moves an inquiry; nothing is deleted.
