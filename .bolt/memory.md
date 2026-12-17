# Project memory

## Product intent & audience

- Web app with user authentication backed by Supabase; production-quality target.
- Agenda/scheduling module: calendar, deadlines ("prazos"), appointments ("compromissos"), with overdue/urgent counters on the dashboard.
- UI copy in Portuguese (Brazil); mobile access is a supported and actively used context.
- New user self-registration is enabled; sign-up must be reachable from the login screen.
- Product name referenced: "Agenda Jurídica".

## Brand personality & voice

- Tone is friendly and reassuring; security copy is explained in plain, non-technical language.

## Visual design & UX direction

- Dark visual identity: dark backgrounds, light text, gold accent buttons.
- Sign-in page (`src/components/SignInPage.tsx`) handles auth modes: email/password sign-in (identifier field lenient, accepts username or email), password reset flow, and sign-up.
- Sign-up UI: email, password (min 8 chars), password confirmation, back-to-login link, and messaging for email-confirmation requirements; "Criar nova conta" button toggles between sign-in and sign-up.
- Responsive pattern: on mobile the sidebar is hidden in favor of a slide-in drawer opened from a top menu button; closes on item selection, "X", or outside tap; same items/actions as desktop.
- Time-related UX anchored to a single canonical timezone (Brasília) so dates are consistent regardless of device settings.

## Decisions, constraints & rationale

- All date/time handling fixed to `America/Sao_Paulo` (GMT-03:00), applied centrally rather than per-component: dashboard "today", calendar and "Hoje" button, overdue/urgent counts, default dates for new items, and date displays.
- Supabase handles auth, registration, and password reset; no credentials stored or hardcoded — never embed real or demo credentials in code or memory.
- Auth logic centralized in `src/hooks/useAuth.tsx`; sign-in/sign-up UI in `src/components/SignInPage.tsx`.
- Sign-up behavior: auto sign-in when Supabase email confirmation is disabled; confirmation-pending messaging when enabled.
- Password reset email content is not controlled by app code; it lives in Supabase's "Reset Password" email template (Authentication → Email Templates). Decision: instruct configuring the template in Portuguese (Brazil), with subject "Redefinição de senha — Agenda Jurídica" and a button using `{{ .ConfirmationURL }}`. The app is prepared to open that link and show the new-password screen.
- Mobile navigation is an overlay drawer (single navigation source of truth, replaces old bottom menu).
- Framework context: Vite + React (JSX), Tailwind CSS, lucide-react for icons; `@/` path alias maps to `src/`. Extra UI/icon/theme packages avoided unless necessary.
- Broader global instructions exist in `.bolt/prompt` and take precedence where relevant.

## Open questions & assumptions

- Assumption: Supabase is the sole auth provider; no OAuth/magic-link flows confirmed.
- Assumption: reset/confirmation emails use Supabase's built-in flow; custom domain unconfirmed. Whether other email templates (confirmation, invite) are also localized to pt-BR is unconfirmed.
- Open: whether Supabase email confirmation is enabled in production (affects sign-up UX).
- Open: whether Brasília time should apply to users in other regions, or a user-selectable timezone is desired later.
- Open: broader product domain and visual identity beyond current screens remain partially undefined.