// FFP Passport — Express Server (Vercel, CommonJS) — v157
// v185 (2026-08-09): LOCATION OFF GOOGLE → FREE OpenStreetMap. Google Places/Geocoding were failing with
//      "enable Billing" (Google Cloud billing disabled), so the activity location search returned no matches.
//      /api/places/suggest|details|reverse now use Photon (photon.komoot.io, OSM) — NO API key, NO billing.
//      Photon returns coords + parts in one call, packed into place_id (ph_<base64>) so /details just decodes it
//      (no 2nd call, no cost). Same {suggestions[]} and {components{country,country_code,region,city,area}}
//      shapes the app already consumes, so no frontend change needed. Legacy Google place_ids still served from
//      places_cache. Re-enabling Google billing is optional now, not required for location to work.
// v184 (2026-08-07): MEAL PLANNER — /api/nutrition/plan now supports a 7-DAY plan (body.week=true or days>=7 →
//      genNutritionWeek → {title,summary,daily_kcal,macros,days:[{day,meals:[{meal,kcal,items[]}]}] (Mon–Sun),tips})
//      and a single-meal SWAP (body.mode='meal' → genNutritionMeal → {meal:{meal,kcal,items[]}}). Week plans are
//      persisted (returns saved_id) like the single-day plan; the single-day path is unchanged. _aiJson gained a
//      maxTokens arg (week=5000) and the AI timeout was raised to 45s for the larger week output.
// v183 (2026-08-07): ONE referral link. /api/billing/checkout now re-attaches the referral code on upgrade:
//      when a signed-in member upgrades with no ?ref (e.g. a free joiner who came via someone's /signup?ref link,
//      whose original ref can't carry across origins to checkout), it looks up members.referred_by → the
//      referrer's referral_code and puts it in the subscription metadata.ref, so creditReferralForInvoice pays
//      recurring commission. The whole platform now shares ONE link: app.findfitpeople.com/signup?ref=<code>.
// v157 (2026-07-02): COACH EMAIL REDESIGN (Grant sign-off). renderCoachReminderEmail rebuilt: hero is a NUDGE title
//      ("Haven't moved today, {name}?") + stake sub — the coach's WORDS are no longer the title; they now sit in
//      their own signed "From Coach AL" bordered section. REMOVED the "G" avatar chip and the streak pill. Copy
//      always drives the ONE action (log today); onboard no longer hijacks the reminder. Data (week chart, 5 pillars,
//      July race) unchanged. NOTE: needs more visuals — logged as follow-up.
//      TIMEZONE-FOR-ANYONE: new tzFromLatLng() (Google Time Zone API, same GOOGLE_PLACES_KEY) — onboarding now sets a
//      member's `timezone` DEFAULT from the coordinates of the city they pick; their real device tz overwrites it on
//      first app open (/api/member/timezone). Graceful (null → keep default). Needs Google "Time Zone API" enabled on
//      the Places project; if off, it silently falls back to device-on-open. So the 5pm reminder lands at each new
//      member's true local 5pm without any manual tz mapping.
// v156 (2026-07-02): (a) GET / now returns {version} = BACKEND_VERSION so the LIVE deployed backend version is
//      VERIFIABLE (RULE 0.6 — no more guessing whether v155 shipped). (b) activeLifeHook: when a member hasn't
//      onboarded (coach_onboarded_at null), the coach card + 5pm reminder LEAD with the "Set my goals" intro invite
//      so existing members get pulled into onboarding (re-engagement), not just brand-new sign-ups.
// v155 (2026-07-02): COACH CARD DATA + ONBOARDING. /api/coach/snapshot now returns snapshot.onboarded + motivations_catalog
//      (for the rich in-app card + the onboarding quick-pick). NEW POST /api/coach/onboard {motivations, goals} saves the
//      member's WHY + goals and sets members.coach_onboarded_at. Frontend ffp-coach-loader renders the rich active-life card
//      (streak, 5 pillars, hook, CTA) + the first-run Coach AL onboarding (intro + motivations grid + goals).
// v154 (2026-07-02): RICH ACTIVE-LIFE EMAIL + GROW-THE-COMMUNITY hook. renderCoachReminderEmail(snap,hook) = email-safe
//      (table + div-bar) render of the approved design: streak hero, weekly minutes chart coloured by pillar, 5-pillar
//      breadth, live July-race row, smart CTA. Snapshot now also has connections + nearby_meetups; activeLifeHook adds
//      SPARSE-AREA branches → invite a friend / host a meet-up / share (Grant: when meet-ups/connections are few, grow the
//      community). The 5pm cron now sends this rich email + a hook-driven push (same message on both). ?dry=1 previews the hook.
// v153 (2026-07-02): ACTIVE-LIFE SNAPSHOT ENGINE. NEW computeActiveLifeSnapshot(memberId,tz) — the one data brain:
//      weekly minutes/day by PILLAR (fitness/sports/wellness/adventure/recovery via taxonomy + keyword fallback),
//      pillar breadth (of 5), streak, live points-race standing (quest_leaderboard), goals+motivations, one nearby
//      meet-up/experience. + activeLifeHook(snap) picks the single best motivating angle (shared by card/email/push).
//      NEW POST /api/coach/snapshot {refresh}. ANTI-DOUBLING: retired coach-nudges + streak-nudge crons (5pm reminder
//      is the single daily Coach push; streak REWARDS are a trigger, unaffected). NEXT: rich email + card render + onboarding.
// v152 (2026-07-02): FFP ACTIVE-LIFE COACHING BRAIN. NEW shared FFP_ETHOS const (5 pillars + coaching mindset + tone) +
//      FFP_MOTIVATIONS catalog + motivationLabels() — injected into Coach AL (card line, summary, chat) AND the
//      pro/partner agent, so every AI surface thinks the same active-lifestyle way. NEW members columns motivations/goals/
//      coach_onboarded_at (migration member_motivations_goals_coach_onboarding). Coach chat now pulls motivations+goals.
//      NEW /api/member/timezone (real browser tz for the 5pm reminder). NEXT: onboarding flow, snapshot engine, rich email/card.
// v151 (2026-07-02): (a) COACH refresh window 3h→5min (Grant: keep Coach AL current all day; app polls every 5 min).
//      (b) NEW GET /api/cron/daily-activity-reminder (HOURLY cron in vercel.json): at 17:00 in each member's local tz,
//      if they have NOT logged an activity that day, Coach AL nudges via PUSH + EMAIL, once/local-day, honours
//      no_coach_nudges. Uses new members.timezone (default Asia/Dubai) + members.last_daily_reminder_on. ?dry=1 / ?only= / ?force=1 for testing.
// v150 (2026-07-02): COACH LINE FRESHNESS — the coach card was frozen all day (cached 24h, only recomputed on a new
//      log). Now: refresh window 24h→3h so it updates through the day; computeCoachProfile adds part_of_day/local_hour
//      (Dubai) to facts; the coach_line prompt opens time-appropriately + is told to VARY the angle (temperature 1);
//      coachLineFallback is time-of-day aware and rotates by the hour. Feels current + fresh, not static.
// v149 (2026-07-02): PER-CONTEXT SENDER — added MAIL_FROM_BOOKING ("Find Fit People" <noreply@findfitpeople.com>) +
//      mailFromFor(brand). /api/notify/member now picks the sender by brand ('booking' → Find Fit People, else FFP
//      Passport), so the two noreply addresses stay cleanly branded. Marketplace passes brand:'booking'. (~L1076.)
// v148 (2026-07-02): EMAIL SENDER SPLIT — Passport mail now from "FFP Passport" (was "Find Fit People"); marketplace
//      keeps "Find Fit People" in its own build. One-line MAIL_FROM default change (see ~L1071). Caveat noted there re /api/notify/member.
// v147 (2026-07-01): AUTH ROOT-CAUSE FIX (Rio confirm-email bug). NEW POST /api/auth/prepare-signin {email}: sign-in
//      preflight — returns {exists:false} for unknown emails (front → "Become a member"), and for a real member
//      ensures a Supabase auth user exists PRE-CONFIRMED (admin.createUser email_confirm:true → NO Supabase email).
//      login.html sign-in now calls it, then signInWithOtp({shouldCreateUser:FALSE}). Result: sign-in never mints an
//      orphan auth user and Supabase never sends its dead "confirm signup" link. (Members are the identity; auth users
//      are synced just-in-time.) Requires supabase = SERVICE_ROLE client (it is, L510).
// v146 (2026-07-01) [b] COACH LEARNS HABITS + POSITIVE INFLUENCE. computeCoachProfile now pulls 120 days and derives
//      real habits into facts: favourites (top-3), variety, typical_session_min, weekend_share (weekday-regular vs
//      weekend-warrior), longest_streak. The memory `summary`, the `coach_line` prompt and coachLineFallback now use
//      these to coach from real patterns and be a genuinely positive influence (reinforce their active identity,
//      celebrate progress) — while still protecting streaks (never "slipping" to a consistent member).
// v146 (2026-07-01) [a] COACH MOMENTUM BUGFIX. computeCoachProfile was calling a 30-day-consistent, 30-day-streak
//      member "slipping" — momentum was a naive 7d-vs-prior-7d activity COUNT with zero streak awareness. Now:
//      compute a real consecutive-day `streak` + `logged_today`; momentum is STREAK-AWARE (streak>=7 → 'rising';
//      only 'slipping' for a real drop when NOT on a streak); facts carry streak/logged_today; at_risk requires
//      streak===0. coach_line AI prompt + coachLineFallback + /api/coach/chat all celebrate streaks and never say
//      "slipping" to a consistent member. /api/coach/profile now recomputes (not serves 24h cache) once the member
//      has logged since the profile was built, so "trained this morning" is reflected immediately.
// v145 (2026-07-01): COACH GRANT = ACTIVE-LIFESTYLE COACH. computeCoachProfile now also writes a 2nd-person,
//      actionable `coach_line` (member_coach_profile.coach_line; AI + coachLineFallback rules) returned by
//      /api/coach/profile. NEW conversational support: POST /api/coach/chat {refresh,message} — Claude grounded
//      in THIS member's summary+facts+recent logs+first name+prior turns (member_coach_messages), persists the
//      exchange; POST /api/coach/history {refresh} returns the thread. Replaces the member app's 9 canned tips.
// v144 (2026-07-01): PUSH APP-SCOPING (fixes member push showing "from FFP Pro"). push_subscriptions +
//      device_push_tokens get an `app` column; /api/push/subscribe + register-device store it; sendPushToMember +
//      sendFcmToMember send ONLY to app='member'. Frontend (ffp-pwa.js + ffp-native-push.js) tag the app from the
//      URL (professional/provider/booking/member). Existing subs re-tag on next app open.
// v143 (2026-07-01): WEEKLY SUMMARY RESKIN — moved off the old dark theme onto the new LIGHT brand (navy hero +
//      white FFP logo + white body bands + Find-Fit-People signoff + light footer), matching the wrap-up/welcome.
//      Light `C` palette + gold for text-yellow + light bar tracks; yellow CTA. Data/sections unchanged.
// v142 (2026-07-01): WEEKLY SUMMARY — "Near you this week" section: real people to connect with + meet-ups near
//      you to join. New RPC member_weekly_opportunities(p_me) (top 3 unconnected matches by shared sport/city +
//      up to 3 upcoming meet-ups in their city/region, next 10 days, not hosted/joined). Rendered in
//      renderSundaySummary (dark theme, hides when empty). Welcome email: box-free steps 2–4 + Day-1 streak.
// v141 (2026-07-01): STREAK REWARDS + NUDGE. DB: member_activity_streak(p_me) (consecutive days, ONE make-up save)
//      + trigger activity_streak_reward (credits $20 at 14 / $50 at 30 as a transactions 'in' row → shows in
//      earnings balance + bell notif; existing streaks seeded so no back-pay). GET /api/cron/streak-nudge (daily
//      14:00 UTC): evening push to members who haven't logged today — "keep your N-day streak" / new members
//      "Day X of your first 14". notifyMember only. cronAuthed; ?only test.
// v140 (2026-07-01): ONBOARDING LIFECYCLE DRIP. Welcome email reskinned to the new brand (install-the-app = step 1;
//      steps: install / complete profile / Open Connections / Log an activity). New members.lifecycle_sent jsonb.
//      ffpLifecycleEmail() shell + sendProfileReminderEmail + sendWinbackEmail. GET /api/cron/lifecycle (daily 07:00
//      UTC, cronAuthed): profile-reminder (incomplete 3+ days after signup, once) + we-miss-you (complete profile,
//      7+ days inactive, max 1/21 days). ?only=<email|id>, ?preview=profile|winback to force-send for testing.
// v139 (2026-07-01): SUMMARIES ARE MANDATORY — removed the opt-out skips on monthly-wrapup (no_monthly_email)
//      and sunday-summary (no_weekly_email). Members can't opt out of summaries (leaving the platform is the
//      only opt-out). Other emails' opt-outs untouched.
// v138 (2026-07-01): WRAP-UP HERO = Quest-feature-card style — background photo (email-safe td `background`
//      image + navy bgcolor fallback) with the white FFP logo top-left and the title/stats overlaid on a
//      bottom dark gradient (was a flat navy band + separate photo). Adds the FFP logo to the wrap-up email.
//      Test-recipient list: monthly-wrapup + sunday-summary `only` now accept a comma-separated email/id list.
// v137 (2026-07-01): ADMIN-TRIGGERABLE BATCH SENDS. New cronAuthed(req) helper — cron endpoints
//      (monthly-wrapup, sunday-summary, meetup-reminders, coach-nudges) now accept EITHER CRON_SECRET
//      OR a valid ?admin_id=<admin_users.id> (whitespace-trimmed, so a stray newline in the env can't 401).
//      Powers the Admin → Emails panel: "Send test to me" (?only=<admin email>&force=1) + "Send to everyone"
//      (?force=1) with NO secret. Manual browser ?secret= URLs no longer needed.
// v136 (2026-07-01): MONTHLY WRAP-UP redesign — world-class, email-safe full-width doc (ffpWrapupEmail): brand hero
//      + storage photo, Coach AL (connect/commend/recommend), QuickChart activity doughnut, WHAT-YOU-DID bars,
//      CONNECT+ENGAGE, YOU-vs-CONNECTIONS leaderboard, FIT-PEOPLE-FOR-YOU matches, month-vs-month, HOW-YOU-COMPARE
//      cohort (all + gender/age, gated >=5). New data RPC member_monthly_wrapup_v2 (adds active_days/prev_minutes/
//      compare/connections/matches). Quiet-member branch relit to light theme. "Find Fit People" motif woven through.
// v135 (2026-06-30): MONTHLY WRAP-UP email. GET /api/cron/monthly-wrapup (CRON_SECRET; ?only=<id|email> test;
//      ?force=1 send-all-now) sends on the 1st (UTC): active members get last-month stats (member_monthly_wrapup
//      RPC) + "do more of what you love"; quiet members get a warm come-back. Vercel cron '0 0 1 * *'. Honours
//      preferences.no_monthly_email. Mirrors the sunday-summary pattern (mailer + brandEmail + MAIL_FROM).
// v134 (2026-06-30): BROADCAST APP-AUDIENCE ROUTING. /api/admin/broadcast accepts `app` (member|professional|
//      provider|booking|all) and stamps notifications.scope EXPLICITLY per app so a broadcast never crosses into
//      the wrong app (fixes Pro/Provider notifications leaking onto the member Passport). GET /api/notifications/:id
//      scope param generalised to member|professional|provider|booking. Phone push only fires when members are in scope.
// v133 (2026-06-29): LOG ACTIVITY FROM A SCREENSHOT/PHOTO — /api/ai/parse now accepts an `image` (base64 data
//      URL); when present it sends a Claude vision message (image block + instruction) instead of plain text, so a
//      screenshot of a Strava/Garmin/Apple/WHOOP/treadmill/gym-board summary is read into the SAME activity JSON
//      the text parser returns (frontend fill reused). text now optional when an image is given. Also works for food images.
// v132 (2026-06-29): FITNESS LEVEL VOCABULARY restored to the correct set everywhere — AI parse prompts
//      (meetup_search + meetup_compose) and the MS_LV/MC_LV validation arrays now read
//      Just started/Recreational/Skilled/Highly skilled/Professional (was the dead Not Tried/Social/
//      Competitive/Representative set). Matches the DB taxonomy + frontend (ffp-taxonomy.js) + passport card.
// v131 (2026-06-29): CRITICAL HOTFIX — line 990 was `const MAIL_FROM = process.env.MAIL_FROM || MAIL_FROM;`
//      (self-reference left by the v129 email-standardisation replace-all). With MAIL_FROM env unset this
//      throws "Cannot access 'MAIL_FROM' before initialization" at MODULE LOAD → FUNCTION_INVOCATION_FAILED
//      on EVERY route (incl. /api/auth/exchange → no CORS header → login dead). Restored the literal default.
// v130 (2026-06-28): WORLD-CLASS LOCATION — /api/places/details now returns STRUCTURED address components
//      (country, country_code, region, city, area) parsed from Google addressComponents + caches them in
//      places_cache. Foundation for member geocoded location (members.region/area/lat/lng/place_id/location_label).
// v129 (2026-06-28): EMAIL SENDER standardised — all outbound mail now uses one `MAIL_FROM` constant,
//      default '"Find Fit People" <noreply@ffppassport.com>'. Domain → @findfitpeople.com is a one-env-var
//      flip (set MAIL_FROM in Vercel) AFTER findfitpeople.com is SPF/DKIM-authorised in the SMTP provider.
// v128 (2026-06-28): NOTIFICATIONS "Clear all" is now SERVER-SIDE (was localStorage-only → failed to persist,
//      so all notifs reappeared). New column members.notifs_cleared_at; GET /api/notifications filters out rows
//      created<=cleared_at; new POST /api/notifications/clear sets it; member_pending_reviews RPC also respects it
//      (review prompts for sessions logged before the clear no longer return). Frontend calls the clear endpoint.
// v127 (2026-06-28): AI PARSE kind:'activity' now also extracts steps, max_heart_rate and hr_zones_min
//      (z1..z5 minutes) so the Log Activity AI agent fills those fields too (was only activity/duration/
//      distance/calories/avg_hr/date/time/location/notes). Frontend maps them to log-steps/log-maxhr/log-z1..5.
// v126 (2026-06-28): SUNDAY SUMMARY redesign (approved mockup) — flat, graph-led, NO boxes/pills. Ranking PILLS →
//      horizontal bars; coach note + tier status de-boxed (flat left-accent / inline bar); added a 7-day "week in
//      motion" bar graph, a Nutrition strip, a WHOOP recovery line, a top milestone banner, and a Connect/Engage/Track
//      nudge block (drives platform behaviour). Cron enriches the digest with week_days/active_days, nutrition
//      (food_logs), wearable (member_wearable_daily), milestone (member_milestones) — all defensive (sections hide if absent).
// v125 (2026-06-28): NATIVE PUSH (Phase 1). New table device_push_tokens + POST /api/push/register-device |
//      /api/push/unregister-device. sendPushToMember/sendPushToAll now ALSO send via FCM HTTP v1 (service-account
//      JWT→token, prune UNREGISTERED) alongside web push — so milestones/bookings/coach/broadcasts reach native
//      iOS/Android automatically. No-op until env FCM_SERVICE_ACCOUNT_JSON is set + a device registers (safe to ship now).
// v124 (2026-06-28): CALENDAR ↔ BOOKING contract. /api/calendar/add-event now accepts the booking-team shape
//      ({title,start_utc,end_utc,timezone,location,description,url,booking_id}) + the original; `booking_id` is an
//      IDEMPOTENCY key (events tagged via extendedProperties.private.ffp_booking_id → no duplicates on retry; end
//      defaults to +60min). PAID bookings now add to the member's Google Calendar inside finalisePaidCheckout (Passport
//      owns paid); free/credit/held are added by the booking site calling add-event. Both fire-and-forget.
// v123 (2026-06-28): calendar add-event now honours an `event.tz` (sets start/end timeZone) so appointments land
//      at the right local time. Pro scheduling "Add to my Google Calendar" per occurrence uses it.
// v122 (2026-06-28): GOOGLE CALENDAR connector (shared by Professionals dashboard + Booking app). Tables
//      google_calendar + calendar_oauth_states. OAuth2: POST /api/calendar/google/connect {refresh,return_to?}
//      → consent URL; GET /api/calendar/google/callback stores tokens; /status, /disconnect; POST /api/calendar/add-event
//      {refresh,event} writes to the caller's calendar (getValidGoogleAccess refresh + 15s timeouts; never throws).
//      Needs Vercel env GOOGLE_CLIENT_ID/SECRET + the redirect URI & calendar.events scope on the Google Cloud OAuth client.
// v121 (2026-06-28): MILESTONES/PBs. New table member_milestones + detect_member_milestones (PB distance/duration
//      per activity, 7/14/30/50/100/365-day streaks, new-country) + member_mark_milestones_seen. POST /api/milestones/check
//      detects, phone-pushes NEW ones once (pushed_at dedup, capped >3 → one combined push), returns unseen for the
//      Passport celebration popup. Member app calls it on load + after Log Activity; shows popup; marks seen.
// v120 (2026-06-27): AI HARDENING — every Anthropic call now has a 25s AbortSignal.timeout so a hung model
//      can't hang the request (returns gracefully via each endpoint's try/catch; agent helper returns
//      {error:'ai_timeout'|'ai_unreachable'}). Endpoints already guard missing key (503) + API errors (502);
//      front-ends already show friendly fallbacks (503 / unparseable / network) and re-enable their buttons.
// v119 (2026-06-27): ADMIN BROADCAST TARGETING. POST /api/admin/broadcast now accepts a `segment`
//      { type:'membership'|'country'|'gender', value } resolved server-side to member_ids (status='active');
//      'all'/no segment still broadcasts to everyone. In-app rows + phone push both honour the segment.
// v118 (2026-06-27): ADMIN PROVIDER APPROVAL FIXED. Built the missing POST /api/admin/provision-provider (the
//      Applications-queue "Approve" button POSTed here but the route never existed → Approve silently failed).
//      Verifies the admin via their Supabase access JWT (new verifyAdminAccessJwt) + admin_users, then creates/
//      upgrades the member + provider with the chosen tier/expiry/fee, marks the application approved, emails the invite.
// v117 (2026-06-27): NOTIFICATION SEPARATION — notifications.scope ('professional'|'member', set by a BEFORE-INSERT
//      trigger from the link: *professional-dashboard* → professional, else member). GET /api/notifications/:id now
//      filters by ?scope= (defaults to 'member', so the Passport bell never shows pro-business alerts; the pro
//      dashboard passes ?scope=professional). Member app needs no change. Backfilled existing rows.
// v116 (2026-06-27): COACH support_ops streak/quiet now carry the friend's latest SHARED activity_id so the
//      "Support your crew" card opens their activity card (to high-five) instead of just their profile page.
//      pro_workout_log_session shares coach workouts to connections (shared=true). (No new endpoints.)
// v115 (2026-06-27): PRO WORKOUTS (foundation). DB pro_workouts (kind template/assigned/session, exercises jsonb) +
//      RPCs pro_workout_save / _list / _log_session / _delete. pro_workout_log_session resolves the client's email →
//      members.id and pushes a finished session to their Passport activity_logs (source='coach', metrics.exercises +
//      coach name) + notifies them; respects assert_pro_owner. NEW POST /api/pro/workout/draft — AI Coach drafts an
//      editable workout {title,notes,exercises:[{name,sets:[{reps,weight,effort}],note}]} for the coach to edit, log
//      live, or assign per day. Pro-dashboard UI is the next layer.
// v114 (2026-06-27): WHOOP SYNC HARDENING — fixes "Sync failed - try again". Root cause: a stale/rejected access token
//      (401 from WHOOP) had no retry, and any non-OK pull could 500 the whole sync with no visible reason. Now: the
//      sync's pull() helper force-refreshes the token once on a 401 and retries; non-OK responses record the HTTP
//      status into wearable_debug + the response `error` (visible, not silent); a dead refresh token returns
//      {ok:false, reconnect:true, error:'whoop_auth_expired'} (frontend tells the user to reconnect) instead of a
//      generic 500. getValidWhoopAccess(row, force) added + keeps the in-memory row token current after refresh.
// v113 (2026-06-27): COACH SOCIAL ACCOUNTABILITY (Phase 3). computeCoachProfile now also derives support_ops from
//      member_connections (accepted): a connection QUIET (last active 10-60d) → "check on them"; on a STREAK (≥3
//      consecutive days) → "high-five"; plus the member's own upcoming hosted meetups with open spots → "invite your
//      crew". Stored in member_coach_profile.support_ops + returned by /api/coach/profile. coach-nudges cron uses
//      socialNudge() as the fallback when no personal nudge fires. PRIVACY: only activity STATUS (active/quiet/streak)
//      crosses between members — NEVER another member's health metrics. (Phase 3 = backend + nudge; optional Passport
//      "Support your crew" card is a separate frontend step.)
// v112 (2026-06-27): COACH NUDGES (Phase 2). evalCoachNudge() — pure rules over member_coach_profile.facts + TODAY's
//      recovery + whether they logged today → 1 proactive message: recovery_low (ease off), recovery_high (push),
//      nudge_back (at-risk), momentum (slipping). GET /api/cron/coach-nudges (secret-gated daily @ 03:00 UTC; ?only=
//      <member|email>, ?dry=1 to preview). Delivered via notifyMember = bell + push, NO email. 1/day enforced by new
//      member_coach_profile.last_nudge_at/last_nudge_key cols. Honours preferences.no_coach_nudges. AI writes nothing here.
// v111 (2026-06-27): COACH MEMORY (Phase 1). NEW table member_coach_profile (summary + facts jsonb). computeCoachProfile()
//      distils each member's recent activities + wearable recovery/sleep/strain + connections into deterministic FACTS
//      (cadence, momentum, top activity, last-active, latest recovery/sleep, at_risk) + one cheap Haiku "memory" summary.
//      POST /api/coach/profile {refresh} (on-demand, cached 24h). GET /api/cron/coach-profiles (secret-gated nightly batch
//      — add to vercel.json). Sunday-summary coach_note now reads the profile so the note is personal. Phases 2 (nudges)
//      + 3 (social accountability) will read the same profile. Spec: FFP-COACH-MEMORY-SPEC.md.
// v110 (2026-06-27): WHOOP SLEEP + RECOVERY + STRAIN (builds #2/#3). Scopes += read:sleep read:recovery read:cycles
//      (must be ticked on the WHOOP app; existing users must RE-CONNECT). Sync now also pulls sleep/recovery/cycle
//      → public.member_wearable_daily (sleep_hours/efficiency/performance, recovery_pct, resting_hr, hrv_ms, strain),
//      merged per day. Webhook also handles sleep.updated. NEW POST /api/wearables/daily {refresh} → last 30 days.
//      Backfill stays OPEN (no date cap, per Grant).
// v109 (2026-06-27): WHOOP DURATION FIX — duration_sec must be the 0-59 SECONDS COMPONENT (check constraint
//      activity_logs_duration_sec_check), but we were writing the whole workout length in seconds → every insert
//      rejected. Now duration_min = floor(totalSec/60), duration_sec = totalSec % 60. (Found via wearable_debug.)
// v108 (2026-06-27): WHOOP SYNC RELIABILITY — whoopUpsertActivity now THROWS on an activity_logs insert/update
//      error (no longer swallows it; last_synced only set on real success). /api/wearables/whoop/sync counts only
//      truly-saved workouts and records the first error in public.wearable_debug + returns {error}. (Diagnosing
//      why inserts silently failed despite synced>0.)
// v107 (2026-06-26): WEARABLES — (1) NEW POST /api/wearables/whoop/sync {refresh} PULLS recent workouts with the
//      stored token → upserts (reconciliation/backfill, not just webhooks). (2) whoopUpsertActivity now stores
//      per-workout extras in activity_logs.metrics jsonb (max_hr, strain, hr_zones_ms, sport_id). (3) GET
//      /api/members/:id/activity-logs now also returns source + metrics (for the "via WHOOP" badge + richer card).
// v106 (2026-06-26): WHOOP SCOPES FIX — invalid_scope was caused by the bad name `read:cycle` (valid is
//      `read:cycles`). Trimmed the request to only what we use now: `offline read:profile read:workout`.
// v105 (2026-06-26): WHOOP CONNECT FIX — the OAuth `state` is now a SHORT random hex token stored server-side
//      (new table wearable_oauth_states: state→member_id, single-use, 10-min TTL) instead of a long signed token.
//      WHOOP was mangling the long state on the round-trip → callback failed with reason=state. connect inserts
//      the state; callback looks it up + deletes it. (mintWearableState/verifyWearableState now unused.)
// v104 (2026-06-26): CALORIE FOOD PARSE — /api/ai/parse kind:'food' now returns a per-item "meal"
//      (breakfast|lunch|dinner|snacks) assigned ONLY from what the user says (e.g. "eggs for breakfast and a
//      salad for lunch" → split across sections); "" when unstated (frontend falls back to time-of-day). No
//      longer dumps everything into the current-time bucket.
// v103 (2026-06-26): WEARABLES (WHOOP direct, OAuth 2.0 + webhooks). POST /api/wearables/connect {refresh,provider}
//      → authorize URL; GET /api/wearables/whoop/callback (token exchange + profile → upsert member_wearables);
//      POST /api/wearables/whoop/webhook (raw-body HMAC-SHA256 signature check → fetch workout → normalise into
//      activity_logs source='whoop', dedup by external_id); POST /api/wearables/disconnect + /status. Garmin
//      scaffolded (503 not_configured until GARMIN_* keys). Env: WHOOP_CLIENT_ID, WHOOP_CLIENT_SECRET
//      (+ optional WHOOP_REDIRECT_URI, MEMBER_APP_URL). DB: member_wearables (RLS-locked) + activity_logs.source/external_id.
// v102 (2026-06-26): NUTRITION PLAN — POST /api/nutrition/plan {prompt} → {plan:{title,summary,daily_kcal,
//      protein_g,carbs_g,fat_g,meals:[{meal,kcal,items[]}],tips[]}}. Powers the Calorie Tracker › Meal Planner
//      ("Ask Coach") tab. Same Anthropic key + WORKOUT_MODEL (Haiku) as /api/workout/generate; JSON-only output.
// v101 (2026-06-22): ACTIVITY MULTI-PHOTO — GET /api/members/:id/activity-logs now also returns the
//      photos text[] column (up to 8 images per activity). photo_url stays the cover (photos[0]).
// v100 (2026-06-20): MEET-UP LEAVE NOTIFY — /api/meetups/notify supports {kind:'leave', meetup_id, member_id, pending}
//      → emails the HOST that an attendee cancelled their spot / withdrew a request. The in-app host
//      notification is written transactionally by the leave_meetup RPC (so it fires even if the email POST is missed).
// v99 (2026-06-16): GAP #1 — generic POST /api/pay/booking-checkout {booking_id} → {url}. Charges any unpaid
//      bookings row (Experiences/Trips via create_booking, paid Events via book_event_order — both carry
//      provider_id + total_aed) on the listing's connected facility account; success → /api/pay/confirm
//      kind='booking' → mark_booking_paid (+ "Payment confirmed" notify). Same Connect Standard / zero-fee /
//      idempotent finalise as session-checkout; webhook backup covers kind='booking' too.
// v98 (2026-06-14): MULTI-CURRENCY minor-units. toMinorUnits(amount,currency) replaces hardcoded ×100 in all
//      charge endpoints + refund — zero-decimal currencies (JPY, VND, KRW, …) charge ×1 not ×100 (no 100×
//      overcharge). Refund response returns the native refunded amount + currency. Tourist-market currencies safe.
// v97 (2026-06-14): MULTI-CURRENCY (phase 1). connectedCheckout now charges in the PARTNER'S currency
//      (providers.currency / professionals.currency, default AED) instead of hardcoded 'aed' — the four
//      /api/pay/* charge endpoints read + pass it. Connect Standard settles natively in the partner's currency.
// v96 (2026-06-14): REFUNDS + PAID NOTIFICATION. (a) POST /api/pay/refund {booking_id} — issues the Stripe refund
//      on the SAME connected account as the charge (direct-charge refund) for the amount cancel_booking computed
//      (refunded_aed); resolves acct via providers/pro_slots->professionals; idempotent (idempotencyKey). (b)
//      finalisePaidCheckout now fires the "payment confirmed / membership active" bell+push via notifyMember ONCE
//      (guarded against the confirm+webhook double-call), so Passport owns the paid message and the booking site
//      should send only "booking received". No new env.
// v95 (2026-06-13): PRO Connect onboarding (/api/pro/connect/start|return|refresh) + BOOKING PAYMENTS — connected-
//      account Checkout for cash sessions & package purchases (/api/pay/session-checkout, /api/pay/pro-session-checkout,
//      /api/pay/buy-plan, /api/pay/buy-pro-package), idempotent finalise via /api/pay/confirm + the Stripe webhook
//      (mark_booking_paid / grant_member_plan / grant_pro_package). Direct charges, zero application fee. Env:
//      BOOKINGS_URL (booking-site return), PRO_DASH_URL (optional). NEW DB cols: provider_member_plans.stripe_session_id,
//      pro_client_packages.stripe_session_id (grant idempotency).
// v94 (2026-06-12): FACILITY PAYMENTS — switched Connect onboarding to ACCOUNT LINKS (Stripe-hosted), since new
//      platforms no longer get an OAuth client_id without platform-profile review. POST /api/facility/connect/start
//      (refresh-token auth → owner check → ensure a Standard account via accounts.create → accountLinks.create →
//      returns hosted onboarding URL) + GET /api/facility/connect/return (retrieve account → charges_enabled?
//      → payments_status 'connected'/'onboarding' → bounce to Billing) + GET /api/facility/connect/refresh (new
//      link when expired). NO client_id / redirect URI needed — only STRIPE_SECRET_KEY (set) + Connect enabled.
//      Optional env: PROVIDER_DASH_URL, BACKEND_BASE_URL. Zero application fee. (Replaces the v93 OAuth flow.)
// v92 (2026-06-10): MEET-UP INVITE — POST /api/meetups/:id/invite lets a member invite chosen FFP
//      connections to a meet-up (same as quest invites): each gets a bell + push deep-linking to it.
// v91 (2026-06-10): MEET-UP MATCH NOTIFY — POST /api/meetups/notify {kind:'new'} notifies every member
//      who matches the MEET-UP's own criteria (city, gender, age range, via meetup_match_members RPC),
//      not the host's profile. Host + notifications-off members are excluded. Bell + phone push, deep link.
// v90 (2026-06-10): Meet-up notification deep links — the host's "wants to join" + the attendee's
//      "confirmed" notifications now carry ?meetup=<id> so tapping opens that specific meet-up's detail
//      (host lands right on the Approve/Ignore request queue), not just the generic meet-ups panel.
// v89 (2026-06-10): Activity photos — /api/storage/upload now allows the 'activity-photos' bucket (was
//      quest-images only), so the Log Activity photo upload's server fallback works for members.
// v88 (2026-06-10): SHARED ACTIVITIES — POST /api/activity/notify lets a member who logged an activity
//      with "Share with my connections" ON notify everyone in their collection (member_connections):
//      each gets a bell + phone push ("<Name> logged an activity — tap to see how it went") that deep
//      links to the activity card. Self is skipped; only fires for a shared activity owned by the caller.
// v87 (2026-06-09): QUESTS — /api/quests + /api/quests/:id now return created_by (so the member dashboard
//      can show the Edit-quest button to the owner — the photo can only be changed via Edit, so this also
//      unblocks swapping a quest photo). New POST /api/quests/:id/invite — a member invites chosen FFP
//      connections to "join me" on a quest; each invitee gets a bell row + phone push (via notifyMember)
//      with a deep link that opens the quest. Self-invites and the inviter are skipped.
// v86 (2026-06-09): MEET-UP REMINDERS — two windows: a DAY-BEFORE nudge (2–24h out) gated to daytime
//      (05–18 UTC = 9am–10pm UAE, so it never buzzes at 3am), and a STARTING-SOON nudge ~2h before (own
//      flag reminder_2h_sent_at so both fire). Each delivers bell + push + email. Vercel cron moved 3am→6am
//      UTC (10am UAE). NOTE: the 2h reminder needs the cron to run HOURLY — Vercel Hobby only runs it daily,
//      so an hourly external ping is required for the 2h one (day-before works on the daily run).
// v85 (2026-06-09): IN-APP BELL + PUSH together. New notifyMember(memberId, {title,body,icon,link}) helper
//      inserts a notifications-table row (bell) AND sends the phone push in one call. All event triggers now
//      use it, so meet-up request/confirm/cancel/24h-reminder, event RSVP and /api/notify/member each land in
//      the in-app bell, on the lock screen, and (where applicable) by email. Admin broadcast already did both.
// v84 (2026-06-09): PUSH TRIGGERS wired into real events — meet-up request (to host), confirmed/approved,
//      cancelled (to all attendees), the 24h "coming up" reminder cron, event RSVP, and the generic
//      /api/notify/member. Each now also fires a phone push alongside its existing email.
// v83 (2026-06-09): WEB PUSH (phone notifications). New push_subscriptions table + endpoints
//      /api/push/subscribe (upsert + welcome push), /api/push/unsubscribe, /api/push/test. Helpers
//      sendPushToMember / sendPushToAll (web-push + VAPID from env; prune dead 404/410 endpoints). Admin
//      broadcast now also delivers as a phone push to opted-in members. Needs env VAPID_PUBLIC_KEY /
//      VAPID_PRIVATE_KEY / VAPID_SUBJECT (public key has a baked default). PUSH_READY=false → safe no-op.
// v82 (2026-06-08): 14-DAY FREE TRIAL. /api/billing/checkout now starts every subscription with
//      trial_period_days:14 — the card is captured upfront (Stripe Checkout default) and the first real charge
//      lands on day 14. No other change needed: setMemberFromSubscription already treats status 'trialing' as
//      active (membership='passport'), passport_expires_at tracks current_period_end (= trial end, so an
//      un-converted trial auto-expires the gate at day 14), a cancel during trial flips membership→free via
//      customer.subscription.deleted, and creditReferralForInvoice already skips the $0 trial invoice
//      (paidUsd<=0 → no referral until real money flows at conversion).
// v81 (2026-06-08): REFERRALS — recurring + 60-day Ambassador. A referred signup gets referred_by + 60 days at
//      Ambassador tier (applyReferralOnSignup). The referrer earns their (effective) tier% of EVERY invoice on
//      that member's ORIGINAL subscription (creditReferralForInvoice in invoice.paid) — idempotent per invoice
//      (transactions.stripe_invoice_id unique). If the member lapses and re-subscribes, the new sub earns
//      nothing (referrals.stripe_subscription_id pins the original). onboard now does attribution+Ambassador and
//      only credits the legacy one-time $99 (non-subscription); subscriptions credit per-invoice. Signup checkout
//      also creates the member on payment (success → profile-complete). effectiveTier() lapses an expired
//      Ambassador back to 5%.
// v80 (2026-06-08): PASSPORT SUBSCRIPTIONS (Annual $149/yr, Monthly $20/mo). New POST /api/billing/checkout
//      creates a Stripe subscription Checkout Session tied to the signed-in member (client_reference_id +
//      metadata.member_id/plan/ref). Webhook now handles mode=subscription (checkout.session.completed →
//      grant), invoice.paid (renew → extend passport_expires_at to current_period_end), and
//      customer.subscription.deleted/updated (lapse/adjust). setMemberFromSubscription is the single source of
//      truth (status + period end → membership/plan/expiry/sub id). members gained stripe_subscription_id + plan.
//      Price IDs in env STRIPE_PRICE_ANNUAL / STRIPE_PRICE_MONTHLY (defaults baked). Legacy one-time $99 flow
//      untouched. (Enable invoice.paid + customer.subscription.* on the Stripe webhook.)
// v79 (2026-06-08): ACCOUNT EMAIL from profile-complete. The account email is now the one the member
//      confirms on profile-complete (field prefilled from the Stripe email, editable) — fixes Apple Pay /
//      wallet emails overriding what they typed. onboard accepts account_email, matches the paid row by
//      stripe_session_id (so no duplicate when the email differs), sets the row's email, and guards against
//      stealing an email already owned by another account. The Stripe webhook also matches by session_id
//      first. New GET /api/onboard/session-email prefills the field. Future: edit email from profile (syncs
//      both sites via the shared members row).
// v78 (2026-06-08): PAID-GATE FIX (urgent). The passport gate RPC (member_passport_active) requires
//      membership='passport' AND passport_expires_at>now — but the Stripe webhook + /api/onboard/from-stripe
//      only set paid=true, never membership/expiry. So paying members (Sunjay Vyas, John Haraki) were shown
//      the Join/upgrade gate despite paying. All 4 payment writes (webhook update+insert, onboard update+insert)
//      now also set membership='passport' + passport_expires_at = now+1yr. (Two stuck rows back-filled in DB.)
//      NOTE: resets expiry to +1yr on any repeat checkout — revisit when the annual/monthly plans land.
// v77 (2026-06-08): LOG ACTIVITY — distance + avg heart rate. activity_logs gained distance_km +
//      avg_heart_rate (migration); log_activity RPC takes p_distance_km + p_avg_hr (old 9-arg overload
//      dropped to avoid ambiguity). GET /api/members/:id/activity-logs now also returns distance_km +
//      avg_heart_rate so the Fitness Stats → Activity "Recent activity" list can show them.
// v76 (2026-06-08): PARTNER INSTANT SIGN-IN. POST /api/provider/signup now creates the account (verified:true,
//      providers row approved), mints a full session (token + Supabase jwt + refresh) and returns it + the
//      member row + redirect '/ffp-provider-dashboard.html', so provider-signup.html drops the new partner
//      straight into their dashboard — no email-verify click, no 6-digit code step. The email is now a WELCOME
//      guide (sendProviderWelcomeEmail): upload Experiences/Events/Trips to findfitpeople.com, create Quests /
//      Challenges. (Old sendProviderVerifyEmail + /api/provider/verify kept, now unused by the live flow.)
// v75 (2026-06-05): EMAIL CASE-INSENSITIVITY (login lockout fix). Sign-in matched email case-SENSITIVELY
//      (.eq('email', email)) while stored emails are lowercase, so a capitalized email (e.g. autocapitalized
//      first letter) made /api/auth/reset return exists:false → the v8 login screen's new gate showed "account
//      does not exist" and blocked sign-in. Now every member-touch point normalizes email to .trim().toLowerCase()
//      before lookup/insert: /api/auth/signin, /api/auth/reset, /api/auth/signup, the Stripe webhook, and
//      /api/onboard/from-stripe. (Verified all 9 existing emails were already lowercase, so this matches every
//      account and breaks none.) Pairs with login.html v9 (lowercases email client-side too).
// v74 (2026-06-05): SHARED member-notify endpoint POST /api/notify/member { to_member_id, subject, heading,
//      body } → looks up the member email + sends via Resend (branded shell). Find Fit People calls this for
//      booking-confirmation emails; pairs with a notifications-table insert for the Passport bell. (Header was
//      stale at v70 — v71 auth refresh, v72 meetup approval emails, v73 event RSVP emails were already in the
//      file; marker now reconciled to v74.)
// v70 (2026-06-04): /api/quests + /api/quests/:id now also return joined_count (how many members
//      are on each quest) for the member-created quest social hook (P2b).
// v69 (2026-06-04): MEMBER QUEST DISCOVERY — added GET /api/quests (live quests + this member's
//      progress) and GET /api/quests/:id (quest + its venues with provider names + progress). The
//      member Quests panel already calls these; they were never built, so members saw no quests.
//      Now surfaces provider venue quests (scope='venue') too. Service-role reads.
// v68 (2026-06-04): GET /api/members/:id/activity-logs now also returns duration_sec (the 0-59
//      second remainder) so the passport journey can show activity durations with seconds precision
//      (Log Activity now captures H/M/S; log_activity RPC stores duration_sec). duration_min unchanged.
// v67 (2026-06-04): ROUTE FIX — the member bell calls GET /api/notifications/<member_id> (path param),
//      but v65 defined it as /api/notifications?member_id= (query). The path-style call never matched →
//      bell got nothing → "notification not showing". Route is now /api/notifications/:member_id (still
//      reads ?member_id as fallback). Keeps no-store (v66). THIS is the fix that makes the bell populate.
// v65 (2026-06-04): NOTIFICATIONS backend (step 1 of the notifications build). The member bell UI +
//      `notifications` table already existed but the endpoints it calls were missing. Added:
//      GET /api/notifications?member_id (targeted rows + broadcast rows where member_id IS NULL; unread =
//      newer than members.notifs_seen_at — new column), POST /api/notifications/seen (sets notifs_seen_at),
//      POST /api/admin/broadcast (admin-gated; audience 'all' → member_id NULL row, or member_ids[] → one
//      targeted row each). Next: #2 handle_connection trigger, #3 host_meetup→followers, #4 broadcast UI.
// v64 (2026-06-04): Referral reward now = tier% × the ACTUAL amount the new member paid (Stripe
//      session.amount_total/100, USD) — AFTER any discount code — NOT the $99 list price. (Barry/Mike
//      paid $19.80 each via a discount → 20% = $3.96 each, not $19.80. Existing two were corrected in DB.)
// v63 (2026-06-03): USD-ONLY wallet (Grant: "platform is only USD, stop the AED"). Referral reward is
//      now computed in USD (pct × $99, no ×3.6725) and stored directly in reward_aed/amount_aed (legacy
//      column names now hold USD). Email balance summed directly (no /3.6725). admin_referral_leaderboard
//      earned_usd = sum(reward) directly. DB wallet columns (transactions/referrals/payouts/members/
//      content_submissions) had their values converted AED→USD once. No peg/conversion anywhere now.
// v62 (2026-06-03): MEET & MOVE lifecycle emails. New senders sendMeetupConfirmEmail / ReminderEmail /
//      CancelEmail (brandEmail, no emojis, meet-up detail card + Maps link, Dubai time). Event-driven via
//      POST /api/meetups/notify {kind:'confirm'|'cancel', meetup_id, member_id} — the meet-move loader
//      (v18) calls it after join_meetup (confirm to that member) and after cancel_meetup (cancel to all
//      attendees). Time-based reminder via GET /api/cron/meetup-reminders (secret-gated): meet-ups within
//      24h email each attendee once (new meetup_attendees.reminder_sent_at flag). vercel.json cron added
//      ("0 3 * * *"; sub-daily needs Vercel Pro).
// v61 (2026-06-03): REFERRAL CREDITING — AUTOMATED (Grant: "I want things automated, not waiting for
//      admin"). On a confirmed paid signup via a referral link we now credit the referrer immediately:
//      referral 'paid' + an 'in' wallet transaction, and email the holder "You have a new referral — +$X
//      added — your balance is $Y" (sendReferralEmail now takes rewardUsd + balanceUsd; payout-at-$250
//      line included). Balance = sum(in.paid) − sum(out paid/pending). The admin Referrals panel is now a
//      record + an 'Invalid' clawback (admin_invalidate_referral removes the credit). (v60's admin-gated
//      model was per Grant's later call to automate; admin_verify_referral kept for any edge 'pending'.)
// v58 (2026-06-03): SUNDAY SUMMARY redesigned to the approved DARK FFP brand (matches the homepage +
// v58 (2026-06-03): SUNDAY SUMMARY redesigned to the approved DARK FFP brand (matches the homepage +
//      FFP-SUNDAY-SUMMARY mockup): bold yellow status banner up top, "My fitness stats" rank rows,
//      "Your passport" metric rows (places/cities/connections/meet-ups/activities with weekly ▲ deltas
//      where real), passport-status progress bar, blue CTA. Replaced the rejected light/radar layout.
//      Email-safe (tables + inline styles), no icon fonts, no emojis (geometric ▲ only). Uses the SAME
//      data the cron already gathers (rankings/places/connections/tier_progress). NOTE: per-stat
//      City/Gender/Age cohorts + week-over-week fitness deltas shown in the mockup need a ranking-data
//      build (member_stat_rankings currently returns one rank); rendered as single city rank for now.
// v57 (2026-06-03): AUTH FIX — admin dashboard (and all RLS-gated reads/writes) showed NO DATA
//      because the client was never given a Supabase JWT: /api/auth/signin returned {token, member}
//      but NO `jwt`, so window.supabase ran as anon for everyone and auth.uid() was always null
//      (which is why feedback etc. needed SECURITY DEFINER workarounds). Now signin AND
//      /api/onboard/from-stripe return jwt = mintSupabaseJwt(member): a real HS256 token signed with
//      the project's JWT secret (sub=member.id, role/aud='authenticated', 30-day exp). ffp-api-integration
//      already stores+applies res.jwt, so auth.uid() now resolves to member.id in RLS — admin panels load.
//      REQUIRES new Vercel env var SUPABASE_JWT_SECRET (Supabase → Settings → API → JWT Secret).
//      Until that env is set, mintSupabaseJwt() returns null and behaviour is unchanged (safe fallback).
// v56 (2026-06-03): Sunday Summary REBUILT around FFP's 3 pillars (Grant). (1) YOUR FITNESS vs the
//      community — a radar chart scored from the member's OWN values vs healthy ranges (meaningful even
//      solo, varies by their stats) + their PRs with community rank. (2) YOUR WORLD — cities + partner
//      venues visited + people connected (member_places RPC + connections). (3) PASSPORT STATUS — real
//      tier progress vs the Earnings 8-section / 4-of-8 / 30-day rule (member_tier_progress(p_me) RPC),
//      progress bar + the closest sections to your next tier. Replaced the generic 8-box grid. New RPCs:
//      member_tier_progress(p_me), member_places(p_me); member_stat_rankings now returns key+value.
// v55 (2026-06-03): Sunday Summary upgrades + signup emails. (a) Rankings now render as REAL CHARTS
//      (QuickChart PNGs: horizontal "where you rank" bar, active-minutes-vs-peers bar, macros doughnut)
//      built per member; charts only show when the data exists. (b) Sends to ALL active members —
//      inactive members get an encouraging nudge instead of being skipped. (c) New-signup alert email to
//      ADMIN_EMAIL (default grant@findfitpeople.com) + "You have a new referral" email to the referrer,
//      both wired into /api/onboard/from-stripe. Optional env QUICKCHART_KEY for chart rate limits;
//      optional ADMIN_EMAIL to change the alert recipient. (Sunday Summary header still uses ffp-logo.png;
//      swap to ffp-passport-cover.png once that asset is committed.)
// v54 (2026-06-03): SUNDAY SUMMARY weekly digest email. GET /api/cron/sunday-summary (secured by
//      CRON_SECRET — Vercel Cron sends Authorization: Bearer; ?secret= for manual tests) loops active
//      members, calls member_weekly_digest RPC, renders the all-8-areas email (renderSundaySummary,
//      no emojis, per FFP-EMAIL-STANDARD) and sends via the existing Resend mailer. Skips opted-out
//      (preferences.no_weekly_email) + members with zero activity that week. Scheduled in vercel.json
//      ('0 4 * * 0' = Sun 08:00 UAE). Needs env CRON_SECRET. (Weekly cron requires Vercel Pro.)
// v53 (2026-06-02): /api/members/:id/activity-logs also returns checkin_lat/checkin_lng so the
//      passport "Your journey" Leaflet map can drop exact pins for venue check-ins.
// v52 (2026-06-02): /api/auth/reset now returns an `exists` boolean. The login screen uses it
//      on the sign-in flow to notify "no account found" and stay on the email step instead of
//      advancing to the code screen for an unregistered email. (Code is still only sent if the
//      account exists — no email enumeration via the code itself.)
// v51 (2026-06-02): GET /api/members/:id/activity-logs — returns a member's activity_logs
//      (passport "journey"). The member dashboard's loadJourneyLogs() relies on this; without
//      it the passport can't show saved logs or venue check-ins. Service-role read.
// v50 (2026-06-02): GET /api/geo/resolve?url= — follows a Google Maps short-link redirect
//      and extracts lat/lng (parseLatLng). Used by the provider profile to set the venue pin
//      from a pasted Maps link (member check-in GPS verification + member Directions).
// v49 (2026-06-01): provider self-signup is now INSTANT + self-serve — the providers row is
//      created status='approved' (no admin account-approval step). Account is usable immediately
//      after email confirm + login. (Individual listings still save as 'pending' per their own flow.)
// v48 (2026-06-01): provider signup trimmed — category no longer required (set later).
// v47 (2026-06-01): PROVIDER SELF-SIGNUP (Phase 1). Added POST /api/provider/signup
//      (creates member role=provider/status=active/verified=false + providers row
//      status='pending' + emails a verify link) and GET /api/provider/verify
//      (HMAC-signed token → sets members.verified=true → 302 to /login?verified=1).
//      Helpers: signProviderToken/verifyProviderToken, sendProviderVerifyEmail.
// v46: PUT now also persists phone_country_code + country (were silently dropped, so the
//      phone country code and home country never saved). v45: height_cm.
// v45: /api/members/:id PUT now persists height_cm (column added) so member Height saves.
// v44: Referral loop wired — onboard now generates members.referral_code for new members,
//      reads `ref` (referrer's code) and on a match sets referred_by + inserts a pending
//      referrals row (tier-based reward_aed). New GET /api/referrer/:code powers the
//      landing-page invite banner. So every member can refer from their first second.
// v43: /api/members/:id PUT now persists `preferences` (jsonb) so member preference toggles
//      (notifications, newsletter, public profile, hide DOB on card) actually save. Also
//      relies on the new members.skills + members.preferences jsonb columns.
// v42: /api/onboard/from-stripe now persists gender, skills (to members.skills) and
//      photo_url directly on the member row, so the passport card renders gender,
//      sports and the photo correctly on the very first dashboard entry (previously
//      gender was dropped and skills went only to profile_meta -> card blank).
// v9: /api/auth/signin now returns the FULL member object (excluding the
//     hashed access_code for safety) instead of only 7 hand-picked fields.
//     Previously the signin response stripped surname, given_names,
//     nationality, date_of_birth, country, city, gender, photo_url, bio,
//     interests, fitness_level, tier and everything else — so the passport-
//     card loader (which reads localStorage.ffp_member) had nothing to
//     render with after signin, leaving the card blank. Fix: spread the
//     full member row in the response.
// v8: Adds status: 'active' to all three member-insert paths (Stripe webhook,
//     /api/onboard/from-stripe, /api/auth/signup). Without this, new members
//     got the DB-column default (null) for status, which fails the signin
//     check `if (member.status !== 'active')` → 403 "Account suspended". So
//     no one could ever sign in after a fresh signup. Discovered 2026-05-28
//     when grant tested admin@ffptravels.com — the code email arrived (good)
//     but verifyCode returned 403. Existing affected accounts need a one-off
//     SQL UPDATE to set status='active' (delivered alongside this v8).
// v7: Removes the access-code email from the Stripe webhook handler. Grant
//     specifically asked that no login-code email fire after Stripe payment
//     completion. The user gets the welcome email after profile-complete
//     instead. If they later need a code to sign in, they request it via
//     the /login "send me a code" flow which calls /api/auth/reset.
//     The access_code is still GENERATED and stored on the member row when
//     the webhook creates them — just no longer emailed at that moment.
//     (The /api/onboard/from-stripe endpoint still has its own code-email
//     send for the rare race-case where profile-complete beats the webhook.
//     Almost never fires in practice; kept as defensive backup.)
// v6: welcome email content matches Grant's spec EXACTLY — no embellishments,
//     no closing sign-off, no mailto, no language not in his brief.
//     Greeting: "Hey, [First]." → "You are now officially an FFP Passport
//     holder - so cool!" → "As a new member of the community, let's get you
//     set up and connected with the best experiences:" → three steps
//     (1 mandatory profile with location/gender/age/interests+level/few words,
//     2 Meet & Move panel, 3 join or host) → "What's a Meet?" explainer with
//     skill-pairing examples → CTA "Go To Dashboard" → brand footer only.
//     NOTE: v5 was drafted but never deployed — replaced wholesale by v6.
// v5: [never deployed] rewrote welcome email to Grant's spec but added
//     content (closing sign-off, mailto, alternate wording) Grant hadn't
//     asked for. Replaced by v6.
// v4: adds welcome email send-call to /api/onboard/from-stripe (fires once,
//     on first-time profile completion only — distinct from the access code email).
//     Welcome email is separate orientation message: "you're officially in, here's
//     how to start". Access-code-email behaviour from v3 preserved exactly.
//     Also updated existing-member lookup to include profile_complete so the
//     welcome email never duplicates for returning users.
// v3: adds /api/onboard/from-stripe endpoint (atomic onboarding without webhook dependency)
//     v2 webhook update behaviour retained as a fallback (no longer on critical path)
//     (v1 returned early without update, which broke profile-complete v7
//     lookup for any repeat or test payment with an existing email)
const express = require('express');
const { createClient } = require('@supabase/supabase-js');
const crypto = require('crypto');
const nodemailer = require('nodemailer');
const Stripe = require('stripe');
const app = express();
// SINGLE SOURCE OF TRUTH for the deployed backend version. Returned by GET / so the LIVE version is verifiable
// (RULE 0.6). Bump on EVERY backend change; must match the top-of-file header comment.
// v162 (2026-07-05): COACH AUTOMATIONS v1 — GET /api/cron/coach-automations (daily 08:00 UTC, CRON_SECRET-gated)
//      calls pro_run_due_checkins(today) which finds due pro_checkin_schedules, reuses pro_assign_form to assign the
//      check-in form + notify the client (bell/push/email), and rolls next_due forward by cadence. Registered in vercel.json.
// v163 (2026-07-05): GROW pulse → AI. /api/agent/chat now fetches the pro's pro_grow_pulse (resolve professional by member_id)
//      and injects the LIVE business read into agentSystem so the FFP Coach mentors from REAL numbers — names the #1 blocker,
//      probes, holds accountable, ends with one next action. agentSystem(role,ctx,pulse) gains the pulse arg.
// v164 (2026-07-05): GROW course Step 1. POST /api/pro/grow/synthesize — takes the coach's 8 open answers about their
//      strengths and (via Claude) returns {strengths[], proof, has_proof, audience_line, development_plan[], note}. If proof is
//      thin, has_proof=false + a development plan instead of faking authority. Backs the guided Step-1 flow (voice-note answers).
// v213 (2026-10-23): LIFETIME NEVER LAPSES. plan='lifetime' members carry a placeholder passport_expires_at one
//      year out, so _referrerActivePassport and /api/pro/invite would have stopped their referral commission in 2027.
//      Both now treat membership='passport' + plan='lifetime' as active regardless of the date.
// v214 (2026-10-29): FFP SCORER iOS. The Scorer is its own App Store app (com.findfitpeople.scorer) with its own
//      Firebase iOS app. register-device accepts app='scorer'; member pushes (sendFcmToMember) already stay on
//      app='member' and sendFcmToAll now does too, so a broadcast never reaches the Scorer. New
//      POST /api/push/scorer-outbox {id}: sends one queued scorer_push_outbox row (an appointment written by a DB
//      trigger) to that member's app='scorer' tokens, once. Only a row the database queued can be sent, and only
//      within a day of being queued, so the route needs no secret.
// v215 (2026-10-30): FFP GFX iOS. GFX is its own App Store app (com.findfitpeople.gfx) with its own Firebase iOS
//      app. register-device accepts app='gfx' (the GFX shell registers its token natively, never through the
//      web page, so it can never be tagged 'member'). New POST /api/push/gfx-outbox {id}: sends one queued
//      gfx_push_outbox row (a crew appointment or a match about to start, queued by the database) to that
//      member's app='gfx' tokens only, once, within a day of being queued. Same shape as scorer-outbox.
// v216 (2026-10-30): FFP PRO iOS. FFP Pro is its own App Store app (com.findfitpeople.pro) with its own Firebase iOS
//      app; it registers app='professional' tokens (register-device already accepted that). New POST
//      /api/push/pro-outbox {id}: sends one queued pro_push_outbox row to that member's app='professional' tokens only,
//      once, within a day of being queued. Rows are queued by database triggers: a session booked or cancelled with
//      the pro, an invoice paid, a client logging an activity (max one per client per 10 min), a client sharing
//      their activity. ACCOUNT DELETE FIXED: hardDeleteMember removed the sign-in with the MEMBER id, which differs
//      from the login id for nearly every account, so the sign-in survived; it now uses members.user_id. It also
//      never checked the RPC's error (supabase-js returns it, it does not throw), so a failed delete reported ok;
//      and it now removes the person's push tokens and web-push subscriptions, which have no foreign key.
//      Stripe Connect for pros takes {native:true}: the account link carries native=1 and the return/refresh routes
//      finish on app.ffpprofessional.com/native-return.html, which closes the iOS app's secure sheet.
// v218 (2026-11-04): NOBODY IS HALF ON THE SYSTEM. A payment with no finished FFP account is recorded in
//      unmatched_payments (never a blank member) and member_signup_complete applies it when that email finishes
//      the app sign-up. /api/billing/checkout pays onto the finished account behind the join-page email (the
//      app's Go Premium opens findfitpeople.com/join with the member's email); a stranger gets {url} to the app
//      sign-up with ?email= and ?ref= prefilled, which the join page already follows. Exchange and /api/pro/signup
//      never create members. PARTNERS: /api/provider/signup no longer dead-ends an existing FFP email: it answers
//      409 code:'existing_account', the partner signup page proves the email with a 6-digit code, then the new
//      POST /api/provider/add-business (app-JWT) puts the business on that same account (claims a matching
//      unowned listing, as signup does, via attachProviderToMember).
// v221 (2026-11-09): PUSH GOES ONLY TO THE APP IT IS FOR. register-device and push/subscribe refuse an unknown app
//      tag instead of filing it as "member" (that is how FFP Talent got member alerts before v220 knew "talent").
//      sendPushToAll's web push is member-PWA only. The notifications drain and notifyMember skip talent links:
//      those reach the phone through talent_push_outbox to app='talent' only, never the member app.
// v220 (2026-11-07): FFP TALENT iOS + Android. Talent is its own store app (com.findfitpeople.talent) with its own
//      Firebase iOS and Android apps. register-device accepts app='talent'. New POST /api/push/talent-outbox {id}:
//      sends one queued talent_push_outbox row to that member's app='talent' tokens ONLY, once, within a day of being
//      queued. _talent_notify queues a row whenever the link is a talent link (/talent... or
//      https://talent.findfitpeople.com...), so talent alerts never reach the member app. Same shape as scorer-outbox.
const BACKEND_VERSION = 'v223';
// FFP Community Fund — a % of every paid Passport subscription invoice is ring-fenced to the member's
// city fund (rolling up to country). v188: 5%. Recorded in community_fund_contributions on invoice.paid.
const FFP_FUND_RATE = 0.05;
// CORS - Handle preflight
app.options('*', (req, res) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.sendStatus(200);
});
// CORS - Apply to all requests
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  next();
});
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '');
// ────────────────────────────────────────────────────────────
// STRIPE WEBHOOK — must be defined BEFORE express.json()
// ────────────────────────────────────────────────────────────
app.post('/api/webhooks/stripe', express.raw({ type: 'application/json' }), async (req, res) => {
  const sig = req.headers['stripe-signature'];
  // v97: this same URL backs TWO Stripe destinations — the platform "Your account" endpoint AND a separate
  // "Connected accounts" endpoint (required so partner account.updated + connected checkout.session.completed
  // reach us). Each destination has its OWN signing secret, so verify against whichever one matches.
  const secrets = [process.env.STRIPE_WEBHOOK_SECRET, process.env.STRIPE_WEBHOOK_SECRET_CONNECT].filter(Boolean);
  if (!secrets.length) {
    console.error('STRIPE_WEBHOOK_SECRET not set');
    return res.status(500).send('Webhook secret not configured');
  }
  let event = null, lastErr = null;
  for (const s of secrets) {
    try { event = stripe.webhooks.constructEvent(req.body, sig, s); break; } catch (e) { lastErr = e; }
  }
  if (!event) {
    console.error('Stripe webhook signature failed:', lastErr && lastErr.message);
    return res.status(400).send(`Webhook Error: ${lastErr && lastErr.message}`);
  }
  if (event.type === 'checkout.session.completed') {
    try {
      const session = event.data.object;
      // v80: SUBSCRIPTION upgrade (Annual/Monthly) of an existing signed-in member — handled separately
      // from the legacy one-time $99 link flow below.
      if (session.mode === 'subscription') {
        await activateMemberSubscription(session);
        return res.status(200).json({ received: true, subscription: true });
      }
      // v95: booking payments on connected accounts (backup to /api/pay/confirm — same idempotent finalise).
      if (session.mode === 'payment' && session.metadata && ['session','pro_session','booking','plan','pro_package','invoice','competition'].indexOf(session.metadata.kind) >= 0) {
        try {
          const intent = (typeof session.payment_intent === 'string') ? session.payment_intent : (session.payment_intent && session.payment_intent.id) || null;
          if (session.payment_status === 'paid') await finalisePaidCheckout(session.metadata.kind, session.metadata, session, intent);
        } catch (e) { console.error('[webhook pay finalise]', e); }
        return res.status(200).json({ received: true, pay: true });
      }
      // v96: A PAYMENT IS NOT A MEMBERSHIP.
      // Passport is a SUBSCRIPTION and is handled above (mode === 'subscription'),
      // and tagged facility/booking payments are handled in the branch before this
      // one. Everything still falling through here used to land in the legacy
      // one-time $99 Passport link flow below, which found-or-created a member and
      // set membership='passport', paid=true, passport_expires_at = now + 1 year -
      // WITHOUT ever checking what had been bought. So any untagged one-off payment
      // on this Stripe account enrolled the payer, and any EXISTING member who made
      // one was silently upgraded and given a fresh year.
      // Rugby Doha Trading paid a payment link (8,326 AED, Qatar, guest customer)
      // and was enrolled as a Passport member. That row has been removed.
      // A session now only becomes a membership when it SAYS it is one: either
      // Stripe subscription mode, or metadata.kind === 'passport' set deliberately
      // on the link/session. A link that should enrol gets that metadata in Stripe;
      // nothing enrols by accident.
      if (!(session.metadata && session.metadata.kind === 'passport')) {
        console.warn('[webhook] ignoring checkout that is not a Passport purchase:', session.id,
          'mode=' + session.mode,
          'kind=' + ((session.metadata && session.metadata.kind) || 'none'),
          'amount=' + session.amount_total + ' ' + String(session.currency || '').toUpperCase(),
          'email=' + String((session.customer_details && session.customer_details.email) || session.customer_email || '')); // logged so a genuine Passport link that lost its tag is visible, not silent
        return res.status(200).json({ received: true, ignored: 'not_a_passport_purchase' });
      }
      const email = String((session.customer_details && session.customer_details.email) || session.customer_email || '').trim().toLowerCase(); // v75: normalize email case
      const name  = (session.customer_details && session.customer_details.name) || '';
      if (!email) {
        console.error('Stripe webhook: no email in session', session.id);
        return res.status(200).json({ received: true, warning: 'no email' });
      }
      // v79: match by stripe_session_id FIRST (the account email may differ from the payment email, e.g.
      // Apple Pay or a profile-complete email edit), then fall back to the payment email. Prevents a
      // duplicate row when onboard created the member under the typed email before this webhook fired.
      let existing = null;
      {
        const r = await supabase.from('members').select('id, access_code').eq('stripe_session_id', session.id).maybeSingle();
        existing = r.data || null;
      }
      if (!existing) {
        const r = await supabase.from('members').select('id, access_code').eq('email', email).maybeSingle();
        existing = r.data || null;
      }
      if (existing) {
        // v2: Update existing member with the new stripe_session_id so
        // ffp-profile-complete v7 can find them. Without this, repeat
        // payments (or test runs with an existing email) leave the
        // existing row with a stale/null stripe_session_id and the
        // profile-complete lookup fails.
        console.log('Stripe webhook: member already exists for', email, '- refreshing stripe session');
        const { error: updateErr } = await supabase
          .from('members')
          .update({
            stripe_session_id: session.id,
            stripe_customer_id: session.customer || null,
            paid: true,
            membership: 'passport',                                                          // v78: the gate (member_passport_active) keys off membership + expiry, NOT the paid flag
            passport_expires_at: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString() // 1-year term ($99/yr). (Renewal note: resets to +1yr from now; revisit when annual/monthly plans land.)
          })
          .eq('id', existing.id);
        if (updateErr) {
          console.error('Stripe webhook: existing member update failed', updateErr.message);
          return res.status(500).json({ error: updateErr.message });
        }
        return res.status(200).json({ received: true, member_id: existing.id, already_exists: true, updated: true });
      }
      // v218: no FFP account for this payer — record the payment, never create a blank member.
      // member_signup_complete applies it when they finish the app sign-up with this email.
      await recordUnmatchedPayment({ email, kind: 'passport_link', plan: 'annual', stripe_session_id: session.id,
        stripe_subscription_id: null, stripe_customer_id: session.customer || null,
        amount: session.amount_total != null ? session.amount_total / 100 : null, currency: session.currency || null,
        expires_at: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(), ref: null });
      return res.status(200).json({ received: true, unmatched: true });
    } catch (err) {
      console.error('Stripe webhook handler error:', err.message);
      return res.status(500).json({ error: err.message });
    }
  }
  // v80: subscription lifecycle — renewals extend the passport; cancels/changes lapse or adjust it.
  if (event.type === 'invoice.paid') {
    try { await onInvoicePaid(event.data.object); } catch (e) { console.error('[webhook invoice.paid]', e.message); }
    return res.json({ received: true });
  }
  if (event.type === 'customer.subscription.created' || event.type === 'customer.subscription.deleted' || event.type === 'customer.subscription.updated') {
    try { await onSubscriptionChange(event.data.object); } catch (e) { console.error('[webhook subscription change]', e.message); }
    return res.json({ received: true });
  }
  if (event.type === 'invoice.payment_failed') {
    try { await onInvoicePaymentFailed(event.data.object); } catch (e) { console.error('[webhook invoice.payment_failed]', e.message); }
    return res.json({ received: true });
  }
  if (event.type === 'customer.subscription.trial_will_end') {
    try { await onTrialWillEnd(event.data.object); } catch (e) { console.error('[webhook trial_will_end]', e.message); }
    return res.json({ received: true });
  }
  // v97 (reliability): connected-account capability changed over time — keep our status truthful so a
  // partner who later becomes restricted / has payouts paused is reflected, instead of a stale 'connected'.
  if (event.type === 'account.updated') {
    try { await syncConnectAccount(event.data.object); } catch (e) { console.error('[webhook account.updated]', e.message); }
    return res.json({ received: true });
  }
  res.json({ received: true });
});
// ── WHOOP webhook — defined BEFORE express.json() so we can read the RAW body for signature validation ──
app.post('/api/wearables/whoop/webhook', express.raw({ type: '*/*' }), (req, res) => handleWhoopWebhook(req, res));

app.use(express.json({ limit: '50mb' }));

// ────────────────────────────────────────────────────────────
// ADMIN: re-sync passport_expires_at from Stripe truth. Fixes any member whose date got stuck
// (e.g. a 14-day trial that converted to paid before the invoice.paid / customer.subscription.*
// webhook events were being delivered). Re-reads each subscribed member's live subscription and
// writes the real status + period end via setMemberFromSubscription.
// Guard: send header  x-admin-key: <ADMIN_RESYNC_KEY>  (set ADMIN_RESYNC_KEY in the backend env).
//   curl -X POST https://ffp-passport-backend.vercel.app/api/billing/resync -H "x-admin-key: <KEY>"
// ────────────────────────────────────────────────────────────
app.post('/api/billing/resync', async (req, res) => {
  const key = req.headers['x-admin-key'] || (req.body && req.body.key) || '';
  if (!process.env.ADMIN_RESYNC_KEY || key !== process.env.ADMIN_RESYNC_KEY) {
    return res.status(401).json({ error: 'unauthorized' });
  }
  try {
    const { data: rows, error } = await supabase
      .from('members').select('id, email, plan, stripe_subscription_id')
      .not('stripe_subscription_id', 'is', null);
    if (error) return res.status(500).json({ error: error.message });
    let updated = 0, failed = 0;
    for (const m of (rows || [])) {
      try {
        const sub = await stripe.subscriptions.retrieve(m.stripe_subscription_id);
        await setMemberFromSubscription(sub, m.plan || (sub.metadata && sub.metadata.plan) || null, m.id, m.email);
        updated++;
      } catch (e) { failed++; console.error('[resync]', m.id, e.message); }
    }
    return res.json({ ok: true, total: (rows || []).length, updated, failed });
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
});

// ────────────────────────────────────────────────────────────
// v3 — ATOMIC ONBOARDING ENDPOINT  (v4 — adds welcome email)
// ────────────────────────────────────────────────────────────
// Single endpoint called by ffp-profile-complete-v8.html on form submit.
// Does NOT depend on the Stripe webhook having fired. Fetches the Stripe
// session directly, then UPSERTs the member row with everything in one
// database write. Returns the full member object for the frontend to
// cache in localStorage for the dashboard.
//
// v4 addition: sends a welcome email exactly once per member, on the
// first time they complete profile-complete. Distinct from the 6-digit
// access code email (which is still sent for brand new inserts only).
// v44: referral code generator — e.g. "GRANT" + 4 hex => GRANT5A91 (matches existing style)
function genReferralCode(name) {
  const base = String(name || 'FFP').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5) || 'FFP';
  const rand = Math.random().toString(16).slice(2, 6).toUpperCase().padEnd(4, '0');
  return base + rand;
}

// v44: public referrer lookup — the landing page calls this with ?ref=CODE to render the
// "<name> invited you" banner. Returns just the public-safe name + photo.
app.get('/api/referrer/:code', async (req, res) => {
  try {
    const code = String(req.params.code || '').trim();
    if (!code) return res.json({ success: false });
    const { data: m } = await supabase
      .from('members')
      .select('id, given_names, full_name, photo_url, city, created_at')
      .ilike('referral_code', code)
      .maybeSingle();
    if (!m) return res.json({ success: false });
    const first = (m.given_names || String(m.full_name || '').split(/\s+/)[0] || 'a friend');
    const facility = await partnerFacilityForMember(m.id);   // verified partner → show the facility, not the person
    // v201: also return safe card fields for the referral landing (name/photo/city/since year ONLY —
    // never DOB/gender/nationality, which would be a privacy leak on a public-by-code endpoint).
    let since = null; try { since = m.created_at ? new Date(m.created_at).getFullYear() : null; } catch (e) {}
    return res.json({ success: true, first_name: facility || first, full_name: facility || m.full_name || first, facility: facility || null, photo_url: m.photo_url || null, city: m.city || null, since });
  } catch (e) {
    return res.json({ success: false });
  }
});

// Partner referral resolve — a venue QR / the partner dashboard calls this with the provider id.
// Returns the facility name, whether referrals are UNLOCKED (claimed + admin-verified + complete profile),
// and the partner's referral code (the owner member's code, generated on demand). Public + safe (no earnings).
app.get('/api/venue/:providerId/join', async (req, res) => {
  try {
    const pid = String(req.params.providerId || '').trim();
    if (!pid) return res.json({ ok: false });
    const { data: prov } = await supabase.from('providers')
      .select('business_name, category, city, about, logo_url, hero_photo_url, approved_by, owner_user_id')
      .eq('id', pid).maybeSingle();
    if (!prov) return res.json({ ok: false });
    const facility = prov.business_name || null;
    // v187: the venue's live offer (tier-agnostic teaser for the QR landing — visitor isn't signed in / has no tier here)
    let offer = null;
    try {
      const { data: off } = await supabase.from('partner_offers')
        .select('title, category, image_url, tiers')
        .eq('provider_id', pid).eq('status', 'live')
        .order('created_at', { ascending: false }).limit(1).maybeSingle();
      if (off) {
        const t = off.tiers || {};
        const benefits = [t.member, t.supporter, t.ambassador].filter(function (b) { return b && String(b).trim(); });
        offer = { title: off.title || null, category: off.category || null, image_url: off.image_url || null, benefits };
      }
    } catch (e) {}
    // v212: the partner's active loyalty program (for the scan-landing "collect stamps" teaser). Public-safe fields.
    let loyalty = null;
    try {
      const { data: lp } = await supabase.from('loyalty_programs')
        .select('type, reward, stamps_required, points_threshold')
        .eq('provider_id', pid).eq('active', true).maybeSingle();
      if (lp) loyalty = { type: lp.type, reward: lp.reward || null, stamps_required: lp.stamps_required || null, points_threshold: lp.points_threshold || null };
    } catch (e) {}
    // v201/v212: identity fields for the partner-branded landing (logo + hero + category + city + loyalty).
    const logo = prov.logo_url || prov.hero_photo_url || null;
    const meta = { logo, hero: prov.hero_photo_url || null, category: prov.category || null, city: prov.city || null, loyalty };
    const complete = prov.approved_by && prov.business_name && prov.category && prov.city && prov.about && (prov.logo_url || prov.hero_photo_url);
    if (!complete || !prov.owner_user_id) return res.json({ ok: true, facility, unlocked: false, ref: null, offer, ...meta });
    const { data: owner } = await supabase.from('members').select('id, referral_code, full_name').eq('id', prov.owner_user_id).maybeSingle();
    let code = owner && owner.referral_code;
    if (owner && !code) {
      code = genReferralCode(owner.full_name || facility || 'FFP');
      try { await supabase.from('members').update({ referral_code: code }).eq('id', owner.id); } catch (e) {}
    }
    return res.json({ ok: true, facility, unlocked: true, ref: code || null, offer, ...meta });
  } catch (e) { return res.json({ ok: false }); }
});

// v79: prefill helper — profile-complete fetches the payment email to pre-fill the editable "Account email"
// field, so the verified Stripe email is the default but the member can correct an Apple Pay mismatch.
app.get('/api/onboard/session-email', async (req, res) => {
  try {
    const sid = String(req.query.session_id || '').trim();
    if (!sid) return res.json({ email: null });
    const session = await stripe.checkout.sessions.retrieve(sid);
    const email = String((session.customer_details && session.customer_details.email) || session.customer_email || '').trim().toLowerCase();
    return res.json({ email: email || null });
  } catch (e) {
    return res.json({ email: null });
  }
});

// Derive an IANA timezone from the coordinates the city-picker captured (Google Time Zone API, same key as Places).
// This is the DEFAULT set when a member picks their city; their real DEVICE tz overwrites it on first app open
// (/api/member/timezone). Fully graceful — returns null on any failure so the caller just keeps the existing default.
async function tzFromLatLng(lat, lng) {
  try {
    const key = process.env.GOOGLE_PLACES_KEY || '';
    if (!key || lat == null || lng == null || lat === '' || lng === '') return null;
    const ts = Math.floor(Date.now() / 1000);
    const url = 'https://maps.googleapis.com/maps/api/timezone/json?location=' + Number(lat) + ',' + Number(lng) + '&timestamp=' + ts + '&key=' + encodeURIComponent(key);
    const r = await fetch(url);
    const j = await r.json();
    return (j && j.status === 'OK' && j.timeZoneId) ? j.timeZoneId : null;
  } catch (e) { return null; }
}

app.post('/api/onboard/from-stripe', async (req, res) => {
  try {
    const {
      session_id, surname, given_names, date_of_birth,
      nationality, country, city, region, area, country_code, lat, lng, place_id, location_label,
      skills, gender, photo_url, ref, account_email
    } = req.body;
    if (!session_id) {
      return res.status(400).json({ error: 'session_id required' });
    }
    // 1) Pull the Stripe checkout session for email + name + customer id
    let session;
    try {
      session = await stripe.checkout.sessions.retrieve(session_id);
    } catch (stripeErr) {
      console.error('Onboard: Stripe session retrieve failed:', stripeErr.message);
      return res.status(400).json({ error: 'Invalid Stripe session: ' + stripeErr.message });
    }

    // v97: PLATFORM ACCESS IS EARNED BY SIGNING UP OR BUYING PASSPORT - nothing else.
    // This route creates the member for a Passport buyer (the profile-complete page
    // calls it after payment), so the INSERT below is legitimate - but only for a
    // session that actually IS a Passport purchase. Without this test, any Stripe
    // session id handed to this endpoint would mint an account, the same way the
    // webhook minted one for Rugby Doha Trading off an 8,326 AED payment link.
    // Passport is a subscription; a one-time link that should still enrol carries
    // metadata.kind = 'passport'. Anything else is a payment, not a membership.
    if (!(session.mode === 'subscription' || (session.metadata && session.metadata.kind === 'passport'))) {
      console.warn('[onboard] refusing to create an account for a non-Passport session:',
        session.id, 'mode=' + session.mode,
        'kind=' + ((session.metadata && session.metadata.kind) || 'none'),
        'amount=' + session.amount_total + ' ' + String(session.currency || '').toUpperCase());
      return res.status(403).json({ error: 'This payment is not a Passport purchase, so it does not create an account.' });
    }
    const stripeEmail = String((session.customer_details && session.customer_details.email) || session.customer_email || '').trim().toLowerCase(); // payment-captured email (Apple Pay can override what they typed on the Stripe page)
    const stripeName = (session.customer_details && session.customer_details.name) || '';
    const customerId = session.customer || null;
    // v79: ACCOUNT EMAIL = what the member confirmed on profile-complete (the field is prefilled with the
    // Stripe email but is editable). This is the email they sign in with + receive codes at. Falls back to
    // the Stripe email if blank/invalid.
    const typedEmail = String(account_email || '').trim().toLowerCase();
    let email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(typedEmail) ? typedEmail : stripeEmail;
    if (!email) {
      return res.status(400).json({ error: 'No email on Stripe session' });
    }
    // 2) Build full_name (form values take priority over Stripe's single field)
    const fullName = ((given_names || '') + ' ' + (surname || '')).trim() || stripeName;
    // 3) Find the member created at payment. Match by stripe_session_id FIRST (reliable even when the
    //    payment email differs from the typed one — e.g. Apple Pay), then by either email as a fallback.
    //    Selecting profile_complete tells us first-time vs returning (gates the welcome email).
    let existing = null;
    if (session_id) {
      const r = await supabase.from('members').select('id, paid, profile_complete, email').eq('stripe_session_id', session_id).maybeSingle();
      existing = r.data || null;
    }
    if (!existing && stripeEmail) {
      const r = await supabase.from('members').select('id, paid, profile_complete, email').eq('email', stripeEmail).maybeSingle();
      existing = r.data || null;
    }
    if (!existing && email !== stripeEmail) {
      const r = await supabase.from('members').select('id, paid, profile_complete, email').eq('email', email).maybeSingle();
      existing = r.data || null;
    }
    // Conflict guard: never steal an email already owned by a DIFFERENT account. If the chosen account
    // email is taken by someone else, keep the safe (payment) email instead and flag it.
    let emailConflict = false;
    {
      const safeEmail = existing ? (existing.email || stripeEmail) : stripeEmail;
      if (email !== safeEmail) {
        const { data: clash } = await supabase.from('members').select('id').eq('email', email).maybeSingle();
        if (clash && (!existing || clash.id !== existing.id)) { email = safeEmail; emailConflict = true; }
      }
    }
    // v4: First-time onboarding = no existing row, OR existing row that hasn't
    // completed profile yet (e.g. paid via Stripe webhook but never finished
    // profile-complete). Either way, this is the moment they become a real,
    // usable member — and the moment the welcome email should fire.
    const firstTimeOnboarding = !existing || !existing.profile_complete;
    // Default the member's timezone to the zone of the city they just picked (from its coordinates). Their real
    // device tz takes over on first app open. Only set it when we actually resolve one — never null out a good tz.
    const derivedTz = await tzFromLatLng(lat, lng);
    let memberId;
    let isNew = false;
    let accessCode = null;
    if (existing) {
      // UPDATE path: existing email (could be an admin, repeat customer, prior test)
      const { error: updateErr } = await supabase
        .from('members')
        .update({
          email: email,                                 // v79: account email the member confirmed on profile-complete
          full_name: fullName,
          surname: surname || null,
          given_names: given_names || null,
          date_of_birth: date_of_birth || null,
          nationality: nationality || null,
          country: country || null,
          city: city || null,
          region: region || null,
          area: area || null,
          country_code: country_code || null,
          lat: (lat != null && lat !== '') ? Number(lat) : null,
          lng: (lng != null && lng !== '') ? Number(lng) : null,
          place_id: place_id || null,
          location_label: location_label || null,
          timezone: derivedTz || undefined,                                                // v157: default tz from picked city; undefined = keep existing
          gender: gender || null,
          skills: (Array.isArray(skills) && skills.length) ? skills : null,
          photo_url: photo_url || null,
          paid: true,
          membership: 'passport',                                                          // v78: paid → passport so the gate recognises them
          passport_expires_at: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(), // 1-yr access window; Passport is a SUBSCRIPTION ($149/yr or $20/mo, 14-day trial) — Stripe is the pricing source of truth (see assets/ffp-constants.js)
          stripe_session_id: session_id,
          stripe_customer_id: customerId,
          profile_complete: true
        })
        .eq('id', existing.id);
      if (updateErr) {
        console.error('Onboard: member UPDATE failed:', updateErr.message);
        return res.status(500).json({ error: 'Update failed: ' + updateErr.message });
      }
      memberId = existing.id;
    } else {
      // INSERT path: brand new member
      const generated = generateCode();
      accessCode = generated.code;
      isNew = true;
      const passport_no = `FFP-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 9999 + 1)).padStart(4, '0')}`;
      const { data: inserted, error: insertErr } = await supabase
        .from('members')
        .insert({
          email,
          full_name: fullName,
          surname: surname || null,
          given_names: given_names || null,
          date_of_birth: date_of_birth || null,
          nationality: nationality || null,
          country: country || null,
          city: city || null,
          region: region || null,
          area: area || null,
          country_code: country_code || null,
          lat: (lat != null && lat !== '') ? Number(lat) : null,
          lng: (lng != null && lng !== '') ? Number(lng) : null,
          place_id: place_id || null,
          location_label: location_label || null,
          timezone: derivedTz || undefined,                                                // v157: default tz from picked city (device tz overrides on first open)
          gender: gender || null,
          skills: (Array.isArray(skills) && skills.length) ? skills : null,
          photo_url: photo_url || null,
          passport_no,
          referral_code: genReferralCode(given_names || fullName),
          access_code: generated.hash,
          role: 'member',
          paid: true,
          membership: 'passport',                                                          // v78: paid → passport so the gate recognises them
          passport_expires_at: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(), // 1-yr access window; Passport is a SUBSCRIPTION ($149/yr or $20/mo, 14-day trial) — Stripe is the pricing source of truth (see assets/ffp-constants.js)
          status: 'active', // v8: required for signin check `member.status !== 'active'`
          stripe_session_id: session_id,
          stripe_customer_id: customerId,
          profile_complete: true
        })
        .select()
        .single();
      if (insertErr) {
        console.error('Onboard: member INSERT failed:', insertErr.message);
        return res.status(500).json({ error: 'Insert failed: ' + insertErr.message });
      }
      memberId = inserted.id;
    }

    // v80: SUBSCRIPTION term — if they paid via a subscription (Annual/Monthly), set membership/plan/expiry
    // from the actual subscription (period end), overwriting the default 1-year above. Non-blocking.
    if (session.subscription) {
      try {
        const sub = await stripe.subscriptions.retrieve(session.subscription);
        const subPlan = (session.metadata && session.metadata.plan) || null;
        await setMemberFromSubscription(sub, subPlan, memberId, email);
      } catch (subErr) { console.warn('Onboard: subscription apply failed (non-blocking):', subErr.message); }
    }

    // 3b) Referral attribution (non-blocking): if this signup came through someone's
    //     referral link, credit them. ref = the referrer's referral_code (from the
    //     landing page's ffp_ref, passed by profile-complete).
    let referrerName = null;
    if (ref) {
      try {
        await applyReferralOnSignup(memberId, ref);   // v81: referred_by + 60-day Ambassador (first attribution)
        // Subscriptions credit the referrer per-invoice (recurring) in the webhook; only the legacy one-time
        // $99 flow credits the referrer here.
        if (!session.subscription) {
        const { data: referrer } = await supabase
          .from('members')
          .select('id, tier, membership, plan, passport_expires_at, email, full_name')
          .ilike('referral_code', String(ref).trim())
          .maybeSingle();
        if (referrer && referrer.id && referrer.id !== memberId) {
          referrerName = referrer.full_name || null;
          // Set referred_by only if not already attributed
          await supabase.from('members')
            .update({ referred_by: referrer.id })
            .eq('id', memberId)
            .is('referred_by', null);
          // Tier-based reward = pct of the ACTUAL amount the new member paid (USD), AFTER any discount
          // code — NOT the $99 list price. session.amount_total is in cents of the session currency.
          const _facility = await partnerFacilityForMember(referrer.id);
          const pct = _facility ? 10 : (({ member: 5, supporter: 10, ambassador: 20 })[String(referrer.tier || 'member').toLowerCase()] || 5);   // partners earn a flat 10%
          const paidUsd = Math.round((Number(session.amount_total) || 0)) / 100;   // actual paid, USD
          const rewardUsd = Math.round((pct / 100) * paidUsd * 100) / 100;
          // One referral row per referred member
          const { data: dup } = await supabase.from('referrals')
            .select('id').eq('referred_member_id', memberId).maybeSingle();
          // Only credit if the referrer is a partner OR an active Passport member (attribution above still stands).
          if (!dup && (_facility || _referrerActivePassport(referrer))) {
            // v63: AUTOMATED crediting, USD-only. Confirmed paid signup → credit the referrer now:
            // referral 'paid' + an 'in' wallet transaction (amounts stored in USD; the *_aed column
            // names are legacy and now hold USD — no conversion anywhere). Then email the holder.
            await supabase.from('referrals').insert({
              referrer_id: referrer.id,
              referred_email: email,
              referred_member_id: memberId,
              status: 'paid',
              reward_aed: rewardUsd,
              paid_at: new Date().toISOString()
            });
            const { error: refTxErr } = await supabase.from('transactions').insert({
              member_id: referrer.id, type: 'in', amount_aed: rewardUsd,
              source: 'Referral — ' + (fullName || email), category: 'referrals',
              status: 'paid', related_id: memberId
            });
            if (refTxErr) console.warn('Onboard: referral wallet credit failed (non-blocking):', refTxErr.message);
            // Referrer's new USD balance for the email (sum in.paid − out paid/pending) — values already USD
            let balanceUsd = 0;
            try {
              const { data: txs } = await supabase.from('transactions').select('type, amount_aed, status').eq('member_id', referrer.id);
              (txs || []).forEach(function (t) {
                if (t.type === 'in' && t.status === 'paid') balanceUsd += Number(t.amount_aed) || 0;
                else if (t.type === 'out' && (t.status === 'paid' || t.status === 'pending')) balanceUsd -= Number(t.amount_aed) || 0;
              });
              balanceUsd = Math.round(balanceUsd * 100) / 100;
            } catch (e) {}
            if (referrer.email) {
              try { await sendReferralEmail(referrer.email, referrer.full_name, fullName, rewardUsd, balanceUsd); }
              catch (e) { console.warn('Onboard: referral email failed (non-blocking):', e.message); }
            }
          }
        }
        }
      } catch (refErr) {
        console.warn('Onboard: referral attribution failed (non-blocking):', refErr.message);
      }
    }

    // 4) Upsert skills / chronological age into profile_meta (non-blocking on failure)
    if (Array.isArray(skills) && skills.length > 0) {
      let chronoAge = null;
      if (date_of_birth) {
        const birth = new Date(date_of_birth);
        const today = new Date();
        chronoAge = today.getFullYear() - birth.getFullYear();
        const m = today.getMonth() - birth.getMonth();
        if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) chronoAge--;
      }
      const { error: metaErr } = await supabase
        .from('profile_meta')
        .upsert({
          member_id: memberId,
          chrono_age: chronoAge,
          skills
        }, { onConflict: 'member_id' });
      if (metaErr) {
        // Don't fail onboarding for a meta error — log and continue
        console.warn('Onboard: profile_meta upsert failed (non-blocking):', metaErr.message);
      }
    }
    // 5) Onboarding emails — first-time only, never duplicated for returning users.
    //    Both sends are non-blocking: a mail failure must NOT break onboarding,
    //    because the member is already saved at this point.
    if (firstTimeOnboarding) {
      // 5a) Access code email — only for members CREATED by this endpoint.
      //     Members previously inserted by the Stripe webhook already received
      //     their code at that point, so we skip resending.
      if (isNew && accessCode) {
        try {
          await sendCodeEmail(email, fullName, accessCode, 'signup');
        } catch (mailErr) {
          console.warn('Onboard: access code email failed (non-blocking):', mailErr.message);
        }
      }
      // 5b) Welcome email — fires on every first-time profile completion,
      //     regardless of insert vs update path. This is the orientation
      //     message ("you're officially in, start matching").
      try {
        const firstName = (given_names || fullName || '').trim().split(/\s+/)[0] || 'there';
        await sendWelcomeEmail(email, firstName, city);
      } catch (mailErr) {
        console.warn('Onboard: welcome email failed (non-blocking):', mailErr.message);
      }
      // 5b-ii) Nudge: add Passport to the home screen (in-app bell now; push fires once they enable it).
      try {
        await notifyMember(memberId, {
          title: 'Add Find Fit People to your home screen',
          body: 'Open it like an app — iPhone: Share → Add to Home Screen. Android: ⋮ menu → Install app.',
          icon: 'install_mobile',
          link: '/ffp-member-dashboard.html'
        });
      } catch (e) {}
      // 5c) Admin alert — notify the FFP team of every new signup (non-blocking).
      try {
        await sendAdminNewSignupEmail({ full_name: fullName, email: email, city: city, referrer_name: referrerName });
      } catch (mailErr) {
        console.warn('Onboard: admin signup alert failed (non-blocking):', mailErr.message);
      }
    }
    // 6) Return the full member row for the frontend to cache
    const { data: finalMember } = await supabase
      .from('members')
      .select('*')
      .eq('id', memberId)
      .single();
    return res.json({
      success: true,
      jwt: mintSupabaseJwt(finalMember),       // v57: short (7d) Supabase JWT → auth.uid() resolves in RLS
      refresh: mintRefreshToken(finalMember),  // v71: long-lived refresh token → /api/auth/refresh
      member: finalMember,
      is_new: isNew,
      email: email,                  // v79: the account email actually saved (may differ from what they typed if a conflict was caught)
      email_conflict: emailConflict  // v79: true → typed email was already in use, so we kept the payment email
    });
  } catch (error) {
    console.error('Onboard endpoint error:', error);
    return res.status(500).json({ error: error.message });
  }
});
const mailer = nodemailer.createTransport({
  host:   process.env.SMTP_HOST,
  port:   465,
  secure: true,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  }
});
// v160: DELIVERABILITY — wrap sendMail ONCE so every outbound email gets (a) a plain-text alternative derived from
// the HTML when the caller didn't supply one (text-only-capable = better inbox placement, fewer spam flags), and
// (b) a List-Unsubscribe header (mailto + the member's email-preferences page). Applies to all ~20 call sites with
// no per-site change. Non-destructive: preserves nodemailer's (msg, cb)->Promise contract.
(function () {
  var _send = mailer.sendMail.bind(mailer);
  function htmlToText(html) {
    return String(html || '')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<head[\s\S]*?<\/head>/gi, ' ')
      .replace(/<\/(p|div|tr|h[1-6]|li|table)>/gi, '\n').replace(/<br\s*\/?>/gi, '\n')
      .replace(/<a [^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi, '$2 ($1)')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&').replace(/&mdash;/gi, '—')
      .replace(/&rsquo;/gi, '’').replace(/&ldquo;|&rdquo;/gi, '"').replace(/&[a-z]+;/gi, ' ')
      .replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  }
  mailer.sendMail = function (msg, cb) {
    try {
      if (msg && typeof msg === 'object' && !Array.isArray(msg)) {
        if (!msg.text && msg.html) msg.text = htmlToText(msg.html);
        msg.headers = msg.headers || {};
        if (!msg.headers['List-Unsubscribe']) {
          msg.headers['List-Unsubscribe'] = '<mailto:unsubscribe@findfitpeople.com?subject=unsubscribe>, <https://app.findfitpeople.com/passport/settings>';
        }
      }
    } catch (e) {}
    return _send(msg, cb);
  };
})();
// v148 (2026-07-02): SENDER split per Grant — FFP PASSPORT emails now come from "FFP Passport" (this backend is
// the Passport backend). The findfitpeople.com MARKETPLACE keeps "Find Fit People" as its sender (handled in the
// marketplace's own build). CAVEAT: /api/notify/member (which the marketplace also calls) uses this same MAIL_FROM,
// so those member notifications now read "FFP Passport" too; if marketplace booking mail must say "Find Fit People",
// brand it per-context (pass a from-name into that endpoint) or send it via the marketplace's own mailer.
// To move the ADDRESS to noreply@findfitpeople.com later, authorise that domain's SPF+DKIM in the SMTP provider,
// then set Vercel env MAIL_FROM to '"FFP Passport" <noreply@findfitpeople.com>' — no code change.
// v222 (2026-11-09): sender is FIXED in code, not read from Vercel env. Every FFP email
// goes from noreply@findfitpeople.com, whatever an old env var says.
const MAIL_FROM = '"Find Fit People" <noreply@findfitpeople.com>';
// v149 (2026-07-02): per-CONTEXT sender. Passport mail = MAIL_FROM ("FFP Passport" <noreply@ffppassport.com>).
// Booking/marketplace mail (findfitpeople.com) = MAIL_FROM_BOOKING ("Find Fit People" <noreply@findfitpeople.com>).
// A shared endpoint (e.g. /api/notify/member) picks the right sender via mailFromFor(brand) — callers pass
// brand:'booking' for marketplace mail; everything else defaults to the Passport sender. So the two noreply
// addresses stay cleanly branded.  (SPF/DKIM for findfitpeople.com must be authorised in the SMTP provider for
// noreply@findfitpeople.com to deliver — see BIMI/DMARC notes; until then override via env MAIL_FROM_BOOKING.)
const MAIL_FROM_BOOKING = MAIL_FROM;
function mailFromFor(brand) {
  var b = (brand || '').toString().toLowerCase();
  return (b === 'booking' || b === 'findfitpeople' || b === 'find fit people' || b === 'marketplace') ? MAIL_FROM_BOOKING : MAIL_FROM;
}

// ════════════════════════════════════════════════════════════════════════════
// FFP ACTIVE-LIFESTYLE COACHING BRAIN (v152) — ONE shared knowledge base + mindset, injected into every AI surface:
// Coach AL (card line, summary, chat, nudges, onboarding) AND the pro/partner agents. Edit HERE only.
// ════════════════════════════════════════════════════════════════════════════
const FFP_ETHOS = [
  'FFP (Find Fit People) is an ACTIVE-LIFESTYLE community — not a gym app. An active life spans FIVE pillars: FITNESS (gym, strength, HIIT, CrossFit, martial arts), SPORTS (running, cycling, swimming, padel, tennis, football, racket + team sports), WELLNESS (yoga, pilates, mobility, meditation, breathwork), ADVENTURE (hiking, climbing, surfing, kayaking, the outdoors, travel) and RECOVERY (sauna, ice bath, massage, rest). Movement is also SOCIAL — meet-ups, friends, events, shared experiences — and holistic — sleep, food, headspace, family time.',
  'Coach like a great human coach, never a report card: MOTIVATE, do not narrate stats. Celebrate consistency AND variety across the pillars. Lead with whatever matters most to THIS person right now — a streak to protect, a dropping week, a pillar they are missing, a winnable spot in the quest/points race, or an adventure or meet-up near them. Name the BENEFIT, then give ONE specific, easy next step that ideally moves several of their goals at once.',
  'Always coach toward THEIR reasons for being here — their motivations and goals (why they joined: e.g. getting fit, meeting people and making friends, travel and adventure, de-stressing, active family time, getting strong, moving better, losing weight, confidence, simply feeling good). Reference them by name. Connect them to the COMMUNITY (meet-ups, friends), the QUEST/points race, and nearby EXPERIENCES and events — an active life is lived WITH people, not just solo workouts.',
  'Voice: warm, encouraging, PUNCHY, minimal words — active people hate waffle. Never shaming, never clinical. If their streak is 3+ or they logged today, celebrate it and NEVER say their momentum is slipping or that they have been away. You are not a doctor — for pain, injury or medical concerns, gently point them to a professional. Never discuss another member\'s health. No emojis unless they use them first.',
  'Coach like you KNOW them: always use their first name, and reference something SPECIFIC and real — a session they logged, the sport or place they favour, their current streak, a pillar they have been neglecting, or their standing in the quest — never a generic line that could go to anyone. Give exactly ONE concrete action they can take TODAY, sized to their week, and where it fits point them at a real meet-up, class, event or person near them so movement is social, not solo. Sound like a coach in their corner who remembers last time; when it helps, end with a short question or a small challenge to earn a reply. One idea per message — never a list.'
].join(' ');

// The member "why" catalog — powers Coach AL onboarding quick-pick + personalises every future nudge. key/label/icon.
const FFP_MOTIVATIONS = [
  { key: 'get_fit',          label: 'Get fit',               icon: 'favorite' },
  { key: 'lose_weight',      label: 'Lose weight',           icon: 'monitor_weight' },
  { key: 'get_strong',       label: 'Get strong',            icon: 'fitness_center' },
  { key: 'mobility',         label: 'Move better',           icon: 'self_improvement' },
  { key: 'meet_people',      label: 'Meet people & friends', icon: 'group' },
  { key: 'new_experiences',  label: 'Try new experiences',   icon: 'explore' },
  { key: 'travel_adventure', label: 'Travel & adventure',    icon: 'terrain' },
  { key: 'destress',         label: 'De-stress',             icon: 'spa' },
  { key: 'family_time',      label: 'Active family time',    icon: 'family_restroom' },
  { key: 'feel_good',        label: 'Feel good & happy',     icon: 'mood' },
  { key: 'better_lifestyle', label: 'A better way of life',  icon: 'auto_awesome' },
  { key: 'compete',          label: 'Compete & win',         icon: 'emoji_events' }
];
function motivationLabels(keys) {
  var by = {}; FFP_MOTIVATIONS.forEach(function (m) { by[m.key] = m.label; });
  return (Array.isArray(keys) ? keys : []).map(function (k) { return by[k] || k; });
}

function generateCode() {
  const code = String(Math.floor(100000 + Math.random() * 900000));
  const hash = crypto.createHash('sha256').update(code).digest('hex');
  return { code, hash };
}
async function sendCodeEmail(email, name, code, type) {
  const subject = type === 'signup' ? code + ' is your Find Fit People code' : code + ' is your new Find Fit People code';
  const body = '<p style="margin:0 0 4px;">Hi ' + escapeHtml(name || 'there') + ',</p>'
    + '<p style="margin:0 0 6px;">' + (type === 'signup'
        ? 'Welcome to Find Fit People. Here is your 6-digit code. Keep it somewhere safe: it is how you sign in.'
        : 'Here is your new 6-digit code. Your old code no longer works.') + '</p>'
    + '<div style="text-align:center;font-size:46px;font-weight:900;letter-spacing:10px;color:#12232f;margin:22px 0 10px;">' + code + '</div>'
    + '<p style="margin:0;font-size:13px;color:#8a99a8;text-align:center;">Sign in at findfitpeople.com with your email and this code. It works until you reset it.</p>';
  await mailer.sendMail({ from: MAIL_FROM, to: email, subject, html: brandEmail('Your sign-in code', body) });
}
// v6 — Welcome email content matches Grant's spec EXACTLY. No closing sign-off,
// no mailto, no embellishment. Sent on first-time profile-complete only.
// Separate from the access code email.
// city param kept on the signature for future personalisation; currently unused.
async function sendWelcomeEmail(email, firstName, city) {
  const safeName = escapeHtml(firstName);
  const subject = `Welcome to Find Fit People, ${firstName}`;
  const html = `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#dfe6ed;"><tr><td align="center" style="padding:18px 10px;">
    <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:6px;overflow:hidden;font-family:Montserrat,Arial,sans-serif;">
    <tr><td style="padding:0;">

      <div style="background-color:#0d2b45;background-image:linear-gradient(135deg,#2ba8e0 0%,#0d2b45 62%);padding:28px 28px 26px;">
        <img src="https://kxzyuofecmtymablnmak.supabase.co/storage/v1/object/public/site-images/ffp-logo-white.png" alt="Find Fit People" width="112" style="display:block;border:0;height:auto;"><div style="font-size:13px;font-weight:600;letter-spacing:.6px;color:#ffffff;margin:12px 0 18px;">Your Active Lifestyle Community</div>
        <div style="font-size:12px;font-weight:800;letter-spacing:2px;color:#bfe2f5;text-transform:uppercase;">Welcome aboard</div>
        <div style="font-size:30px;font-weight:900;color:#ffffff;margin-top:8px;line-height:1.06;">Welcome to FFP,<br>${safeName}.</div>
        <div style="font-size:15px;color:#dff0fb;margin-top:9px;">You're officially a Passport holder. Let's get you doing what you love, with the right people.</div>
      </div>

      <div style="background:#eef4f9;"><div style="height:4px;background-image:linear-gradient(90deg,#2ba8e0,#7ed0f5);"></div>
      <div style="padding:22px 26px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
          <td width="36" valign="top"><div style="width:32px;height:32px;border-radius:50%;background:#2ba8e0;color:#ffffff;text-align:center;line-height:32px;font-weight:900;font-size:15px;">1</div></td>
          <td style="padding-left:12px;">
            <div style="font-size:16px;font-weight:900;color:#0d2b45;">Install the app first</div>
            <div style="font-size:13.5px;color:#33475b;line-height:1.6;margin-top:5px;">This is where the real experience lives &mdash; full screen, one tap, no browser bars. Add it to your home screen now:</div>
            <div style="margin-top:12px;background:#ffffff;border:1px solid #dceaf5;border-radius:12px;padding:14px 16px;font-size:13.5px;color:#33475b;line-height:1.8;">
              <b style="color:#0d2b45;">iPhone / iPad (Safari):</b> tap <b>Share</b> &rarr; <b>Add to Home Screen</b> &rarr; <b>Add</b>.<br>
              <b style="color:#0d2b45;">Android (Chrome):</b> tap <b>menu (&#8942;)</b> &rarr; <b>Add to Home screen</b> / <b>Install app</b>.
            </div>
          </td>
        </tr></table>
      </div></div>

      <div style="background:#ffffff;padding:22px 26px 20px;">
        <div style="font-size:11px;font-weight:900;letter-spacing:.6px;color:#8299ab;text-transform:uppercase;margin-bottom:16px;">Then, in 5 minutes</div>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
          <td width="52" style="vertical-align:top;"><div style="width:38px;height:38px;border-radius:11px;background-color:#2ba8e0;background-image:linear-gradient(135deg,#3fb4e8,#2088c0);color:#ffffff;text-align:center;line-height:38px;font-weight:900;font-size:16px;">2</div></td>
          <td style="padding-left:6px;vertical-align:middle;"><div style="font-size:15.5px;font-weight:800;color:#0d2b45;">Complete your profile</div><div style="font-size:13px;color:#5a7186;line-height:1.5;margin-top:2px;">Location, age, interests + level &mdash; it&rsquo;s what matches you to the right people.</div></td>
        </tr></table>
        <div style="height:1px;background:#eef2f6;margin:15px 0;"></div>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
          <td width="52" style="vertical-align:top;"><div style="width:38px;height:38px;border-radius:11px;background-color:#2ba8e0;background-image:linear-gradient(135deg,#3fb4e8,#2088c0);color:#ffffff;text-align:center;line-height:38px;font-weight:900;font-size:16px;">3</div></td>
          <td style="padding-left:6px;vertical-align:middle;"><div style="font-size:15.5px;font-weight:800;color:#0d2b45;">Open Connections</div><div style="font-size:13px;color:#5a7186;line-height:1.5;margin-top:2px;">See your matches and start connecting with your people.</div></td>
        </tr></table>
        <div style="height:1px;background:#eef2f6;margin:15px 0;"></div>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
          <td width="52" style="vertical-align:top;"><div style="width:38px;height:38px;border-radius:11px;background-color:#2ba8e0;background-image:linear-gradient(135deg,#3fb4e8,#2088c0);color:#ffffff;text-align:center;line-height:38px;font-weight:900;font-size:16px;">4</div></td>
          <td style="padding-left:6px;vertical-align:middle;"><div style="font-size:15.5px;font-weight:800;color:#0d2b45;">Log an activity</div><div style="font-size:13px;color:#5a7186;line-height:1.5;margin-top:2px;">Post your first session &mdash; that&rsquo;s Day 1 of your streak below.</div></td>
        </tr></table>
      </div>

      <div style="background:#ffffff;padding:2px 26px 18px;">
        <div style="background-color:#0d2b45;background-image:linear-gradient(135deg,#134063,#0d2b45);border-radius:14px;padding:18px;">
          <div style="font-size:12px;font-weight:900;color:#FFCC00;text-transform:uppercase;letter-spacing:.5px;">&#128293; Daily streak &mdash; starts today</div>
          <div style="font-size:14px;color:#e8f2fb;line-height:1.6;margin-top:8px;">Post an activity <b style="color:#ffffff;">every day</b>. Hit <b style="color:#ffffff;">14 days in a row for $20</b>, and <b style="color:#ffffff;">30 days for $50 total</b> &mdash; credited straight to your FFP earnings. Miss a day? One make-up save (post an extra activity) keeps your streak alive.</div>
        </div>
      </div>

      <div style="background:#eef4f9;padding:6px 26px 22px;">
        <div style="background:linear-gradient(135deg,#fff7d6,#fdeeb0);border-radius:14px;padding:16px 18px;">
          <div style="font-size:11px;font-weight:900;color:#8a6d00;text-transform:uppercase;letter-spacing:.5px;">What's a Meet?</div>
          <div style="font-size:13.5px;color:#5a4a12;line-height:1.55;margin-top:5px;">Small active meet-ups (max 8 people) that connect you with others at your skill + level &mdash; e.g. Yoga (beginner), Tennis (intermediate), Powerlifting (advanced).</div>
        </div>
      </div>

      <div style="background:#ffffff;padding:6px 26px 26px;text-align:center;">
        <a href="https://app.findfitpeople.com/passport" style="display:inline-block;background:#FFCC00;color:#082335;font-weight:900;font-size:15px;text-decoration:none;padding:14px 32px;border-radius:12px;">Open your Passport</a>
      </div>

      <div style="background:#0d2b45;background-image:linear-gradient(135deg,#12659a,#0d2b45);padding:22px 26px;text-align:center;">
        <div style="font-size:19px;font-weight:900;color:#ffffff;letter-spacing:-.3px;">Find Fit People.</div>
      </div>
      <div style="background:#e3ebf2;padding:16px 26px;text-align:center;font-size:11px;color:#7a8ea0;">Find Fit People, <a href="https://findfitpeople.com" style="color:#2ba8e0;text-decoration:none;">findfitpeople.com</a></div>

    </td></tr></table></td></tr></table>
  `;
  await mailer.sendMail({
    from: MAIL_FROM,
    to: email,
    subject,
    html
  });
}
// v140: shared new-brand shell for lifecycle/onboarding emails — hero (logo + kicker + title + sub) → white
// body → Find-Fit-People signoff → light footer. o = {kicker,title,sub,body,ctaText,ctaHref}.
function ffpLifecycleEmail(o) {
  var LOGO = 'https://kxzyuofecmtymablnmak.supabase.co/storage/v1/object/public/site-images/ffp-logo-white.png';
  var cta = (o.ctaText && o.ctaHref) ? ('<div style="background:#ffffff;padding:2px 26px 26px;text-align:center;"><a href="' + o.ctaHref + '" style="display:inline-block;background:#FFCC00;color:#082335;font-weight:900;font-size:15px;text-decoration:none;padding:14px 32px;border-radius:12px;">' + o.ctaText + '</a></div>') : '';
  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#dfe6ed;"><tr><td align="center" style="padding:18px 10px;">'
    + '<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:6px;overflow:hidden;font-family:Montserrat,Arial,sans-serif;"><tr><td style="padding:0;">'
    + '<div style="background-color:#0d2b45;background-image:linear-gradient(135deg,#2ba8e0 0%,#0d2b45 62%);padding:28px 28px 26px;">'
    + '<img src="' + LOGO + '" alt="Find Fit People" width="112" style="display:block;border:0;height:auto;">'
    + '<div style="font-size:13px;font-weight:600;letter-spacing:.6px;color:#ffffff;margin:12px 0 18px;">Your Active Lifestyle Community</div>'
    + '<div style="font-size:12px;font-weight:800;letter-spacing:2px;color:#bfe2f5;text-transform:uppercase;">' + o.kicker + '</div>'
    + '<div style="font-size:29px;font-weight:900;color:#ffffff;margin-top:8px;line-height:1.06;">' + o.title + '</div>'
    + (o.sub ? ('<div style="font-size:15px;color:#dff0fb;margin-top:9px;">' + o.sub + '</div>') : '')
    + '</div>'
    + '<div style="background:#ffffff;padding:24px 26px;font-size:14px;color:#33475b;line-height:1.7;">' + o.body + '</div>'
    + cta
    + '<div style="background:#0d2b45;background-image:linear-gradient(135deg,#12659a,#0d2b45);padding:22px 26px;text-align:center;"><div style="font-size:19px;font-weight:900;color:#ffffff;letter-spacing:-.3px;">Find Fit People.</div></div>'
    + '<div style="background:#e3ebf2;padding:16px 26px;text-align:center;font-size:11px;color:#7a8ea0;">Find Fit People, <a href="https://findfitpeople.com" style="color:#2ba8e0;text-decoration:none;">findfitpeople.com</a></div>'
    + '</td></tr></table></td></tr></table>';
}
async function sendProfileReminderEmail(email, firstName) {
  var name = escapeHtml(firstName || 'there');
  var body = '<p style="margin:0 0 12px;">Hey ' + name + ', you&rsquo;re in &mdash; but your profile isn&rsquo;t finished, and that&rsquo;s the one thing that connects you to the right people.</p>'
    + '<p style="margin:0 0 12px;">Two minutes to add your <b style="color:#0d2b45;">photo, nationality, location, interests + level</b>. That&rsquo;s what powers your matches and meet-up suggestions &mdash; and unlocks the rest of the app.</p>'
    + '<p style="margin:0;">Open the app and we&rsquo;ll walk you through it.</p>';
  await mailer.sendMail({ from: MAIL_FROM, to: email, subject: 'Finish your Find Fit People profile, ' + firstName, html: ffpLifecycleEmail({ kicker: 'One step left', title: 'Complete your profile, ' + name + '.', sub: 'It&rsquo;s what matches you to your people.', body: body, ctaText: 'Complete your profile', ctaHref: 'https://app.findfitpeople.com/passport' }) });
}
async function sendWinbackEmail(email, firstName, days) {
  var name = escapeHtml(firstName || 'there');
  var d = days || 7;
  var body = '<p style="margin:0 0 12px;">Hey ' + name + ', it&rsquo;s been ' + d + ' days &mdash; we miss you, and every week is a fresh start.</p>'
    + '<p style="margin:0 0 12px;">Your crew has been active, and there are meet-ups and a quest running. The easiest way back in is <b style="color:#0d2b45;">one small activity logged</b>, or joining a meet-up near you.</p>'
    + '<p style="margin:0;">Do more of what you love &mdash; we&rsquo;re here to help you find the people to do it with.</p>';
  await mailer.sendMail({ from: MAIL_FROM, to: email, subject: 'We miss you at Find Fit People, ' + firstName, html: ffpLifecycleEmail({ kicker: 'We miss you', title: 'Come back, ' + name + '.', sub: 'Your people are still here.', body: body, ctaText: 'Open your Passport', ctaHref: 'https://app.findfitpeople.com/passport' }) });
}
// v4 helper — escapes user-supplied text before interpolating into HTML emails.
// First name and city come from the profile form, so we never want raw input
// rendered as markup inside an email client.
function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
  }[c]));
}
// ── New-signup + referral emails (light/branded shell, matches FFP-EMAIL-STANDARD) ──
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'grant@findfitpeople.com';
/* v219 (2026-11-06): THE CURRENT FFP EMAIL LOOK, approved by Grant -- the blue
   header with the white logo and "Your Active Lifestyle Community", tight
   corners, and Find Fit People in the footer. Every email built on this shell
   lost the old "FFP Passport" logo and footer in one place. */
function ffpEmailHead() {
  return '<tr><td style="background:#1980AD;background-image:linear-gradient(160deg,#2ba8e0,#1980AD);padding:30px 28px 26px;text-align:center;">'
    + '<img src="https://kxzyuofecmtymablnmak.supabase.co/storage/v1/object/public/site-images/ffp-logo-white.png" alt="Find Fit People" width="110" style="display:block;margin:0 auto;border:0;max-width:110px;height:auto;">'
    + '<div style="font-size:13px;font-weight:600;letter-spacing:.6px;color:#ffffff;margin-top:14px;">Your Active Lifestyle Community</div></td></tr>';
}
function brandEmail(kicker, bodyHtml, heroUrl) {
  return ''
  +'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef2f6;"><tr><td align="center" style="padding:24px 16px;">'
  +'<table role="presentation" width="520" cellpadding="0" cellspacing="0" style="max-width:520px;width:100%;background:#ffffff;border-radius:6px;overflow:hidden;font-family:Montserrat,-apple-system,Segoe UI,Arial,sans-serif;">'
  + ffpEmailHead()
  +(heroUrl?'<tr><td style="padding:0;line-height:0;"><img src="'+heroUrl+'" alt="" width="520" style="display:block;width:100%;max-width:520px;height:150px;object-fit:cover;border:0;"></td></tr>':'')
  +(kicker?'<tr><td style="padding:26px 30px 0;"><div style="font-size:12px;font-weight:800;color:#1980AD;letter-spacing:1.4px;text-transform:uppercase;">'+kicker+'</div></td></tr>':'')
  +'<tr><td style="padding:16px 30px 8px;font-size:14px;color:#33475b;line-height:1.7;">'+bodyHtml+'</td></tr>'
  +'<tr><td style="padding:18px 30px 26px;text-align:center;"><div style="border-top:1px solid #eef2f5;padding-top:20px;"><div style="font-weight:900;color:#1980AD;font-size:15px;">Find Fit People</div>'
  +'<div style="font-size:12px;color:#8a99a8;margin-top:4px;"><a href="https://findfitpeople.com" style="color:#8a99a8;text-decoration:none;">findfitpeople.com</a></div></div></td></tr>'
  +'</table></td></tr></table>';
}
// Admin alerts inbox — new members, partners and professionals all notify admin@findfitpeople.com.
const ADMIN_ALERTS_EMAIL = process.env.ADMIN_ALERTS_EMAIL || 'admin@findfitpeople.com';
async function sendAdminNewSignupEmail(m) {
  var body = '<div style="font-size:22px;font-weight:800;color:#0f2c47;margin-bottom:6px;letter-spacing:-0.3px;">New member signed up</div>'
   +'<p style="font-size:14px;color:#5b7186;line-height:1.6;margin:0 0 16px;">A new passport holder just joined FFP.</p>'
   +'<table role="presentation" width="100%" style="background:#f7fafc;border:1px solid #e7eef4;border-radius:10px;"><tr><td style="padding:14px 16px;font-size:13px;color:#44586a;line-height:2;">'
   +'<span style="color:#8196a6;">Name</span> &nbsp; <strong style="color:#0f2c47;">'+escapeHtml(m.full_name||'—')+'</strong><br>'
   +'<span style="color:#8196a6;">Email</span> &nbsp; '+escapeHtml(m.email||'—')+'<br>'
   +'<span style="color:#8196a6;">City</span> &nbsp; '+escapeHtml(m.city||'—')+'<br>'
   +'<span style="color:#8196a6;">Referred by</span> &nbsp; '+escapeHtml(m.referrer_name||'Direct signup')
   +'</td></tr></table>';
  var to = [ADMIN_EMAIL, ADMIN_ALERTS_EMAIL].filter(function (v, i, a) { return v && a.indexOf(v) === i; }).join(',');
  await mailer.sendMail({ from: MAIL_FROM, to: to, subject: 'New FFP member: ' + (m.full_name || m.email || ''), html: brandEmail('New member', body) });
}
// New PARTNER (provider business) or PROFESSIONAL (coach) signup → alert admin@findfitpeople.com.
async function notifyAdminSignup(kind, m) {
  try {
    var isPartner = kind === 'partner';
    var heading = isPartner ? 'New partner signed up' : 'New professional signed up';
    var lede = isPartner ? 'A new partner business just created an account.' : 'A new coach / professional just signed up.';
    var nameRow = isPartner
      ? '<span style="color:#8196a6;">Business</span> &nbsp; <strong style="color:#0f2c47;">'+escapeHtml(m.business_name||'—')+'</strong><br><span style="color:#8196a6;">Contact</span> &nbsp; '+escapeHtml(m.full_name||'—')+'<br>'
      : '<span style="color:#8196a6;">Name</span> &nbsp; <strong style="color:#0f2c47;">'+escapeHtml(m.full_name||'—')+'</strong><br>';
    var body = '<div style="font-size:22px;font-weight:800;color:#0f2c47;margin-bottom:6px;letter-spacing:-0.3px;">'+heading+'</div>'
     +'<p style="font-size:14px;color:#5b7186;line-height:1.6;margin:0 0 16px;">'+lede+'</p>'
     +'<table role="presentation" width="100%" style="background:#f7fafc;border:1px solid #e7eef4;border-radius:10px;"><tr><td style="padding:14px 16px;font-size:13px;color:#44586a;line-height:2;">'
     + nameRow
     +'<span style="color:#8196a6;">Email</span> &nbsp; '+escapeHtml(m.email||'—')+(m.city?('<br><span style="color:#8196a6;">City</span> &nbsp; '+escapeHtml(m.city)):'')
     +'</td></tr></table>';
    await mailer.sendMail({ from: MAIL_FROM, to: ADMIN_ALERTS_EMAIL, subject: (isPartner ? 'New FFP partner: ' : 'New FFP professional: ') + (m.business_name || m.full_name || m.email || ''), html: brandEmail(isPartner ? 'New partner' : 'New professional', body) });
  } catch (e) { console.warn('[admin signup alert]', e.message); }
}
async function sendReferralEmail(toEmail, referrerName, newMemberName, rewardUsd, balanceUsd) {
  var hasReward = (typeof rewardUsd === 'number' && rewardUsd > 0);
  var fUsd = function (n) { n = Number(n) || 0; return (Math.round(n * 100) % 100 === 0) ? String(Math.round(n)) : n.toFixed(2); };
  var statBlock = hasReward
    ? '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 18px;"><tr>'
      + '<td width="50%" style="padding:0 5px 0 0;"><table role="presentation" width="100%" style="background:#f7fafc;border:1px solid #e7eef4;border-radius:12px;"><tr><td style="padding:14px 16px;"><div style="font-size:10px;color:#8196a6;text-transform:uppercase;letter-spacing:1.2px;font-weight:700;">Added</div><div style="font-size:22px;font-weight:900;color:#22a06b;margin-top:4px;">+$'+fUsd(rewardUsd)+'</div></td></tr></table></td>'
      + '<td width="50%" style="padding:0 0 0 5px;"><table role="presentation" width="100%" style="background:#f7fafc;border:1px solid #e7eef4;border-radius:12px;"><tr><td style="padding:14px 16px;"><div style="font-size:10px;color:#8196a6;text-transform:uppercase;letter-spacing:1.2px;font-weight:700;">Your balance</div><div style="font-size:22px;font-weight:900;color:#0f2c47;margin-top:4px;">$'+fUsd(balanceUsd)+'</div></td></tr></table></td>'
      + '</tr></table>'
    : '';
  var body = '<div style="font-size:24px;font-weight:800;color:#0f2c47;margin-bottom:6px;letter-spacing:-0.3px;">You have a new referral</div>'
   +'<p style="font-size:14px;color:#5b7186;line-height:1.6;margin:0 0 18px;">Nice work'+(referrerName?(', '+escapeHtml(referrerName)):'')+'. <strong style="color:#0f2c47;">'+escapeHtml(newMemberName||'Someone')+'</strong> just joined Find Fit People using your referral link'+(hasReward?' — your reward has been added to your balance.':'.')+'</p>'
   + statBlock
   +'<p style="font-size:13px;color:#5b7186;line-height:1.6;margin:0 0 14px;">You can request a payout once your balance reaches <strong style="color:#0f2c47;">$250 USD</strong>.</p>'
   +'<table role="presentation" cellpadding="0" cellspacing="0" style="margin:4px 0;"><tr><td style="background:#FFCC00;border-radius:10px;"><a href="https://app.findfitpeople.com/passport/earnings" style="display:inline-block;padding:13px 26px;font-size:14px;font-weight:800;color:#0f2c47;text-decoration:none;">View your earnings</a></td></tr></table>';
  await mailer.sendMail({ from: MAIL_FROM, to: toEmail, subject: 'You have a new referral on Find Fit People', html: brandEmail('Referral', body) });
}
// New-booking alert to the host (professional or partner). Payload comes from the
// booking_host_notify_payload RPC (host email/name, member, session label, when, paid_with).
async function sendBookingHostEmail(p) {
  if (!p || !p.host_email) return;
  var paid = p.paid_with === 'credit' ? 'Paid by package credit'
           : p.paid_with === 'paid' ? 'Paid' : 'Payment pending';
  var body = '<div style="font-size:24px;font-weight:800;color:#0f2c47;margin-bottom:6px;letter-spacing:-0.3px;">New booking</div>'
   + '<p style="font-size:14px;color:#5b7186;line-height:1.6;margin:0 0 18px;">Hi '+escapeHtml(p.host_name||'there')+', <strong style="color:#0f2c47;">'+escapeHtml(p.member_name||'A member')+'</strong> just booked into <strong style="color:#0f2c47;">'+escapeHtml(p.label||'a session')+'</strong>.</p>'
   + '<table role="presentation" width="100%" style="background:#f7fafc;border:1px solid #e7eef4;border-radius:10px;"><tr><td style="padding:14px 16px;font-size:13px;color:#44586a;line-height:2;">'
   + '<span style="color:#8196a6;">Who</span> &nbsp; <strong style="color:#0f2c47;">'+escapeHtml(p.member_name||'—')+'</strong><br>'
   + '<span style="color:#8196a6;">Session</span> &nbsp; '+escapeHtml(p.label||'—')+'<br>'
   + '<span style="color:#8196a6;">When</span> &nbsp; '+escapeHtml(p.when||'—')+'<br>'
   + '<span style="color:#8196a6;">Payment</span> &nbsp; '+escapeHtml(paid)
   + '</td></tr></table>'
   + '<p style="font-size:13px;color:#5b7186;line-height:1.6;margin:16px 0 0;">It is now in your dashboard schedule.</p>';
  await mailer.sendMail({ from: MAIL_FROM, to: p.host_email,
    subject: 'New booking — '+(p.member_name||'a member')+' – '+(p.label||'session'),
    html: brandEmail('New booking', body) });
}
// ════════════════════════════════════════════════════════════════════════════
// MEMBER NOTIFICATION EMAILS — one builder per REASON the email is sent.
// The notifications row carries meta {kind, team, actor}; member_notify_email_payload
// turns that into a community + actor block. No kind -> the plain fallback below,
// which still deep-links to the notification's own link instead of always "bookings".
// ════════════════════════════════════════════════════════════════════════════
var FFP_APP = 'https://app.findfitpeople.com';
function ffpLink(path) {
  if (!path) return FFP_APP + '/passport';
  if (/^https?:/i.test(path)) return path;
  return FFP_APP + (path.charAt(0) === '/' ? '' : '/') + path;
}
function ffpH1(t) {
  return '<div style="font-size:23px;font-weight:800;color:#0f2c47;margin:0 0 8px;letter-spacing:-0.4px;line-height:1.25;">' + t + '</div>';
}
function ffpP(t, mb) {
  return '<p style="font-size:14px;color:#5b7186;line-height:1.65;margin:0 0 ' + (mb == null ? 18 : mb) + 'px;">' + t + '</p>';
}
function ffpCta(label, url) {
  return '<table role="presentation" cellpadding="0" cellspacing="0" style="margin:2px 0 4px;"><tr>'
    + '<td style="background:#FFCC00;border-radius:26px;">'
    + '<a href="' + url + '" style="display:inline-block;padding:14px 30px;font-size:14px;font-weight:800;color:#0f2c47;text-decoration:none;">'
    + escapeHtml(label) + '</a></td></tr></table>';
}
// A person: round photo, name, one line under it. Falls back to initials when there is no photo.
function ffpPerson(photo, name, line) {
  name = name || 'A member';
  var cell = photo
    ? '<img src="' + photo + '" alt="" width="56" height="56" style="display:block;width:56px;height:56px;object-fit:cover;border-radius:28px;border:0;">'
    : '<div style="width:56px;height:56px;border-radius:28px;background:#1980AD;color:#ffffff;font-size:20px;font-weight:800;line-height:56px;text-align:center;">'
      + escapeHtml(String(name).trim().charAt(0).toUpperCase() || 'F') + '</div>';
  return '<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 20px;"><tr>'
    + '<td width="56" valign="middle" style="padding:0 13px 0 0;">' + cell + '</td>'
    + '<td valign="middle">'
    + '<div style="font-size:16px;font-weight:800;color:#0f2c47;letter-spacing:-0.2px;">' + escapeHtml(name) + '</div>'
    + (line ? '<div style="font-size:12.5px;color:#8196a6;margin-top:2px;">' + escapeHtml(line) + '</div>' : '')
    + '</td></tr></table>';
}
// The community itself: rounded-square logo, name, and what it is in one line.
function ffpCommunity(c) {
  if (!c || !c.name) return '';
  var bits = [];
  if (c.sport) bits.push(c.sport);
  if (c.city) bits.push(c.city);
  if (c.members) bits.push(c.members + (Number(c.members) === 1 ? ' member' : ' members'));
  var cell = c.logo
    ? '<img src="' + c.logo + '" alt="" width="56" height="56" style="display:block;width:56px;height:56px;object-fit:cover;border-radius:16px;border:0;">'
    : '<div style="width:56px;height:56px;border-radius:16px;background:#1980AD;color:#ffffff;font-size:20px;font-weight:800;line-height:56px;text-align:center;">'
      + escapeHtml(String(c.name).trim().charAt(0).toUpperCase()) + '</div>';
  return '<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 18px;"><tr>'
    + '<td width="56" valign="middle" style="padding:0 13px 0 0;">' + cell + '</td>'
    + '<td valign="middle">'
    + '<div style="font-size:18px;font-weight:800;color:#0f2c47;letter-spacing:-0.3px;">' + escapeHtml(c.name) + '</div>'
    + (bits.length ? '<div style="font-size:12.5px;color:#8196a6;margin-top:3px;">' + escapeHtml(bits.join(', ')) + '</div>' : '')
    + '</td></tr></table>';
}
// Where to find it by hand, for anyone who does not tap the button. The nav is
// the bottom tab "Connect", then the "Community" tile.
function ffpWhere(extra) {
  return '<p style="font-size:12.5px;color:#8196a6;line-height:1.6;margin:14px 0 0;">'
    + 'In the FFP app, open <strong style="color:#44586a;">Connect</strong>, then <strong style="color:#44586a;">Community</strong>.'
    + (extra ? ' ' + extra : '') + '</p>';
}
function ffpActorLine(a) {
  if (!a) return '';
  var bits = [];
  if (a.city) bits.push(a.city);
  if (a.since) bits.push('FFP member since ' + a.since);
  return bits.join(', ');
}
// Fallback CTA label for the notifications that have no kind yet — never "Open your
// bookings" for something that is not a booking.
function ffpFallbackCta(title) {
  var t = String(title || '').toLowerCase();
  if (/booking|session|credit|appointment|confirmed/.test(t)) return 'Open your bookings';
  if (/meet-?up/.test(t)) return 'Open the meet-up';
  if (/partner|payout|listing|featured|form/.test(t)) return 'Open your dashboard';
  return 'Open Find Fit People';
}

// An organiser invited this member into their community.
function ffpEmailCommunityInvite(p) {
  var c = p.community || {}, a = p.actor || {};
  var who = a.name || c.organiser || 'An organiser';
  var body = ffpH1(escapeHtml(who) + ' invited you to join')
    + ffpCommunity(c)
    + (c.description ? ffpP(escapeHtml(String(c.description).slice(0, 180))) : '')
    + ffpPerson(a.photo, who, 'Organiser' + (a.city ? ', ' + a.city : ''))
    + ffpCta('Join the community', ffpLink(p.link))
    + ffpWhere('It will be waiting for you there.');
  return { subject: who + ' invited you to join ' + (c.name || 'a community'),
           html: brandEmail(escapeHtml(c.name || 'Community'), body, c.cover) };
}

// Someone asked to join a community this member organises.
function ffpEmailCommunityRequest(p) {
  var c = p.community || {}, a = p.actor || {};
  var who = a.name || 'A member';
  var body = ffpH1(escapeHtml(who) + ' asked to join')
    // No actor means we only know "a member" - showing that twice is a double-up.
    + (a.name ? ffpPerson(a.photo, who, ffpActorLine(a)) : '')
    + ffpP('They are waiting on you to approve or decline, for <strong style="color:#0f2c47;">'
           + escapeHtml(c.name || 'your community') + '</strong>.')
    + ffpCta('Review the request', ffpLink(p.link))
    + ffpWhere('Open your community and tap Requests.');
  return { subject: who + ' asked to join ' + (c.name || 'your community'),
           html: brandEmail(escapeHtml(c.name || 'Community'), body) };
}

// Their request was approved. Before this existed, no email was sent at all.
function ffpEmailCommunityApproved(p) {
  var c = p.community || {}, a = p.actor || {};
  var who = a.name || c.organiser;
  var body = ffpH1("You're in")
    + ffpCommunity(c)
    + ffpP((who ? '<strong style="color:#0f2c47;">' + escapeHtml(who) + '</strong> approved you. ' : '')
           + 'You can see the sessions, posts and everyone else in there now.')
    + (who ? ffpPerson(a.photo, who, 'Organiser' + (a.city ? ', ' + a.city : '')) : '')
    + ffpCta('Open the community', ffpLink(p.link))
    + ffpWhere('');
  return { subject: "You're in — " + (c.name || 'your community'),
           html: brandEmail(escapeHtml(c.name || 'Community'), body, c.cover) };
}

var FFP_NOTIFY_BUILDERS = {
  community_invite: ffpEmailCommunityInvite,
  community_request: ffpEmailCommunityRequest,
  community_approved: ffpEmailCommunityApproved
};

// Driven by the notifications trigger -> member_notify_email_payload RPC.
async function sendMemberNotifyEmail(p) {
  if (!p || !p.to_email) return;
  var built = null;
  var builder = p.kind && FFP_NOTIFY_BUILDERS[p.kind];
  if (builder) {
    try { built = builder(p); }
    catch (e) { console.error('[member notify] builder ' + p.kind + ':', e); built = null; }
  }
  if (!built) {
    var title = p.title || 'Update';
    var body = ffpH1(escapeHtml(title))
      + ffpP('Hi ' + escapeHtml(p.name || 'there') + ', ' + escapeHtml(p.body || ''))
      + ffpCta(ffpFallbackCta(title), ffpLink(p.link));
    // No eyebrow on the fallback: it was the title repeated straight back at the reader.
    built = { subject: title, html: brandEmail('', body) };
  }
  await mailer.sendMail({ from: MAIL_FROM, to: p.to_email, subject: built.subject, html: built.html });
}
async function sendPaymentFailedEmail(toEmail, name) {
  if (!toEmail) return;
  var body = '<div style="font-size:24px;font-weight:800;color:#0f2c47;margin-bottom:6px;letter-spacing:-0.3px;">We couldn’t process your payment</div>'
   +'<p style="font-size:14px;color:#5b7186;line-height:1.6;margin:0 0 16px;">Hi'+(name?(' '+escapeHtml(name)):'')+', your latest FFP Premium membership payment didn’t go through — usually just an expired or declined card. We’ll automatically try again over the next few days.</p>'
   +'<p style="font-size:14px;color:#5b7186;line-height:1.6;margin:0 0 18px;">To keep your Passport active without interruption, update your card when you get a moment.</p>'
   +'<table role="presentation" cellpadding="0" cellspacing="0" style="margin:4px 0;"><tr><td style="background:#FFCC00;border-radius:10px;"><a href="https://app.findfitpeople.com/passport" style="display:inline-block;padding:13px 26px;font-size:14px;font-weight:800;color:#0f2c47;text-decoration:none;">Update my card</a></td></tr></table>';
  await mailer.sendMail({ from: MAIL_FROM, to: toEmail, subject: 'Your FFP Premium membership payment didn’t go through', html: brandEmail('Payment', body) });
}
// 24-HOUR heads-up (once) that the trial converts tomorrow — with a clear cancel-before-charge path.
// Cancel link deep-links into the Passport (?action=cancel) → reason → last-chance 14-day offer → cancel at period end.
async function sendTrialEndingEmail(toEmail, name, planLabel, amountLabel, endLabel) {
  if (!toEmail) return;
  var cancelUrl = 'https://app.findfitpeople.com/passport/settings';
  var body = '<div style="font-size:24px;font-weight:800;color:#0f2c47;margin-bottom:12px;letter-spacing:-0.3px;">Your free trial ends tomorrow</div>'
   +'<p style="font-size:14px;color:#5b7186;line-height:1.6;margin:0 0 16px;">Hi'+(name?(' '+escapeHtml(name)):'')+', just a heads up that your 14-day trial ends'+(endLabel?(' on <strong style="color:#0f2c47;">'+escapeHtml(endLabel)+'</strong>'):'')+' and you will fully become a part of the active lifestyle community.</p>'
   +'<p style="font-size:14px;color:#5b7186;line-height:1.6;margin:0 0 16px;">If you have changed your mind, you can cancel before you’re charged — no hassle, and you’ll keep access until your trial ends.</p>'
   +'<p style="font-size:14px;color:#5b7186;line-height:1.6;margin:0 0 20px;">We want to support you best we can — so any feedback you have to improve the experience would be well received via your Passport.</p>'
   +'<p style="margin:0 0 22px;"><a href="'+cancelUrl+'" style="font-size:14px;font-weight:800;color:#93a4b3;text-decoration:none;">Cancel my trial &rsaquo;</a></p>'
   +'<p style="font-size:14px;color:#0f2c47;line-height:1.5;margin:0;font-weight:700;">Your Active Lifestyle Community</p>'
   +'<p style="font-size:14px;color:#5b7186;line-height:1.5;margin:2px 0 0;">FFP Team</p>';
  await mailer.sendMail({ from: MAIL_FROM, to: toEmail, subject: 'Your FFP Premium membership free trial ends tomorrow', html: brandEmail('Your trial', body) });
}

app.get('/', (req, res) => {
  res.json({ status: 'FFP Passport API running', version: BACKEND_VERSION });
});
app.post('/api/auth/signup', async (req, res) => {
  if (process.env.ALLOW_FREE_SIGNUP !== 'true') {
    return res.status(403).json({
      error: 'Account creation requires payment. Please complete checkout to become a member.',
      checkout_url: process.env.STRIPE_CHECKOUT_URL || 'https://findfitpeople.com'
    });
  }
  try {
    const { full_name, role = 'member' } = req.body;
    const email = String(req.body.email || '').trim().toLowerCase(); // v75: normalize email case (login/lookup is case-insensitive)
    if (!email) return res.status(400).json({ error: 'Email required' });
    const { data: existing } = await supabase
      .from('members')
      .select('id')
      .eq('email', email)
      .single();
    if (existing) return res.status(409).json({ error: 'Account already exists. Sign in instead.' });
    const { code, hash } = generateCode();
    const passport_no = `FFP-${new Date().getFullYear()}-${String(Math.floor(Math.random()*9999+1)).padStart(4,'0')}`;
    const { data: member, error } = await supabase
      .from('members')
      .insert({ email, full_name, access_code: hash, role, passport_no, status: 'active' }) // v8: status required for signin
      .select()
      .single();
    if (error) return res.status(500).json({ error: error.message });
    await sendCodeEmail(email, full_name, code, 'signup');
    res.json({
      success: true,
      message: 'Account created. Check your email for your access code.',
      member_id: member.id
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
app.post('/api/auth/signin', async (req, res) => {
  try {
    const code = req.body.code;
    const email = String(req.body.email || '').trim().toLowerCase(); // v75: case-insensitive sign-in — stored emails are lowercase
    if (!email || !code) return res.status(400).json({ error: 'Email and code required' });
    const hash = crypto.createHash('sha256').update(String(code)).digest('hex');
    const { data: member, error } = await supabase
      .from('members')
      .select('*')
      .eq('email', email)
      .eq('access_code', hash)
      .single();
    if (error || !member) return res.status(401).json({ error: 'Invalid email or code' });
    if (member.status !== 'active') return res.status(403).json({ error: 'Account suspended' });
    const token = crypto.randomBytes(32).toString('hex');
    await supabase.from('members').update({
      last_login: new Date().toISOString(),
      verified: true                       // a completed email-code sign-in proves the inbox is theirs
    }).eq('id', member.id);
    member.verified = true;
    // v9: return the full member row so the dashboard loader has everything
    // it needs to populate the passport card (surname, given_names, DOB,
    // nationality, country, city, gender, photo_url, etc.). Strip the
    // hashed access_code for safety — frontend never needs it.
    const { access_code: _ac, ...memberSafe } = member;
    res.json({
      success: true,
      token,
      jwt: mintSupabaseJwt(member),       // v57: short (7d) Supabase JWT → auth.uid() resolves in RLS
      refresh: mintRefreshToken(member),  // v71: long-lived (365d) refresh token → /api/auth/refresh
      member: memberSafe,
      // v98: profile_complete is a MEMBER concept - it gates the member passport.
      // A partner account has no profile to complete; the person attached to it is
      // CONTACT detail for admin purposes, collected inside the dashboard. So a
      // provider always lands on the partner dashboard, the way /api/provider/signup
      // has always sent them - signing in again must not divert them to a member
      // page they can do nothing with. Members and admins are unchanged.
      redirect: member.role === 'provider' ? PROVIDER_DASH_URL
        : member.profile_complete
          ? ((member.role === 'admin' || member.role === 'super_admin') ? '/ffp-admin.html'
             : '/ffp-member-dashboard.html')
          : '/ffp-profile-complete.html'
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
// v71: SILENT SESSION REFRESH — the client exchanges its long-lived ffp_refresh token for a fresh
// short access JWT (+ a rotated refresh token). Called on app boot and on a 401. No code/email needed.
// Stateless: the refresh token is HMAC-signed, so we just verify it, re-check the member is active, and
// re-mint. (Future: a server-side revocation list if we ever need "log out everywhere".)
app.post('/api/auth/refresh', async (req, res) => {
  try {
    const { refresh } = req.body || {};
    if (!refresh) return res.status(400).json({ error: 'Missing refresh token' });
    const v = verifyRefreshToken(refresh);
    if (!v) return res.status(401).json({ error: 'Invalid or expired session' });
    const { data: member, error } = await supabase
      .from('members').select('*').eq('id', v.memberId).single();
    if (error || !member) return res.status(401).json({ error: 'Account not found' });
    if (member.status !== 'active') return res.status(403).json({ error: 'Account suspended' });
    const { access_code: _ac, ...memberSafe } = member;
    const rfAdminRole = await resolveAdminRole(member);
    memberSafe.admin_role = rfAdminRole;
    res.json({
      success: true,
      admin_role: rfAdminRole,            // v209: keep admin/staff flag durable across token refresh
      jwt: mintSupabaseJwt(member),       // fresh 7-day access JWT
      refresh: mintRefreshToken(member),  // rotate the refresh token
      member: memberSafe
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
// ── v96: HYBRID AUTH — exchange a VERIFIED native Supabase session for the FFP app-JWT.
// The dashboard/booking platform logs the member in with native Supabase Auth (OTP / magic-link —
// rate-limited, single-use, MFA-capable: no stored 6-digit code). The native session's access_token
// is POSTed here; we validate it with the service client, resolve the platform member by the
// members.user_id link (or by email, linking on first use, or create), then mint the SAME short
// app-JWT (sub=members.id) the rest of the app already uses — so the entire RLS layer is unchanged.
// Runs in PARALLEL with /api/auth/signin (access_code) until the legacy path is retired.
// SIGN-IN PREFLIGHT (native OTP). Only a KNOWN member may be sent a code, and their Supabase auth user is
// created server-side PRE-CONFIRMED (email_confirm:true → Supabase sends NO email). This is what lets the
// front use signInWithOtp({shouldCreateUser:FALSE}) — so a non-member can NEVER create an orphan auth user or
// receive Supabase's dead "confirm signup" link on the sign-in funnel. Members created via the backend signup
// (no auth user yet) get theirs made here just-in-time on first native sign-in. Non-members → {exists:false}
// → the front routes them to "Become a member". (Root-cause fix for the Rio Nunga confirm-email bug.)
app.post('/api/auth/prepare-signin', async (req, res) => {
  try {
    const email = String((req.body && req.body.email) || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'bad_email' });
    const { data: m } = await supabase.from('members').select('id, user_id, status').eq('email', email).maybeSingle();
    if (!m) return res.json({ exists: false });                       // unknown → front shows "Become a member"
    if (m.status && m.status !== 'active') return res.status(403).json({ error: 'suspended' });
    // Ensure a Supabase auth user exists for this member, PRE-CONFIRMED so Supabase sends no email.
    try {
      const { data: created } = await supabase.auth.admin.createUser({ email: email, email_confirm: true });
      const uid = created && created.user && created.user.id;
      if (uid && !m.user_id) { try { await supabase.from('members').update({ user_id: uid }).eq('id', m.id).is('user_id', null); } catch (e) {} }
    } catch (e) { /* already registered → member already has an auth user; nothing to do */ }
    return res.json({ exists: true });
  } catch (e) { return res.status(500).json({ error: e.message }); }
});
app.post('/api/auth/exchange', async (req, res) => {
  try {
    // ── One-time cross-origin HANDOFF code (booking-site signup → dashboard origin). Stateless 60s
    // HMAC code (URL #fragment only). Returns the SAME {jwt, refresh, member} shape as the native path.
    const handoffCode = (req.body && req.body.code) || '';
    if (handoffCode) {
      const hc = verifyHandoffCode(handoffCode);
      if (!hc) return res.status(400).json({ error: 'invalid_or_expired_code' });
      const { data: hm } = await supabase.from('members').select('*').eq('id', hc.memberId).maybeSingle();
      if (!hm) return res.status(404).json({ error: 'no_account' });
      if (hm.status && hm.status !== 'active') return res.status(403).json({ error: 'Account suspended' });
      try { await supabase.from('members').update({ last_login: new Date().toISOString() }).eq('id', hm.id); } catch (e) {}
      const { access_code: _hac, ...hmSafe } = hm;
      const hmAdminRole = await resolveAdminRole(hm);
      hmSafe.admin_role = hmAdminRole;
      return res.json({
        success: true,
        admin_role: hmAdminRole,
        jwt: mintSupabaseJwt(hm),
        refresh: mintRefreshToken(hm),
        member: hmSafe,
        redirect: PROVIDER_DASH_URL
      });
    }

    const accessToken = (req.body && (req.body.access_token || req.body.accessToken)) || '';
    if (!accessToken) return res.status(400).json({ error: 'Missing access_token' });

    // 1) Validate the native Supabase session (signature + expiry handled by the SDK)
    const { data: u, error: uErr } = await supabase.auth.getUser(accessToken);
    const nativeUser = u && u.user;
    if (uErr || !nativeUser || !nativeUser.id) return res.status(401).json({ error: 'Invalid or expired session' });
    const nativeId = nativeUser.id;
    const email = String(nativeUser.email || '').trim().toLowerCase();

    // 2) Resolve the platform member — by user_id link, then by email (link on first use), then create
    let member = null;
    {
      const { data: byLink } = await supabase.from('members').select('*').eq('user_id', nativeId).maybeSingle();
      member = byLink || null;
    }
    if (!member && email) {
      const { data: byEmail } = await supabase.from('members').select('*').eq('email', email).maybeSingle();
      if (byEmail) {
        if (!byEmail.user_id) {
          // link this native auth user to the existing member (idempotent; never overwrite a set value)
          await supabase.from('members').update({ user_id: nativeId }).eq('id', byEmail.id).is('user_id', null);
        }
        member = byEmail; member.user_id = byEmail.user_id || nativeId;
      }
    }
    // v218: this never creates a member. A member exists only once member_signup_complete has the full
    // profile and photo; an email with no account is told so, and the app shows the sign-up.
    if (!member) return res.status(404).json({ error: 'no_account' });

    if (member.status && member.status !== 'active') return res.status(403).json({ error: 'Account suspended' });
    try { await supabase.from('members').update({ last_login: new Date().toISOString() }).eq('id', member.id); } catch (e) {}

    const { access_code: _ac, ...memberSafe } = member;
    const exAdminRole = await resolveAdminRole(member);
    memberSafe.admin_role = exAdminRole;
    res.json({
      success: true,
      admin_role: exAdminRole,            // v209: authoritative admin/staff flag (service-role) for the admin-login gate
      jwt: mintSupabaseJwt(member),       // short (7d) app-JWT, sub=members.id → RLS unchanged
      refresh: mintRefreshToken(member),  // long-lived refresh → /api/auth/refresh (same as signin)
      member: memberSafe,
      // v98: profile_complete is a MEMBER concept - it gates the member passport.
      // A partner account has no profile to complete; the person attached to it is
      // CONTACT detail for admin purposes, collected inside the dashboard. So a
      // provider always lands on the partner dashboard, the way /api/provider/signup
      // has always sent them - signing in again must not divert them to a member
      // page they can do nothing with. Members and admins are unchanged.
      redirect: member.role === 'provider' ? PROVIDER_DASH_URL
        : member.profile_complete
          ? ((member.role === 'admin' || member.role === 'super_admin') ? '/ffp-admin.html'
             : '/ffp-member-dashboard.html')
          : '/ffp-profile-complete.html'
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
// ─────────────────────────────────────────────────────────────────────────────
// CHANGE LOGIN EMAIL  [2026-09-17]
// A member's login IS their email (members.email), so changing it is an account
// takeover vector: we never apply it on the strength of the old session alone.
// Two steps, and the code goes to the NEW address so only someone who controls
// that address can finish. Pending state lives in member_email_changes.
// ─────────────────────────────────────────────────────────────────────────────
const EMAIL_CHANGE_TTL_MS = 30 * 60 * 1000;      // 30 minutes
const EMAIL_CHANGE_MAX_ATTEMPTS = 5;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;

// Step 1 — ask for the change. Emails a 6-digit code to the NEW address.
app.post('/api/account/email/change-request', async (req, res) => {
  try {
    const v = verifyRefreshToken(req.body && req.body.refresh);
    if (!v) return res.status(401).json({ error: 'Please sign in again' });

    const newEmail = String((req.body && req.body.new_email) || '').trim().toLowerCase();
    if (!EMAIL_RE.test(newEmail)) return res.status(400).json({ error: 'Enter a valid email address' });

    const { data: me } = await supabase
      .from('members').select('id, email, full_name').eq('id', v.memberId).maybeSingle();
    if (!me) return res.status(401).json({ error: 'Please sign in again' });
    if (String(me.email || '').toLowerCase() === newEmail)
      return res.status(400).json({ error: 'That is already your login email' });

    // Taken by someone else? Say so plainly — the address is the account key, so
    // there is nothing to leak here that /api/auth/reset does not already expose.
    const { data: clash } = await supabase
      .from('members').select('id').ilike('email', newEmail).maybeSingle();
    if (clash && clash.id !== me.id)
      return res.status(409).json({ error: 'An FFP account already uses that email' });

    const { code, hash } = generateCode();
    const up = await supabase.from('member_email_changes').upsert({
      member_id:  me.id,
      new_email:  newEmail,
      code_hash:  hash,
      attempts:   0,
      expires_at: new Date(Date.now() + EMAIL_CHANGE_TTL_MS).toISOString(),
      created_at: new Date().toISOString()
    }, { onConflict: 'member_id' });
    if (up.error) return res.status(500).json({ error: 'Could not start the change' });

    await sendCodeEmail(newEmail, me.full_name, code, 'reset');   // to the NEW address
    res.json({ success: true, sent_to: newEmail, expires_in_min: EMAIL_CHANGE_TTL_MS / 60000 });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Step 2 — confirm with the code from the new address, then swap the login email.
app.post('/api/account/email/change-confirm', async (req, res) => {
  try {
    const v = verifyRefreshToken(req.body && req.body.refresh);
    if (!v) return res.status(401).json({ error: 'Please sign in again' });

    const code = String((req.body && req.body.code) || '').trim();
    if (!/^\d{6}$/.test(code)) return res.status(400).json({ error: 'Enter the 6-digit code' });

    const { data: pend } = await supabase
      .from('member_email_changes').select('*').eq('member_id', v.memberId).maybeSingle();
    if (!pend) return res.status(404).json({ error: 'No pending email change — start again' });

    if (new Date(pend.expires_at).getTime() < Date.now()) {
      await supabase.from('member_email_changes').delete().eq('member_id', v.memberId);
      return res.status(410).json({ error: 'That code expired — start again' });
    }
    if (pend.attempts >= EMAIL_CHANGE_MAX_ATTEMPTS) {
      await supabase.from('member_email_changes').delete().eq('member_id', v.memberId);
      return res.status(429).json({ error: 'Too many wrong codes — start again' });
    }

    const hash = crypto.createHash('sha256').update(code).digest('hex');
    if (hash !== pend.code_hash) {
      await supabase.from('member_email_changes')
        .update({ attempts: pend.attempts + 1 }).eq('member_id', v.memberId);
      const left = EMAIL_CHANGE_MAX_ATTEMPTS - (pend.attempts + 1);
      return res.status(400).json({ error: 'That code is not right' + (left > 0 ? ' — ' + left + ' left' : '') });
    }

    // Re-check at the last moment: someone else may have claimed it since step 1.
    const { data: clash } = await supabase
      .from('members').select('id').ilike('email', pend.new_email).maybeSingle();
    if (clash && clash.id !== v.memberId) {
      await supabase.from('member_email_changes').delete().eq('member_id', v.memberId);
      return res.status(409).json({ error: 'An FFP account already uses that email' });
    }

    const upd = await supabase.from('members')
      .update({ email: pend.new_email }).eq('id', v.memberId);
    if (upd.error) return res.status(500).json({ error: 'Could not update your email' });

    await supabase.from('member_email_changes').delete().eq('member_id', v.memberId);
    res.json({ success: true, email: pend.new_email });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/auth/reset', async (req, res) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase(); // v75: case-insensitive lookup — fixes "account does not exist" on capitalized email
    if (!email) return res.status(400).json({ error: 'Email required' });
    const { data: member } = await supabase
      .from('members')
      .select('id, full_name')
      .eq('email', email)
      .single();
    // v52: return an `exists` flag so the login screen can tell the member their
    // email isn't registered (sign-in flow) instead of advancing to the code screen.
    if (!member) return res.json({ success: true, exists: false, message: 'No account found for that email.' });
    const { code, hash } = generateCode();
    await supabase.from('members').update({ access_code: hash }).eq('id', member.id);
    await sendCodeEmail(email, member.full_name, code, 'reset');
    res.json({ success: true, exists: true, message: 'New code sent. Your old code no longer works.' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// FREE FFP PRO SELF-SIGNUP  [v167, 2026-07-10]
// Coaches/professionals use FFP Pro for FREE — this is their front door
// (ffpprofessional.com/signup). Dedicated + paywall-FREE by design: it does NOT
// touch ALLOW_FREE_SIGNUP (which gates the paid-member /api/auth/signup) so the
// member paywall and the free-pro door can never collide.
//
// MODEL: a coach's FFP account is ONE members row keyed by email. Signing up to
// Pro is free (no Passport subscription — passport_expires_at stays null). If they
// later want referral earnings they subscribe to the paid Passport with the SAME
// email, which just layers the subscription onto this same row (see billing webhook).
//
// Behaviour (reliable + idempotent):
//   • email is NEW      → create a free members row (role=member, status=active) + email a code.
//   • email ALREADY exists (Passport member or prior account) → reuse that row, refresh the
//     access_code, email a code. Same email = same account, never a duplicate.
// The client then verifies the code via /api/auth/signin and calls professional_link
// to create the professional record (status=active). No payment, no admin approval.
app.post('/api/pro/signup', async (req, res) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const full_name = String(req.body.full_name || '').trim() || null;
    if (!email) return res.status(400).json({ error: 'Email required' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Please enter a valid email address.' });
    const { code, hash } = generateCode();
    // Existing account for this email? (paid Passport member, prior free account, etc.) — reuse it.
    const { data: existing } = await supabase
      .from('members').select('id, full_name').eq('email', email).maybeSingle();
    if (existing) {
      await supabase.from('members').update({ access_code: hash }).eq('id', existing.id);
      await sendCodeEmail(email, existing.full_name || full_name, code, 'signin');
      return res.json({ success: true, existing: true, message: 'Code sent — check your email.' });
    }
    // v218: an email we do not know does NOT get a member created here. A coach's FFP account is made by the
    // FFP sign-up, which takes the full profile and photo; this used to create a member from an email alone
    // (Nicky Holland). They are sent to sign up, then sign in here with the same email.
    return res.status(404).json({ code: 'no_account',
      error: 'Create your FFP account first at app.findfitpeople.com/signup, then sign in here with the same email.' });
  } catch (e) {
    console.error('[pro/signup]', e.message);
    return res.status(500).json({ error: 'Something went wrong. Please try again.' });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// PROVIDER SELF-SIGNUP — Phase 1 ("Try for free")  [added 2026-06-01]
// A provider self-registers → we create a MEMBER (role=provider, status=active,
// verified=false) + a PROVIDERS row (owner_user_id = member.id, status='pending').
// We email a verification link; clicking it marks the member verified and sends
// them to the login page, where they sign in with the normal email→code flow.
// The account is INSTANT + self-serve (providers row status='approved') — there is NO
// admin account-approval step. Free during the research-preview phase. Phase 2 hooks paid_until/tier.
// ─────────────────────────────────────────────────────────────────────────────
const SITE_URL = process.env.SITE_URL || 'https://findfitpeople.com';

// ── v80: PASSPORT SUBSCRIPTIONS (Annual $149/yr, Monthly $20/mo) ─────────────────────────────
// Stripe product "FFP Passport 2026" → two recurring prices. A signed-in member upgrades via
// /api/billing/checkout (subscription Checkout Session tied to their account); the webhook below grants /
// extends / lapses their passport from the subscription's status + current_period_end.
const PRICE_ANNUAL  = process.env.STRIPE_PRICE_ANNUAL  || 'price_1Tg3o8BnpbSTlIOBIj5eIl8D';  // $149 / year
const PRICE_MONTHLY = process.env.STRIPE_PRICE_MONTHLY || 'price_1Tg3pBBnpbSTlIOB1EEs9LJc';  // $20 / month

// Apply a Stripe subscription to the member row (grant/extend/lapse). Source of truth = the sub's status +
// current_period_end. Finds the member by id (metadata/client_reference_id), then existing sub id, email, customer.
async function setMemberFromSubscription(sub, plan, hintMemberId, hintEmail) {
  if (!sub) return;
  // current_period_end moved from the subscription object to its items in newer Stripe API versions.
  // Read the top-level value, else fall back to the first item, so a SDK/API bump can never silently
  // null the expiry (which is what stranded converted trials at their 14-day date).
  const _cpe = sub.current_period_end
    || (sub.items && sub.items.data && sub.items.data[0] && sub.items.data[0].current_period_end)
    || null;
  const periodEnd = _cpe ? new Date(_cpe * 1000).toISOString() : null;
  const active = (sub.status === 'active' || sub.status === 'trialing');
  const upd = {
    paid: true,
    membership: active ? 'passport' : 'free',
    passport_expires_at: periodEnd,
    plan: plan || null,
    stripe_subscription_id: sub.id,
    stripe_customer_id: sub.customer || null
  };
  let target = null;
  if (hintMemberId) target = { col: 'id', val: hintMemberId };
  if (!target) { const { data } = await supabase.from('members').select('id').eq('stripe_subscription_id', sub.id).maybeSingle(); if (data) target = { col: 'id', val: data.id }; }
  if (!target && hintEmail) target = { col: 'email', val: String(hintEmail).trim().toLowerCase() };
  if (!target && sub.customer) { const { data } = await supabase.from('members').select('id').eq('stripe_customer_id', sub.customer).maybeSingle(); if (data) target = { col: 'id', val: data.id }; }
  if (!target) { console.warn('[sub] no member match for subscription', sub.id); return; }
  const { error } = await supabase.from('members').update(upd).eq(target.col, target.val);
  if (error) console.error('[sub] member update failed', error.message);
}
// v218: a payment that arrives with no finished FFP account. Recorded here and shown in the admin; applied to
// the account automatically when that email finishes the app sign-up (member_signup_complete).
async function recordUnmatchedPayment(row) {
  try {
    const { error } = await supabase.from('unmatched_payments').upsert(row, { onConflict: 'stripe_session_id' });
    if (error) console.error('[unmatched payment] record failed', error.message, row.email, row.stripe_session_id);
    else console.warn('[unmatched payment] recorded', row.kind, row.email, row.stripe_session_id);
  } catch (e) { console.error('[unmatched payment]', e.message); }
}
async function activateMemberSubscription(session) {
  const memberId = session.client_reference_id || (session.metadata && session.metadata.member_id) || null;
  const plan = (session.metadata && session.metadata.plan) || null;
  const email = String((session.customer_details && session.customer_details.email) || session.customer_email || '').trim().toLowerCase();
  if (!session.subscription) return;
  const sub = await stripe.subscriptions.retrieve(session.subscription);
  const periodEnd = sub.current_period_end ? new Date(sub.current_period_end * 1000).toISOString() : null;
  const ref = (session.metadata && session.metadata.ref) || '';
  // Locate the member: by id (in-app upgrade) → by email (new signup).
  let id = memberId;
  if (!id && email) { const { data } = await supabase.from('members').select('id').eq('email', email).maybeSingle(); if (data) id = data.id; }
  if (id) {
    await setMemberFromSubscription(sub, plan, id, email);
  } else if (email) {
    // v218: a payment with no FFP account is RECORDED, never turned into a blank member. When this person
    // finishes the app sign-up with the same email, member_signup_complete applies it to their account.
    await recordUnmatchedPayment({ email, kind: 'subscription', plan: plan || null, stripe_session_id: session.id,
      stripe_subscription_id: sub.id, stripe_customer_id: sub.customer || null,
      amount: session.amount_total != null ? session.amount_total / 100 : null, currency: session.currency || null,
      expires_at: periodEnd, ref: ref || null });
    return;
  } else {
    console.warn('[sub] subscription with no member + no email', sub.id); return;
  }
  if (id && ref) await applyReferralOnSignup(id, ref);   // referred_by + 60-day Ambassador (first attribution)
}
async function onInvoicePaid(invoice) {
  if (!invoice || !invoice.subscription) return;                 // only subscription invoices (renewals)
  const sub = await stripe.subscriptions.retrieve(invoice.subscription);
  const memberId = (sub.metadata && sub.metadata.member_id) || null;
  const plan = (sub.metadata && sub.metadata.plan) || null;
  await setMemberFromSubscription(sub, plan, memberId, invoice.customer_email);
  try { await creditReferralForInvoice(invoice, sub); } catch (e) { console.warn('[referral credit]', e.message); }  // recurring referral commission
  try { await recordFundContribution(invoice, memberId); } catch (e) { console.warn('[fund contribution]', e.message); }  // FFP Community Fund
}

// FFP Community Fund — ring-fence FFP_FUND_RATE of each PAID subscription invoice to the member's city
// (rolling up to country). Skips $0 trial invoices. Idempotent per invoice via unique stripe_ref.
async function recordFundContribution(invoice, memberId) {
  if (!invoice || !memberId) return;
  const gross = (invoice.amount_paid || 0) / 100;            // Stripe amounts are in minor units
  if (!gross || gross <= 0) return;                          // $0 trial / credit invoices don't contribute
  let city = null, country = null;
  try {
    const { data: m } = await supabase.from('members').select('city, country').eq('id', memberId).maybeSingle();
    if (m) { city = m.city || null; country = m.country || null; }
  } catch (e) {}
  const amount = Math.round(gross * FFP_FUND_RATE * 100) / 100;
  await supabase.from('community_fund_contributions').upsert({
    member_id: memberId, city, country,
    amount, gross_amount: gross, rate: FFP_FUND_RATE,
    currency: String(invoice.currency || 'usd').toUpperCase(),
    source: 'stripe', stripe_ref: invoice.id
  }, { onConflict: 'stripe_ref', ignoreDuplicates: true });
}
async function onSubscriptionChange(sub) {
  const memberId = (sub.metadata && sub.metadata.member_id) || null;
  const plan = (sub.metadata && sub.metadata.plan) || null;
  await setMemberFromSubscription(sub, plan, memberId, null);
}
// A renewal charge failed → branded heads-up so they can fix their card before access lapses.
// We do NOT change access here; Stripe auto-retries and will fire subscription.updated/deleted,
// which setMemberFromSubscription already handles.
async function onInvoicePaymentFailed(invoice) {
  if (!invoice || !invoice.subscription) return;   // only subscription (renewal) invoices
  let email = invoice.customer_email || null, name = null, row = null;
  if (invoice.customer) {
    const { data } = await supabase.from('members').select('email, given_names, full_name').eq('stripe_customer_id', invoice.customer).maybeSingle();
    if (data) row = data;
  }
  if (!row && email) {
    const { data } = await supabase.from('members').select('email, given_names, full_name').eq('email', String(email).toLowerCase()).maybeSingle();
    if (data) row = data;
  }
  if (row) { email = row.email || email; name = row.given_names || (row.full_name ? String(row.full_name).split(' ')[0] : null); }
  if (email) { try { await sendPaymentFailedEmail(email, name); } catch (e) { console.warn('[payment_failed email]', e.message); } }
}
// RETIRED (2026-07-09): the trial heads-up is now a single 24-HOUR email sent by /api/cron/lifecycle
// (once each, tracked in lifecycle_sent.trial_ending). Stripe's trial_will_end fires ~3 days out — wrong
// timing — so this webhook handler no longer sends. Kept as a no-op so the registered webhook route stays valid.
async function onTrialWillEnd(sub) {
  return; // no-op — replaced by the 24h trial-ending pass in /api/cron/lifecycle
  if (!sub) return;
  const plan = (sub.metadata && sub.metadata.plan) || null;
  let row = null;
  const mid = (sub.metadata && sub.metadata.member_id) || null;
  if (mid) { const { data } = await supabase.from('members').select('email, given_names, full_name').eq('id', mid).maybeSingle(); if (data) row = data; }
  if (!row && sub.customer) { const { data } = await supabase.from('members').select('email, given_names, full_name').eq('stripe_customer_id', sub.customer).maybeSingle(); if (data) row = data; }
  if (!row && sub.id) { const { data } = await supabase.from('members').select('email, given_names, full_name').eq('stripe_subscription_id', sub.id).maybeSingle(); if (data) row = data; }
  if (!row || !row.email) return;
  const name = row.given_names || (row.full_name ? String(row.full_name).split(' ')[0] : null);
  const planLabel = plan === 'annual' ? 'annual' : (plan === 'monthly' ? 'monthly' : null);
  const amountLabel = plan === 'annual' ? '$149 / year' : (plan === 'monthly' ? '$20 / month' : null);
  let endLabel = null;
  if (sub.trial_end) { try { endLabel = new Date(sub.trial_end * 1000).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) {} }
  try { await sendTrialEndingEmail(row.email, name, planLabel, amountLabel, endLabel); } catch (e) { console.warn('[trial_will_end email]', e.message); }
}

// ── v81: REFERRALS (recurring) ───────────────────────────────────────────────────────────────
const REFERRAL_PCT = { member: 5, supporter: 10, ambassador: 20 };
const AGENT_OVERRIDE_PCT = 5;   // an Agent earns 5% of the payment on every member their Captain refers
// An Ambassador grant that has lapsed earns at the base 'member' rate again.
function effectiveTier(referrer) {
  const t = String((referrer && referrer.tier) || 'member').toLowerCase();
  if (t === 'ambassador' && referrer && referrer.tier_expires_at && new Date(referrer.tier_expires_at) < new Date()) return 'member';
  return t;
}
// Referred signup → attribute the referrer + grant the NEW member 60 days at Ambassador tier (20% earnings).
// First attribution only (guarded by referred_by IS NULL) — never re-granted on renewals/re-runs.
async function applyReferralOnSignup(newMemberId, refCode) {
  if (!newMemberId || !refCode) return;
  const { data: referrer } = await supabase.from('members').select('id').ilike('referral_code', String(refCode).trim()).maybeSingle();
  if (!referrer || referrer.id === newMemberId) return;
  const expires = new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString();
  await supabase.from('members')
    .update({ referred_by: referrer.id, tier: 'ambassador', tier_expires_at: expires })
    .eq('id', newMemberId).is('referred_by', null);
}
// RECURRING referral commission — credit the referrer their (effective) tier% of THIS invoice's amount, on
// EVERY payment of the member's ORIGINAL subscription. Idempotent per invoice (unique stripe_invoice_id). If
// the member lapsed and re-subscribed (a new sub id), it earns nothing — the referral is tied to the first sub.
// A partner qualifies for referrals only when: (1) they OWN the provider (claimed),
// (2) an admin has VERIFIED it (approved_by set), and (3) the profile is COMPLETE
// (name, category, city, about + a photo) — i.e. properly live on Explore.
// Qualified partners earn a FLAT 10% commission and their code resolves to the facility name.
async function partnerFacilityForMember(memberId) {
  if (!memberId) return null;
  try {
    const { data } = await supabase.from('providers')
      .select('business_name, category, city, about, logo_url, hero_photo_url, approved_by')
      .eq('owner_user_id', memberId).limit(5);
    const p = (data || []).find(function (x) { return x.approved_by && x.business_name && x.category && x.city && x.about && (x.logo_url || x.hero_photo_url); });
    return p ? p.business_name : null;
  } catch (e) { return null; }
}

// A MEMBER referrer earns referral commission ONLY while they hold an ACTIVE Passport membership.
// (Free, expired or otherwise inactive members earn nothing during that period.) Partner/venue
// referrers are a separate funnel with their own claimed+verified gate and are exempt from this.
function _referrerActivePassport(r) {
  // A lifetime membership never lapses: its passport_expires_at is only a placeholder one year out.
  if (r && r.membership === 'passport' && r.plan === 'lifetime') return true;
  return !!(r && r.membership === 'passport' && r.passport_expires_at && new Date(r.passport_expires_at).getTime() > Date.now());
}

async function creditReferralForInvoice(invoice, sub) {
  if (!invoice || !invoice.id || !sub) return;
  const refCode = (sub.metadata && sub.metadata.ref) || '';
  if (!refCode) return;
  let mid = (sub.metadata && sub.metadata.member_id) || null;
  if (!mid) { const { data } = await supabase.from('members').select('id').eq('stripe_subscription_id', sub.id).maybeSingle(); if (data) mid = data.id; }
  let refRow = null;
  if (mid) { const { data } = await supabase.from('referrals').select('id, stripe_subscription_id').eq('referred_member_id', mid).maybeSingle(); refRow = data || null; }
  if (refRow && refRow.stripe_subscription_id && refRow.stripe_subscription_id !== sub.id) return;  // re-subscribe after a lapse → no earnings
  const { data: dupTx } = await supabase.from('transactions').select('id').eq('stripe_invoice_id', invoice.id).maybeSingle();
  if (dupTx) return;                                                                                // already credited this invoice
  const { data: referrer } = await supabase.from('members').select('id, tier, tier_expires_at, membership, plan, passport_expires_at, full_name, email').ilike('referral_code', String(refCode).trim()).maybeSingle();
  if (!referrer || (mid && referrer.id === mid)) return;
  const facility = await partnerFacilityForMember(referrer.id);
  if (!facility && !_referrerActivePassport(referrer)) return;   // referrer not an active Passport member → no commission this cycle
  const pct = facility ? 10 : (REFERRAL_PCT[effectiveTier(referrer)] || 5);   // partners earn a flat 10%
  const paidUsd = Math.round((Number(invoice.amount_paid) || 0)) / 100;                              // what they actually paid this cycle, USD
  if (paidUsd <= 0) return;
  const rewardUsd = Math.round((pct / 100) * paidUsd * 100) / 100;
  let payerName = invoice.customer_email || 'a member';
  if (mid) { const { data: mm } = await supabase.from('members').select('full_name, email').eq('id', mid).maybeSingle(); if (mm) payerName = mm.full_name || mm.email; }
  const { error: txErr } = await supabase.from('transactions').insert({
    member_id: referrer.id, type: 'in', amount_aed: rewardUsd,
    source: 'Referral — ' + payerName, category: 'referrals', status: 'paid',
    related_id: mid || null, stripe_invoice_id: invoice.id
  });
  if (txErr) return;                                                                                // unique index tripped (race) → already credited
  // First conversion → referrals row (records the ORIGINAL sub id) + a single email (no spam on renewals).
  if (mid && !refRow) {
    await supabase.from('referrals').insert({
      referrer_id: referrer.id, referred_email: invoice.customer_email || null, referred_member_id: mid,
      status: 'paid', reward_aed: rewardUsd, paid_at: new Date().toISOString(), stripe_subscription_id: sub.id
    });
    try {
      let bal = 0; const { data: txs } = await supabase.from('transactions').select('type, amount_aed, status').eq('member_id', referrer.id);
      (txs || []).forEach(function (t) { if (t.type === 'in' && t.status === 'paid') bal += Number(t.amount_aed) || 0; else if (t.type === 'out' && (t.status === 'paid' || t.status === 'pending')) bal -= Number(t.amount_aed) || 0; });
      if (referrer.email) await sendReferralEmail(referrer.email, referrer.full_name, payerName, rewardUsd, Math.round(bal * 100) / 100);
    } catch (e) { console.warn('[referral email]', e.message); }
  }
  // AGENT OVERRIDE — if the direct referrer (the Captain) rolls up to an Agent, the Agent earns 5% of this
  // same invoice. Idempotent via a distinct invoice key (":agent"); requires the Agent to still be an
  // active-Passport, flagged Agent. (The Agent's cut on the Captain's OWN membership is handled by the
  // normal referral path, since a Captain's referred_by/sub metadata points at their Agent.)
  try {
    const { data: cap } = await supabase.from('members').select('agent_id').eq('id', referrer.id).maybeSingle();
    if (cap && cap.agent_id && cap.agent_id !== referrer.id && cap.agent_id !== mid) {
      const { data: agent } = await supabase.from('members').select('id, is_agent, membership, plan, passport_expires_at, full_name, email').eq('id', cap.agent_id).maybeSingle();
      if (agent && agent.is_agent && _referrerActivePassport(agent)) {
        const aKey = invoice.id + ':agent';
        const { data: dupA } = await supabase.from('transactions').select('id').eq('stripe_invoice_id', aKey).maybeSingle();
        if (!dupA) {
          const overUsd = Math.round((AGENT_OVERRIDE_PCT / 100) * paidUsd * 100) / 100;
          if (overUsd > 0) {
            await supabase.from('transactions').insert({
              member_id: agent.id, type: 'in', amount_aed: overUsd,
              source: 'Agent override — ' + payerName, category: 'referrals', status: 'paid',
              related_id: mid || null, stripe_invoice_id: aKey
            });
          }
        }
      }
    }
  } catch (e) { console.warn('[agent override]', e.message); }
}

// POST /api/billing/checkout — a signed-in member upgrades to Passport. Creates a Stripe subscription
// Checkout Session tied to their account (client_reference_id + metadata.member_id) so the webhook can flip
// THAT member to passport. Returns { url } for the browser to redirect to.
app.post('/api/billing/checkout', async (req, res) => {
  try {
    const { plan, member_id, email, ref, success_url, cancel_url } = req.body || {};
    const price = plan === 'monthly' ? PRICE_MONTHLY : (plan === 'annual' ? PRICE_ANNUAL : null);
    if (!price) return res.status(400).json({ error: 'Choose annual or monthly.' });
    // v218: NOBODY IS HALF ON THE SYSTEM. Paying needs a finished FFP account first (CLAUDE.md law 0a).
    // A stranger paying with only an email used to create a blank member from the webhook, and anyone who
    // closed the welcome page before their profile was left half-made (Minhal Bhojani, Essa Al Janahi).
    // Now the join page sends them through the app sign-up first, then they upgrade from the app.
    const _q = []; if (ref) _q.push('ref=' + encodeURIComponent(String(ref)));
    if (email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim())) _q.push('email=' + encodeURIComponent(String(email).trim().toLowerCase()));
    const signupUrl = 'https://app.findfitpeople.com/signup' + (_q.length ? ('?' + _q.join('&')) : '');
    // Who is paying: the signed-in member (in-app), or the FINISHED account behind the email typed on the
    // join page (the app's Go Premium button opens findfitpeople.com/join, which has no session but carries
    // the member's email). Only a stranger with no account is sent to the sign-up.
    let mid = member_id || null;
    let _acct = null;
    if (mid) {
      const r = await supabase.from('members').select('id, profile_complete').eq('id', mid).maybeSingle(); _acct = r.data || null;
    } else if (email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim())) {
      const r = await supabase.from('members').select('id, profile_complete').eq('email', String(email).trim().toLowerCase()).maybeSingle(); _acct = r.data || null;
    }
    if (!_acct) return res.status(409).json({ error: 'Create your FFP account first, then upgrade from the app.', code: 'sign_up_first', signup_url: signupUrl, url: signupUrl }); // url: the join page already follows it, so the visitor lands on the sign-up instead of a dead end
    if (!_acct.profile_complete) return res.status(409).json({ error: 'Finish your FFP profile in the app, then upgrade.', code: 'finish_profile', signup_url: 'https://app.findfitpeople.com/', url: 'https://app.findfitpeople.com/' });
    mid = _acct.id;
    const isUpgrade = !!mid;
    // ONE referral link: a free member who joined via someone's link (?ref → members.referred_by) may upgrade
    // later from the app, where the browser can't carry the original ?ref across origins. So when no ref is
    // passed on an upgrade, re-attach it from the member's recorded referred_by → referrer's referral_code.
    // This makes the single canonical /signup?ref link pay out recurring commission on the eventual upgrade.
    let refCode = ref ? String(ref) : '';
    if (!refCode && mid) {
      try {
        const { data: _me } = await supabase.from('members').select('referred_by').eq('id', mid).maybeSingle();
        if (_me && _me.referred_by) {
          const { data: _rer } = await supabase.from('members').select('referral_code').eq('id', _me.referred_by).maybeSingle();
          if (_rer && _rer.referral_code) refCode = String(_rer.referral_code);
        }
      } catch (e) {}
    }
    const meta = { member_id: String(mid), plan: String(plan), ref: refCode };
    // Lock the checkout email to the member's REAL account email when we know who they are, so the payment
    // (and the webhook match) always lands on their existing account — never a duplicate under a wallet email.
    let checkoutEmail = email || '';
    if (mid) { try { const { data: _m } = await supabase.from('members').select('email').eq('id', mid).maybeSingle(); if (_m && _m.email) checkoutEmail = _m.email; } catch (e) {} }
    const params = {
      mode: 'subscription',
      line_items: [{ price, quantity: 1 }],
      customer_email: checkoutEmail || undefined,
      metadata: meta,
      // NO free trial (2026-08-28, Grant): with all the free Standard features, upgrading to Passport is an
      // IMMEDIATE payment — first charge lands at checkout. Members already 'trialing' in Stripe keep their
      // existing trial_end (it's stored on their subscription) and see it out; this only affects NEW checkouts.
      // metadata propagates to the subscription so invoice.paid / subscription.* find the member.
      subscription_data: { metadata: meta },
      allow_promotion_codes: true
    };
    if (isUpgrade) {
      params.client_reference_id = String(mid);
      params.success_url = success_url || 'https://app.findfitpeople.com/passport?upgraded=1';
      params.cancel_url  = cancel_url  || 'https://findfitpeople.com/join?upgrade=cancel';
    } else {
      // new member — Stripe collects the email at checkout; on success → profile-complete (creates/finishes
      // the member). The webhook also creates them as a backup, matched by email.
      params.success_url = success_url || 'https://app.findfitpeople.com/passport?new=1';
      params.cancel_url  = cancel_url  || 'https://findfitpeople.com/join';
    }
    const session = await stripe.checkout.sessions.create(params);
    return res.json({ url: session.url });
  } catch (e) {
    console.error('[billing/checkout]', e.message);
    return res.status(500).json({ error: e.message });
  }
});

// ── Membership: self-serve CANCEL (keeps access to period end) + a 14-DAY save offer ──
async function _memberForBilling(mid) {
  if (!mid) return null;
  const { data: m } = await supabase.from('members')
    .select('id,email,given_names,full_name,plan,stripe_subscription_id,passport_expires_at')
    .eq('id', mid).maybeSingle();
  return m || null;
}

// Save offer — give them 14 more days before the next charge (adds a trial window to the sub).
app.post('/api/billing/extend', async (req, res) => {
  try {
    const member_id = (req.body || {}).member_id;
    const m = await _memberForBilling(member_id);
    if (!m || !m.stripe_subscription_id) return res.status(404).json({ error: 'no active subscription' });
    const untilTs = Math.floor(Date.now() / 1000) + 14 * 24 * 60 * 60;
    await stripe.subscriptions.update(m.stripe_subscription_id, { trial_end: untilTs, proration_behavior: 'none' });
    const iso = new Date(untilTs * 1000).toISOString();
    try { await supabase.from('members').update({ passport_expires_at: iso }).eq('id', member_id); } catch (e) {}
    try { await supabase.from('membership_cancellations').insert({ member_id: member_id, took_extension: true, reason: 'extension_14d' }); } catch (e) {}
    return res.json({ ok: true, until: iso });
  } catch (e) { console.error('[billing/extend]', e.message); return res.status(500).json({ error: e.message }); }
});

// Cancel — at period end (member keeps what they paid for; no future charge). Records feedback + emails confirmation.
app.post('/api/billing/cancel', async (req, res) => {
  try {
    const b = req.body || {};
    const m = await _memberForBilling(b.member_id);
    if (!m) return res.status(404).json({ error: 'member not found' });
    let access_until = m.passport_expires_at;
    if (m.stripe_subscription_id) {
      const sub = await stripe.subscriptions.update(m.stripe_subscription_id, { cancel_at_period_end: true });
      if (sub && sub.current_period_end) access_until = new Date(sub.current_period_end * 1000).toISOString();
    }
    try { await supabase.from('membership_cancellations').insert({ member_id: b.member_id, reason: (b.reason || null), feedback: (b.feedback || null), took_extension: false }); } catch (e) {}
    try {
      const first = escapeHtml(String(m.given_names || m.full_name || 'there').split(' ')[0]);
      const when = access_until ? new Date(access_until).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : null;
      const body = '<div style="font-size:15px;color:#33475b;line-height:1.7;">Hi ' + first + ',<br><br>This confirms your FFP Premium membership is cancelled — you won\'t be charged again.' +
        (when ? ' You\'ll keep full access until <b>' + when + '</b>, then your Passport moves to the free tier.' : '') +
        '<br><br>Your activity, connections and history stay on your account, so you can pick up right where you left off if you come back — just resubscribe from the app.<br><br>If this was a mistake or there\'s something we could have done better, just reply and let us know — we read every message.<br><br>Thanks for giving FFP a go.<br>— The Find Fit People team</div>';
      if (m.email) await mailer.sendMail({ from: MAIL_FROM, to: m.email, subject: 'Your FFP Premium membership is cancelled', html: brandEmail('Membership cancelled', body) });
    } catch (e) { console.warn('[billing/cancel email]', e.message); }
    return res.json({ ok: true, access_until: access_until });
  } catch (e) { console.error('[billing/cancel]', e.message); return res.status(500).json({ error: e.message }); }
});

// Manage-membership page: current plan/status/renewal (reads Stripe when a subscription exists).
app.get('/api/billing/status', async (req, res) => {
  try {
    const memberId = String(req.query.member_id || '').trim();
    if (!memberId) return res.status(400).json({ error: 'member_id required' });
    const { data: m } = await supabase.from('members').select('membership, plan, passport_expires_at, stripe_subscription_id, stripe_customer_id, given_names, full_name').eq('id', memberId).maybeSingle();
    if (!m) return res.status(404).json({ error: 'member not found' });
    const out = { membership: m.membership || 'standard', plan: m.plan || null, status: null, interval: null, renews_at: m.passport_expires_at || null, cancel_at_period_end: false, trial_end: null, has_customer: !!m.stripe_customer_id, first_name: (String(m.given_names || m.full_name || '').split(' ')[0] || null) };
    if (m.stripe_subscription_id) {
      try {
        const sub = await stripe.subscriptions.retrieve(m.stripe_subscription_id);
        if (sub) {
          out.status = sub.status;                                   // trialing | active | canceled | past_due
          out.cancel_at_period_end = !!sub.cancel_at_period_end;
          if (sub.current_period_end) out.renews_at = new Date(sub.current_period_end * 1000).toISOString();
          if (sub.trial_end) out.trial_end = new Date(sub.trial_end * 1000).toISOString();
          const price = sub.items && sub.items.data && sub.items.data[0] && sub.items.data[0].price;
          if (price && price.recurring) out.interval = price.recurring.interval;   // month | year
        }
      } catch (e) {}
    }
    return res.json(out);
  } catch (e) { return res.status(500).json({ error: e.message }); }
});

// Open the Stripe Customer Portal — payment method, invoices/receipts, plan changes (world-class, PCI-handled).
app.post('/api/billing/portal', async (req, res) => {
  try {
    const b = req.body || {};
    const memberId = String(b.member_id || '').trim();
    if (!memberId) return res.status(400).json({ error: 'member_id required' });
    const { data: m } = await supabase.from('members').select('stripe_customer_id').eq('id', memberId).maybeSingle();
    if (!m || !m.stripe_customer_id) return res.status(400).json({ error: 'no billing account' });
    const session = await stripe.billingPortal.sessions.create({ customer: m.stripe_customer_id, return_url: b.return_url || 'https://findfitpeople.com/membership.html' });
    return res.json({ url: session.url });
  } catch (e) { console.error('[billing/portal]', e.message); return res.status(500).json({ error: e.message }); }
});

// Resume a membership that's set to cancel at period end.
app.post('/api/billing/resume', async (req, res) => {
  try {
    const b = req.body || {};
    const memberId = String(b.member_id || '').trim();
    if (!memberId) return res.status(400).json({ error: 'member_id required' });
    const { data: m } = await supabase.from('members').select('stripe_subscription_id').eq('id', memberId).maybeSingle();
    if (!m || !m.stripe_subscription_id) return res.status(400).json({ error: 'no subscription' });
    await stripe.subscriptions.update(m.stripe_subscription_id, { cancel_at_period_end: false });
    return res.json({ ok: true });
  } catch (e) { console.error('[billing/resume]', e.message); return res.status(500).json({ error: e.message }); }
});

// v190: ADMIN member subscription/status control (Admin → Members). One endpoint, admin-gated via the
// dashboard's access JWT + admin_users, so Grant can flip Standard↔Passport and cancel a subscription so
// the member is not charged — without the member needing to reach the web billing portal.
//   action 'grant_passport'  → comp Passport: membership='passport', passport_expires_at = now + months (no Stripe charge).
//   action 'make_standard'   → downgrade to Standard now: membership='free', passport_expires_at cleared, AND if a
//                              Stripe subscription exists it's set to cancel_at_period_end so there's NO future charge.
//   action 'cancel'          → cancel the Stripe subscription at period end (no future charge); keeps Passport until it lapses.
app.post('/api/admin/member/subscription', async (req, res) => {
  try {
    const auth = verifyAdminAccessJwt(req.headers.authorization || (req.body && req.body.jwt));
    if (!auth) return res.status(401).json({ error: 'Not authenticated. Please sign in again.' });
    const { data: adm } = await supabase.from('admin_users').select('id').eq('id', auth.memberId).maybeSingle();
    if (!adm) return res.status(403).json({ error: 'Admin access required.' });

    const b = req.body || {};
    const memberId = String(b.member_id || '').trim();
    const action = String(b.action || '').trim();
    if (!memberId) return res.status(400).json({ error: 'member_id required' });
    if (['grant_passport', 'make_standard', 'cancel'].indexOf(action) === -1) return res.status(400).json({ error: 'invalid action' });

    const { data: m } = await supabase.from('members').select('id, email, full_name, membership, plan, stripe_subscription_id, passport_expires_at').eq('id', memberId).maybeSingle();
    if (!m) return res.status(404).json({ error: 'member not found' });

    let out = { ok: true, action: action };

    if (action === 'grant_passport') {
      const months = Math.max(1, Math.min(120, parseInt(b.months, 10) || 12));
      const until = new Date(Date.now() + months * 30 * 24 * 60 * 60 * 1000).toISOString();
      const upd = await supabase.from('members').update({ membership: 'passport', passport_expires_at: until }).eq('id', memberId);
      if (upd.error) return res.status(500).json({ error: upd.error.message });
      out.membership = 'passport'; out.passport_expires_at = until;
    } else if (action === 'make_standard') {
      // Stop any future charge first, then drop the account to Standard.
      if (m.stripe_subscription_id) { try { await stripe.subscriptions.update(m.stripe_subscription_id, { cancel_at_period_end: true }); } catch (e) { console.warn('[admin make_standard cancel]', e.message); } }
      const upd = await supabase.from('members').update({ membership: 'free', plan: null, passport_expires_at: null }).eq('id', memberId);
      if (upd.error) return res.status(500).json({ error: upd.error.message });
      try { await supabase.from('membership_cancellations').insert({ member_id: memberId, reason: 'admin_downgrade', took_extension: false }); } catch (e) {}
      out.membership = 'free';
    } else if (action === 'cancel') {
      if (!m.stripe_subscription_id) return res.status(400).json({ error: 'This member has no Stripe subscription to cancel.' });
      let access_until = m.passport_expires_at;
      try {
        const sub = await stripe.subscriptions.update(m.stripe_subscription_id, { cancel_at_period_end: true });
        if (sub && sub.current_period_end) access_until = new Date(sub.current_period_end * 1000).toISOString();
      } catch (e) { return res.status(500).json({ error: 'Stripe: ' + e.message }); }
      try { await supabase.from('membership_cancellations').insert({ member_id: memberId, reason: 'admin_cancel', took_extension: false }); } catch (e) {}
      out.access_until = access_until;
    }
    return res.json(out);
  } catch (e) { console.error('[admin/member/subscription]', e.message); return res.status(500).json({ error: e.message }); }
});

// v196: Admin "assign referrer" — attribute a member to the person who referred them (e.g. someone who signed
// up WITHOUT the ref link). Sets members.referred_by AND writes the referrer's code into the member's Stripe
// subscription metadata.ref, so creditReferralForInvoice pays the referrer their % on EVERY FUTURE invoice.
// (Past/already-paid invoices are NOT back-credited — only cycles from now on.) Admin-gated.
app.post('/api/admin/member/set-referrer', async (req, res) => {
  try {
    const auth = verifyAdminAccessJwt(req.headers.authorization || (req.body && req.body.jwt));
    if (!auth) return res.status(401).json({ error: 'Not authenticated. Please sign in again.' });
    const { data: adm } = await supabase.from('admin_users').select('id').eq('id', auth.memberId).maybeSingle();
    if (!adm) return res.status(403).json({ error: 'Admin access required.' });
    const b = req.body || {};
    const memberId = String(b.member_id || '').trim();
    const q = String(b.referrer || '').trim();
    if (!memberId || !q) return res.status(400).json({ error: 'member_id and referrer (email or code) required' });
    const { data: m } = await supabase.from('members').select('id, email, full_name, stripe_subscription_id').eq('id', memberId).maybeSingle();
    if (!m) return res.status(404).json({ error: 'member not found' });
    // find the referrer by referral_code first, else by email
    let referrer = null;
    { const { data } = await supabase.from('members').select('id, referral_code, full_name, email').ilike('referral_code', q).maybeSingle(); referrer = data || null; }
    if (!referrer) { const { data } = await supabase.from('members').select('id, referral_code, full_name, email').ilike('email', q).maybeSingle(); referrer = data || null; }
    if (!referrer) return res.status(404).json({ error: 'No member found with that email or referral code.' });
    if (referrer.id === memberId) return res.status(400).json({ error: 'A member cannot refer themselves.' });
    // ensure the referrer has a referral_code
    let code = referrer.referral_code;
    if (!code) { code = genReferralCode(referrer.full_name || referrer.email || 'ffp'); try { await supabase.from('members').update({ referral_code: code }).eq('id', referrer.id); } catch (e) {} }
    // attribute the member
    const upd = await supabase.from('members').update({ referred_by: referrer.id }).eq('id', memberId);
    if (upd.error) return res.status(500).json({ error: upd.error.message });
    // point their live subscription at the referrer so future invoices credit them
    let sub_updated = false;
    if (m.stripe_subscription_id) {
      try { await stripe.subscriptions.update(m.stripe_subscription_id, { metadata: { ref: code, member_id: memberId } }); sub_updated = true; }
      catch (e) { console.warn('[admin set-referrer stripe]', e.message); }
    }
    return res.json({ ok: true, referrer: referrer.full_name || referrer.email, code, sub_updated, note: sub_updated ? 'Future invoices will credit the referrer.' : 'Attributed. No live subscription to tag — they will be credited if/when the member has a paid subscription.' });
  } catch (e) { console.error('[admin/member/set-referrer]', e.message); return res.status(500).json({ error: e.message }); }
});

// v203: AGENT–CAPTAIN referral hierarchy. Admin allocates Agents and assigns Captains under them.
// action: make_agent | remove_agent | assign_captain (needs agent_id) | clear_captain.
// assign_captain also makes the Agent the Captain's referrer (referred_by + live-sub metadata.ref = Agent's
// code), so the Agent earns the normal referral on the Captain's OWN membership; the 5% override on the
// Captain's downline is applied in creditReferralForInvoice.
app.post('/api/admin/member/agent', async (req, res) => {
  try {
    const auth = verifyAdminAccessJwt(req.headers.authorization || (req.body && req.body.jwt));
    if (!auth) return res.status(401).json({ error: 'Not authenticated. Please sign in again.' });
    const { data: adm } = await supabase.from('admin_users').select('id').eq('id', auth.memberId).maybeSingle();
    if (!adm) return res.status(403).json({ error: 'Admin access required.' });
    const b = req.body || {};
    const memberId = String(b.member_id || '').trim();
    const action = String(b.action || '').trim();
    if (!memberId || ['make_agent', 'remove_agent', 'assign_captain', 'clear_captain'].indexOf(action) === -1) return res.status(400).json({ error: 'member_id and a valid action required' });
    const { data: m } = await supabase.from('members').select('id, full_name, email, stripe_subscription_id').eq('id', memberId).maybeSingle();
    if (!m) return res.status(404).json({ error: 'member not found' });

    if (action === 'make_agent' || action === 'remove_agent') {
      const on = action === 'make_agent';
      const upd = await supabase.from('members').update({ is_agent: on }).eq('id', memberId);
      if (upd.error) return res.status(500).json({ error: upd.error.message });
      return res.json({ ok: true, is_agent: on });
    }
    if (action === 'clear_captain') {
      const upd = await supabase.from('members').update({ agent_id: null }).eq('id', memberId);
      if (upd.error) return res.status(500).json({ error: upd.error.message });
      return res.json({ ok: true, agent_id: null });
    }
    // assign_captain
    const agentId = String(b.agent_id || '').trim();
    if (!agentId) return res.status(400).json({ error: 'agent_id required' });
    if (agentId === memberId) return res.status(400).json({ error: 'A member cannot be their own agent.' });
    const { data: agent } = await supabase.from('members').select('id, is_agent, referral_code, full_name, email').eq('id', agentId).maybeSingle();
    if (!agent) return res.status(404).json({ error: 'agent not found' });
    if (!agent.is_agent) return res.status(400).json({ error: 'That member is not an Agent. Make them an Agent first.' });
    let code = agent.referral_code;
    if (!code) { code = genReferralCode(agent.full_name || agent.email || 'ffp'); try { await supabase.from('members').update({ referral_code: code }).eq('id', agent.id); } catch (e) {} }
    const upd = await supabase.from('members').update({ agent_id: agentId, referred_by: agentId }).eq('id', memberId);
    if (upd.error) return res.status(500).json({ error: upd.error.message });
    let sub_updated = false;
    if (m.stripe_subscription_id) {
      try { await stripe.subscriptions.update(m.stripe_subscription_id, { metadata: { ref: code, member_id: memberId } }); sub_updated = true; }
      catch (e) { console.warn('[admin agent assign stripe]', e.message); }
    }
    return res.json({ ok: true, agent: agent.full_name || agent.email, sub_updated });
  } catch (e) { console.error('[admin/member/agent]', e.message); return res.status(500).json({ error: e.message }); }
});
// v192: PERMANENT account deletion (member-initiated, from the app). Authenticated by the member's own
// refresh token. Cancels any live Stripe subscription IMMEDIATELY (no future/trial charge), HARD-deletes
// the member row + all their data (hard_delete_member RPC), and removes the auth login. No ghost record.
// Irreversible.
app.post('/api/account/delete', async (req, res) => {
  try {
    const v = verifyRefreshToken((req.body && req.body.refresh) || '');
    if (!v) return res.status(401).json({ error: 'auth' });
    const memberId = v.memberId;
    const { data: m } = await supabase.from('members').select('id, email, stripe_subscription_id').eq('id', memberId).maybeSingle();
    if (!m) return res.status(404).json({ error: 'member not found' });
    await hardDeleteMember(memberId, m.stripe_subscription_id);
    return res.json({ ok: true });
  } catch (e) { console.error('[account/delete]', e.message); return res.status(500).json({ error: e.message }); }
});
// Shared HARD delete: cancel any Stripe subscription IMMEDIATELY (so a trial can never convert and
// no future charge can land), remove the member row + all their data (hard_delete_member RPC),
// and delete the auth login. Used by member self-delete AND admin erase. Irreversible, no ghost record.
async function hardDeleteMember(memberId, subId) {
  if (subId) {
    try { await stripe.subscriptions.cancel(subId); }
    catch (e) {
      // Already-cancelled subs throw — that's fine. Any other failure: force cancel-at-period-end as a floor.
      if (!/no such subscription|already canceled|resource_missing/i.test(e.message || '')) {
        try { await stripe.subscriptions.update(subId, { cancel_at_period_end: true }); } catch (e2) { console.warn('[hardDelete cancel]', e2.message); }
      }
    }
  }
  // The sign-in id is members.user_id, which differs from the member id for almost every account. Read it first.
  let loginId = null;
  try { const { data: mm } = await supabase.from('members').select('user_id').eq('id', memberId).maybeSingle(); loginId = (mm && mm.user_id) || null; } catch (e) {}
  try { await supabase.from('device_push_tokens').delete().eq('member_id', memberId); } catch (e) {}
  try { await supabase.from('push_subscriptions').delete().eq('member_id', memberId); } catch (e) {}
  try { await supabase.from('member_push_subscriptions').delete().eq('member_id', memberId); } catch (e) {}
  const { error: delErr } = await supabase.rpc('hard_delete_member', { p_id: memberId });
  if (delErr) { console.warn('[hardDelete rpc]', delErr.message); throw new Error(delErr.message); }
  try { await supabase.auth.admin.deleteUser(loginId || memberId); } catch (e) { console.warn('[hardDelete auth]', e.message); }
}
// Admin GDPR erase — permanently HARD-delete a member (cancels billing first). Admin-gated.
app.post('/api/admin/member/erase', async (req, res) => {
  try {
    const auth = verifyAdminAccessJwt(req.headers.authorization || (req.body && req.body.jwt));
    if (!auth) return res.status(401).json({ error: 'Not authenticated. Please sign in again.' });
    const { data: adm } = await supabase.from('admin_users').select('id').eq('id', auth.memberId).maybeSingle();
    if (!adm) return res.status(403).json({ error: 'Admin access required.' });
    const memberId = String((req.body && req.body.member_id) || '').trim();
    if (!memberId) return res.status(400).json({ error: 'member_id required' });
    const { data: m } = await supabase.from('members').select('id, stripe_subscription_id').eq('id', memberId).maybeSingle();
    if (!m) return res.status(404).json({ error: 'member not found' });
    await hardDeleteMember(memberId, m.stripe_subscription_id);
    return res.json({ ok: true, deleted: memberId });
  } catch (e) { console.error('[admin/member/erase]', e.message); return res.status(500).json({ error: e.message }); }
});

// v195: Admin "Open dashboard as provider" — mints a short-lived refresh token for the provider's OWNER member
// and returns a partner-dashboard URL that signs the admin in AS that owner (?ffp_login=<refresh> → the partner
// app's FFPAuth.refreshSession consumes it). Admin-gated (verifyAdminAccessJwt + admin_users).
app.post('/api/admin/provider/impersonate', async (req, res) => {
  try {
    const auth = verifyAdminAccessJwt(req.headers.authorization || (req.body && req.body.jwt));
    if (!auth) return res.status(401).json({ error: 'Not authenticated. Please sign in again.' });
    const { data: adm } = await supabase.from('admin_users').select('id').eq('id', auth.memberId).maybeSingle();
    if (!adm) return res.status(403).json({ error: 'Admin access required.' });
    const providerId = String((req.body && req.body.provider_id) || '').trim();
    if (!providerId) return res.status(400).json({ error: 'provider_id required' });
    const { data: prov } = await supabase.from('providers').select('id, business_name, owner_user_id').eq('id', providerId).maybeSingle();
    if (!prov) return res.status(404).json({ error: 'provider not found' });
    if (!prov.owner_user_id) return res.status(400).json({ error: 'This listing has no owner account to open as.' });
    const { data: owner } = await supabase.from('members').select('id, email').eq('id', prov.owner_user_id).maybeSingle();
    if (!owner) return res.status(404).json({ error: 'owner member not found' });
    const refresh = mintRefreshToken(owner);
    const url = 'https://partner.findfitpeople.com/?ffp_login=' + encodeURIComponent(refresh);
    return res.json({ ok: true, url, owner_email: owner.email });
  } catch (e) { console.error('[admin/provider/impersonate]', e.message); return res.status(500).json({ error: e.message }); }
});

// Admin → request info from a provider: email the contact for the specific missing listing items.
app.post('/api/admin/provider/request-info', async (req, res) => {
  try {
    const auth = verifyAdminAccessJwt(req.headers.authorization || (req.body && req.body.jwt));
    if (!auth) return res.status(401).json({ error: 'Not authenticated. Please sign in again.' });
    const { data: adm } = await supabase.from('admin_users').select('id').eq('id', auth.memberId).maybeSingle();
    if (!adm) return res.status(403).json({ error: 'Admin access required.' });
    const providerId = String((req.body && req.body.provider_id) || '').trim();
    const items = Array.isArray(req.body && req.body.items) ? req.body.items.map(function (s) { return String(s); }).filter(Boolean) : [];
    const message = String((req.body && req.body.message) || '').trim();
    if (!providerId) return res.status(400).json({ error: 'provider_id required' });
    if (!items.length) return res.status(400).json({ error: 'no items selected' });
    const { data: prov } = await supabase.from('providers').select('id, business_name, contact_email, owner_user_id').eq('id', providerId).maybeSingle();
    if (!prov) return res.status(404).json({ error: 'provider not found' });
    let email = prov.contact_email;
    if (!email && prov.owner_user_id) { const { data: o } = await supabase.from('members').select('email').eq('id', prov.owner_user_id).maybeSingle(); email = o ? o.email : null; }
    if (!email) return res.status(400).json({ error: 'No contact email on file for this provider.' });
    const listHtml = '<ul style="font-size:15px;color:#0f2c47;line-height:1.7;margin:0 0 16px;padding-left:20px;">' + items.map(function (i) { return '<li>' + escapeHtml(i) + '</li>'; }).join('') + '</ul>';
    const body = '<div style="font-size:22px;font-weight:800;color:#0f2c47;margin-bottom:6px;">A few things to finish your ' + escapeHtml(prov.business_name || 'FFP') + ' listing</div>'
      + (message ? '<p style="font-size:15px;color:#44586a;line-height:1.6;margin:0 0 14px;">' + escapeHtml(message) + '</p>' : '')
      + '<p style="font-size:14px;color:#44586a;margin:0 0 8px;font-weight:700;">We still need:</p>' + listHtml
      + '<p style="margin:0 0 22px;"><a href="https://partner.findfitpeople.com" style="display:inline-block;background:#f2a900;color:#0f2230;font-weight:800;font-size:15px;text-decoration:none;padding:13px 26px;border-radius:12px;">Complete my profile</a></p>'
      + '<p style="font-size:13px;color:#8196a6;margin:0;">Or just reply to this email with them and we\'ll add them for you.</p>';
    await mailer.sendMail({ from: MAIL_FROM, to: email, subject: 'A few things to finish your ' + (prov.business_name || 'Find Fit People') + ' listing', html: brandEmail('Find Fit People', body) });
    return res.json({ ok: true, emailed: email, items: items });
  } catch (e) { console.error('[admin/provider/request-info]', e.message); return res.status(500).json({ error: e.message }); }
});
// v191: TEST — AI cartoon "spirit animal" avatar from a selfie via Gemini image (Nano Banana). A LOCKED FFP
// cartoon style keeps every output in one look; returns up to 4 animal variations. Guard: header
// x-avatar-key must equal env AVATAR_TEST_KEY (if set). Needs env GEMINI_KEY. Cost ≈ $0.039/image.
app.post('/api/ai/animal-avatar', async (req, res) => {
  try {
    const GKEY = process.env.GEMINI_KEY;
    if (!GKEY) return res.status(500).json({ error: 'GEMINI_KEY not set in backend env' });
    if (process.env.AVATAR_TEST_KEY && String(req.headers['x-avatar-key'] || '') !== process.env.AVATAR_TEST_KEY) return res.status(401).json({ error: 'bad test key' });
    const b = req.body || {};
    let img = String(b.image || '');
    const m = img.match(/^data:(image\/[a-z0-9.+-]+);base64,([\s\S]*)$/i);
    let mime = 'image/jpeg', data = img;
    if (m) { mime = m[1]; data = m[2]; }
    if (!data || data.length < 100) return res.status(400).json({ error: 'no image provided' });
    const animals = (Array.isArray(b.animals) && b.animals.length ? b.animals : ['lion', 'wolf', 'bear', 'fox']).slice(0, 4);
    const STYLE = 'Bold flat vector cartoon illustration: thick clean outlines, vibrant flat colours, rounded friendly shapes, sporty energetic mascot vibe, plain soft solid background, head-and-shoulders portrait. FFP brand palette: deep navy #0f2230, bright blue #1980AD, gold #F2A900 accents. Keep the whole set in ONE consistent style.';
    async function gen(animal) {
      try {
        const prompt = 'Turn the person in this photo into a friendly cartoon ' + animal + ' — an anthropomorphic ' + animal + ' that still clearly looks like them. Keep their hairstyle, any glasses, skin tone reflected in the fur colour, and their facial expression. ' + STYLE;
        const MODEL = process.env.GEMINI_IMAGE_MODEL || 'gemini-2.5-flash-image';
        const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + MODEL + ':generateContent?key=' + GKEY, {
          method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(90000),
          body: JSON.stringify({ contents: [{ parts: [{ inline_data: { mime_type: mime, data: data } }, { text: prompt }] }] })
        });
        const j = await r.json();
        const parts = ((((j.candidates || [])[0] || {}).content) || {}).parts || [];
        const ip = parts.find(function (p) { return p.inline_data || p.inlineData; });
        const idata = ip && (ip.inline_data || ip.inlineData);
        if (!idata || !idata.data) return { animal: animal, error: (j.error && j.error.message) || 'no image returned' };
        return { animal: animal, dataUrl: 'data:' + (idata.mime_type || idata.mimeType || 'image/png') + ';base64,' + idata.data };
      } catch (e) { return { animal: animal, error: e.message }; }
    }
    const images = await Promise.all(animals.map(gen));
    return res.json({ images: images });
  } catch (e) { console.error('[animal-avatar]', e.message); return res.status(500).json({ error: e.message }); }
});
const VERIFY_SECRET = process.env.SUPABASE_SERVICE_KEY || 'ffp-fallback-secret';

function b64url(s) {
  return Buffer.from(s).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

// ── v57: mint a REAL Supabase-valid HS256 JWT so auth.uid() resolves in RLS ──
// The project's anon/service keys are HS256 tokens signed with the project's
// JWT secret. A token we sign with that SAME secret (sub=member.id,
// role/aud='authenticated') is accepted by PostgREST, so auth.uid() = member.id
// inside every RLS policy. This is what makes the admin dashboard (and any other
// RLS-gated read/write) work without per-feature SECURITY DEFINER workarounds.
// REQUIRES env: SUPABASE_JWT_SECRET = Supabase → Settings → API → JWT Secret.
const SUPABASE_JWT_SECRET = process.env.SUPABASE_JWT_SECRET || '';
function mintSupabaseJwt(member) {
  if (!SUPABASE_JWT_SECRET) return null;            // safe no-op until the env var is set
  const now = Math.floor(Date.now() / 1000);
  const header  = { alg: 'HS256', typ: 'JWT' };
  const payload = {
    sub: String(member.id),
    role: 'authenticated',
    aud: 'authenticated',
    email: member.email || null,
    iat: now,
    exp: now + 60 * 60 * 24 * 7    // v71: 7-day ACCESS token (short-lived). Renewed silently via
                                   // /api/auth/refresh using the long-lived ffp_refresh token below.
  };
  const enc = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const data = enc(header) + '.' + enc(payload);
  const sig  = crypto.createHmac('sha256', SUPABASE_JWT_SECRET).update(data).digest('base64url');
  return data + '.' + sig;
}

// v209: server-side (service-role) admin/staff resolution — the SINGLE source of truth for admin access.
// Full admins by members.role; everyone else by a row in admin_users (keyed by members.id). Returned on
// exchange + refresh as `admin_role` so the admin-login / dashboard gates never depend on a client-side
// RLS read (which was silently failing for staff whose native auth uid != members.id). Returns null = no access.
async function resolveAdminRole(member) {
  try {
    if (!member || !member.id) return null;
    const r = String(member.role || '').toLowerCase();
    if (r === 'admin' || r === 'super_admin' || r === 'super') return r;
    const { data } = await supabase.from('admin_users').select('role').eq('id', member.id).maybeSingle();
    return data ? (data.role || 'staff') : null;
  } catch (e) { return null; }
}

// ── v71: REFRESH TOKEN — long-lived, self-validating (HMAC, stateless; same pattern as
// signProviderToken). Exchanged at /api/auth/refresh for a fresh short access JWT. Format:
// b64url("<member.id>.<expMs>") + "." + hmacHex. Signed with VERIFY_SECRET (server-only).
const REFRESH_TTL_MS = 365 * 24 * 60 * 60 * 1000;   // 365 days
function mintRefreshToken(member) {
  const payload = `${member.id}.${Date.now() + REFRESH_TTL_MS}`;
  const sig = crypto.createHmac('sha256', VERIFY_SECRET).update(payload).digest('hex');
  return b64url(payload) + '.' + sig;
}
function verifyRefreshToken(token) {
  try {
    const parts = String(token).split('.');
    if (parts.length !== 2) return null;
    const payload = Buffer.from(parts[0].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');
    const expect = crypto.createHmac('sha256', VERIFY_SECRET).update(payload).digest('hex');
    // constant-time compare
    const a = Buffer.from(parts[1]); const b = Buffer.from(expect);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const bits = payload.split('.');
    const memberId = bits[0];
    const expMs = Number(bits[1]);
    if (!memberId || !expMs || Date.now() > expMs) return null;   // tampered or expired
    return { memberId };
  } catch (e) { return null; }
}

// ── Cross-origin HANDOFF code (booking-site signup on findfitpeople.com → dashboard origin
// findfitpeople.com). Stateless, short-lived (60s), HMAC-signed — same pattern as the refresh token,
// so no store is needed. Transported only in the URL #fragment (never a query string / history).
// Exchanged once at /api/auth/exchange {code} for the real {jwt, refresh, member} session.
const HANDOFF_TTL_MS = 60 * 1000;   // 60 seconds
function mintHandoffCode(member) {
  const payload = `h.${member.id}.${Date.now() + HANDOFF_TTL_MS}`;
  const sig = crypto.createHmac('sha256', VERIFY_SECRET).update(payload).digest('hex');
  return b64url(payload) + '.' + sig;
}
function verifyHandoffCode(code) {
  try {
    const parts = String(code).split('.');
    if (parts.length !== 2) return null;
    const payload = Buffer.from(parts[0].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');
    const expect = crypto.createHmac('sha256', VERIFY_SECRET).update(payload).digest('hex');
    const a = Buffer.from(parts[1]); const b = Buffer.from(expect);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const bits = payload.split('.');           // ['h', memberId, expMs]
    if (bits[0] !== 'h') return null;
    const memberId = bits[1]; const expMs = Number(bits[2]);
    if (!memberId || !expMs || Date.now() > expMs) return null;
    return { memberId };
  } catch (e) { return null; }
}

function signProviderToken(memberId) {
  const payload = `${memberId}.${Date.now() + 7 * 24 * 60 * 60 * 1000}`; // 7-day expiry
  const sig = crypto.createHmac('sha256', VERIFY_SECRET).update(payload).digest('hex');
  return b64url(payload) + '.' + sig;
}
function verifyProviderToken(token) {
  try {
    const parts = String(token).split('.');
    if (parts.length !== 2) return null;
    const payload = Buffer.from(parts[0].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');
    const expect = crypto.createHmac('sha256', VERIFY_SECRET).update(payload).digest('hex');
    const a = Buffer.from(parts[1]); const b = Buffer.from(expect);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const [memberId, expStr] = payload.split('.');
    if (!memberId || Number(expStr) < Date.now()) return null;
    return memberId;
  } catch (_) { return null; }
}

// v118: Verify an admin's Supabase access JWT (Authorization: Bearer <ffp_jwt>) → members.id.
// Same HS256/SUPABASE_JWT_SECRET scheme as mintSupabaseJwt. Returns { memberId } or null.
// Caller must still confirm the member is in admin_users.
function verifyAdminAccessJwt(authHeaderOrToken) {
  try {
    if (!SUPABASE_JWT_SECRET) return null;
    const parts = String(authHeaderOrToken || '').replace(/^Bearer\s+/i, '').split('.');
    if (parts.length !== 3) return null;
    const expect = crypto.createHmac('sha256', SUPABASE_JWT_SECRET).update(parts[0] + '.' + parts[1]).digest('base64url');
    const a = Buffer.from(parts[2]); const b = Buffer.from(expect);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const payload = JSON.parse(Buffer.from(parts[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
    if (!payload || !payload.sub) return null;
    if (payload.exp && Math.floor(Date.now() / 1000) > payload.exp) return null;
    return { memberId: String(payload.sub) };
  } catch (_) { return null; }
}

// ── FACILITY PAYMENTS — Stripe Connect (Standard) onboarding via Account Links ────────────────
// Each facility gets a Standard connected account created via the API; they finish onboarding on
// Stripe's own hosted form (KYC, bank, ID). Charges are taken directly on their account with ZERO
// application fee → money → facility's Stripe → their bank; FFP never touches it. No client_id and
// no pre-registered redirect URI needed — only STRIPE_SECRET_KEY (already set) + Connect enabled.
//   PROVIDER_DASH_URL (optional)  = where to bounce the facility back after onboarding
//   BACKEND_BASE_URL (optional)   = this backend's public origin (for return/refresh links)
const PROVIDER_DASH_URL = process.env.PROVIDER_DASH_URL || 'https://partner.findfitpeople.com/';
const BACKEND_BASE = (process.env.BACKEND_BASE_URL || 'https://ffp-passport-backend.vercel.app').replace(/\/$/, '');

// Signed, time-boxed token tying the hosted-onboarding round-trip to one provider id (HMAC, server-only).
function signConnectState(providerId) {
  const payload = `${providerId}.${Date.now() + 2 * 60 * 60 * 1000}`; // 2-hour window (onboarding can take minutes)
  const sig = crypto.createHmac('sha256', VERIFY_SECRET).update('connect:' + payload).digest('hex');
  return b64url(payload) + '.' + sig;
}
function verifyConnectState(state) {
  try {
    const parts = String(state).split('.');
    if (parts.length !== 2) return null;
    const payload = Buffer.from(parts[0].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');
    const expect  = crypto.createHmac('sha256', VERIFY_SECRET).update('connect:' + payload).digest('hex');
    const a = Buffer.from(parts[1]); const b = Buffer.from(expect);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const [pid, expStr] = payload.split('.');
    if (!pid || Number(expStr) < Date.now()) return null;
    return pid;
  } catch (_) { return null; }
}
function buildAccountLink(providerId, accountId) {
  const t = signConnectState(providerId);
  return stripe.accountLinks.create({
    account: accountId,
    refresh_url: BACKEND_BASE + '/api/facility/connect/refresh?pid=' + encodeURIComponent(t),
    return_url:  BACKEND_BASE + '/api/facility/connect/return?pid='  + encodeURIComponent(t),
    type: 'account_onboarding'
  });
}
// CONNECT AN ACCOUNT THEY ALREADY HAVE (2026-09-17).
// Account Links can only ever CREATE a new Standard account — Stripe gives it no "use my existing
// account" option. OAuth does: the consent screen offers "sign in" alongside "create new". This is
// the express path the payments spec parked until a live client_id existed.
// Set STRIPE_CONNECT_CLIENT_ID (ca_… from Stripe → Settings → Connect → Onboarding options) to turn
// it on. Left unset, everything below is inert and onboarding behaves exactly as it does today.
const STRIPE_CONNECT_CLIENT_ID = process.env.STRIPE_CONNECT_CLIENT_ID || '';
function buildConnectOAuthUrl(providerId, email) {
  const q = new URLSearchParams({
    response_type: 'code',
    client_id: STRIPE_CONNECT_CLIENT_ID,
    scope: 'read_write',
    redirect_uri: BACKEND_BASE + '/api/facility/connect/oauth',
    state: signConnectState(providerId)
  });
  if (email) q.set('stripe_user[email]', email);
  return 'https://connect.stripe.com/oauth/authorize?' + q.toString();
}

// v97 (reliability): map a Stripe Account's LIVE capability into our status columns. Stripe is the source of truth.
//   charges_enabled            → can they take payments right now?
//   details_submitted=false    → still mid-onboarding (not "restricted", just unfinished)
//   charges off + submitted    → 'restricted' (Stripe paused them — action needed)
//   requirements.currently/past_due → what Stripe still needs (surfaced to the partner)
function accountStatusPatch(acct) {
  const charges = !!(acct && acct.charges_enabled);
  const payouts = !!(acct && acct.payouts_enabled);
  const req = (acct && acct.requirements) || {};
  const due = [].concat(req.currently_due || []).concat(req.past_due || []);
  const disabled = (req && req.disabled_reason) || null;
  const status = charges ? 'connected' : ((acct && acct.details_submitted) ? 'restricted' : 'onboarding');
  return {
    charges_enabled: charges,
    payouts_enabled: payouts,
    requirements_due: due.length ? Array.from(new Set(due)).join(',') : null,
    disabled_reason: disabled,
    payments_status: status,
    payments_updated_at: new Date().toISOString()
  };
}
// v97 (reliability): account.updated handler — re-sync whichever facility/pro owns this connected account so a
// partner who later gets restricted/payouts-paused is reflected immediately (instead of a stale 'connected').
async function syncConnectAccount(acct) {
  if (!acct || !acct.id) return;
  const patch = accountStatusPatch(acct);
  const { data: prov } = await supabase.from('providers').select('id, stripe_connected_at').eq('stripe_account_id', acct.id).maybeSingle();
  if (prov) {
    if (patch.payments_status === 'connected' && !prov.stripe_connected_at) patch.stripe_connected_at = new Date().toISOString();
    await supabase.from('providers').update(patch).eq('id', prov.id);
    return;
  }
  const { data: pro } = await supabase.from('professionals').select('id, stripe_connected_at').eq('stripe_account_id', acct.id).maybeSingle();
  if (pro) {
    if (patch.payments_status === 'connected' && !pro.stripe_connected_at) patch.stripe_connected_at = new Date().toISOString();
    await supabase.from('professionals').update(patch).eq('id', pro.id);
  }
}

// Begin onboarding: portal posts the signed-in member's refresh token + provider_id. We confirm they
// OWN that facility, ensure a Standard connected account exists, and return a Stripe-hosted onboarding link.
app.post('/api/facility/connect/start', async (req, res) => {
  try {
    const { refresh, provider_id } = req.body || {};
    const v = refresh ? verifyRefreshToken(refresh) : null;
    if (!v) return res.status(401).json({ error: 'Not signed in' });
    if (!provider_id) return res.status(400).json({ error: 'Missing provider_id' });
    const { data: prov, error } = await supabase
      .from('providers').select('id, owner_user_id, business_name, contact_email, stripe_account_id, payments_status')
      .eq('id', provider_id).maybeSingle();
    if (error) throw error;
    if (!prov || String(prov.owner_user_id) !== String(v.memberId)) {
      return res.status(403).json({ error: 'Not your facility' });
    }
    let acctId = prov.stripe_account_id;
    if (acctId) {
      // Existing account: if fully enabled we're done; otherwise resume onboarding.
      try {
        const acct = await stripe.accounts.retrieve(acctId);
        if (acct && acct.charges_enabled) {
          if (prov.payments_status !== 'connected') {
            await supabase.from('providers').update({ payments_status: 'connected', stripe_connected_at: new Date().toISOString() }).eq('id', provider_id);
          }
          return res.json({ already_connected: true });
        }
      } catch (e) { acctId = null; } // account was deleted on Stripe → recreate below
    }
    if (!acctId && STRIPE_CONNECT_CLIENT_ID) {
      // Nothing linked yet and OAuth is available: let them bring the account they already have
      // rather than minting a second one they will never use.
      return res.json({ url: buildConnectOAuthUrl(provider_id, prov.contact_email || '') });
    }
    if (!acctId) {
      const account = await stripe.accounts.create({
        type: 'standard',
        email: prov.contact_email || undefined,
        business_profile: prov.business_name ? { name: prov.business_name } : undefined
      });
      acctId = account.id;
      await supabase.from('providers').update({ stripe_account_id: acctId, payments_status: 'onboarding' }).eq('id', provider_id);
    }
    const link = await buildAccountLink(provider_id, acctId);
    res.json({ url: link.url });
  } catch (e) {
    console.error('[connect/start]', e);
    res.status(500).json({ error: 'Could not start Stripe setup' });
  }
});

// Stripe returns the facility here after the hosted onboarding form. We check whether the account can
// now take charges, update status, and bounce them to the portal's Connect Payments panel.
app.get('/api/facility/connect/return', async (req, res) => {
  const back = (flag) => res.redirect(PROVIDER_DASH_URL + '?panel=payments&stripe=' + flag);
  try {
    const pid = verifyConnectState(req.query && req.query.pid);
    if (!pid) return back('error');
    const { data: prov } = await supabase.from('providers').select('stripe_account_id').eq('id', pid).maybeSingle();
    if (!prov || !prov.stripe_account_id) return back('error');
    const acct = await stripe.accounts.retrieve(prov.stripe_account_id);
    const upd = accountStatusPatch(acct);
    if (upd.payments_status === 'connected') upd.stripe_connected_at = new Date().toISOString();
    await supabase.from('providers').update(upd).eq('id', pid);
    return back(upd.payments_status === 'connected' ? 'connected' : 'incomplete');
  } catch (e) {
    console.error('[connect/return]', e);
    return back('error');
  }
});

// Back from the Stripe OAuth consent screen with the account THEY chose. Exchange the code for its
// id and store it. No account is created here, and nothing on their Stripe side is modified.
app.get('/api/facility/connect/oauth', async (req, res) => {
  const back = (flag) => res.redirect(PROVIDER_DASH_URL + '?panel=payments&stripe=' + flag);
  try {
    const pid = verifyConnectState(req.query && req.query.state);
    if (!pid) return back('error');
    if (req.query && req.query.error) return back(req.query.error === 'access_denied' ? 'denied' : 'error');
    const code = req.query && req.query.code;
    if (!code) return back('error');

    const tok = await stripe.oauth.token({ grant_type: 'authorization_code', code: String(code) });
    const acctId = tok && tok.stripe_user_id;
    if (!acctId) return back('error');

    // Don't let one Stripe account be claimed by two facilities.
    const { data: clash } = await supabase.from('providers')
      .select('id').eq('stripe_account_id', acctId).neq('id', pid).maybeSingle();
    if (clash) return back('inuse');

    const acct = await stripe.accounts.retrieve(acctId);
    const upd = accountStatusPatch(acct);
    upd.stripe_account_id = acctId;
    if (upd.payments_status === 'connected') upd.stripe_connected_at = new Date().toISOString();
    await supabase.from('providers').update(upd).eq('id', pid);
    return back(upd.payments_status === 'connected' ? 'connected' : 'incomplete');
  } catch (e) {
    console.error('[connect/oauth]', e);
    return back('error');
  }
});

// Account link expired or the user bounced — mint a fresh onboarding link and send them back in.
app.get('/api/facility/connect/refresh', async (req, res) => {
  const errBack = () => res.redirect(PROVIDER_DASH_URL + '?panel=payments&stripe=error');
  try {
    const pid = verifyConnectState(req.query && req.query.pid);
    if (!pid) return errBack();
    const { data: prov } = await supabase.from('providers').select('stripe_account_id').eq('id', pid).maybeSingle();
    if (!prov || !prov.stripe_account_id) return errBack();
    const link = await buildAccountLink(pid, prov.stripe_account_id);
    return res.redirect(link.url);
  } catch (e) {
    console.error('[connect/refresh]', e);
    return errBack();
  }
});

// ════════════════════════════════════════════════════════════════════════════════════════════
// v95 (2026-06-13): PROFESSIONAL Connect onboarding (mirrors facility) + BOOKING PAYMENTS.
//   Charges are DIRECT on the facility's / pro's connected account (Stripe-Account header via
//   { stripeAccount }). FFP never holds funds; zero application fee. Cash session + package purchases
//   redirect to Stripe Checkout; the success_url returns to /api/pay/confirm which finalises idempotently
//   (mark_booking_paid / grant_member_plan / grant_pro_package) then bounces to the booking site.
// ════════════════════════════════════════════════════════════════════════════════════════════
const PRO_DASH_URL  = process.env.PRO_DASH_URL  || (SITE_URL + '/ffp-professional-dashboard.html');
const BOOKINGS_URL  = process.env.BOOKINGS_URL  || 'https://findfitpeople.com';
function withFlag(url, flag) { return url + (url.indexOf('?') >= 0 ? '&' : '?') + 'pay=' + flag; }

// FFP Pro iOS runs Stripe in Apple's secure sheet; a native flow finishes on this page, which closes the sheet.
const PRO_NATIVE_RETURN = 'https://app.ffpprofessional.com/native-return.html';
function buildProAccountLink(professionalId, accountId, native) {
  const t = signConnectState(professionalId);
  const n = native ? '&native=1' : '';
  return stripe.accountLinks.create({
    account: accountId,
    refresh_url: BACKEND_BASE + '/api/pro/connect/refresh?pid=' + encodeURIComponent(t) + n,
    return_url:  BACKEND_BASE + '/api/pro/connect/return?pid='  + encodeURIComponent(t) + n,
    type: 'account_onboarding'
  });
}

// PRO onboarding — same flow as facility, keyed on professionals.stripe_account_id (owner = professionals.member_id).
app.post('/api/pro/connect/start', async (req, res) => {
  try {
    const { refresh, professional_id } = req.body || {};
    const v = refresh ? verifyRefreshToken(refresh) : null;
    if (!v) return res.status(401).json({ error: 'Not signed in' });
    if (!professional_id) return res.status(400).json({ error: 'Missing professional_id' });
    const { data: pro, error } = await supabase
      .from('professionals').select('id, member_id, display_name, work_email, stripe_account_id, payments_status')
      .eq('id', professional_id).maybeSingle();
    if (error) throw error;
    if (!pro || String(pro.member_id) !== String(v.memberId)) return res.status(403).json({ error: 'Not your professional account' });
    let acctId = pro.stripe_account_id;
    if (acctId) {
      try {
        const acct = await stripe.accounts.retrieve(acctId);
        if (acct && acct.charges_enabled) {
          if (pro.payments_status !== 'connected') {
            await supabase.from('professionals').update({ payments_status: 'connected', stripe_connected_at: new Date().toISOString() }).eq('id', professional_id);
          }
          return res.json({ already_connected: true });
        }
      } catch (e) { acctId = null; }
    }
    if (!acctId) {
      const account = await stripe.accounts.create({
        type: 'standard',
        email: pro.work_email || undefined,
        business_profile: pro.display_name ? { name: pro.display_name } : undefined
      });
      acctId = account.id;
      await supabase.from('professionals').update({ stripe_account_id: acctId, payments_status: 'onboarding' }).eq('id', professional_id);
    }
    const link = await buildProAccountLink(professional_id, acctId, !!(req.body && req.body.native));
    res.json({ url: link.url });
  } catch (e) { console.error('[pro connect/start]', e); res.status(500).json({ error: 'Could not start Stripe setup' }); }
});
app.get('/api/pro/connect/return', async (req, res) => {
  const back = (flag) => res.redirect(((req.query && req.query.native === '1') ? PRO_NATIVE_RETURN : PRO_DASH_URL) + '?panel=checkin&stripe=' + flag);
  try {
    const pid = verifyConnectState(req.query && req.query.pid);
    if (!pid) return back('error');
    const { data: pro } = await supabase.from('professionals').select('stripe_account_id').eq('id', pid).maybeSingle();
    if (!pro || !pro.stripe_account_id) return back('error');
    const acct = await stripe.accounts.retrieve(pro.stripe_account_id);
    const upd = accountStatusPatch(acct);
    if (upd.payments_status === 'connected') upd.stripe_connected_at = new Date().toISOString();
    await supabase.from('professionals').update(upd).eq('id', pid);
    return back(upd.payments_status === 'connected' ? 'connected' : 'incomplete');
  } catch (e) { console.error('[pro connect/return]', e); return back('error'); }
});
app.get('/api/pro/connect/refresh', async (req, res) => {
  const native = !!(req.query && req.query.native === '1');
  const errBack = () => res.redirect((native ? PRO_NATIVE_RETURN : PRO_DASH_URL) + '?panel=checkin&stripe=error');
  try {
    const pid = verifyConnectState(req.query && req.query.pid);
    if (!pid) return errBack();
    const { data: pro } = await supabase.from('professionals').select('stripe_account_id').eq('id', pid).maybeSingle();
    if (!pro || !pro.stripe_account_id) return errBack();
    const link = await buildProAccountLink(pid, pro.stripe_account_id, native);
    return res.redirect(link.url);
  } catch (e) { console.error('[pro connect/refresh]', e); return errBack(); }
});

// Currency minor-unit conversion. Most currencies are 2-decimal (×100). Stripe zero-decimal currencies take the
// whole-number amount (×1) — multiplying by 100 there would overcharge 100×. (3-decimal currencies are excluded
// from the supported set, so 2 vs 0 is sufficient.)
const ZERO_DECIMAL_CCY = new Set(['BIF','CLP','DJF','GNF','JPY','KMF','KRW','MGA','PYG','RWF','UGX','VND','VUV','XAF','XOF','XPF']);
const THREE_DECIMAL_CCY = new Set(['BHD','JOD','KWD','OMR','TND']); // Stripe wants thousandths, rounded to a multiple of 10
function toMinorUnits(amount, currency) {
  const a = Number(amount || 0);
  const c = String(currency || 'AED').toUpperCase();
  if (ZERO_DECIMAL_CCY.has(c)) return Math.round(a);
  if (THREE_DECIMAL_CCY.has(c)) return Math.round((a * 1000) / 10) * 10;
  return Math.round(a * 100);
}

// Create a Checkout Session ON a connected account (direct charge; FFP holds no funds, zero application fee).
async function connectedCheckout(acctId, o) {
  return stripe.checkout.sessions.create({
    mode: 'payment',
    line_items: [{ price_data: { currency: String(o.currency || 'AED').toLowerCase(), unit_amount: o.amount_fils, product_data: { name: o.name } }, quantity: 1 }],
    metadata: o.metadata,
    payment_intent_data: { metadata: o.metadata },
    success_url: o.success_url,
    cancel_url: o.cancel_url
  }, { stripeAccount: acctId });
}

// Facility session (cash). Booking already exists (book_session …'cash'). Charges the facility's account.
app.post('/api/pay/session-checkout', async (req, res) => {
  try {
    const { booking_id, success_url, cancel_url } = req.body || {};
    if (!booking_id) return res.status(400).json({ error: 'Missing booking_id' });
    const { data: bk } = await supabase.from('bookings').select('id, provider_id, total_aed, payment_status').eq('id', booking_id).maybeSingle();
    if (!bk) return res.status(404).json({ error: 'Booking not found' });
    if (bk.payment_status === 'paid') return res.json({ already_paid: true });
    if (!bk.provider_id) return res.status(400).json({ error: 'No facility on booking' });
    const { data: prov } = await supabase.from('providers').select('stripe_account_id, payments_status, business_name, currency').eq('id', bk.provider_id).maybeSingle();
    if (!prov || prov.payments_status !== 'connected' || !prov.stripe_account_id) return res.status(409).json({ error: 'Facility not accepting payments yet' });
    const amount = toMinorUnits(bk.total_aed, prov.currency);
    if (amount <= 0) return res.status(400).json({ error: 'Nothing to charge' });
    const to = success_url || BOOKINGS_URL;
    const sess = await connectedCheckout(prov.stripe_account_id, {
      amount_fils: amount, currency: prov.currency, name: (prov.business_name || 'Session') + ' — booking', metadata: { kind: 'session', booking_id: String(booking_id) },
      success_url: BACKEND_BASE + '/api/pay/confirm?kind=session&acct=' + prov.stripe_account_id + '&ref=' + booking_id + '&sid={CHECKOUT_SESSION_ID}&to=' + encodeURIComponent(to),
      cancel_url: cancel_url || BOOKINGS_URL
    });
    res.json({ url: sess.url });
  } catch (e) { console.error('[pay/session-checkout]', e); res.status(500).json({ error: 'Could not start payment' }); }
});

// Pro session (cash). Booking item_type='professional_session', item_id=pro_slots id → professional.
app.post('/api/pay/pro-session-checkout', async (req, res) => {
  try {
    const { booking_id, success_url, cancel_url } = req.body || {};
    if (!booking_id) return res.status(400).json({ error: 'Missing booking_id' });
    const { data: bk } = await supabase.from('bookings').select('id, item_id, total_aed, payment_status').eq('id', booking_id).maybeSingle();
    if (!bk) return res.status(404).json({ error: 'Booking not found' });
    if (bk.payment_status === 'paid') return res.json({ already_paid: true });
    const { data: slot } = await supabase.from('pro_slots').select('professional_id').eq('id', bk.item_id).maybeSingle();
    if (!slot) return res.status(400).json({ error: 'Slot not found' });
    const { data: pro } = await supabase.from('professionals').select('stripe_account_id, payments_status, display_name, currency').eq('id', slot.professional_id).maybeSingle();
    if (!pro || pro.payments_status !== 'connected' || !pro.stripe_account_id) return res.status(409).json({ error: 'Pro not accepting payments yet' });
    const amount = toMinorUnits(bk.total_aed, pro.currency);
    if (amount <= 0) return res.status(400).json({ error: 'Nothing to charge' });
    const to = success_url || BOOKINGS_URL;
    const sess = await connectedCheckout(pro.stripe_account_id, {
      amount_fils: amount, currency: pro.currency, name: (pro.display_name || 'Coach') + ' — session', metadata: { kind: 'pro_session', booking_id: String(booking_id) },
      success_url: BACKEND_BASE + '/api/pay/confirm?kind=pro_session&acct=' + pro.stripe_account_id + '&ref=' + booking_id + '&sid={CHECKOUT_SESSION_ID}&to=' + encodeURIComponent(to),
      cancel_url: cancel_url || BOOKINGS_URL
    });
    res.json({ url: sess.url });
  } catch (e) { console.error('[pay/pro-session-checkout]', e); res.status(500).json({ error: 'Could not start payment' }); }
});

// Generic paid booking — Experiences / Trips (create_booking) and paid Events (book_event_order). Both insert
// into bookings with provider_id + total_aed (unpaid). Charges the listing's connected FACILITY account, same
// Connect Standard / zero-fee / auto-confirm pattern as session-checkout. (v99, gap #1)
app.post('/api/pay/booking-checkout', async (req, res) => {
  try {
    const { booking_id, success_url, cancel_url } = req.body || {};
    if (!booking_id) return res.status(400).json({ error: 'Missing booking_id' });
    const { data: bk } = await supabase.from('bookings').select('id, provider_id, item_type, total_aed, payment_status').eq('id', booking_id).maybeSingle();
    if (!bk) return res.status(404).json({ error: 'Booking not found' });
    if (bk.payment_status === 'paid') return res.json({ already_paid: true });
    if (!bk.provider_id) return res.status(400).json({ error: 'No facility on booking' });
    const { data: prov } = await supabase.from('providers').select('stripe_account_id, payments_status, business_name, currency').eq('id', bk.provider_id).maybeSingle();
    if (!prov || prov.payments_status !== 'connected' || !prov.stripe_account_id) return res.status(409).json({ error: 'Facility not accepting payments yet' });
    const amount = toMinorUnits(bk.total_aed, prov.currency);
    if (amount <= 0) return res.status(400).json({ error: 'Nothing to charge' });
    const to = success_url || BOOKINGS_URL;
    const sess = await connectedCheckout(prov.stripe_account_id, {
      amount_fils: amount, currency: prov.currency, name: (prov.business_name || 'Booking') + ' — booking', metadata: { kind: 'booking', booking_id: String(booking_id) },
      success_url: BACKEND_BASE + '/api/pay/confirm?kind=booking&acct=' + prov.stripe_account_id + '&ref=' + booking_id + '&sid={CHECKOUT_SESSION_ID}&to=' + encodeURIComponent(to),
      cancel_url: cancel_url || BOOKINGS_URL
    });
    res.json({ url: sess.url });
  } catch (e) { console.error('[pay/booking-checkout]', e); res.status(500).json({ error: 'Could not start payment' }); }
});

// Buy a facility package (credits granted on payment success).
app.post('/api/pay/buy-plan', async (req, res) => {
  try {
    const { member_id, provider_id, plan_id, success_url, cancel_url } = req.body || {};
    if (!member_id || !provider_id || !plan_id) return res.status(400).json({ error: 'Missing fields' });
    const { data: plan } = await supabase.from('provider_plans').select('id, name, price_aed').eq('id', plan_id).eq('provider_id', provider_id).maybeSingle();
    if (!plan) return res.status(404).json({ error: 'Plan not found' });
    const { data: prov } = await supabase.from('providers').select('stripe_account_id, payments_status, business_name, currency').eq('id', provider_id).maybeSingle();
    if (!prov || prov.payments_status !== 'connected' || !prov.stripe_account_id) return res.status(409).json({ error: 'Facility not accepting payments yet' });
    const amount = toMinorUnits(plan.price_aed, prov.currency);
    if (amount <= 0) return res.status(400).json({ error: 'Nothing to charge' });
    const to = success_url || BOOKINGS_URL;
    const sess = await connectedCheckout(prov.stripe_account_id, {
      amount_fils: amount, currency: prov.currency, name: (prov.business_name || 'Facility') + ' — ' + (plan.name || 'package'),
      metadata: { kind: 'plan', member_id: String(member_id), provider_id: String(provider_id), plan_id: String(plan_id) },
      success_url: BACKEND_BASE + '/api/pay/confirm?kind=plan&acct=' + prov.stripe_account_id + '&member=' + member_id + '&provider=' + provider_id + '&plan=' + plan_id + '&sid={CHECKOUT_SESSION_ID}&to=' + encodeURIComponent(to),
      cancel_url: cancel_url || BOOKINGS_URL
    });
    res.json({ url: sess.url });
  } catch (e) { console.error('[pay/buy-plan]', e); res.status(500).json({ error: 'Could not start payment' }); }
});

// Competition paid entry — charges the organizer's connected account (direct charge, zero fee). Member is
// enrolled as a PAID entrant on payment success (idempotent via comp_enroll_paid). Individual divisions only.
app.post('/api/pay/competition-entry', async (req, res) => {
  try {
    const { event_id, division_id, member_id, club_provider_id, success_url, cancel_url } = req.body || {};
    if (!event_id || !division_id || !member_id) return res.status(400).json({ error: 'Missing fields' });
    const { data: ev } = await supabase.from('comp_events').select('id, name, status, entry_fee, currency, organizer_provider_id').eq('id', event_id).maybeSingle();
    if (!ev) return res.status(404).json({ error: 'Competition not found' });
    if (!(ev.status === 'open' || ev.status === 'live')) return res.status(409).json({ error: 'Registration closed' });
    if (!(Number(ev.entry_fee) > 0)) return res.status(400).json({ error: 'This competition is free' });
    // A TEAM DIVISION CHARGES ONCE, FOR THE TEAM. The entrant IS the team, its
    // member_id is null and the captain pays, so the individual lookup below
    // would never find it and comp_enroll_paid could never settle it.
    const { data: dv } = await supabase.from('comp_divisions').select('id, team_size').eq('id', division_id).maybeSingle();
    const isTeam = !!dv && Number(dv.team_size || 1) > 1;
    let teamEntry = null;
    if (isTeam) {
      const { data: te } = await supabase.rpc('comp_team_entry_for', { p_event: event_id, p_division: division_id, p_member: member_id });
      if (!te) return res.status(409).json({ error: 'Create your team first, then pay for it' });
      if (te.status === 'paid') return res.json({ already_paid: true });
      teamEntry = te;
    } else {
      const { data: existing } = await supabase.from('comp_entrants').select('id, status').eq('event_id', event_id).eq('member_id', member_id).neq('status', 'withdrawn').maybeSingle();
      if (existing) return res.json({ already_paid: true });
    }
    if (!ev.organizer_provider_id) return res.status(409).json({ error: 'Organizer not accepting payments yet' });
    const { data: prov } = await supabase.from('providers').select('stripe_account_id, payments_status, business_name, currency').eq('id', ev.organizer_provider_id).maybeSingle();
    if (!prov || prov.payments_status !== 'connected' || !prov.stripe_account_id) return res.status(409).json({ error: 'Organizer not accepting payments yet' });
    const ccy = ev.currency || prov.currency || 'AED';
    const amount = toMinorUnits(ev.entry_fee, ccy);
    if (amount <= 0) return res.status(400).json({ error: 'Nothing to charge' });
    const to = success_url || ('https://app.findfitpeople.com/passport/competitions/' + event_id);
    const sess = await connectedCheckout(prov.stripe_account_id, {
      amount_fils: amount, currency: ccy,
      name: (ev.name || 'Competition') + ' — ' + (isTeam ? ((teamEntry && teamEntry.team_name) || 'team') + ' entry' : 'entry'),
      metadata: { kind: 'competition', event_id: String(event_id), division_id: String(division_id), member_id: String(member_id), club_provider_id: club_provider_id ? String(club_provider_id) : '', entry_kind: isTeam ? 'team' : 'individual' },
      success_url: BACKEND_BASE + '/api/pay/confirm?kind=competition&acct=' + prov.stripe_account_id + '&ev=' + event_id + '&div=' + division_id + '&member=' + member_id + (club_provider_id ? '&club=' + club_provider_id : '') + (isTeam ? '&team=1' : '') + '&sid={CHECKOUT_SESSION_ID}&to=' + encodeURIComponent(to),
      cancel_url: cancel_url || to
    });
    res.json({ url: sess.url });
  } catch (e) { console.error('[pay/competition-entry]', e); res.status(500).json({ error: 'Could not start payment' }); }
});

// Organizer invites a walk-in who is NOT yet on FFP: creates an 'invited' entrant + emails a join+register link.
// v198. Auth: the organizer's own refresh token; must own the event.
// Public display info for a competition claim token (shown on the /visit claim banner, pre-sign-in)
app.get('/api/comp/claim-info', async (req, res) => {
  try {
    const ct = String((req.query && req.query.ct) || '').trim();
    if (!ct) return res.status(400).json({ error: 'missing' });
    const { data, error } = await supabase.rpc('comp_entry_claim_info', { p_token: ct });
    if (error || !data) return res.json({ ok: false });
    res.json({ ok: true, info: data });
  } catch (e) { console.error('[comp/claim-info]', e); res.status(500).json({ ok: false }); }
});

app.post('/api/comp/invite-athlete', async (req, res) => {
  try {
    const v = verifyRefreshToken((req.body && req.body.refresh) || '');
    if (!v) return res.status(401).json({ error: 'auth' });
    const ownerId = v.memberId;
    const { event_id, division_id, name, email } = req.body || {};
    const em = String(email || '').trim().toLowerCase();
    const nm = String(name || '').trim();
    if (!event_id || !division_id || !nm || !em || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) {
      return res.status(400).json({ error: 'Enter a name and a valid email' });
    }
    const { data: ev } = await supabase.from('comp_events').select('id, name, created_by, city, organizer_provider_id').eq('id', event_id).maybeSingle();
    if (!ev) return res.status(404).json({ error: 'Competition not found' });
    if (ev.created_by !== ownerId) return res.status(403).json({ error: 'Not your competition' });
    const { data: dv } = await supabase.from('comp_divisions').select('id, team_size, name').eq('id', division_id).eq('event_id', event_id).maybeSingle();
    if (!dv) return res.status(400).json({ error: 'Bad division' });

    // Already on FFP? Link the existing account instead of inviting.
    const { data: existingMember } = await supabase.from('members').select('id').ilike('email', em).maybeSingle();
    // Already an entry (member or prior invite) for this event + email?
    let already = false;
    if (existingMember) {
      const { data: e1 } = await supabase.from('comp_entrants').select('id').eq('event_id', event_id).eq('member_id', existingMember.id).neq('status', 'withdrawn').maybeSingle();
      if (e1) already = true;
    }
    if (!already) {
      const { data: e2 } = await supabase.from('comp_entrants').select('id').eq('event_id', event_id).ilike('invite_email', em).neq('status', 'withdrawn').maybeSingle();
      if (e2) already = true;
    }
    if (already) return res.json({ ok: true, already: true });

    const kind = (Number(dv.team_size) > 1) ? 'team' : 'individual';
    const { data: maxRow } = await supabase.from('comp_entrants').select('athlete_no').eq('event_id', event_id).order('athlete_no', { ascending: false }).limit(1).maybeSingle();
    const nextNo = (maxRow && maxRow.athlete_no ? maxRow.athlete_no : 0) + 1;

    // Claim token — only for genuinely-new invites (existing members are linked directly, no email/referral).
    // The token lets the invitee attach this entry to WHATEVER FFP account they sign into, so a person with
    // multiple email addresses can never be doubled up into a second account.
    const claimToken = existingMember ? null : require('crypto').randomUUID();
    const row = {
      event_id: event_id, division_id: division_id, kind: kind,
      team_name: nm, athlete_no: nextNo, status: 'invited',
      invite_email: em, member_id: existingMember ? existingMember.id : null,
      claim_token: claimToken
    };
    const { data: ins, error: insErr } = await supabase.from('comp_entrants').insert(row).select('id').maybeSingle();
    if (insErr) { console.error('[comp/invite-athlete] insert', insErr); return res.status(500).json({ error: 'Could not add entry' }); }

    // Email the invite (join FFP + register). Skip if they already have an account (they're linked already → NO referral, per rule).
    if (!existingMember) {
      try {
        // Always route through the /visit web landing (not the install-gated app) carrying the CLAIM TOKEN, so the
        // invitee can attach this entry to whatever FFP account they sign into (existing OR new) — no double-ups.
        // The organiser's VENUE funnel (10% referral) rides too when the event has an organiser provider (gated on
        // claimed + verified inside /visit); referral only applies to genuinely-new accounts, not existing sign-ins.
        const signup = 'https://findfitpeople.com/visit?ct=' + encodeURIComponent(claimToken) +
          '&email=' + encodeURIComponent(em) +
          (ev.organizer_provider_id ? '&venue=' + encodeURIComponent(ev.organizer_provider_id) : '');
        const evName = ev.name || 'a competition';
        const body =
          '<p style="margin:0 0 14px">You\'ve been entered into <b>' + escapeHtml(evName) + '</b>' + (dv.name ? ' (' + escapeHtml(dv.name) + ')' : '') + ' on Find Fit People.</p>' +
          '<p style="margin:0 0 14px">Claim your spot to see your athlete profile and follow the live leaderboard. <b>Already on FFP?</b> Just sign in with your existing account to claim it — no need to make a new one.</p>' +
          '<p style="margin:22px 0"><a href="' + signup + '" style="background:#f2a900;color:#3a2600;font-weight:800;text-decoration:none;padding:13px 22px;border-radius:10px;display:inline-block">Claim my spot</a></p>' +
          '<p style="margin:0;color:#5b6b75;font-size:13px">New to FFP? Signing up takes a minute and it\'s free.</p>';
        await mailer.sendMail({ from: MAIL_FROM, to: em, subject: 'You\'re entered: ' + evName + ' — join Find Fit People', html: brandEmail('You\'re entered', body) });
      } catch (mailErr) { console.error('[comp/invite-athlete] mail', mailErr); }
    }
    res.json({ ok: true, entrant_id: ins ? ins.id : null, linked: !!existingMember, invited: !existingMember });
  } catch (e) { console.error('[comp/invite-athlete]', e); res.status(500).json({ error: 'Could not send invite' }); }
});

// v208: Email a squad-player invite for a league/tournament. The roster row itself is recorded by the
// caller via the lt_squad_invite RPC (records + links if a member with that email already exists); this
// endpoint just SENDS the join email for genuinely-new people. On signup, the _lt_squad_claim_by_email
// trigger auto-attaches their squad row(s) to whatever account they create with that email.
app.post('/api/lt/squad-invite', async (req, res) => {
  try {
    const v = verifyRefreshToken((req.body && req.body.refresh) || '');
    if (!v) return res.status(401).json({ error: 'auth' });
    const memberId = v.memberId;
    const scope = String((req.body && req.body.scope) || '').trim();
    const eventId = (req.body && req.body.event_id) || null;
    const nm = String((req.body && req.body.name) || '').trim();
    const em = String((req.body && req.body.email) || '').trim().toLowerCase();
    if (scope !== 'league' && scope !== 'tourn') return res.status(400).json({ error: 'Bad scope' });
    if (!eventId || !em || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) return res.status(400).json({ error: 'Enter a valid email' });

    // Caller must own the event OR be a scorer for it.
    const { data: canManage } = await supabase.rpc('_lt_can_manage', { p_scope: scope, p_event: eventId, p_member: memberId });
    if (!canManage) return res.status(403).json({ error: 'Not allowed' });

    const tbl = scope === 'league' ? 'league_events' : 'tourn_events';
    const { data: ev } = await supabase.from(tbl).select('id, name, organizer_provider_id').eq('id', eventId).maybeSingle();
    if (!ev) return res.status(404).json({ error: 'Event not found' });

    // Already on FFP? They're linked directly by the RPC/trigger — no email needed.
    const { data: existingMember } = await supabase.from('members').select('id').ilike('email', em).maybeSingle();
    if (existingMember) return res.json({ ok: true, linked: true });

    try {
      // Route through the /visit web landing carrying the email so the roster row auto-attaches on signup
      // (via the _lt_squad_claim_by_email trigger). The organiser's venue funnel rides when present.
      const kind = scope === 'league' ? 'league' : 'tournament';
      const link = 'https://findfitpeople.com/visit?email=' + encodeURIComponent(em) +
        (ev.organizer_provider_id ? '&venue=' + encodeURIComponent(ev.organizer_provider_id) : '');
      const evName = ev.name || ('a ' + kind);
      const who = nm ? (escapeHtml(nm) + ', you') : 'You';
      const body =
        '<p style="margin:0 0 14px">' + who + '\'ve been added to a squad for <b>' + escapeHtml(evName) + '</b> on Find Fit People.</p>' +
        '<p style="margin:0 0 14px">Join FFP to appear in the line-up and follow your team\'s scores live. <b>Already on FFP?</b> Just sign in with this email and you\'ll be added automatically.</p>' +
        '<p style="margin:22px 0"><a href="' + link + '" style="background:#f2a900;color:#3a2600;font-weight:800;text-decoration:none;padding:13px 22px;border-radius:10px;display:inline-block">Join Find Fit People</a></p>' +
        '<p style="margin:0;color:#5b6b75;font-size:13px">New to FFP? Signing up takes a minute and it\'s free.</p>';
      await mailer.sendMail({ from: MAIL_FROM, to: em, subject: 'You\'re in the squad: ' + evName + ' — join Find Fit People', html: brandEmail('You\'re in the squad', body) });
    } catch (mailErr) { console.error('[lt/squad-invite] mail', mailErr); }
    res.json({ ok: true, invited: true });
  } catch (e) { console.error('[lt/squad-invite]', e); res.status(500).json({ error: 'Could not send invite' }); }
});

// v211: Competitions BULK athlete import — the entrants are inserted by the owner-gated comp_entrants_bulk
// RPC (called with the organiser's own JWT); this endpoint only EMAILS the genuinely-new invitees (those
// with a claim_token). Existing members were linked directly by the RPC (no email). Same claim-token +
// /visit flow as /api/comp/invite-athlete, so an invitee attaches to whatever account they sign into.
app.post('/api/comp/bulk-athletes', async (req, res) => {
  try {
    const v = verifyRefreshToken((req.body && req.body.refresh) || '');
    if (!v) return res.status(401).json({ error: 'auth' });
    const ownerId = v.memberId;
    const { event_id } = req.body || {};
    const invites = Array.isArray(req.body && req.body.invites) ? req.body.invites : [];
    if (!event_id) return res.status(400).json({ error: 'Missing event' });
    const { data: ev } = await supabase.from('comp_events').select('id,name,created_by,organizer_provider_id').eq('id', event_id).maybeSingle();
    if (!ev) return res.status(404).json({ error: 'Competition not found' });
    if (ev.created_by !== ownerId) return res.status(403).json({ error: 'Not your competition' });
    let sent = 0;
    for (const it of invites.slice(0, 500)) {
      const em = String((it && it.email) || '').trim().toLowerCase();
      const ct = String((it && it.claim_token) || '').trim();
      const nm = String((it && it.name) || '').trim();
      if (!em || !ct || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) continue;
      try {
        const signup = 'https://findfitpeople.com/visit?ct=' + encodeURIComponent(ct) + '&email=' + encodeURIComponent(em) + (ev.organizer_provider_id ? '&venue=' + encodeURIComponent(ev.organizer_provider_id) : '');
        const evName = ev.name || 'a competition';
        const who = nm ? (escapeHtml(nm) + ', you') : 'You';
        const body =
          '<p style="margin:0 0 14px">' + who + '\'ve been entered into <b>' + escapeHtml(evName) + '</b> on Find Fit People.</p>' +
          '<p style="margin:0 0 14px">Claim your spot to see your athlete profile and follow the live leaderboard. <b>Already on FFP?</b> Just sign in with your existing account to claim it.</p>' +
          '<p style="margin:22px 0"><a href="' + signup + '" style="background:#f2a900;color:#3a2600;font-weight:800;text-decoration:none;padding:13px 22px;border-radius:10px;display:inline-block">Claim my spot</a></p>' +
          '<p style="margin:0;color:#5b6b75;font-size:13px">New to FFP? Signing up takes a minute and it\'s free.</p>';
        await mailer.sendMail({ from: MAIL_FROM, to: em, subject: 'You\'re entered: ' + evName + ' — join Find Fit People', html: brandEmail('You\'re entered', body) });
        sent++;
      } catch (mailErr) { console.error('[comp/bulk-athletes] mail', mailErr); }
    }
    res.json({ ok: true, sent: sent });
  } catch (e) { console.error('[comp/bulk-athletes]', e); res.status(500).json({ error: 'Could not send invites' }); }
});

// v211: Leagues/Tournaments BULK athlete/player import — entrants inserted by the owner-gated
// lt_entrants_bulk RPC (organiser JWT); this endpoint EMAILS the genuinely-new invitees. On signup the
// _lt_entrant_claim_by_email trigger attaches their entry to whatever account uses that email.
app.post('/api/lt/bulk-athletes', async (req, res) => {
  try {
    const v = verifyRefreshToken((req.body && req.body.refresh) || '');
    if (!v) return res.status(401).json({ error: 'auth' });
    const memberId = v.memberId;
    const scope = String((req.body && req.body.scope) || '').trim();
    const eventId = (req.body && req.body.event_id) || null;
    const invites = Array.isArray(req.body && req.body.invites) ? req.body.invites : [];
    if (scope !== 'league' && scope !== 'tourn') return res.status(400).json({ error: 'Bad scope' });
    if (!eventId) return res.status(400).json({ error: 'Missing event' });
    const { data: canManage } = await supabase.rpc('_lt_can_manage', { p_scope: scope, p_event: eventId, p_member: memberId });
    if (!canManage) return res.status(403).json({ error: 'Not allowed' });
    const tbl = scope === 'league' ? 'league_events' : 'tourn_events';
    const { data: ev } = await supabase.from(tbl).select('id,name,organizer_provider_id').eq('id', eventId).maybeSingle();
    if (!ev) return res.status(404).json({ error: 'Event not found' });
    const kind = scope === 'league' ? 'league' : 'tournament';
    const isSquad = !!(req.body && req.body.squad);   // bulk into a team's squad vs individual entrants
    let sent = 0;
    for (const it of invites.slice(0, 500)) {
      const em = String((it && it.email) || '').trim().toLowerCase();
      const nm = String((it && it.name) || '').trim();
      if (!em || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) continue;
      try {
        const link = 'https://findfitpeople.com/visit?email=' + encodeURIComponent(em) + (ev.organizer_provider_id ? '&venue=' + encodeURIComponent(ev.organizer_provider_id) : '');
        const evName = ev.name || ('a ' + kind);
        const who = nm ? (escapeHtml(nm) + ', you') : 'You';
        const lead = isSquad
          ? (who + '\'ve been added to a squad for <b>' + escapeHtml(evName) + '</b> on Find Fit People.')
          : (who + '\'ve been entered into <b>' + escapeHtml(evName) + '</b> on Find Fit People.');
        const line2 = isSquad
          ? 'Join FFP to appear in the line-up and follow your team\'s scores live. <b>Already on FFP?</b> Just sign in with this email and you\'ll be added automatically.'
          : 'Join FFP to see the fixtures, follow the live scores and your standings. <b>Already on FFP?</b> Just sign in with this email and you\'ll be added automatically.';
        const heading = isSquad ? 'You\'re in the squad' : 'You\'re entered';
        const subject = (isSquad ? 'You\'re in the squad: ' : 'You\'re entered: ') + evName + ' — join Find Fit People';
        const body =
          '<p style="margin:0 0 14px">' + lead + '</p>' +
          '<p style="margin:0 0 14px">' + line2 + '</p>' +
          '<p style="margin:22px 0"><a href="' + link + '" style="background:#f2a900;color:#3a2600;font-weight:800;text-decoration:none;padding:13px 22px;border-radius:10px;display:inline-block">Join Find Fit People</a></p>' +
          '<p style="margin:0;color:#5b6b75;font-size:13px">New to FFP? Signing up takes a minute and it\'s free.</p>';
        await mailer.sendMail({ from: MAIL_FROM, to: em, subject: subject, html: brandEmail(heading, body) });
        sent++;
      } catch (mailErr) { console.error('[lt/bulk-athletes] mail', mailErr); }
    }
    res.json({ ok: true, sent: sent });
  } catch (e) { console.error('[lt/bulk-athletes]', e); res.status(500).json({ error: 'Could not send invites' }); }
});

// v210: Personal Scorer — invite a GUEST (non-FFP player from a member's own match) to join FFP.
// Any authed member can invite a guest they played with. On signup the _pmatch_claim_by_email trigger
// attaches the guest's match player rows to their new account. Existing members are linked directly (no email).
app.post('/api/scorer/invite-guest', async (req, res) => {
  try {
    const v = verifyRefreshToken((req.body && req.body.refresh) || '');
    if (!v) return res.status(401).json({ error: 'auth' });
    const nm = String((req.body && req.body.name) || '').trim();
    const em = String((req.body && req.body.email) || '').trim().toLowerCase();
    const sport = String((req.body && req.body.sport) || '').trim();
    if (!em || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) return res.status(400).json({ error: 'Enter a valid email' });
    // Already on FFP? Trigger/link handles it — no email.
    const { data: existingMember } = await supabase.from('members').select('id').ilike('email', em).maybeSingle();
    if (existingMember) return res.json({ ok: true, linked: true });
    try {
      const { data: me } = await supabase.from('members').select('full_name, referral_code').eq('id', v.memberId).maybeSingle();
      const inviter = (me && me.full_name) ? me.full_name : 'A friend';
      const ref = (me && me.referral_code) ? me.referral_code : '';
      const link = 'https://findfitpeople.com/visit?email=' + encodeURIComponent(em) + (ref ? '&ref=' + encodeURIComponent(ref) : '');
      const sportLabel = sport ? (sport.charAt(0).toUpperCase() + sport.slice(1)) : 'a match';
      const who = nm ? (escapeHtml(nm) + ', ') : '';
      const body =
        '<p style="margin:0 0 14px">' + who + escapeHtml(inviter) + ' scored your ' + escapeHtml(sportLabel) + ' match on Find Fit People and added you as a player.</p>' +
        '<p style="margin:0 0 14px">Join FFP to see the result, keep your head-to-head record, and score your own matches. Sign up with this email and your match is waiting for you.</p>' +
        '<p style="margin:22px 0"><a href="' + link + '" style="background:#f2a900;color:#3a2600;font-weight:800;text-decoration:none;padding:13px 22px;border-radius:10px;display:inline-block">Join Find Fit People</a></p>' +
        '<p style="margin:0;color:#5b6b75;font-size:13px">It\'s free and takes a minute.</p>';
      await mailer.sendMail({ from: MAIL_FROM, to: em, subject: inviter + ' added you to a match on Find Fit People', html: brandEmail('You\'re in the match', body) });
    } catch (mailErr) { console.error('[scorer/invite-guest] mail', mailErr); }
    res.json({ ok: true, invited: true });
  } catch (e) { console.error('[scorer/invite-guest]', e); res.status(500).json({ error: 'Could not send invite' }); }
});

// Buy a pro package (credits granted on payment success).
app.post('/api/pay/buy-pro-package', async (req, res) => {
  try {
    const { member_id, professional_id, package_id, success_url, cancel_url } = req.body || {};
    if (!member_id || !professional_id || !package_id) return res.status(400).json({ error: 'Missing fields' });
    const { data: pk } = await supabase.from('pro_packages').select('id, name, price_aed').eq('id', package_id).eq('professional_id', professional_id).maybeSingle();
    if (!pk) return res.status(404).json({ error: 'Package not found' });
    const { data: pro } = await supabase.from('professionals').select('stripe_account_id, payments_status, display_name, currency').eq('id', professional_id).maybeSingle();
    if (!pro || pro.payments_status !== 'connected' || !pro.stripe_account_id) return res.status(409).json({ error: 'Pro not accepting payments yet' });
    const amount = toMinorUnits(pk.price_aed, pro.currency);
    if (amount <= 0) return res.status(400).json({ error: 'Nothing to charge' });
    const to = success_url || BOOKINGS_URL;
    const sess = await connectedCheckout(pro.stripe_account_id, {
      amount_fils: amount, currency: pro.currency, name: (pro.display_name || 'Coach') + ' — ' + (pk.name || 'package'),
      metadata: { kind: 'pro_package', member_id: String(member_id), professional_id: String(professional_id), package_id: String(package_id) },
      success_url: BACKEND_BASE + '/api/pay/confirm?kind=pro_package&acct=' + pro.stripe_account_id + '&member=' + member_id + '&pro=' + professional_id + '&package=' + package_id + '&sid={CHECKOUT_SESSION_ID}&to=' + encodeURIComponent(to),
      cancel_url: cancel_url || BOOKINGS_URL
    });
    res.json({ url: sess.url });
  } catch (e) { console.error('[pay/buy-pro-package]', e); res.status(500).json({ error: 'Could not start payment' }); }
});

// v98: Ad-hoc INVOICE pay-link — lets a pro's client pay a pending invoice online by card on the pro's
// connected account (direct charge, zero fee). 409 if the pro isn't Stripe-connected → caller omits the link.
app.post('/api/pay/invoice-checkout', async (req, res) => {
  try {
    const { payment_id, success_url, cancel_url } = req.body || {};
    if (!payment_id) return res.status(400).json({ error: 'Missing payment_id' });
    const { data: inv } = await supabase.from('pro_payments').select('id, professional_id, description, amount_aed, status').eq('id', payment_id).maybeSingle();
    if (!inv) return res.status(404).json({ error: 'Invoice not found' });
    if (inv.status === 'paid') return res.json({ already_paid: true });
    const { data: pro } = await supabase.from('professionals').select('stripe_account_id, payments_status, display_name, currency').eq('id', inv.professional_id).maybeSingle();
    if (!pro || pro.payments_status !== 'connected' || !pro.stripe_account_id) return res.status(409).json({ error: 'Pro not accepting online payments yet' });
    const amount = toMinorUnits(inv.amount_aed, pro.currency);
    if (amount <= 0) return res.status(400).json({ error: 'Nothing to charge' });
    const to = success_url || BOOKINGS_URL;
    const sess = await connectedCheckout(pro.stripe_account_id, {
      amount_fils: amount, currency: pro.currency, name: (inv.description || 'Invoice') + (pro.display_name ? ' — ' + pro.display_name : ''),
      metadata: { kind: 'invoice', invoice_id: String(payment_id) },
      success_url: BACKEND_BASE + '/api/pay/confirm?kind=invoice&acct=' + pro.stripe_account_id + '&ref=' + payment_id + '&sid={CHECKOUT_SESSION_ID}&to=' + encodeURIComponent(to),
      cancel_url: cancel_url || BOOKINGS_URL
    });
    res.json({ url: sess.url });
  } catch (e) { console.error('[pay/invoice-checkout]', e); res.status(500).json({ error: 'Could not start payment' }); }
});

// Stripe returns here after a successful Checkout. Retrieve the session ON the connected account, and if paid,
// finalise idempotently, then bounce to the booking site. (Webhook below is a backup for the same finalise.)
app.get('/api/pay/confirm', async (req, res) => {
  const q = req.query || {};
  const to = q.to ? decodeURIComponent(q.to) : BOOKINGS_URL;
  const fail = () => res.redirect(withFlag(to, 'error'));
  try {
    if (!q.acct || !q.sid) return fail();
    const sess = await stripe.checkout.sessions.retrieve(q.sid, { stripeAccount: q.acct });
    if (!sess || sess.payment_status !== 'paid') return fail();
    const intent = (typeof sess.payment_intent === 'string') ? sess.payment_intent : (sess.payment_intent && sess.payment_intent.id) || null;
    await finalisePaidCheckout(q.kind, q, sess, intent);
    return res.redirect(withFlag(to, 'ok'));
  } catch (e) { console.error('[pay/confirm]', e); return fail(); }
});

// Shared finaliser (used by confirm + the webhook). Idempotent.
async function finalisePaidCheckout(kind, p, sess, intent) {
  if (kind === 'session' || kind === 'pro_session' || kind === 'booking') {
    const bid = p.ref || p.booking_id;
    // Idempotent: confirm + webhook both call this. Only finalise + notify on the first transition to paid.
    const { data: bk } = await supabase.from('bookings')
      .select('id, member_id, payment_status, currency, total_aed, scheduled_at, provider_id').eq('id', bid).maybeSingle();
    if (!bk || bk.payment_status === 'paid') return;
    await supabase.rpc('mark_booking_paid', { p_booking: bid, p_payment_intent: intent, p_charge: null });
    // v96: Passport owns the "payment confirmed" message (it owns the confirmation event) — fires once here.
    try {
      await notifyMember(bk.member_id, {
        title: 'Payment confirmed',
        body: 'Your booking is confirmed and paid — ' + (bk.currency || 'AED') + ' ' + Number(bk.total_aed || 0).toLocaleString() + '.',
        icon: 'check_circle', link: '/ffp-member-dashboard.html'
      });
    } catch (e) {}
    // v124: PAID bookings finalise here, so Passport adds them to the member's Google Calendar (best-effort,
    // idempotent by booking_id). Free/credit/held bookings are added by the booking site via /api/calendar/add-event.
    try {
      if (bk.scheduled_at) {
        let title = 'FFP booking', tz = 'Asia/Dubai';
        if (bk.provider_id) {
          const { data: pr } = await supabase.from('providers').select('business_name, timezone').eq('id', bk.provider_id).maybeSingle();
          if (pr) { title = (pr.business_name || 'FFP') + ' — session'; tz = pr.timezone || tz; }
        }
        await gcalAddEvent(bk.member_id, { summary: title, start: new Date(bk.scheduled_at).toISOString(), tz: tz, description: 'Booked via Find Fit People' }, 'booking:' + bid);
      }
    } catch (e) {}
  } else if (kind === 'plan') {
    const { data: ex } = await supabase.from('provider_member_plans').select('id').eq('stripe_session_id', sess.id).maybeSingle();
    if (!ex) {
      const { data: g } = await supabase.rpc('grant_member_plan', { p_member: p.member || p.member_id, p_provider: p.provider || p.provider_id, p_plan: p.plan || p.plan_id });
      if (g && g.member_plan_id) await supabase.from('provider_member_plans').update({ stripe_session_id: sess.id }).eq('id', g.member_plan_id);
      try { await notifyMember(p.member || p.member_id, { title: 'Membership active', body: 'Your package is paid — your credits are ready to book.', icon: 'redeem', link: '/ffp-member-dashboard.html' }); } catch (e) {}
    }
  } else if (kind === 'pro_package') {
    const { data: ex } = await supabase.from('pro_client_packages').select('id').eq('stripe_session_id', sess.id).maybeSingle();
    if (!ex) {
      const { data: g } = await supabase.rpc('grant_pro_package', { p_member: p.member || p.member_id, p_professional: p.pro || p.professional_id, p_package: p.package || p.package_id });
      if (g && g.client_package_id) await supabase.from('pro_client_packages').update({ stripe_session_id: sess.id }).eq('id', g.client_package_id);
      try { await notifyMember(p.member || p.member_id, { title: 'Package active', body: 'Your package is paid — your credits are ready to book.', icon: 'redeem', link: '/ffp-member-dashboard.html' }); } catch (e) {}
    }
  } else if (kind === 'competition') {
    // Enroll the member as a PAID entrant (idempotent). Prefer session metadata; fall back to query params.
    const md = (sess && sess.metadata) || {};
    const evId = md.event_id || p.ev || p.event_id;
    const divId = md.division_id || p.div || p.division_id;
    const memId = md.member_id || p.member || p.member_id;
    const clubId = md.club_provider_id || p.club || null;
    // a team entry settles against the TEAM entrant, not the captain
    const isTeam = String(md.entry_kind || '') === 'team' || String(p.team || '') === '1';
    if (evId && divId && memId) {
      const { data: en } = isTeam
        ? await supabase.rpc('comp_enroll_paid_team', { p_event: evId, p_division: divId, p_member: memId, p_club: clubId || null })
        : await supabase.rpc('comp_enroll_paid', { p_event: evId, p_division: divId, p_member: memId, p_club: clubId || null });
      if (en && en.ok && !en.already) {
        try { await notifyMember(memId, { title: isTeam ? 'Your team is entered' : 'You\'re entered', body: isTeam ? 'Your team entry is paid and confirmed.' : 'Your competition entry is paid and confirmed.', icon: 'emoji_events', link: '/passport/competitions/' + evId }); } catch (e) {}
      }
    }
  } else if (kind === 'invoice') {
    const invId = p.ref || p.invoice_id;
    const { data: row } = await supabase.from('pro_payments').select('id, status').eq('id', invId).maybeSingle();
    if (row && row.status !== 'paid') {
      await supabase.from('pro_payments').update({ status: 'paid', method: 'online', paid_on: new Date().toISOString().slice(0,10), updated_at: new Date().toISOString() }).eq('id', invId);
    }
  }
}

// ── v96: REFUND (gap #3). cancel_booking (member-gated RPC) computes refund_pct + refunded_aed and marks the
// booking cancelled/refunded; this endpoint moves the money on the SAME connected account the charge was on
// (direct-charge refund). Idempotent via Stripe idempotency key. FFP holds no funds, takes no fee on the refund.
app.post('/api/pay/refund', async (req, res) => {
  try {
    const { booking_id } = req.body || {};
    if (!booking_id) return res.status(400).json({ error: 'Missing booking_id' });
    const { data: bk } = await supabase.from('bookings')
      .select('id, provider_id, item_type, item_id, status, payment_status, refunded_aed, payment_ref, currency, stripe_payment_intent_id, stripe_charge_id')
      .eq('id', booking_id).maybeSingle();
    if (!bk) return res.status(404).json({ error: 'Booking not found' });
    if (bk.status !== 'cancelled') return res.status(409).json({ error: 'Booking is not cancelled — call cancel_booking first' });
    if (!['refunded', 'partially_refunded'].includes(bk.payment_status)) {
      return res.json({ ok: true, refunded: 0, note: 'No refund due per the cancellation policy' });
    }
    const amtFils = toMinorUnits(bk.refunded_aed, bk.currency);
    if (!amtFils || amtFils <= 0) return res.json({ ok: true, refunded: 0, note: 'No refund amount' });
    if (!bk.stripe_payment_intent_id && !bk.stripe_charge_id) {
      return res.status(409).json({ error: 'No Stripe charge on this booking (credit or unpaid) — nothing to refund' });
    }
    // Resolve the connected account: facility via provider_id, pro via item_id -> pro_slots.professional_id.
    let acctId = null;
    if (bk.item_type === 'professional_session') {
      const { data: slot } = await supabase.from('pro_slots').select('professional_id').eq('id', bk.item_id).maybeSingle();
      if (slot) { const { data: pro } = await supabase.from('professionals').select('stripe_account_id').eq('id', slot.professional_id).maybeSingle(); acctId = pro && pro.stripe_account_id; }
    } else if (bk.provider_id) {
      const { data: prov } = await supabase.from('providers').select('stripe_account_id').eq('id', bk.provider_id).maybeSingle();
      acctId = prov && prov.stripe_account_id;
    }
    if (!acctId) return res.status(409).json({ error: 'No connected Stripe account for this booking' });
    const args = { amount: amtFils };
    if (bk.stripe_payment_intent_id) args.payment_intent = bk.stripe_payment_intent_id; else args.charge = bk.stripe_charge_id;
    const refund = await stripe.refunds.create(args, { stripeAccount: acctId, idempotencyKey: 'refund_' + booking_id });
    await supabase.from('bookings').update({ payment_ref: (bk.payment_ref ? bk.payment_ref + ';' : '') + 'refund:' + refund.id }).eq('id', booking_id);
    return res.json({ ok: true, refunded: Number(bk.refunded_aed || 0), currency: bk.currency || 'AED', refund_id: refund.id, status: refund.status });
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
});

// ── v74: MEMBER IMAGE UPLOAD (proper, server-validated) ──────────────────────────────────────
// Members reach Supabase as the `anon` role (custom FFP JWT + anon key), so they can't write Storage
// under owner-scoped RLS. Instead of opening the bucket to anon/public, the browser POSTs the image
// here with the member's long-lived refresh token; we verify it → member id, then upload with the
// SERVICE key into the member's own folder. Storage write policies stay LOCKED (anon/public removed).
// Bucket allowlist + size cap guard abuse. Providers/admins keep uploading directly (real auth session).
const UPLOAD_BUCKETS = { 'quest-images': true, 'activity-photos': true };
app.post('/api/storage/upload', async (req, res) => {
  try {
    const { refresh, bucket, key, data } = req.body || {};
    const v = refresh ? verifyRefreshToken(refresh) : null;
    if (!v) return res.status(401).json({ error: 'Not signed in' });
    if (!UPLOAD_BUCKETS[bucket]) return res.status(400).json({ error: 'Bucket not allowed' });
    if (!data) return res.status(400).json({ error: 'No image data' });
    const b64 = String(data).replace(/^data:[^;]+;base64,/, '');
    const buf = Buffer.from(b64, 'base64');
    if (!buf.length) return res.status(400).json({ error: 'Empty image' });
    if (buf.length > 5 * 1024 * 1024) return res.status(413).json({ error: 'Image too large' });
    const safeKey = String(key || ('img-' + Date.now())).replace(/[^a-zA-Z0-9._-]/g, '_');
    const path = v.memberId + '/' + safeKey + '.jpg';
    const up = await supabase.storage.from(bucket).upload(path, buf, { contentType: 'image/jpeg', upsert: true, cacheControl: '3600' });
    if (up.error) return res.status(500).json({ error: up.error.message });
    const pub = supabase.storage.from(bucket).getPublicUrl(path);
    const url = (pub && pub.data && pub.data.publicUrl) || null;
    return res.json({ success: true, url: url ? (url + '?v=' + Date.now()) : null });
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
});
// v76: Partner WELCOME email — sent on instant self-signup (account is already live + signed in).
// Informational only: what they can do now. No verify link / no gate.
async function sendProviderWelcomeEmail(email, businessName, contactName, loginUrl) {
  const gold = 'display:inline-block;background:#FFCC00;color:#082335;text-decoration:none;font-weight:800;font-size:14px;padding:14px 34px;border-radius:5px;';
  const body = '<p style="font-size:18px;color:#12232f;font-weight:800;margin:0 0 12px;">Welcome to Find Fit People, ' + escapeHtml(contactName || businessName || 'there') + '.</p>'
    + '<p style="margin:0 0 12px;">Your partner account for <strong style="color:#12232f;">' + escapeHtml(businessName || '') + '</strong> is live. From your FFP Partner dashboard you can:</p>'
    + '<ul style="margin:0 0 18px;padding-left:18px;line-height:1.8;">'
    + '<li><strong style="color:#12232f;">List what you run</strong>: experiences, classes, events and trips on <a href="https://www.findfitpeople.com" style="color:#1980AD;">findfitpeople.com</a>.</li>'
    + '<li><strong style="color:#12232f;">Run competitions</strong>: leagues, tournaments and challenges.</li>'
    + '<li><strong style="color:#12232f;">Create quests</strong> for your venue.</li></ul>'
    + '<div style="text-align:center;margin:24px 0 20px;"><a href="' + loginUrl + '" style="' + gold + '">Open my dashboard</a></div>'
    + '<p style="margin:0;font-size:13px;color:#8a99a8;">Next time, sign in at ' + escapeHtml(loginUrl) + ' with this email and we will send you a 6-digit code. If you did not create this account, email providers@findfitpeople.com.</p>';
  await mailer.sendMail({ from: MAIL_FROM, to: email, subject: 'Welcome to Find Fit People: your partner account is ready', html: brandEmail('Partner account', body) });
}
async function sendProviderVerifyEmail(email, businessName, contactName, verifyUrl) {
  const gold = 'display:inline-block;background:#FFCC00;color:#082335;text-decoration:none;font-weight:800;font-size:14px;padding:14px 34px;border-radius:5px;';
  const body = '<p style="font-size:18px;color:#12232f;font-weight:800;margin:0 0 12px;">Welcome, ' + escapeHtml(contactName || businessName || 'there') + '.</p>'
    + '<p style="margin:0 0 12px;">Your partner account for <strong style="color:#12232f;">' + escapeHtml(businessName || '') + '</strong> is ready. Confirm your email to switch it on.</p>'
    + '<p style="margin:0 0 8px;">You can build events, experiences and challenges straight away. They stay private until our team approves them to go live.</p>'
    + '<div style="text-align:center;margin:24px 0 20px;"><a href="' + verifyUrl + '" style="' + gold + '">Confirm email</a></div>'
    + '<p style="margin:0;font-size:13px;color:#8a99a8;">After confirming, enter your email on the sign-in page and we will send you a 6-digit code. If you did not ask for this, you can ignore this email.</p>';
  await mailer.sendMail({ from: MAIL_FROM, to: email, subject: 'Confirm your Find Fit People partner account', html: brandEmail('Partner account', body) });
}

// ── v62: MEET & MOVE lifecycle emails (brandEmail wrapper, no emojis) ──────────
function mtgWhen(iso) {
  try { return new Date(iso).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: true, timeZone: 'Asia/Dubai' }); }
  catch (e) { return iso || ''; }
}
function mtgDetailBlock(m) {
  var loc = [m.venue, m.city].filter(Boolean).join(', ');
  var maps = m.maps_url ? ('<div style="margin-top:8px;"><a href="' + m.maps_url + '" style="color:#2ba8e0;font-weight:700;text-decoration:none;font-size:13px;">Open in Maps</a></div>') : '';
  return '<table role="presentation" width="100%" style="background:#f7fafc;border:1px solid #e7eef4;border-radius:12px;margin:4px 0 18px;"><tr><td style="padding:16px 18px;">'
    + '<div style="font-size:17px;font-weight:800;color:#0f2c47;">' + escapeHtml(m.title || m.sport || 'Meet-up') + '</div>'
    + (m.sport ? ('<div style="font-size:12px;color:#8196a6;font-weight:700;text-transform:uppercase;letter-spacing:.6px;margin-top:3px;">' + escapeHtml(m.sport) + '</div>') : '')
    + '<div style="font-size:14px;color:#44586a;margin-top:10px;"><strong style="color:#0f2c47;">When:</strong> ' + escapeHtml(mtgWhen(m.meets_at)) + '</div>'
    + (loc ? ('<div style="font-size:14px;color:#44586a;margin-top:4px;"><strong style="color:#0f2c47;">Where:</strong> ' + escapeHtml(loc) + '</div>') : '')
    + maps
    + '</td></tr></table>';
}
function mtgCta(label) {
  return '<table role="presentation" cellpadding="0" cellspacing="0" style="margin:4px 0;"><tr><td style="background:#FFCC00;border-radius:10px;"><a href="https://app.findfitpeople.com/passport#meetmove" style="display:inline-block;padding:13px 26px;font-size:14px;font-weight:800;color:#0f2c47;text-decoration:none;">' + label + '</a></td></tr></table>';
}
async function sendMeetupConfirmEmail(toEmail, name, m, hostName) {
  var hi = name ? ('Hi ' + escapeHtml(name) + '. ') : '';
  var body = '<div style="font-size:24px;font-weight:800;color:#0f2c47;margin-bottom:6px;letter-spacing:-0.3px;">You’re going</div>'
   + '<p style="font-size:14px;color:#5b7186;line-height:1.6;margin:0 0 12px;">' + hi + 'You’re confirmed for this meet-up' + (hostName ? (' hosted by <strong style="color:#0f2c47;">' + escapeHtml(hostName) + '</strong>') : '') + '. See you there.</p>'
   + mtgDetailBlock(m) + mtgCta('View meet-up');
  await mailer.sendMail({ from: MAIL_FROM, to: toEmail, subject: 'You’re going: ' + (m.title || m.sport || 'FFP meet-up'), html: brandEmail('Meet & Move', body) });
}
async function sendMeetupReminderEmail(toEmail, name, m, hostName) {
  var hi = name ? ('Hi ' + escapeHtml(name) + '. ') : '';
  var body = '<div style="font-size:24px;font-weight:800;color:#0f2c47;margin-bottom:6px;letter-spacing:-0.3px;">Coming up soon</div>'
   + '<p style="font-size:14px;color:#5b7186;line-height:1.6;margin:0 0 12px;">' + hi + 'A meet-up you joined is happening soon' + (hostName ? (' — hosted by <strong style="color:#0f2c47;">' + escapeHtml(hostName) + '</strong>') : '') + '. Here are the details.</p>'
   + mtgDetailBlock(m) + mtgCta('View meet-up');
  await mailer.sendMail({ from: MAIL_FROM, to: toEmail, subject: 'Reminder: ' + (m.title || m.sport || 'your FFP meet-up') + ' is coming up', html: brandEmail('Meet & Move', body) });
}
async function sendMeetupCancelEmail(toEmail, name, m) {
  var hi = name ? ('Hi ' + escapeHtml(name) + '. ') : '';
  var body = '<div style="font-size:24px;font-weight:800;color:#0f2c47;margin-bottom:6px;letter-spacing:-0.3px;">Meet-up cancelled</div>'
   + '<p style="font-size:14px;color:#5b7186;line-height:1.6;margin:0 0 12px;">' + hi + 'Unfortunately this meet-up has been cancelled by the host. Sorry for any inconvenience.</p>'
   + mtgDetailBlock(m)
   + '<p style="font-size:13px;color:#5b7186;line-height:1.6;margin:0 0 6px;">Plenty more happening on FFP — find another or host your own.</p>'
   + mtgCta('Find a meet-up');
  await mailer.sendMail({ from: MAIL_FROM, to: toEmail, subject: 'Cancelled: ' + (m.title || m.sport || 'FFP meet-up'), html: brandEmail('Meet & Move', body) });
}
// v72: emailed to the HOST when a member REQUESTS to join (they must approve before the member is confirmed).
async function sendMeetupRequestEmail(toEmail, hostName, requesterName, m) {
  var hi = hostName ? ('Hi ' + escapeHtml(hostName) + '. ') : '';
  var who = requesterName ? escapeHtml(requesterName) : 'Someone';
  var body = '<div style="font-size:24px;font-weight:800;color:#0f2c47;margin-bottom:6px;letter-spacing:-0.3px;">New request to join</div>'
   + '<p style="font-size:14px;color:#5b7186;line-height:1.6;margin:0 0 12px;">' + hi + '<strong style="color:#0f2c47;">' + who + '</strong> has requested to join your meet-up. Open the app to approve them — they won’t be confirmed until you do.</p>'
   + mtgDetailBlock(m) + mtgCta('Review request');
  await mailer.sendMail({ from: MAIL_FROM, to: toEmail, subject: who + ' wants to join your meet-up', html: brandEmail('Meet & Move', body) });
}
// v100: emailed to the HOST when an attendee cancels their spot / withdraws a request (in-app notice via leave_meetup RPC).
async function sendMeetupLeaveEmail(toEmail, hostName, leaverName, m, wasPending) {
  var hi = hostName ? ('Hi ' + escapeHtml(hostName) + '. ') : '';
  var who = leaverName ? escapeHtml(leaverName) : 'A member';
  var verb = wasPending ? 'withdrawn their request to join' : 'cancelled their spot for';
  var head = wasPending ? 'A request was withdrawn' : 'Someone left your meet-up';
  var body = '<div style="font-size:24px;font-weight:800;color:#0f2c47;margin-bottom:6px;letter-spacing:-0.3px;">' + head + '</div>'
   + '<p style="font-size:14px;color:#5b7186;line-height:1.6;margin:0 0 12px;">' + hi + '<strong style="color:#0f2c47;">' + who + '</strong> has ' + verb + ' your meet-up. A spot has opened back up.</p>'
   + mtgDetailBlock(m) + mtgCta('View meet-up');
  await mailer.sendMail({ from: MAIL_FROM, to: toEmail, subject: who + (wasPending ? ' withdrew from your meet-up' : ' left your meet-up'), html: brandEmail('Meet & Move', body) });
}

// Event-driven notify: request→host (v72), confirmation on APPROVE, cancellation on host-cancel (client calls after the RPC).
app.post('/api/meetups/notify', async (req, res) => {
  try {
    var kind = (req.body && req.body.kind) || '';
    var meetupId = req.body && req.body.meetup_id;
    var memberId = req.body && req.body.member_id;
    if (!meetupId || !kind) return res.status(400).json({ error: 'kind and meetup_id required' });
    const { data: m } = await supabase.from('meetups').select('*').eq('id', meetupId).maybeSingle();
    if (!m) return res.status(404).json({ error: 'meetup not found' });
    let hostName = null;
    if (m.host_member_id) { const { data: h } = await supabase.from('members').select('full_name').eq('id', m.host_member_id).maybeSingle(); hostName = h && h.full_name; }
    if (kind === 'new') {
      // v91: a meet-up was posted → notify members who match ITS criteria (city, gender, age range).
      let ids = [];
      try {
        const { data: matches } = await supabase.rpc('meetup_match_members', { p_meetup: meetupId });
        ids = (matches || []).map(r => r.member_id).filter(Boolean);
      } catch (e) { console.warn('meetup match:', e.message); }
      const what = m.title || m.sport || 'A meet-up';
      const where = m.city ? (' in ' + m.city) : '';
      let notified = 0;
      for (const toId of ids.slice(0, 800)) {
        try {
          await notifyMember(toId, {
            title: 'New meet-up near you',
            body: what + where + ' — tap to take a look',
            icon: 'groups',
            link: '/ffp-member-dashboard.html?meetup=' + meetupId + '#panel-meetups'
          });
          notified++;
        } catch (e) {}
      }
      return res.json({ success: true, notified });
    }
    if (kind === 'request') {
      // v72: a member requested to join → email the HOST so they can approve.
      if (!memberId) return res.status(400).json({ error: 'member_id required' });
      if (!m.host_member_id) return res.json({ success: true });
      const { data: host } = await supabase.from('members').select('email, full_name').eq('id', m.host_member_id).maybeSingle();
      const { data: reqr } = await supabase.from('members').select('full_name').eq('id', memberId).maybeSingle();
      if (host && host.email) { try { await sendMeetupRequestEmail(host.email, host.full_name, reqr && reqr.full_name, m); } catch (e) { console.warn('meetup request email:', e.message); } }
      try { await notifyMember(m.host_member_id, { title: 'New meet-up request', body: ((reqr && reqr.full_name) || 'Someone') + ' wants to join ' + (m.title || 'your meet-up'), icon: 'group_add', link: '/ffp-member-dashboard.html?meetup=' + meetupId + '#panel-meetups' }); } catch (e) {}
      return res.json({ success: true });
    }
    if (kind === 'confirm') {
      if (!memberId) return res.status(400).json({ error: 'member_id required' });
      const { data: mem } = await supabase.from('members').select('email, full_name').eq('id', memberId).maybeSingle();
      if (mem && mem.email) { try { await sendMeetupConfirmEmail(mem.email, mem.full_name, m, hostName); } catch (e) { console.warn('meetup confirm email:', e.message); } }
      try { await notifyMember(memberId, { title: 'Meet-up confirmed', body: 'You are in for ' + (m.title || 'the meet-up') + (m.city ? ' in ' + m.city : ''), icon: 'event_available', link: '/ffp-member-dashboard.html?meetup=' + meetupId + '#panel-meetups' }); } catch (e) {}
      return res.json({ success: true });
    }
    if (kind === 'cancel') {
      const { data: atts } = await supabase.from('meetup_attendees').select('member_id, member:member_id(email, full_name)').eq('meetup_id', meetupId);
      let sent = 0;
      for (const a of (atts || [])) {
        const em = a.member && a.member.email;
        if (em) { try { await sendMeetupCancelEmail(em, a.member.full_name, m); sent++; } catch (e) { console.warn('meetup cancel email:', e.message); } }
        try { await notifyMember(a.member_id, { title: 'Meet-up cancelled', body: (m.title || 'A meet-up') + ' has been cancelled', icon: 'event_busy', link: '/ffp-member-dashboard.html#panel-meetups' }); } catch (e) {}
      }
      return res.json({ success: true, emailed: sent });
    }
    if (kind === 'leave') {
      // v100: an attendee cancelled their spot / withdrew a request → EMAIL the host.
      // (The in-app host notification is written transactionally by the leave_meetup RPC.)
      if (!memberId) return res.status(400).json({ error: 'member_id required' });
      if (!m.host_member_id) return res.json({ success: true });
      var wasPending = !!(req.body && req.body.pending);
      const { data: host } = await supabase.from('members').select('email, full_name').eq('id', m.host_member_id).maybeSingle();
      const { data: lvr } = await supabase.from('members').select('full_name').eq('id', memberId).maybeSingle();
      if (host && host.email) { try { await sendMeetupLeaveEmail(host.email, host.full_name, lvr && lvr.full_name, m, wasPending); } catch (e) { console.warn('meetup leave email:', e.message); } }
      return res.json({ success: true });
    }
    return res.status(400).json({ error: 'unknown kind' });
  } catch (e) { return res.status(500).json({ error: e.message }); }
});

// ── v73: EVENT RSVP emails. ev = events row (+ pname = provider business name). Reuses the meet-move
// email layout (mtgDetailBlock builds the When/Where card). Event QR check-in records attendance later.
function evtAsBlock(ev) {
  return { title: ev.title, sport: ev.activity || ev.category, meets_at: ev.starts_at,
           venue: ev.venue, city: ev.city, maps_url: ev.maps_url || null };
}
function evtCta(label) {
  return '<table role="presentation" cellpadding="0" cellspacing="0" style="margin:4px 0;"><tr><td style="background:#FFCC00;border-radius:10px;"><a href="https://app.findfitpeople.com/passport#panel-events" style="display:inline-block;padding:13px 26px;font-size:14px;font-weight:800;color:#0f2c47;text-decoration:none;">' + label + '</a></td></tr></table>';
}
async function sendEventRsvpMemberEmail(toEmail, name, ev) {
  var hi = name ? ('Hi ' + escapeHtml(name) + '. ') : '';
  var body = '<div style="font-size:24px;font-weight:800;color:#0f2c47;margin-bottom:6px;letter-spacing:-0.3px;">You’re confirmed to attend</div>'
   + '<p style="font-size:14px;color:#5b7186;line-height:1.6;margin:0 0 12px;">' + hi + 'You’re confirmed for this event' + (ev.pname ? (' at <strong style="color:#0f2c47;">' + escapeHtml(ev.pname) + '</strong>') : '') + '. On the day, check in with your FFP Passport at the venue to mark your attendance.</p>'
   + mtgDetailBlock(evtAsBlock(ev)) + evtCta('View event');
  await mailer.sendMail({ from: MAIL_FROM, to: toEmail, subject: 'You’re confirmed: ' + (ev.title || 'FFP event'), html: brandEmail('Events', body) });
}
async function sendEventRsvpProviderEmail(toEmail, providerName, attendeeName, ev) {
  var hi = providerName ? ('Hi ' + escapeHtml(providerName) + '. ') : '';
  var who = attendeeName ? escapeHtml(attendeeName) : 'Someone';
  var body = '<div style="font-size:24px;font-weight:800;color:#0f2c47;margin-bottom:6px;letter-spacing:-0.3px;">New RSVP to your event</div>'
   + '<p style="font-size:14px;color:#5b7186;line-height:1.6;margin:0 0 12px;">' + hi + '<strong style="color:#0f2c47;">' + who + '</strong> has RSVP’d to your event. They are on your guest list — they’ll check in with it when they arrive.</p>'
   + mtgDetailBlock(evtAsBlock(ev)) + evtCta('View event');
  await mailer.sendMail({ from: MAIL_FROM, to: toEmail, subject: who + ' RSVP’d to your event', html: brandEmail('Events', body) });
}
// Event-driven notify: member confirmation + provider alert on RSVP (loader calls after rsvp_event RPC).
app.post('/api/events/notify', async (req, res) => {
  try {
    var kind = (req.body && req.body.kind) || '';
    var eventId = req.body && req.body.event_id;
    var memberId = req.body && req.body.member_id;
    if (!eventId || !kind) return res.status(400).json({ error: 'kind and event_id required' });
    const { data: ev } = await supabase.from('events').select('*').eq('id', eventId).maybeSingle();
    if (!ev) return res.status(404).json({ error: 'event not found' });
    if (kind === 'rsvp') {
      if (!memberId) return res.status(400).json({ error: 'member_id required' });
      let provName = null, provEmail = null;
      if (ev.provider_id) {
        const { data: pr } = await supabase.from('providers').select('business_name, contact_email, owner_user_id').eq('id', ev.provider_id).maybeSingle();
        if (pr) {
          provName = pr.business_name; provEmail = pr.contact_email;
          if (!provEmail && pr.owner_user_id) { const { data: ow } = await supabase.from('members').select('email').eq('id', pr.owner_user_id).maybeSingle(); provEmail = ow && ow.email; }
        }
      }
      ev.pname = provName;
      const { data: mem } = await supabase.from('members').select('email, full_name').eq('id', memberId).maybeSingle();
      if (mem && mem.email) { try { await sendEventRsvpMemberEmail(mem.email, mem.full_name, ev); } catch (e) { console.warn('event rsvp member email:', e.message); } }
      try { await notifyMember(memberId, { title: 'You are confirmed', body: 'You are confirmed for ' + (ev.title || 'the event'), icon: 'event', link: '/ffp-member-dashboard.html' }); } catch (e) {}
      if (provEmail) { try { await sendEventRsvpProviderEmail(provEmail, provName, mem && mem.full_name, ev); } catch (e) { console.warn('event rsvp provider email:', e.message); } }
      return res.json({ success: true });
    }
    return res.status(400).json({ error: 'unknown kind' });
  } catch (e) { return res.status(500).json({ error: e.message }); }
});

// v74: SHARED member-email endpoint. Find Fit People (and any FFP surface) calls this to email a member
// via the branded Resend shell — pairs with a notifications-table insert for the in-app Passport bell, so a
// booking confirmation reaches both. Body: { to_member_id, subject, heading, body }. `body` is HTML the
// caller provides. (Mirrors the open /api/events/notify pattern; CORS is already '*'.)
app.post('/api/notify/member', async (req, res) => {
  try {
    var b = req.body || {};
    var toMemberId = b.to_member_id;
    var subject = (b.subject || '').toString().trim();
    var heading = (b.heading || '').toString().trim();
    var bodyHtml = (b.body || '').toString();
    if (!toMemberId || !subject || !bodyHtml.trim()) {
      return res.status(400).json({ error: 'to_member_id, subject and body required' });
    }
    const { data: mem } = await supabase.from('members').select('email, full_name').eq('id', toMemberId).maybeSingle();
    if (!mem || !mem.email) return res.status(404).json({ error: 'member or email not found' });
    var firstName = String((mem.full_name || '').split(' ')[0] || 'there').replace(/[<>]/g, '');
    var html = brandEmail(heading || subject, '<p style="margin:0 0 14px;">Hi ' + firstName + ',</p>' + bodyHtml);
    // v149: pick sender by context. Marketplace passes brand:'booking' → "Find Fit People" <noreply@findfitpeople.com>;
    // Passport surfaces omit it → "FFP Passport" <noreply@ffppassport.com>.
    await mailer.sendMail({ from: mailFromFor(b.brand), to: mem.email, subject: subject, html: html });
    try { var _pb = bodyHtml.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 140); await notifyMember(toMemberId, { title: subject, body: _pb, icon: 'notifications', link: '/ffp-member-dashboard.html' }); } catch (e) {}
    return res.json({ success: true });
  } catch (e) { return res.status(500).json({ error: e.message }); }
});

// Reminder cron — meet-ups starting within 24h, email each attendee once (reminder_sent_at flag).
// v137: admin-triggerable batch sends. Cron endpoints accept EITHER the CRON_SECRET (Vercel cron / manual)
// OR a valid admin_id (from the admin dashboard, checked against admin_users) — so admins fire sends from the
// UI with no secret at all. Whitespace-trimmed so a stray space/newline in the env can never cause a false 401.
async function cronAuthed(req) {
  var secret = (process.env.CRON_SECRET || '').trim();
  var auth = (req.headers['authorization'] || '').trim();
  var qsec = (req.query.secret || '').trim();
  if (secret && (auth === ('Bearer ' + secret) || qsec === secret)) return true;
  var adminId = (req.query.admin_id || '').trim();
  if (adminId) {
    try { var r = await supabase.from('admin_users').select('id').eq('id', adminId).maybeSingle(); if (r && r.data) return true; } catch (e) {}
  }
  return false;
}
// PLATFORM HEALTH MONITOR (v204) — daily check that critical pipelines are still firing. Emails
// ADMIN_ALERTS_EMAIL only when something has FLATLINED (a metric that has fired before is now 0 in its
// window), so silent regressions (e.g. share-logging breaking) surface the next morning instead of weeks
// later. Self-tuning: a metric with 0 all-time is skipped (feature not in use yet, no false alarm).
// ?dry=1 = compute but don't email, ?force=1 = email even when all-clear (test).
app.get('/api/cron/health-check', async (req, res) => {
  if (!(await cronAuthed(req))) return res.status(401).json({ error: 'unauthorized' });
  try {
    var dry = req.query.dry === '1'; var force = req.query.force === '1';
    var CHECKS = [
      { key: 'social_shares', label: 'Social shares', table: 'social_shares', ts: 'created_at', hrs: 48 },
      { key: 'activities', label: 'Activities logged', table: 'activity_logs', ts: 'logged_at', hrs: 24 },
      { key: 'messages', label: 'Messages sent', table: 'messages', ts: 'created_at', hrs: 48 },
      { key: 'signups', label: 'New signups', table: 'members', ts: 'created_at', hrs: 48, eq: { role: 'member' } },
      { key: 'referral_credits', label: 'Referral commissions', table: 'transactions', ts: 'created_at', hrs: 168, eq: { type: 'in', category: 'referrals' } },
      { key: 'checkins', label: 'Provider check-ins', table: 'booking_checkins', ts: 'checked_in_at', hrs: 168 },
      { key: 'tile_opens', label: 'Tile opens', table: 'tile_events', ts: 'created_at', hrs: 48 }
    ];
    async function cnt(c, sinceIso) {
      var q = supabase.from(c.table).select('id', { count: 'exact', head: true });
      if (sinceIso) q = q.gte(c.ts, sinceIso);
      if (c.eq) Object.keys(c.eq).forEach(function (k) { q = q.eq(k, c.eq[k]); });
      var r = await q; return (r && typeof r.count === 'number') ? r.count : 0;
    }
    var results = [], issues = [];
    for (var i = 0; i < CHECKS.length; i++) {
      var c = CHECKS[i];
      var since = new Date(Date.now() - c.hrs * 3600000).toISOString();
      var recent, ever;
      try { recent = await cnt(c, since); ever = await cnt(c, null); } catch (e) { results.push({ key: c.key, label: c.label, error: e.message }); continue; }
      var flat = ever > 0 && recent === 0;   // fired before, silent now → red flag
      results.push({ key: c.key, label: c.label, window_h: c.hrs, recent: recent, ever: ever, ok: !flat });
      if (flat) issues.push(c.label + ': 0 in last ' + c.hrs + 'h (' + ever + ' all-time)');
    }
    var sent = false;
    if (issues.length || force) {
      var subject = issues.length ? ('FFP health: ' + issues.length + ' issue' + (issues.length === 1 ? '' : 's')) : 'FFP health: all clear';
      var rowsHtml = results.map(function (r) {
        var col = r.error ? '#e0a94a' : (r.ok === false ? '#d65a5a' : '#1a9d5a');
        var val = r.error ? 'ERROR' : (r.ok === false ? ('FLATLINED, 0 in ' + r.window_h + 'h') : (r.recent + ' in ' + r.window_h + 'h'));
        return '<tr><td style="padding:6px 0;color:#44586a;">' + escapeHtml(r.label || r.key) + '</td><td style="padding:6px 0;text-align:right;font-weight:800;color:' + col + ';">' + val + '</td></tr>';
      }).join('');
      var body = '<div style="font-size:22px;font-weight:800;color:#0f2c47;margin-bottom:6px;">Platform health</div>'
        + '<p style="font-size:14px;color:#5b7186;margin:0 0 14px;">' + (issues.length ? 'One or more critical pipelines have gone quiet — check below.' : 'All monitored pipelines are firing.') + '</p>'
        + '<table role="presentation" width="100%" style="background:#f7fafc;border:1px solid #e7eef4;border-radius:10px;"><tr><td style="padding:12px 16px;"><table role="presentation" width="100%" style="font-size:13px;">' + rowsHtml + '</table></td></tr></table>'
        + '<p style="font-size:12px;color:#8196a6;margin-top:12px;">Backend ' + BACKEND_VERSION + ', ' + new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC</p>';
      if (!dry) { try { await mailer.sendMail({ from: MAIL_FROM, to: ADMIN_ALERTS_EMAIL, subject: subject, html: brandEmail('Platform health', body) }); sent = true; } catch (e) { console.error('[health-check mail]', e.message); } }
    }
    return res.json({ ok: true, version: BACKEND_VERSION, issues: issues, emailed: sent, results: results });
  } catch (e) { console.error('[health-check]', e.message); return res.status(500).json({ error: e.message }); }
});

// PROVIDER PROFILE REMINDER (24h). A claimed provider that hasn't finished its profile (no logo,
// banner, category, or about) gets ONE reminder email to its contact ~24h after being listed, so the
// listing gets completed. One-shot via providers.profile_reminder_sent_at. ?dry=1 previews, ?force=1
// ignores the sent flag (still respects the 24h age + incomplete gates). Emails the provider CONTACT
// (contact_email, else the owner login email) — this is a partner/business contact, not a member.
app.get('/api/cron/provider-profile-reminder', async (req, res) => {
  if (!(await cronAuthed(req))) return res.status(401).json({ error: 'unauthorized' });
  try {
    var dry = req.query.dry === '1', force = req.query.force === '1';
    var dayAgo = new Date(Date.now() - 24 * 3600000).toISOString();
    var cutoff = new Date(Date.now() - 21 * 86400000).toISOString(); // don't chase listings older than 3 weeks
    var q = supabase.from('providers')
      .select('id, business_name, contact_email, owner_user_id, logo_url, hero_photo_url, category, about, created_at, profile_reminder_sent_at, is_brand')
      .eq('status', 'approved').not('owner_user_id', 'is', null)
      .lte('created_at', dayAgo).gte('created_at', cutoff);
    if (!force) q = q.is('profile_reminder_sent_at', null);
    var pr = await q;
    if (pr.error) throw pr.error;
    var rows = (pr.data || []).filter(function (p) {
      // incomplete = missing any core branding/profile field (brands don't need a venue hero as strictly, but still want logo+category)
      return !p.logo_url || !p.hero_photo_url || !p.category || !p.about;
    });
    var out = [];
    for (var i = 0; i < rows.length; i++) {
      var p = rows[i];
      var email = p.contact_email;
      if (!email && p.owner_user_id) {
        try { var mo = await supabase.from('members').select('email').eq('id', p.owner_user_id).maybeSingle(); email = mo && mo.data ? mo.data.email : null; } catch (e) {}
      }
      if (!email) { out.push({ id: p.id, skipped: 'no-email' }); continue; }
      var missing = [];
      if (!p.logo_url) missing.push('a logo');
      if (!p.hero_photo_url) missing.push('a banner photo');
      if (!p.category) missing.push('your category');
      if (!p.about) missing.push('a short description');
      var missTxt = missing.length ? missing.slice(0, -1).join(', ') + (missing.length > 1 ? ' and ' : '') + missing[missing.length - 1] : 'a few details';
      if (dry) { out.push({ id: p.id, business: p.business_name, email: email, missing: missing }); continue; }
      var body = '<div style="font-size:22px;font-weight:800;color:#0f2c47;margin-bottom:6px;">Finish your ' + escapeHtml(p.business_name || 'FFP') + ' profile</div>'
        + '<p style="font-size:15px;color:#44586a;line-height:1.6;margin:0 0 16px;">Your listing is live on Find Fit People, but it is still missing ' + escapeHtml(missTxt) + '. Members are far more likely to book a listing that looks complete — it only takes a couple of minutes to finish.</p>'
        + '<p style="margin:0 0 22px;"><a href="https://partner.findfitpeople.com" style="display:inline-block;background:#f2a900;color:#0f2230;font-weight:800;font-size:15px;text-decoration:none;padding:13px 26px;border-radius:12px;">Complete my profile</a></p>'
        + '<p style="font-size:13px;color:#8196a6;margin:0;">Sign in to the partner dashboard to add ' + escapeHtml(missTxt) + '. Need a hand? Just reply to this email.</p>';
      try {
        await mailer.sendMail({ from: MAIL_FROM, to: email, subject: 'Finish your ' + (p.business_name || 'Find Fit People') + ' profile', html: brandEmail('Find Fit People', body) });
        await supabase.from('providers').update({ profile_reminder_sent_at: new Date().toISOString() }).eq('id', p.id);
        out.push({ id: p.id, business: p.business_name, emailed: email });
      } catch (e) { console.error('[provider-profile-reminder]', p.id, e.message); out.push({ id: p.id, error: e.message }); }
    }
    return res.json({ ok: true, version: BACKEND_VERSION, dry: dry, force: force, candidates: rows.length, results: out });
  } catch (e) { console.error('[provider-profile-reminder]', e.message); return res.status(500).json({ error: e.message }); }
});

app.get('/api/cron/meetup-reminders', async (req, res) => {
  if (!(await cronAuthed(req))) return res.status(401).json({ error: 'unauthorized' });
  try {
    // TWO reminder windows, each tracked by its own flag so a member gets BOTH (day-before + starting-soon).
    // For the 2-hour reminder to be timely this endpoint must be called HOURLY (see deploy notes). Calling it
    // only once a day still delivers the day-before nudge; the 2h one just won't be precise.
    const now = Date.now();
    const sendHour = new Date(now).getUTCHours();   // gate the day-before nudge to UAE daytime (no 3am buzzes)
    const nowIso = new Date(now).toISOString();
    const soonIso = new Date(now + 24 * 60 * 60 * 1000).toISOString();
    const { data: ms } = await supabase.from('meetups').select('*').gte('meets_at', nowIso).lte('meets_at', soonIso).neq('status', 'cancelled');
    let dayBefore = 0, startingSoon = 0;
    for (const m of (ms || [])) {
      const hoursAway = (new Date(m.meets_at).getTime() - now) / 3600000;
      let hostName = null;
      if (m.host_member_id) { const { data: h } = await supabase.from('members').select('full_name').eq('id', m.host_member_id).maybeSingle(); hostName = h && h.full_name; }
      const { data: atts } = await supabase.from('meetup_attendees').select('id, member_id, reminder_sent_at, reminder_2h_sent_at, member:member_id(email, full_name)').eq('meetup_id', m.id);
      for (const a of (atts || [])) {
        const em = a.member && a.member.email;
        // DAY-BEFORE: anything 2–24h out, once — but only sent during daytime (05–18 UTC = 9am–10pm UAE),
        // so a reminder never buzzes someone at 3am. (UAE is the primary market; this is UAE-tuned.)
        if (hoursAway > 2 && hoursAway <= 24 && !a.reminder_sent_at && sendHour >= 5 && sendHour <= 18) {
          if (em) { try { await sendMeetupReminderEmail(em, a.member.full_name, m, hostName); } catch (e) { console.warn('meetup reminder email:', e.message); } }
          try { await notifyMember(a.member_id, { title: 'Upcoming meet-up', body: (m.title || 'Your meet-up') + ' is coming up' + (m.city ? ' in ' + m.city : ''), icon: 'event', link: '/ffp-member-dashboard.html#panel-meetups' }); } catch (e) {}
          try { await supabase.from('meetup_attendees').update({ reminder_sent_at: new Date().toISOString() }).eq('id', a.id); } catch (e) {}
          dayBefore++;
        }
        // STARTING SOON: within the next 2h, once.
        if (hoursAway > 0 && hoursAway <= 2 && !a.reminder_2h_sent_at) {
          if (em) { try { await sendMeetupReminderEmail(em, a.member.full_name, m, hostName); } catch (e) { console.warn('meetup 2h email:', e.message); } }
          try { await notifyMember(a.member_id, { title: 'Meet-up starting soon', body: (m.title || 'Your meet-up') + ' starts in about 2 hours' + (m.city ? ' in ' + m.city : ''), icon: 'schedule', link: '/ffp-member-dashboard.html#panel-meetups' }); } catch (e) {}
          try { await supabase.from('meetup_attendees').update({ reminder_2h_sent_at: new Date().toISOString() }).eq('id', a.id); } catch (e) {}
          startingSoon++;
        }
      }
    }
    return res.json({ success: true, day_before: dayBefore, starting_soon: startingSoon });
  } catch (e) { return res.status(500).json({ error: e.message }); }
});

// ── NOTIFICATIONS — member bell feed + seen + admin broadcast (step 1 of the notifications build) ──
// The notifications TABLE + bell UI already existed; these are the missing backend endpoints the bell
// calls. Table cols: audience, member_id (NULL = broadcast to all), title, body, icon, link, created_at.
// "unread" is tracked per member via members.notifs_seen_at (broadcasts are shared rows, so no per-row
// read flag). Service-role queries bypass RLS; member targeting is by member_id.
app.get('/api/notifications/:member_id', async (req, res) => {
  try {
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate');   // v66: feed must never be cached (stale unread/badge)
    const memberId = req.params.member_id || req.query.member_id;       // v67: bell calls /api/notifications/<id> (path param)
    if (!memberId) return res.json({ success: true, notifications: [], unread: 0 });
    const _ALLOWED_SCOPES = ['member', 'professional', 'provider', 'booking'];
    const scope = (_ALLOWED_SCOPES.indexOf(req.query.scope) >= 0) ? req.query.scope : 'member';   // member app omits the param → member feed only
    const { data: mem } = await supabase.from('members').select('notifs_seen_at, notifs_cleared_at').eq('id', memberId).maybeSingle();
    const seenAt = (mem && mem.notifs_seen_at) ? new Date(mem.notifs_seen_at).getTime() : 0;
    const clearedAt = (mem && mem.notifs_cleared_at) ? new Date(mem.notifs_cleared_at).getTime() : 0;
    const { data: rows, error } = await supabase
      .from('notifications')
      .select('id, icon, title, body, link, created_at, member_id, scope')
      .or('member_id.eq.' + memberId + ',member_id.is.null')
      .eq('scope', scope)
      .order('created_at', { ascending: false })
      .limit(40);
    if (error) { console.error('[notifications] list:', error.message); return res.json({ success: true, notifications: [], unread: 0 }); }
    // v128: server-side "Clear all" — hide anything created at/before the member's cleared-at marker.
    const list = (rows || []).filter(function (n) { return !clearedAt || new Date(n.created_at).getTime() > clearedAt; });
    const unread = list.filter(function (n) { return new Date(n.created_at).getTime() > Math.max(seenAt, clearedAt); }).length;
    return res.json({ success: true, notifications: list, unread: unread });
  } catch (e) { return res.status(500).json({ error: e.message }); }
});

app.post('/api/notifications/seen', async (req, res) => {
  try {
    const memberId = req.body && req.body.member_id;
    if (!memberId) return res.status(400).json({ error: 'member_id required' });
    await supabase.from('members').update({ notifs_seen_at: new Date().toISOString() }).eq('id', memberId);
    return res.json({ success: true });
  } catch (e) { return res.status(500).json({ error: e.message }); }
});

// v128: server-side "Clear all" — sets notifs_cleared_at so the bell hides everything created at/before
// now (and member_pending_reviews stops surfacing review prompts for sessions logged before this). This
// is authoritative — it does NOT depend on the browser's localStorage (which was failing to persist).
app.post('/api/notifications/clear', async (req, res) => {
  try {
    const memberId = req.body && req.body.member_id;
    if (!memberId) return res.status(400).json({ error: 'member_id required' });
    const nowIso = new Date().toISOString();
    await supabase.from('members').update({ notifs_cleared_at: nowIso, notifs_seen_at: nowIso }).eq('id', memberId);
    return res.json({ success: true });
  } catch (e) { return res.status(500).json({ error: e.message }); }
});

// v121: MILESTONES — run the idempotent detector, phone-push any NEW milestones once (pushed_at dedup,
// capped so an existing member's first run doesn't flood), and return all UNSEEN for the in-app celebration popup.
app.post('/api/milestones/check', async (req, res) => {
  try {
    const memberId = req.body && req.body.member_id;
    if (!memberId) return res.status(400).json({ error: 'member_id required' });
    await supabase.rpc('detect_member_milestones', { p_member: memberId });
    const { data: toPush } = await supabase.from('member_milestones')
      .select('id, title, body').eq('member_id', memberId).is('seen_at', null).is('pushed_at', null);
    if (toPush && toPush.length) {
      try {
        if (toPush.length > 3) {
          await sendPushToMember(memberId, { title: toPush.length + ' new milestones!', body: 'Open your Passport to see what you’ve unlocked.', url: '/ffp-member-dashboard.html', icon: '/assets/icons/ffp-icon-192.png' });
        } else {
          for (const m of toPush) { await sendPushToMember(memberId, { title: m.title || 'New milestone!', body: m.body || '', url: '/ffp-member-dashboard.html', icon: '/assets/icons/ffp-icon-192.png' }); }
        }
      } catch (e) { console.warn('[milestones push]', e.message); }
      await supabase.from('member_milestones').update({ pushed_at: new Date().toISOString() }).in('id', toPush.map(function (m) { return m.id; }));
    }
    const { data: unseen } = await supabase.from('member_milestones')
      .select('id, kind, title, body, icon, value, achieved_at').eq('member_id', memberId).is('seen_at', null)
      .order('achieved_at', { ascending: false });
    return res.json({ success: true, milestones: unseen || [] });
  } catch (e) { return res.status(500).json({ error: e.message }); }
});

// Admin broadcast — audience 'all' → one row with member_id NULL (everyone). member_ids[] → one row each.
app.post('/api/admin/broadcast', async (req, res) => {
  try {
    const b = req.body || {};
    if (!b.admin_id) return res.status(400).json({ error: 'admin_id required' });
    const { data: adm } = await supabase.from('admin_users').select('id').eq('id', b.admin_id).maybeSingle();
    if (!adm) return res.status(403).json({ error: 'not admin' });
    if (!b.title) return res.status(400).json({ error: 'title required' });
    const icon = b.icon || 'campaign';

    // v119: AUDIENCE TARGETING. Resolve a segment → member_ids (membership tier / country / gender).
    // Explicit member_ids[] still win; 'all' (or no segment) stays a single broadcast row to everyone.
    let memberIds = Array.isArray(b.member_ids) ? b.member_ids.slice() : null;
    if ((!memberIds || !memberIds.length) && b.segment && b.segment.type && b.segment.type !== 'all') {
      const seg = b.segment;
      let q = supabase.from('members').select('id').eq('status', 'active');
      if (seg.type === 'membership' && seg.value) q = q.eq('membership', seg.value);
      else if (seg.type === 'country' && seg.value) q = q.eq('country', seg.value);
      else if (seg.type === 'gender' && seg.value) q = q.eq('gender', seg.value);
      else return res.status(400).json({ error: 'Unknown audience segment.' });
      const { data: segRows, error: segErr } = await q;
      if (segErr) { console.error('[broadcast segment]', segErr.message); return res.status(500).json({ error: segErr.message }); }
      memberIds = (segRows || []).map(function (r) { return r.id; });
      if (!memberIds.length) return res.status(400).json({ error: 'No members match that audience.' });
    }

    // v120: APP-AUDIENCE ROUTING. app ∈ member|professional|provider|booking|all. `scope` is stamped EXPLICITLY
    // on every row so a broadcast NEVER crosses into the wrong app (each app's feed filters by its scope).
    // The member segment (member_ids) only applies to the member app.
    const APP = (b.app && ['member', 'professional', 'provider', 'booking', 'all'].indexOf(b.app) >= 0) ? b.app : 'member';
    const scopesFor = (APP === 'all') ? ['member', 'professional', 'provider', 'booking'] : [APP];
    let rows = [];
    scopesFor.forEach(function (sc) {
      if (sc === 'member' && Array.isArray(memberIds) && memberIds.length) {
        memberIds.forEach(function (mid) { rows.push({ audience: 'member', member_id: mid, scope: 'member', title: b.title, body: b.body || null, icon: icon, link: b.link || null }); });
      } else {
        rows.push({ audience: 'all', member_id: null, scope: sc, title: b.title, body: b.body || null, icon: icon, link: b.link || null });
      }
    });
    const { error } = await supabase.from('notifications').insert(rows);
    if (error) { console.error('[broadcast]', error.message); return res.status(500).json({ error: error.message }); }
    // v83: phone push — ONLY the member app is push-wired, so push only when members are in scope.
    try {
      if (scopesFor.indexOf('member') >= 0) {
        const pl = { title: b.title, body: b.body || '', url: b.link || '/ffp-member-dashboard.html', icon: '/assets/icons/ffp-icon-192.png' };
        if (Array.isArray(memberIds) && memberIds.length) { for (const mid of memberIds) { await sendPushToMember(mid, pl); } }
        else { await sendPushToAll(pl); }
      }
    } catch (e) { console.warn('[broadcast push]', e.message); }
    return res.json({ success: true, sent: rows.length, app: APP });
  } catch (e) { return res.status(500).json({ error: e.message }); }
});

// ── WEB PUSH (v83) — phone notifications for installed PWAs ───────────────────────────────────
// VAPID keys come from env (VAPID_PRIVATE_KEY is a secret; the public key has a baked default since it's
// public by design). web-push is installed by Vercel from package.json. If keys aren't set yet, PUSH_READY
// stays false and every send is a safe no-op — the app still works, it just won't push until configured.
const webpush = require('web-push');
const VAPID_PUBLIC  = process.env.VAPID_PUBLIC_KEY  || 'BPx1WNwnR2fXuLgS6LFvUSRsT7Xhm-PkSyhROdfkzCOQImwKXiLk0R15Q8WWANEyeiGGQL2gy87QTzm2EU4bgE4';
const VAPID_PRIVATE = process.env.VAPID_PRIVATE_KEY || '';
const VAPID_SUBJECT = process.env.VAPID_SUBJECT || 'mailto:admin@findfitpeople.com';
let PUSH_READY = false;
try {
  if (VAPID_PUBLIC && VAPID_PRIVATE) { webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC, VAPID_PRIVATE); PUSH_READY = true; }
  else console.warn('[push] VAPID_PRIVATE_KEY not set — push disabled until configured in Vercel env');
} catch (e) { console.warn('[push] VAPID setup failed:', e.message); }

// Send a payload to a set of subscription rows; prune dead endpoints (404/410 = gone).
async function _sendPushTo(subRows, payloadObj) {
  if (!PUSH_READY || !subRows || !subRows.length) return 0;
  const payload = JSON.stringify(payloadObj);
  let sent = 0;
  for (const s of subRows) {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload);
      sent++;
    } catch (err) {
      const code = err && err.statusCode;
      if (code === 404 || code === 410) { try { await supabase.from('push_subscriptions').delete().eq('endpoint', s.endpoint); } catch (e) {} }
      else console.warn('[push] send failed', code, err && err.message);
    }
  }
  return sent;
}
// v212: home-screen icon badge = the member's live UNREAD notification count (mirrors the bell:
// member/broadcast notifications, scope='member', created after their seen/cleared marker). The SW
// (public/sw.js) calls navigator.setAppBadge(d.badge) with this number, so the app icon shows a COUNT
// (not just a dot). Same logic as GET /api/notifications/:id `unread`.
async function memberUnreadCount(memberId) {
  try {
    const { data: mem } = await supabase.from('members').select('notifs_seen_at, notifs_cleared_at').eq('id', memberId).maybeSingle();
    const since = Math.max(
      (mem && mem.notifs_seen_at) ? new Date(mem.notifs_seen_at).getTime() : 0,
      (mem && mem.notifs_cleared_at) ? new Date(mem.notifs_cleared_at).getTime() : 0
    );
    const { data: rows } = await supabase.from('notifications')
      .select('created_at')
      .or('member_id.eq.' + memberId + ',member_id.is.null')
      .eq('scope', 'member')
      .order('created_at', { ascending: false })
      .limit(50);
    if (!rows) return 0;
    return rows.filter(function (n) { return !since || new Date(n.created_at).getTime() > since; }).length;
  } catch (e) { return 0; }
}
async function sendPushToMember(memberId, payloadObj) {
  if (!memberId) return 0;
  let n = 0;
  // Attach the live unread count as the icon badge (per-member copy so it never leaks across members).
  const pl = Object.assign({}, payloadObj || {});
  if (pl.badge == null) { try { pl.badge = await memberUnreadCount(memberId); } catch (e) {} }
  if (PUSH_READY) {
    const { data } = await supabase.from('push_subscriptions').select('endpoint, p256dh, auth').eq('member_id', memberId).eq('app', 'member');   // member pushes ONLY to the member PWA (never FFP Pro/Provider/Booking)
    n += await _sendPushTo(data || [], pl);
  }
  try { n += await sendFcmToMember(memberId, pl); } catch (e) {}   // native (iOS/Android) — independent of VAPID
  return n;
}
async function sendPushToAll(payloadObj) {
  let n = 0;
  if (PUSH_READY) {
    const { data } = await supabase.from('push_subscriptions').select('endpoint, p256dh, auth').eq('app', 'member');   // v221: a member broadcast never reaches the Pro, partner or booking web apps
    n += await _sendPushTo(data || [], payloadObj);
  }
  try { n += await sendFcmToAll(payloadObj); } catch (e) {}
  return n;
}

// ── NATIVE PUSH (FCM HTTP v1) — Phase 1. Service account in env FCM_SERVICE_ACCOUNT_JSON; no-op until set + a device registers. ──
let FCM_SA = null, FCM_PROJECT = '';
try { if (process.env.FCM_SERVICE_ACCOUNT_JSON) { FCM_SA = JSON.parse(process.env.FCM_SERVICE_ACCOUNT_JSON); FCM_PROJECT = FCM_SA.project_id || ''; } } catch (e) { console.warn('[fcm] bad FCM_SERVICE_ACCOUNT_JSON'); }
const FCM_READY = !!(FCM_SA && FCM_SA.client_email && FCM_SA.private_key && FCM_PROJECT);
let _fcmTok = { token: null, exp: 0 };
async function getFcmAccessToken() {
  if (!FCM_READY) return null;
  if (_fcmTok.token && _fcmTok.exp - 60000 > Date.now()) return _fcmTok.token;
  const now = Math.floor(Date.now() / 1000);
  const enc = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const unsigned = enc({ alg: 'RS256', typ: 'JWT' }) + '.' + enc({ iss: FCM_SA.client_email, scope: 'https://www.googleapis.com/auth/firebase.messaging', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 });
  let sig;
  try { sig = crypto.createSign('RSA-SHA256').update(unsigned).sign(FCM_SA.private_key, 'base64url'); } catch (e) { console.warn('[fcm] sign', e.message); return null; }
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: unsigned + '.' + sig }).toString(), signal: AbortSignal.timeout(12000) });
  const j = await r.json().catch(() => null);
  if (!r.ok || !j || !j.access_token) { console.warn('[fcm] token', j && j.error); return null; }
  _fcmTok = { token: j.access_token, exp: Date.now() + (Number(j.expires_in) || 3600) * 1000 };
  return _fcmTok.token;
}
async function _fcmSendTokens(tokens, payloadObj) {
  if (!FCM_READY || !tokens || !tokens.length) return 0;
  const access = await getFcmAccessToken(); if (!access) return 0;
  let sent = 0;
  for (const t of tokens) {
    try {
      const msg = { message: { token: t, notification: { title: payloadObj.title || 'FFP', body: payloadObj.body || '' }, data: { url: String(payloadObj.url || payloadObj.link || '/ffp-member-dashboard.html') } } };
      const r = await fetch('https://fcm.googleapis.com/v1/projects/' + FCM_PROJECT + '/messages:send', { method: 'POST', headers: { 'Authorization': 'Bearer ' + access, 'Content-Type': 'application/json' }, body: JSON.stringify(msg), signal: AbortSignal.timeout(12000) });
      if (r.ok) { sent++; }
      else {
        const e = await r.json().catch(() => null);
        const status = e && e.error && (e.error.status || '');
        if (r.status === 404 || status === 'NOT_FOUND' || status === 'UNREGISTERED') { try { await supabase.from('device_push_tokens').delete().eq('token', t); } catch (e2) {} }
        else console.warn('[fcm] send', r.status, status || (e && e.error && e.error.message));
      }
    } catch (e) {}
  }
  return sent;
}
// v221: the same test as the database's _talent_is_talent_link -- /talent... or https://talent.findfitpeople.com...
function _isTalentLink(link) {
  const l = String(link || '');
  return /^\/talent(\/|$|\?)/.test(l) || /^https:\/\/talent\.findfitpeople\.com(\/|$)/i.test(l);
}
async function sendFcmToMember(memberId, payloadObj) {
  if (!FCM_READY || !memberId) return 0;
  const { data } = await supabase.from('device_push_tokens').select('token').eq('member_id', memberId).eq('app', 'member');   // member pushes ONLY to the member app
  return _fcmSendTokens((data || []).map(function (d) { return d.token; }), payloadObj);
}
async function sendFcmToAll(payloadObj) {
  if (!FCM_READY) return 0;
  const { data } = await supabase.from('device_push_tokens').select('token').eq('app', 'member');   // a member broadcast never reaches FFP Scorer
  return _fcmSendTokens((data || []).map(function (d) { return d.token; }), payloadObj);
}
// FFP Scorer iOS only: appointments and anything else meant for the person holding the Scorer.
async function sendFcmToScorer(memberId, payloadObj) {
  if (!FCM_READY || !memberId) return 0;
  const { data } = await supabase.from('device_push_tokens').select('token').eq('member_id', memberId).eq('app', 'scorer');
  return _fcmSendTokens((data || []).map(function (d) { return d.token; }), payloadObj);
}

// FFP GFX iOS only: crew appointments and matches about to start, for the person running the graphics.
async function sendFcmToGfx(memberId, payloadObj) {
  if (!FCM_READY || !memberId) return 0;
  const { data } = await supabase.from('device_push_tokens').select('token').eq('member_id', memberId).eq('app', 'gfx');
  return _fcmSendTokens((data || []).map(function (d) { return d.token; }), payloadObj);
}

// FFP Talent only: roles, offers, bookings and payments for the talent holding the phone. Never the member app.
async function sendFcmToTalent(memberId, payloadObj) {
  if (!FCM_READY || !memberId) return 0;
  const { data } = await supabase.from('device_push_tokens').select('token').eq('member_id', memberId).eq('app', 'talent');
  return _fcmSendTokens((data || []).map(function (d) { return d.token; }), payloadObj);
}

// FFP Pro iOS only: bookings, payments and client activity for the professional holding the phone.
async function sendFcmToPro(memberId, payloadObj) {
  if (!FCM_READY || !memberId) return 0;
  const { data } = await supabase.from('device_push_tokens').select('token').eq('member_id', memberId).eq('app', 'professional');
  return _fcmSendTokens((data || []).map(function (d) { return d.token; }), payloadObj);
}

// Native app registers its device push token here (and clears it on logout).
app.post('/api/push/register-device', async (req, res) => {
  try {
    const v = verifyRefreshToken((req.body && req.body.refresh) || ''); if (!v) return res.status(401).json({ error: 'auth' });
    const token = req.body && req.body.token; const platform = (req.body && req.body.platform) || null;
    if (!token) return res.status(400).json({ error: 'token required' });
    /* v221: WHICH APP A TOKEN BELONGS TO DECIDES WHICH ALERTS IT GETS, so it is never guessed. Only an app that
       sends no tag at all (the original member app) is "member". An app that names itself with anything not on
       this list is refused: before v220 "talent" was not on it, so FFP Talent's token was quietly filed as a
       member token and member alerts went to the Talent app. */
    const _known = ['member', 'professional', 'provider', 'booking', 'scorer', 'gfx', 'talent'];
    const _sent = req.body && req.body.app != null && req.body.app !== '' ? String(req.body.app) : null;
    if (_sent && _known.indexOf(_sent) < 0) return res.status(400).json({ error: 'unknown app' });
    const _app = _sent || 'member';
    await supabase.from('device_push_tokens').upsert({ token: token, member_id: v.memberId, platform: platform, app: _app, updated_at: new Date().toISOString() }, { onConflict: 'token' });
    return res.json({ ok: true });
  } catch (e) { return res.status(500).json({ error: e.message }); }
});
app.post('/api/push/unregister-device', async (req, res) => {
  try {
    const v = verifyRefreshToken((req.body && req.body.refresh) || ''); if (!v) return res.status(401).json({ error: 'auth' });
    const token = req.body && req.body.token;
    if (token) await supabase.from('device_push_tokens').delete().eq('token', token);
    return res.json({ ok: true });
  } catch (e) { return res.status(500).json({ error: e.message }); }
});

// One call → BOTH the in-app bell row (notifications table) AND a phone push. n = { title, body, icon
// (material-symbol name for the bell), link }. Use this for event-driven member alerts so they show in the
// bell, on the lock screen, and (where the caller also sends one) by email.
async function notifyMember(memberId, n) {
  if (!memberId || !n || !n.title) return;
  try {
    await supabase.from('notifications').insert({
      audience: 'member', member_id: memberId, title: n.title, body: n.body || null,
      icon: n.icon || 'notifications', link: n.link || null
    });
  } catch (e) { console.warn('[notify] bell insert:', e.message); }
  if (_isTalentLink(n.link)) return;   // v221: talent alerts reach the phone through talent_push_outbox only
  try { await sendPushToMember(memberId, { title: n.title, body: n.body || '', url: n.link || '/ffp-member-dashboard.html', icon: '/assets/icons/ffp-icon-192.png' }); } catch (e) {}
}

// Notify a team's athletes that a coach posted a new training session (called best-effort by the Pro app after pro_team_session_save).
app.post('/api/team/session/notify', async (req, res) => {
  try {
    const b = req.body || {};
    let tId = b.team_id || null, session = null;
    if (b.session_id) {
      const { data: s } = await supabase.from('pro_team_sessions').select('id,team_id,title,location,city,starts_at').eq('id', b.session_id).maybeSingle();
      if (s) { session = s; tId = s.team_id; }
    }
    if (!tId) return res.status(404).json({ error: 'team not found' });
    const { data: team } = await supabase.from('pro_teams').select('name').eq('id', tId).maybeSingle();
    const teamName = (team && team.name) || 'your team';
    let whenStr = '';
    if (session && session.starts_at) { try { whenStr = new Date(session.starts_at).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }); } catch (e) {} }
    const title = (session && session.title) || 'Training session';
    const body = teamName + (whenStr ? (', ' + whenStr) : '') + ((session && session.location) ? (', ' + session.location) : '');
    const { data: roster } = await supabase.from('pro_team_members').select('member_id,status').eq('team_id', tId);
    const ids = (roster || []).filter(function (r) { return r.member_id && r.status !== 'removed'; }).map(function (r) { return r.member_id; });
    let sent = 0;
    for (const mid of ids) {
      try { await notifyMember(mid, { title: 'New training – ' + title, body: body, icon: 'event', link: '/ffp-member-dashboard.html' }); sent++; } catch (e) {}
    }
    return res.json({ success: true, notified: sent });
  } catch (e) { console.error('[team session notify]', e.message); return res.status(500).json({ error: e.message }); }
});

// Member subscribes (after granting permission in the browser). Upsert by endpoint; send a welcome push.
app.post('/api/push/subscribe', async (req, res) => {
  try {
    const b = req.body || {};
    const memberId = b.member_id;
    const sub = b.subscription;
    if (!memberId || !sub || !sub.endpoint || !sub.keys || !sub.keys.p256dh || !sub.keys.auth) {
      return res.status(400).json({ error: 'member_id + full subscription required' });
    }
    /* v221: same rule as register-device -- an unknown tag is refused, never filed as "member". */
    const _sentW = b.app != null && b.app !== '' ? String(b.app) : null;
    if (_sentW && ['member', 'professional', 'provider', 'booking', 'talent'].indexOf(_sentW) < 0) return res.status(400).json({ error: 'unknown app' });
    const _app = _sentW || 'member';   // which PWA registered this — member pushes only go to app='member'
    const row = {
      member_id: memberId, endpoint: sub.endpoint, p256dh: sub.keys.p256dh, auth: sub.keys.auth,
      user_agent: String(b.user_agent || '').slice(0, 300), app: _app, last_used_at: new Date().toISOString()
    };
    // v212: welcome push ONCE per device only — the app re-POSTs this on every open to keep the token fresh,
    // so sending the welcome on every call spammed "You now get notifications" repeatedly. Only greet a NEW endpoint.
    const { data: existingSub } = await supabase.from('push_subscriptions').select('endpoint').eq('endpoint', sub.endpoint).maybeSingle();
    const { error } = await supabase.from('push_subscriptions').upsert(row, { onConflict: 'endpoint' });
    if (error) return res.status(500).json({ error: error.message });
    if (!existingSub) {
      try { await sendPushToMember(memberId, { title: 'Notifications on', body: 'You will now get FFP alerts on this device.', url: '/', icon: '/assets/icons/ffp-icon-192.png' }); } catch (e) {}
    }
    return res.json({ success: true, push_ready: PUSH_READY });
  } catch (e) { return res.status(500).json({ error: e.message }); }
});

app.post('/api/push/unsubscribe', async (req, res) => {
  try {
    const ep = req.body && req.body.endpoint;
    if (!ep) return res.status(400).json({ error: 'endpoint required' });
    await supabase.from('push_subscriptions').delete().eq('endpoint', ep);
    return res.json({ success: true });
  } catch (e) { return res.status(500).json({ error: e.message }); }
});

// FFP Scorer appointment push. A trigger on lt_officials / comp_judges queues a row in scorer_push_outbox and
// pg_net posts its id here. The row is claimed (sent_at set) before sending, so a replayed id sends nothing.
app.post('/api/push/scorer-outbox', async (req, res) => {
  try {
    const id = req.body && req.body.id;
    if (!id || !/^[0-9a-f-]{36}$/i.test(String(id))) return res.status(400).json({ error: 'id required' });
    const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
    const { data: row } = await supabase.from('scorer_push_outbox').update({ sent_at: new Date().toISOString() })
      .eq('id', id).is('sent_at', null).gte('created_at', since).select('id, member_id, title, body, url').maybeSingle();
    if (!row) return res.json({ ok: true, sent: 0, skipped: 'not_queued' });
    const n = await sendFcmToScorer(row.member_id, { title: row.title, body: row.body || '', url: row.url || '/' });
    await supabase.from('scorer_push_outbox').update({ sent_count: n, fcm_ready: FCM_READY }).eq('id', row.id);
    return res.json({ ok: true, sent: n });
  } catch (e) { return res.status(500).json({ error: e.message }); }
});

// FFP Talent push. _talent_notify queues a row in talent_push_outbox for every talent link and pg_net posts its id
// here. Claimed (sent_at set) before sending, so a replayed id sends nothing. Goes to app='talent' tokens only.
app.post('/api/push/talent-outbox', async (req, res) => {
  try {
    const id = req.body && req.body.id;
    if (!id || !/^[0-9a-f-]{36}$/i.test(String(id))) return res.status(400).json({ error: 'id required' });
    const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
    const { data: row } = await supabase.from('talent_push_outbox').update({ sent_at: new Date().toISOString() })
      .eq('id', id).is('sent_at', null).gte('created_at', since).select('id, member_id, title, body, url').maybeSingle();
    if (!row) return res.json({ ok: true, sent: 0, skipped: 'not_queued' });
    const n = await sendFcmToTalent(row.member_id, { title: row.title, body: row.body || '', url: row.url || '/talent' });
    await supabase.from('talent_push_outbox').update({ sent_count: n, fcm_ready: FCM_READY }).eq('id', row.id);
    return res.json({ ok: true, sent: n });
  } catch (e) { return res.status(500).json({ error: e.message }); }
});

// FFP GFX push. A trigger on lt_officials (livestream/both) or the every-minute match-soon job queues a row in
// gfx_push_outbox and pg_net posts its id here. Claimed (sent_at set) before sending, so a replayed id sends nothing.
app.post('/api/push/gfx-outbox', async (req, res) => {
  try {
    const id = req.body && req.body.id;
    if (!id || !/^[0-9a-f-]{36}$/i.test(String(id))) return res.status(400).json({ error: 'id required' });
    const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
    const { data: row } = await supabase.from('gfx_push_outbox').update({ sent_at: new Date().toISOString() })
      .eq('id', id).is('sent_at', null).gte('created_at', since).select('id, member_id, title, body, url').maybeSingle();
    if (!row) return res.json({ ok: true, sent: 0, skipped: 'not_queued' });
    const n = await sendFcmToGfx(row.member_id, { title: row.title, body: row.body || '', url: row.url || '/' });
    await supabase.from('gfx_push_outbox').update({ sent_count: n, fcm_ready: FCM_READY }).eq('id', row.id);
    return res.json({ ok: true, sent: n });
  } catch (e) { return res.status(500).json({ error: e.message }); }
});

// FFP Pro push. A database trigger queues a row in pro_push_outbox and pg_net posts its id here. Claimed (sent_at
// set) before sending, so a replayed id sends nothing; only a row queued in the last day can be sent.
app.post('/api/push/pro-outbox', async (req, res) => {
  try {
    const id = req.body && req.body.id;
    if (!id || !/^[0-9a-f-]{36}$/i.test(String(id))) return res.status(400).json({ error: 'id required' });
    const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
    const { data: row } = await supabase.from('pro_push_outbox').update({ sent_at: new Date().toISOString() })
      .eq('id', id).is('sent_at', null).gte('created_at', since).select('id, member_id, title, body, url').maybeSingle();
    if (!row) return res.json({ ok: true, sent: 0, skipped: 'not_queued' });
    const n = await sendFcmToPro(row.member_id, { title: row.title, body: row.body || '', url: row.url || '/' });
    await supabase.from('pro_push_outbox').update({ sent_count: n, fcm_ready: FCM_READY }).eq('id', row.id);
    return res.json({ ok: true, sent: n });
  } catch (e) { return res.status(500).json({ error: e.message }); }
});

// Send a test push to one member (used by the Profile "send test" + for our own verification).
app.post('/api/push/test', async (req, res) => {
  try {
    const memberId = req.body && req.body.member_id;
    if (!memberId) return res.status(400).json({ error: 'member_id required' });
    const n = await sendPushToMember(memberId, { title: 'Find Fit People', body: 'Test notification — you are all set.', url: '/ffp-member-dashboard.html', icon: '/assets/icons/ffp-icon-192.png' });
    return res.json({ success: true, sent: n, push_ready: PUSH_READY });
  } catch (e) { return res.status(500).json({ error: e.message }); }
});

// ──────────────────────────────────────────────────────────────────────────────────────────
// GOOGLE PLACES (New) PROXY — venue search for Log Activity. The API key lives ONLY here
// (env GOOGLE_PLACES_KEY); the app never sees it. Place Details are cached in places_cache so
// repeat venues don't re-bill. Autocomplete is session-billed (free) when ended with a Details call.
// ──────────────────────────────────────────────────────────────────────────────────────────
// LOCATION via FREE OpenStreetMap (Photon, komoot) — NO API key, NO billing. Worldwide place
// autocomplete + reverse geocode. Photon returns coords + structured parts in ONE call, so we pack
// them into the place_id (ph_<base64>) and /details just decodes it — no second network call, no cost.
const PHOTON = 'https://photon.komoot.io';
const GEO_UA = 'FindFitPeople/1.0 (https://findfitpeople.com)';
function _photonMap(f) {
  const p = (f && f.properties) || {};
  const g = (f && f.geometry) || {};
  const co = Array.isArray(g.coordinates) ? g.coordinates : [];
  const cityish = p.city || p.town || p.village || (['city', 'town', 'village', 'hamlet', 'municipality'].indexOf(p.type) >= 0 ? p.name : '') || '';
  const name = p.name || [p.housenumber, p.street].filter(Boolean).join(' ') || cityish || p.state || p.country || '';
  return {
    name: name,
    components: {
      country: p.country || '', country_code: String(p.countrycode || '').toUpperCase(),
      region: p.state || p.county || '', city: cityish,
      area: p.district || p.suburb || p.locality || p.neighbourhood || ''
    },
    lat: (co.length === 2) ? Number(co[1]) : null,
    lng: (co.length === 2) ? Number(co[0]) : null
  };
}
function _encPlace(o) { try { return 'ph_' + Buffer.from(JSON.stringify(o)).toString('base64'); } catch (e) { return ''; } }
function _decPlace(id) { try { return JSON.parse(Buffer.from(String(id).slice(3), 'base64').toString('utf8')); } catch (e) { return null; } }

// Google Places (New) — richer, worldwide venue search. Key stays server-side (GOOGLE_PLACES_KEY).
const GKEY = process.env.GOOGLE_PLACES_KEY || '';
const GPLACES = 'https://places.googleapis.com/v1';
function _gComponents(comps) {
  comps = Array.isArray(comps) ? comps : [];
  const pick = function (t) { const c = comps.find(function (x) { return Array.isArray(x.types) && x.types.indexOf(t) >= 0; }); return c ? (c.longText || c.long_name || '') : ''; };
  const pickS = function (t) { const c = comps.find(function (x) { return Array.isArray(x.types) && x.types.indexOf(t) >= 0; }); return c ? (c.shortText || c.short_name || '') : ''; };
  return {
    country: pick('country') || '', country_code: String(pickS('country') || '').toUpperCase(),
    region: pick('administrative_area_level_1') || '',
    city: pick('locality') || pick('postal_town') || pick('administrative_area_level_2') || '',
    area: pick('sublocality') || pick('sublocality_level_1') || pick('neighborhood') || ''
  };
}

// Type-ahead place search (cities, suburbs, venues — anywhere). GOOGLE first (far more places),
// with a free OpenStreetMap (Photon) fallback so search never fully breaks if Google is unavailable.
app.get('/api/places/suggest', async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (q.length < 2) return res.json({ suggestions: [] });
  const lat = parseFloat(req.query.lat), lng = parseFloat(req.query.lng);
  /* kind=area: towns, cities, suburbs and districts only, never venues or businesses.
     Used where a place is somewhere people live (a community's area), not where they meet. */
  const areaOnly = String(req.query.kind || '') === 'area';
  // 1) Google Places Autocomplete (New) — Google place_id resolved by /details (+cached, no re-bill).
  if (GKEY) {
    try {
      const body = { input: q };
      if (areaOnly) body.includedPrimaryTypes = ['(regions)'];
      if (!isNaN(lat) && !isNaN(lng)) body.locationBias = { circle: { center: { latitude: lat, longitude: lng }, radius: 50000 } };
      const r = await fetch(GPLACES + '/places:autocomplete', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': GKEY },
        body: JSON.stringify(body), signal: AbortSignal.timeout(8000)
      });
      if (r.ok) {
        const j = await r.json();
        const out = ((j && j.suggestions) || []).map(function (s) {
          const p = s.placePrediction; if (!p || !p.placeId) return null;
          const sf = p.structuredFormat || {};
          const main = (sf.mainText && sf.mainText.text) || (p.text && p.text.text) || '';
          if (!main) return null;
          const secondary = (sf.secondaryText && sf.secondaryText.text) || '';
          return { place_id: p.placeId, main: main, secondary: secondary, text: (p.text && p.text.text) || [main, secondary].filter(Boolean).join(', ') };
        }).filter(Boolean);
        if (out.length) return res.json({ suggestions: out });
      }
    } catch (e) { /* fall through to Photon */ }
  }
  // 2) Fallback: free OpenStreetMap (Photon), self-contained ph_ place_ids.
  try {
    let url = PHOTON + '/api/?q=' + encodeURIComponent(q) + '&limit=6&lang=en';
    if (areaOnly) url += '&layer=city&layer=district&layer=locality';
    if (!isNaN(lat) && !isNaN(lng)) url += '&lat=' + lat + '&lon=' + lng;
    const r = await fetch(url, { headers: { 'User-Agent': GEO_UA }, signal: AbortSignal.timeout(8000) });
    if (!r.ok) return res.json({ suggestions: [] });
    const j = await r.json();
    const out = ((j && j.features) || []).map(function (f) {
      const d = _photonMap(f);
      if (!d.name && !d.components.city) return null;
      const sec = [d.components.city, d.components.region, d.components.country].filter(function (x, i, a) { return x && x !== d.name && a.indexOf(x) === i; });
      return { place_id: _encPlace({ n: d.name, c: d.components, la: d.lat, lo: d.lng }), main: d.name, secondary: sec.join(', '), text: [d.name].concat(sec).join(', ') };
    }).filter(Boolean);
    return res.json({ suggestions: out });
  } catch (e) { return res.json({ suggestions: [] }); }
});

// Resolve a chosen place → name + coords + components. Photon results are self-contained (packed in
// the place_id), so no external call is needed.
app.get('/api/places/details', async (req, res) => {
  try {
    const placeId = String(req.query.place_id || '').trim();
    if (!placeId) return res.status(400).json({ error: 'place_id required' });
    if (placeId.slice(0, 3) === 'ph_') {
      const d = _decPlace(placeId);
      if (!d) return res.status(502).json({ error: 'bad_place' });
      const c = d.c || {};
      return res.json({
        place_id: placeId, name: d.n || '',
        address: [c.area, c.city, c.region, c.country].filter(Boolean).join(', '),
        lat: (d.la != null) ? Number(d.la) : null, lng: (d.lo != null) ? Number(d.lo) : null,
        maps_url: (d.la != null && d.lo != null) ? ('https://www.openstreetmap.org/?mlat=' + d.la + '&mlon=' + d.lo) : '',
        components: { country: c.country || '', country_code: c.country_code || '', region: c.region || '', city: c.city || '', area: c.area || '' }
      });
    }
    // Legacy Google place_ids (from cached historical picks) — serve from places_cache if present.
    try {
      const { data: hit } = await supabase.from('places_cache').select('*').eq('place_id', placeId).maybeSingle();
      if (hit && hit.lat != null && hit.lng != null) {
        return res.json({ place_id: hit.place_id, name: hit.name, address: hit.address, lat: Number(hit.lat), lng: Number(hit.lng), maps_url: hit.maps_url,
          components: { country: hit.country || '', country_code: hit.country_code || '', region: hit.region || '', city: hit.city || '', area: hit.area || '' }, cached: true });
      }
    } catch (e) {}
    // Google Place Details (New) — resolve + cache so the same venue never re-bills.
    if (GKEY && placeId.slice(0, 3) !== 'ph_') {
      try {
        const r = await fetch(GPLACES + '/places/' + encodeURIComponent(placeId), {
          headers: { 'X-Goog-Api-Key': GKEY, 'X-Goog-FieldMask': 'id,displayName,formattedAddress,location,addressComponents' },
          signal: AbortSignal.timeout(8000)
        });
        if (r.ok) {
          const p = await r.json();
          const comp = _gComponents(p.addressComponents);
          const name = (p.displayName && p.displayName.text) || comp.city || '';
          const lat = (p.location && p.location.latitude != null) ? Number(p.location.latitude) : null;
          const lng = (p.location && p.location.longitude != null) ? Number(p.location.longitude) : null;
          const address = p.formattedAddress || [comp.area, comp.city, comp.region, comp.country].filter(Boolean).join(', ');
          const maps_url = (lat != null && lng != null) ? ('https://www.google.com/maps/search/?api=1&query=' + lat + ',' + lng + '&query_place_id=' + placeId) : '';
          try { await supabase.from('places_cache').upsert({ place_id: placeId, name: name, address: address, lat: lat, lng: lng, maps_url: maps_url, country: comp.country, country_code: comp.country_code, region: comp.region, city: comp.city, area: comp.area }, { onConflict: 'place_id' }); } catch (e) {}
          return res.json({ place_id: placeId, name: name, address: address, lat: lat, lng: lng, maps_url: maps_url, components: comp });
        }
      } catch (e) { /* fall through */ }
    }
    return res.status(404).json({ error: 'unknown_place' });
  } catch (e) { return res.status(500).json({ error: e.message }); }
});

// Reverse-geocode a dropped pin / one-tap GPS point via Photon (free OSM). Returns the same flat
// (city/country/venue) + {components} shape the app already reads.
app.get('/api/places/reverse', async (req, res) => {
  try {
    const lat = parseFloat(req.query.lat), lng = parseFloat(req.query.lng);
    if (isNaN(lat) || isNaN(lng)) return res.status(400).json({ error: 'lat/lng required' });
    const r = await fetch(PHOTON + '/reverse?lat=' + lat + '&lon=' + lng + '&lang=en', { headers: { 'User-Agent': GEO_UA }, signal: AbortSignal.timeout(8000) });
    if (!r.ok) return res.status(502).json({ error: 'geocode_error' });
    const j = await r.json();
    const f = (j && j.features && j.features[0]) || null;
    if (!f) return res.status(502).json({ error: 'no_result' });
    const d = _photonMap(f);
    const nm = d.name || d.components.city || (lat.toFixed(4) + ', ' + lng.toFixed(4));
    return res.json({
      lat: lat, lng: lng, name: nm, venue: nm,
      city: d.components.city, country: d.components.country, region: d.components.region, area: d.components.area,
      maps_url: 'https://www.openstreetmap.org/?mlat=' + lat + '&mlon=' + lng, components: d.components
    });
  } catch (e) { return res.status(500).json({ error: e.message }); }
});

// ──────────────────────────────────────────────────────────────────────────────────────────
// OPEN FOOD FACTS PROXY — world-class food database for the Calorie Tracker. OFF is free + keyless;
// we proxy it (CSP-safe, lets us normalize the messy nutriments + cache barcode lookups in foods_cache).
// All values normalized to a per-100g basis (serving:100, unit:'g') so the client scales by grams.
// ──────────────────────────────────────────────────────────────────────────────────────────
const OFF_BASE = 'https://world.openfoodfacts.org';
const OFF_UA = 'FFPPassport/1.0 (https://findfitpeople.com)';   // OFF asks every client to send a UA

// Standard serving sizes (grams) for common foods, so every food opens at a realistic portion the user can
// adjust or multiply — not a flat 100 g. Checked most-specific first. Used only when OFF has no serving_quantity.
const SERVING_GUESS = [
  ['chicken breast', 120], ['sweet potato', 130], ['peanut butter', 32], ['greek yogurt', 170], ['greek yoghurt', 170],
  ['protein shake', 30], ['protein powder', 30], ['olive oil', 14], ['egg white', 33],
  ['egg', 58], ['banana', 118], ['apple', 182], ['orange', 131], ['pear', 178], ['avocado', 150], ['strawberr', 150], ['blueberr', 140], ['grape', 150],
  ['chicken', 120], ['salmon', 100], ['tuna', 100], ['steak', 120], ['beef', 120], ['pork', 120], ['lamb', 120], ['turkey', 120], ['prawn', 85], ['shrimp', 85], ['bacon', 30], ['sausage', 60], ['fish', 120], ['cod', 120],
  ['rice', 150], ['pasta', 140], ['noodle', 140], ['couscous', 150], ['quinoa', 150], ['potato', 170],
  ['bagel', 85], ['tortilla', 60], ['wrap', 60], ['bread', 40], ['toast', 40], ['oats', 40], ['porridge', 40], ['cereal', 40], ['granola', 45], ['cracker', 16], ['rice cake', 9],
  ['milk', 200], ['yogurt', 150], ['yoghurt', 150], ['cheese', 30], ['butter', 10], ['cream', 30], ['hummus', 30],
  ['almond', 30], ['cashew', 30], ['walnut', 30], ['peanut', 30], ['nut', 30], ['seed', 15],
  ['broccoli', 90], ['carrot', 60], ['tomato', 90], ['spinach', 30], ['lettuce', 30], ['salad', 80], ['cucumber', 60], ['pepper', 60], ['onion', 60], ['mushroom', 70], ['peas', 80], ['beans', 130], ['lentil', 130], ['chickpea', 130], ['corn', 90],
  ['chocolate', 25], ['biscuit', 15], ['cookie', 15], ['crisp', 30], ['chip', 30], ['popcorn', 15],
  ['honey', 21], ['jam', 20], ['sugar', 4], ['ketchup', 15], ['mayo', 15], ['dressing', 15], ['sauce', 30],
  ['coffee', 240], ['tea', 240], ['juice', 250], ['soda', 330], ['beer', 330], ['wine', 150], ['smoothie', 250]
];
function guessServingGrams(name) {
  const s = String(name || '').toLowerCase();
  for (const [kw, g] of SERVING_GUESS) { if (s.indexOf(kw) !== -1) return g; }
  return 0;
}

function offNormalize(p) {
  if (!p) return null;
  const n = p.nutriments || {};
  let kcal = Math.round(Number((n['energy-kcal_100g'] != null) ? n['energy-kcal_100g'] : n['energy-kcal']) || 0);
  if (!kcal) { const kj = Number((n['energy-kj_100g'] != null) ? n['energy-kj_100g'] : n['energy-kj']) || 0; if (kj) kcal = Math.round(kj / 4.184); } // many products only carry kJ
  if (!kcal) return null;   // no usable energy → not worth showing
  const name = String(p.product_name || p.product_name_en || '').trim();
  if (!name) return null;
  const brand = String(Array.isArray(p.brands) ? p.brands.join(',') : (p.brands || '')).split(',')[0].trim();
  const num = (v) => +(Number(v) || 0).toFixed(1);
  // Real serving size (grams) when OFF provides it → the app's "By quantity" uses this instead of 100g.
  // Nutrition stays per-100g (serving:100), so the client still scales by grams correctly.
  let servingG = Number(p.serving_quantity) || 0;
  if (!(servingG > 0 && servingG <= 2000)) servingG = 0;
  if (!servingG) servingG = guessServingGrams(name);               // curated standard serving for common whole foods
  return {
    barcode: String(p.code || p._id || ''),
    name: brand ? (name + ' (' + brand + ')') : name,
    serving: 100, unit: 'g',
    serving_g: servingG || null,                                   // realistic per-serving grams (null = unknown)
    serving_label: (String(p.serving_size || '').trim() || (servingG ? (Math.round(servingG) + ' g serving') : null)),
    kcal: kcal,
    p: num(n.proteins_100g),
    c: num(n.carbohydrates_100g),
    f: num(n.fat_100g)
  };
}

// OpenFoodFacts text search is FLAKY — any single endpoint 5xx's often. Try them in order and use the
// first that returns usable foods: (1) SearchALicious (search.openfoodfacts.org, `hits`), (2) OFF v2
// (`products`), (3) legacy cgi (`products`). Returns [] only when ALL are down.
async function offTextSearch(q) {
  const attempts = [
    { url: 'https://search.openfoodfacts.org/search?q=' + encodeURIComponent(q) + '&page_size=20&fields=code,product_name,brands,nutriments,serving_quantity,serving_size', key: 'hits' },
    { url: OFF_BASE + '/api/v2/search?search_terms=' + encodeURIComponent(q) + '&page_size=20&fields=code,product_name,product_name_en,brands,nutriments,serving_quantity,serving_size', key: 'products' },
    { url: OFF_BASE + '/cgi/search.pl?search_terms=' + encodeURIComponent(q) + '&search_simple=1&action=process&json=1&page_size=20&fields=code,product_name,product_name_en,brands,nutriments,serving_quantity,serving_size', key: 'products' },
  ];
  for (const a of attempts) {
    try {
      const r = await fetch(a.url, { headers: { 'User-Agent': OFF_UA }, signal: AbortSignal.timeout(7000) });
      if (!r.ok) continue;
      const j = await r.json();
      const foods = ((j && j[a.key]) || []).map(offNormalize).filter(Boolean).slice(0, 20);
      if (foods.length) return foods;
    } catch (e) { /* try the next source */ }
  }
  return [];
}

// Live text search → normalized foods (per-100g).
app.get('/api/food/search', async (req, res) => {
  try {
    const q = String(req.query.q || '').trim();
    if (q.length < 2) return res.json({ foods: [] });
    const foods = await offTextSearch(q);
    res.set('Cache-Control', 'public, max-age=86400');
    return res.json({ foods });
  } catch (e) { return res.status(500).json({ error: e.message, foods: [] }); }
});

// Barcode lookup → one normalized food. Cached in foods_cache so repeat scans are instant.
app.get('/api/food/barcode', async (req, res) => {
  try {
    const code = String(req.query.code || '').replace(/[^0-9]/g, '');
    if (!code) return res.status(400).json({ error: 'code required' });
    try {
      const { data: hit } = await supabase.from('foods_cache').select('*').eq('barcode', code).maybeSingle();
      if (hit && hit.kcal != null) {
        return res.json({ food: { barcode: hit.barcode, name: hit.name, serving: 100, unit: 'g',
          kcal: Number(hit.kcal), p: Number(hit.protein_g || 0), c: Number(hit.carbs_g || 0), f: Number(hit.fat_g || 0) }, cached: true });
      }
    } catch (e) {}
    const r = await fetch(OFF_BASE + '/api/v2/product/' + encodeURIComponent(code) + '.json?fields=code,product_name,product_name_en,brands,nutriments,serving_quantity,serving_size', { headers: { 'User-Agent': OFF_UA } });
    const j = await r.json();
    if (!j || j.status === 0 || !j.product) return res.status(404).json({ error: 'not_found' });
    const food = offNormalize(j.product);
    if (!food) return res.status(404).json({ error: 'no_nutrition' });
    try {
      await supabase.from('foods_cache').upsert({
        barcode: food.barcode || code, name: food.name, kcal: food.kcal,
        protein_g: food.p, carbs_g: food.c, fat_g: food.f, updated_at: new Date().toISOString()
      }, { onConflict: 'barcode' });
    } catch (e) {}
    return res.json({ food });
  } catch (e) { return res.status(500).json({ error: e.message }); }
});

// ──────────────────────────────────────────────────────────────────────────────────────────
// AI WORKOUT GENERATOR — prompt (text/voice) → a structured, guided workout plan via Claude.
// Key lives ONLY here (env ANTHROPIC_API_KEY). Model overridable via env WORKOUT_MODEL.
// Output is normalized to a strict shape the app's guided runner can drive directly.
// ──────────────────────────────────────────────────────────────────────────────────────────
const ANTHROPIC_KEY = process.env.ANTHROPIC_API_KEY || '';
const WORKOUT_MODEL = process.env.WORKOUT_MODEL || 'claude-haiku-4-5-20251001';

function parseWorkoutJSON(text) {
  if (!text) return null;
  try { return JSON.parse(text); } catch (e) {}
  var m = String(text).replace(/```json/gi, '').replace(/```/g, '');
  var s = m.indexOf('{'), e2 = m.lastIndexOf('}');
  if (s >= 0 && e2 > s) { try { return JSON.parse(m.slice(s, e2 + 1)); } catch (e) {} }
  return null;
}
// ── WORKOUT GENERATOR v2 (2026-11-04) ─────────────────────────────────────────────────────────
// Root cause of "a conditioning request comes back as straight sets with 500 reps of rowing":
//   1. the old schema only had sets/reps/rest, and the prompt BANNED rounds, so every session was forced
//      into straight sets — the app's Circuit / AMRAP / EMOM / Tabata / For Time formats were never used;
//   2. the normaliser stripped style/link/rounds/capMin/emomMin/tab* even if the model sent them;
//   3. no units — "500m" / "30s" arrived as bare numbers, so the builder showed REPS 500 for a rower;
//   4. no time budget — a "30 minute" request was never checked against what was built.
// v2: the model chooses the FORMAT the request calls for and returns it in the exact shape the builder and
// the guided player already run (block leader carries style + params; the rest of the block has link:true).
// The server then enforces units, the one-style rule, and the requested session length, and asks the model
// to rebuild once if a conditioning request still comes back as straight sets.
const WORKOUT_STYLES = ['sets', 'superset', 'circuit', 'amrap', 'emom', 'tabata', 'fortime'];
const WORKOUT_GEN_MODEL = process.env.WORKOUT_GEN_MODEL || 'claude-sonnet-5-5';

const WORKOUT_GEN_SYS =
  'You are an elite strength & conditioning coach writing ONE session for a fitness app that will guide the member through it with timers. ' +
  'Return ONLY valid minified JSON (no markdown, no prose) with this exact shape: ' +
  '{"title":string,"focus":string,"duration_min":number,"style":string,' +
  '"warmup":[{"name":string,"duration_sec":number,"note":string}],' +
  '"exercises":[{"name":string,"reps":string,"sets":number,"rest_sec":number,"weight":string,"note":string,' +
  '"style":string,"link":boolean,"rounds":number,"capMin":number,"emomMin":number,"tabWork":number,"tabRest":number,"once":boolean}],' +
  '"cooldown":[{"name":string,"duration_sec":number,"note":string}]}. ' +

  'STEP 1 — PICK THE FORMAT the request calls for. ONE format ("style") for the whole session: ' +
  '"sets" = straight sets (strength, hypertrophy, technique, rehab, mobility); ' +
  '"superset" = pairs/trios back to back (time-efficient strength or hypertrophy); ' +
  '"circuit" = stations done in order for a number of rounds, rest after each round; ' +
  '"amrap" = as many rounds as possible in a time cap; ' +
  '"emom" = every minute on the minute, rotating stations; ' +
  '"tabata" = fixed work/rest intervals; ' +
  '"fortime" = fixed work done as fast as possible under a time cap. ' +
  'CONDITIONING, metcon, HIIT, engine, fitness, fat loss, cardio, endurance, sweat, interval or "get fit" requests MUST use circuit, amrap, emom, tabata or fortime — NEVER "sets". ' +
  'Strength / muscle / power requests use "sets" or "superset". If the member names a format (EMOM, AMRAP, Tabata, circuit, for time, supersets), use it. ' +

  'STEP 2 — FIT THE CLOCK. If a session length is stated, warm-up + main work + cool-down must add up to that length (within 2 minutes) and duration_min must equal it. ' +
  'Split: up to 30 min = warm-up 5-6 min, cool-down 3-4 min, the rest is main work; 45-60 min = warm-up 8-10 min, cool-down 5-6 min. No length stated = 45 min. ' +
  'Size the main work to its share of the clock: amrap capMin, emomMin, fortime capMin, tabata rounds, and circuit/superset rounds x (station time + rest) must fill it. ' +
  'A length written next to a format ("15 minute EMOM", "AMRAP 20", "Tabata 16 min", "30 min cap") is the length of THAT block, not the whole session: set capMin/emomMin/tabata rounds to it and add the warm-up and cool-down on top. ' +
  'For Time: when the member names a fixed workload (e.g. "100 burpees"), capMin is a realistic finishing time plus about 50%, not padding to fill an hour. ' +

  'STEP 3 — WRITE THE BLOCK(S). The FIRST exercise of a block carries "style" and that block\'s parameters; every later exercise in the SAME block has "link":true. ' +
  'superset and circuit may have 2-4 blocks (each new block starts with link:false and its own style + rounds). amrap, emom, tabata, fortime and sets are ONE block. ' +
  'Parameters, on the block\'s first exercise only: ' +
  'sets: every exercise has its own "sets" (2-5) and "rest_sec" (45-180, heavier = more), no link. ' +
  'superset: "rounds" 3-4, "rest_sec" = rest after each round (60-120), 2-3 exercises. ' +
  'circuit: "rounds" 2-6, "rest_sec" = rest after each full round (45-120), 3-6 stations. ' +
  'amrap: "capMin" 8-20, 3-5 stations, rest_sec 0. ' +
  'emom: "emomMin" = total minutes, a multiple of the number of stations (2-4 stations); each station\'s work must take 30-45 seconds so there is rest left in the minute; rest_sec 0. ' +
  'tabata: "tabWork" 20-40, "tabRest" 10-20, "rounds" = total intervals (8 per station, 2-4 stations). ' +
  'fortime: "rounds" 1-5, "capMin" = time cap; a buy-in or cash-out move has "once":true. ' +

  'STEP 4 — UNITS. "reps" is ALWAYS a string of a number and a unit separated by a space, or a bare number for repetitions: ' +
  '"12" (reps), "500 m" (distance, always metres, never km), "15 cal" (calories), "40 sec" (time). ' +
  'Rower, ski erg, assault/echo/air bike, bike, run, treadmill, sled and carries are NEVER plain reps — use m, cal or sec (e.g. rower "250 m" or "12 cal", ski erg "200 m", assault bike "10 cal", sled push "20 m", farmer carry "40 m"). ' +
  'Battle ropes, planks, holds, skipping, wall sits and any timed effort use sec. Distances and calories must be realistic for the time available. ' +
  'Lifts are reps even when their name contains a machine word: "DB bent-over row", "Renegade row", "Upright row", "Cable row" are reps, never cal or m. ' +
  'Tabata needs at least 2 stations; AMRAP, EMOM and circuits for conditioning need at least 3. ' +

  'STEP 5 — QUALITY. The warm-up starts with ONE light cardio entry of 120-300 sec, then dynamic drills of 20-40 sec each that prepare the exact patterns the main work uses. ' +
  'The main work is balanced (e.g. a conditioning session mixes a machine, a lower-body move, an upper-body push or pull, and a full-body or core move) and ordered sensibly. ' +
  'The cool-down is 3-4 static stretches of 30-60 sec targeting what was worked. ' +
  'Respect the stated location and equipment: "gym" means gym kit is available (rower, ski erg, assault bike, kettlebells, dumbbells, barbell, sled, wall balls, box); "home"/"no equipment" means bodyweight only unless items are listed. ' +
  'Respect level, injuries and limits. Exercise names are the standard gym name, 24 characters or fewer (e.g. "KB thruster", "DB snatch", "Wall ball", "Rower"). ' +
  '"weight" is a short cue ("bodyweight", "moderate", "16-24 kg"). "note" is a coaching cue of 8 words or fewer. ' +
  'Volume lives ONLY in sets/rounds/capMin/emomMin — never write "repeat", "x3" or "rounds" inside a name or note. Output JSON only.';

// Detects what the member asked for, so the server can hold the model to it.
function workoutIntent(prompt) {
  var p = String(prompt || '').toLowerCase();
  var mins = null;
  var m = p.match(/(\d{1,3})\s*(?:-|to)?\s*(?:\d{1,3}\s*)?(?:min|mins|minute|minutes)\b/);
  if (m) mins = Math.max(5, Math.min(120, parseInt(m[1], 10)));
  var hr = p.match(/(\d(?:\.\d)?)\s*(?:h|hr|hrs|hour|hours)\b/);
  if (!mins && hr) mins = Math.max(5, Math.min(120, Math.round(parseFloat(hr[1]) * 60)));
  var named = null;
  // A length written next to a format word is that block's length, not the session's.
  var blockMin = null, bm =
    p.match(/\b(?:emom|amrap|tabata|for time)\b\D{0,12}?(\d{1,3})\s*(?:min|mins|minute|minutes)?\b(?!\s*(?:rounds?|stations?|reps?|x\b|burpees?|cal|m\b|metres?|meters?|sec))/) ||
    p.match(/(\d{1,3})\s*[- ]?\s*(?:min|mins|minute|minutes)\s*(?:emom|amrap|tabata|cap\b)/);
  if (bm) { blockMin = Math.max(4, Math.min(60, parseInt(bm[1], 10))); if (mins === blockMin) mins = null; }
  if (/\bemom\b|every minute/.test(p)) named = 'emom';
  else if (/\bamrap\b|as many rounds/.test(p)) named = 'amrap';
  else if (/\btabata\b/.test(p)) named = 'tabata';
  else if (/\bfor time\b|\bchipper\b/.test(p)) named = 'fortime';
  else if (/\bsuper ?sets?\b/.test(p)) named = 'superset';
  else if (/\bcircuit\b/.test(p)) named = 'circuit';
  else if (/\bstraight sets\b/.test(p)) named = 'sets';
  var conditioning = /condition|metcon|hiit|\bengine\b|cardio|fat ?loss|burn|sweat|endurance|interval|aerobic|anaerobic|work capacity|get fit|fitness test|hyrox|crossfit|fat burn/.test(p);
  var strength = /strength|hypertroph|muscle|\bmass\b|\bpower\b|max(?:imal)?\b|heavy|1rm|bodybuild/.test(p);
  if (blockMin && !named) named = /cap\b/.test(p) ? 'fortime' : null;
  return { mins: mins, blockMin: blockMin, named: named, conditioning: conditioning && !strength ? true : (conditioning && strength ? 'mixed' : false) };
}

// Machines and locomotion (metres / calories / time). "Row" only counts as the rowing MACHINE on its own or as
// rower/rowing — "DB bent-over row", "renegade row", "upright row" are lifts and stay in reps.
const _CARDIO_RX = /\b(rower|rowing|row erg|ski ?erg|assault|echo bike|air ?bike|airdyne|bike|cycle|cycling|spin|run|running|treadmill|jog|sprint|sled|carry|carries|farmer|yoke|swim|stair climber|elliptical)\b|^row$/i;
const _TIMED_RX = /\b(plank|hold|hang|wall sit|battle rope|ropes|skip|skipping|jump rope|double.?unders?|hollow|l-sit|isometric|shadow ?box|high knees|jumping jacks|mountain climbers?)\b/i;

// One clean "reps" string the builder and player both read: "12" | "500 m" | "15 cal" | "40 sec".
function normalizeReps(raw, name) {
  var s = String(raw == null ? '' : raw).trim().toLowerCase();
  var nm = String(name || '');
  var n = (s.match(/\d+(?:\.\d+)?/) || [null])[0];
  if (/\bmax\b|amrap/.test(s) && !n) return 'max';
  if (n == null) n = _CARDIO_RX.test(nm) ? '250' : (_TIMED_RX.test(nm) ? '30' : '10');
  var v = parseFloat(n);
  if (/\d\s*km\b|\bkm\b|kilomet/.test(s)) return Math.round(v * 1000) + ' m';
  if (/\d\s*(?:mi|mile|miles)\b/.test(s)) return Math.round(v * 1609) + ' m';
  if (/\d\s*(?:m|meter|meters|metre|metres)\b/.test(s) && !/\bmin/.test(s)) return Math.round(v) + ' m';
  if (/\d\s*(?:cal|cals|calorie|calories|kcal)\b/.test(s)) return Math.round(v) + ' cal';
  if (/\d\s*(?:min|mins|minute|minutes)\b/.test(s)) return Math.round(v * 60) + ' sec';
  if (/\d\s*(?:s|sec|secs|second|seconds)\b/.test(s) || /^\d+\s*"$/.test(s)) return Math.round(v) + ' sec';
  if (/^\d+:\d{2}$/.test(s)) { var pr = s.split(':'); return (parseInt(pr[0], 10) * 60 + parseInt(pr[1], 10)) + ' sec'; }
  // A bare number on a machine/carry is never "reps": metres for distance-type moves, seconds for timed moves.
  if (_CARDIO_RX.test(nm)) {
    // Small numbers on a machine are calories, larger ones are metres; carries and sleds are always metres.
    if (/\b(sled|carry|carries|farmer|yoke|run|running|jog|sprint|shuttle|swim)\b/i.test(nm)) return Math.round(v) + ' m';
    return (v <= 60 ? Math.round(v) + ' cal' : Math.round(v) + ' m');
  }
  if (_TIMED_RX.test(nm)) return Math.round(v) + ' sec';
  var range = s.match(/^(\d+)\s*[-–]\s*(\d+)$/);
  if (range) return range[1] + '-' + range[2];
  return String(Math.round(v));
}

// Seconds one bout of an exercise takes, from its reps string.
function _boutSec(reps, name) {
  var s = String(reps || ''); var v = parseFloat((s.match(/\d+(?:\.\d+)?/) || ['10'])[0]);
  if (/ sec$/.test(s)) return v;
  if (/ m$/.test(s)) return v * (/\b(bike|cycle|spin)\b/i.test(name || '') ? 0.12 : /\b(run|treadmill|jog|sprint)\b/i.test(name || '') ? 0.3 : /\b(sled|carry|farmer|yoke)\b/i.test(name || '') ? 1.2 : 0.24);
  if (/ cal$/.test(s)) return v * 4;
  if (s === 'max') return 45;
  return Math.max(15, Math.min(75, v * 3));
}

// Estimated session length in minutes for a normalised plan (the player's timings).
function estimateWorkoutMin(plan) {
  var sec = 0;
  (plan.warmup || []).forEach(function (w) { sec += (w.duration_sec || 0) + 5; });
  (plan.cooldown || []).forEach(function (c) { sec += (c.duration_sec || 0) + 5; });
  var blocks = _workoutBlocks(plan.exercises || []);
  blocks.forEach(function (b, bi) {
    var L = b[0], st = L.style || plan.style || 'sets';
    var work = b.reduce(function (t, e) { return t + _boutSec(e.reps, e.name); }, 0);
    if (st === 'sets') b.forEach(function (e) { sec += (e.sets || 3) * (_boutSec(e.reps, e.name) + (e.rest_sec || 60)) + 20; });
    else if (st === 'amrap') sec += (L.capMin || 12) * 60;
    else if (st === 'emom') sec += (L.emomMin || 10) * 60;
    else if (st === 'tabata') sec += (L.rounds || 8) * ((L.tabWork || 20) + (L.tabRest || 10));
    else if (st === 'fortime') sec += Math.min((L.capMin || 15) * 60, (L.rounds || 1) * (work + 10 * b.length) + b.filter(function (e) { return e.once; }).length * 0);
    else sec += (L.rounds || 3) * (work + 10 * b.length + (L.rest_sec || 60));
    if (bi > 0) sec += 60;
  });
  return Math.round(sec / 60);
}

function _workoutBlocks(exs) {
  var out = [];
  exs.forEach(function (e) { if (e.link && out.length) out[out.length - 1].push(e); else out.push([e]); });
  return out;
}

function normalizeWorkout(plan) {
  if (!plan || typeof plan !== 'object') return null;
  var arr = function (x) { return Array.isArray(x) ? x : []; };
  var num = function (x, d) { var n = Number(x); return isFinite(n) ? n : d; };
  var str = function (x) { return (x == null) ? '' : String(x).trim(); };
  var clampInt = function (x, lo, hi) { return Math.max(lo, Math.min(hi, Math.round(x))); };
  var exsIn = arr(plan.exercises).filter(function (e) { return e && str(e.name) && !/^(repeat|rest)\b/i.test(str(e.name)); });
  // ONE style per workout (the builder's rule): the plan's style, else the first block leader's, else straight sets.
  var lead = exsIn.find(function (e) { return WORKOUT_STYLES.indexOf(str(e.style).toLowerCase()) > -1; });
  var style = str(plan.style).toLowerCase();
  if (WORKOUT_STYLES.indexOf(style) < 0) style = lead ? str(lead.style).toLowerCase() : 'sets';
  var multiBlock = style === 'superset' || style === 'circuit';
  // A circuit/superset sent without any link flags is ONE block, not a row of one-exercise blocks
  // (the player would run one-exercise blocks as straight sets).
  if (multiBlock && exsIn.length > 1 && !exsIn.some(function (e) { return e.link; })) exsIn.forEach(function (e, i) { e.link = i > 0; });
  var exercises = exsIn.map(function (e, i) {
    var name = str(e.name).replace(/\s*\(?\b(?:x\s*\d+|\d+\s*rounds?)\b\)?/ig, '').trim().slice(0, 40);
    var o = { name: name, reps: normalizeReps(e.reps, name), weight: str(e.weight), note: str(e.note).replace(/\b(repeat|x\s*\d+|\d+\s*rounds?)\b/ig, '').trim() };
    if (style === 'sets') {
      o.sets = clampInt(num(e.sets, 3), 1, 8); o.rest_sec = clampInt(num(e.rest_sec, 75), 20, 240); o.style = i === 0 ? 'sets' : undefined;
      if (!o.style) delete o.style;
      return o;
    }
    var leader = i === 0 || (multiBlock && !e.link);
    o.rest_sec = 0;
    if (leader) {
      o.style = style;
      if (style === 'superset' || style === 'circuit') { o.rounds = clampInt(num(e.rounds, num(e.sets, 3)), 1, 10); o.rest_sec = clampInt(num(e.rest_sec, 60), 0, 240); }
      if (style === 'amrap') o.capMin = clampInt(num(e.capMin, 12), 3, 40);
      if (style === 'emom') o.emomMin = clampInt(num(e.emomMin, 12), 4, 40);
      if (style === 'tabata') { o.tabWork = clampInt(num(e.tabWork, 20), 10, 60); o.tabRest = clampInt(num(e.tabRest, 10), 5, 60); o.rounds = clampInt(num(e.rounds, 8), 4, 40); }
      if (style === 'fortime') { o.rounds = clampInt(num(e.rounds, 3), 1, 10); o.capMin = clampInt(num(e.capMin, 15), 3, 45); }
    } else {
      o.link = true;
    }
    if (style === 'fortime' && e.once) o.once = true;
    return o;
  });
  // EMOM: total minutes must be a whole number of rotations through the stations.
  if (style === 'emom' && exercises.length) { var st = exercises.length; exercises[0].emomMin = Math.max(st, Math.round(exercises[0].emomMin / st) * st); }
  return {
    title: str(plan.title) || 'Workout',
    focus: str(plan.focus),
    style: style,
    duration_min: num(plan.duration_min, 0),
    warmup: arr(plan.warmup).map(function (w) { return { name: str(w.name), duration_sec: clampInt(num(w.duration_sec, 30), 10, 300), note: str(w.note) }; }).filter(function (w) { return w.name; }),
    exercises: exercises,
    cooldown: arr(plan.cooldown).map(function (c) { return { name: str(c.name), duration_sec: clampInt(num(c.duration_sec, 45), 20, 120), note: str(c.note) }; }).filter(function (c) { return c.name; })
  };
}

// Make the main work fill the requested clock: scale the block parameters, never the exercise choice.
function fitWorkoutToTime(plan, mins) {
  if (!mins || !plan || !plan.exercises.length) return plan;
  var best = JSON.stringify(plan.exercises), bestGap = Math.abs(mins - estimateWorkoutMin(plan));
  for (var pass = 0; pass < 8; pass++) {
    var est = estimateWorkoutMin(plan), diff = mins - est;
    if (Math.abs(diff) < bestGap) { bestGap = Math.abs(diff); best = JSON.stringify(plan.exercises); }
    if (Math.abs(diff) <= 2) break;
    var blocks = _workoutBlocks(plan.exercises);
    var step = diff > 0 ? 1 : -1;
    blocks.forEach(function (b) {
      var L = b[0], st = L.style || plan.style;
      var perBlock = diff / blocks.length;
      if (st === 'amrap') L.capMin = Math.max(4, Math.min(40, Math.round(L.capMin + perBlock)));
      else if (st === 'emom') { var n = b.length; L.emomMin = Math.max(n, Math.min(40, Math.round((L.emomMin + perBlock) / n) * n || n)); }
      else if (st === 'fortime') L.capMin = Math.max(4, Math.min(45, Math.round(L.capMin + perBlock)));
      else if (st === 'tabata') { var per = (L.tabWork + L.tabRest) / 60; L.rounds = Math.max(4, Math.min(40, Math.round(L.rounds + perBlock / per))); }
      else if (st === 'sets') b.forEach(function (e) { e.sets = Math.max(2, Math.min(8, e.sets + step)); });
      else L.rounds = Math.max(1, Math.min(10, L.rounds + step));
    });
  }
  if (Math.abs(mins - estimateWorkoutMin(plan)) > bestGap) plan.exercises = JSON.parse(best);
  plan.duration_min = mins;
  return plan;
}

// Movement patterns, so the server can tell a balanced session from five versions of the same move.
var _PATTERNS = [
  ['lower', /squat|lunge|step.?up|box jump|jump squat|squat jump|wall ball|thruster|leg press|split|pistol|bulgarian|sled/i],
  ['hinge', /deadlift|\brdl\b|swing|hip thrust|good ?morning|clean|snatch|glute bridge|kettlebell high pull/i],
  ['push', /press|push.?up|dip|thruster|burpee|wall ball|bench|landmine/i],
  ['pull', /\brows?\b|pull.?up|chin.?up|pulldown|face pull|curl|ski ?erg|rope climb|high pull|renegade/i],
  ['engine', /rower|row(?:ing)? machine|ski ?erg|bike|run|treadmill|skip|double.?under|battle rope|jumping jack|high knees|sprint|burpee|mountain climber|shuttle/i],
  ['core', /plank|crunch|sit.?up|dead bug|hollow|knee raise|leg raise|toes to bar|russian twist|ab wheel|v.?up|pallof|slam|carry/i]
];
function workoutPatterns(plan) {
  var seen = {};
  (plan.exercises || []).forEach(function (e) { _PATTERNS.forEach(function (pt) { if (pt[1].test(e.name)) seen[pt[0]] = 1; }); });
  return Object.keys(seen);
}
var _GYM_ONLY_RX = /barbell|\bbb\b|rower|ski ?erg|assault|echo bike|air ?bike|sled|cable|machine|leg press|smith|lat pulldown|treadmill|wall ball|kettlebell|\bkb\b|dumbbell|\bdb\b|box jump|pull.?up bar/i;

function workoutIssues(plan, intent, prompt) {
  var issues = [];
  if (!plan || !plan.exercises || !plan.exercises.length) return ['no exercises'];
  var p = String(prompt || '').toLowerCase();
  // Equipment the member said they don't have.
  if (/\b(no equipment|bodyweight only|body ?weight only|at home|home workout|hotel|no gym|park)\b/.test(p) && !/dumbbell|kettlebell|band|bar\b|weights/.test(p)) {
    var kit = plan.exercises.filter(function (e) { return _GYM_ONLY_RX.test(e.name); }).map(function (e) { return e.name; });
    if (kit.length) issues.push('The member has no equipment, but the session uses ' + kit.join(', ') + '. Use bodyweight moves only.');
  }
  // The same move twice in the main work.
  var names = {}, dup = [];
  plan.exercises.forEach(function (e) { var k = e.name.toLowerCase().replace(/[^a-z]/g, ''); if (names[k]) dup.push(e.name); names[k] = 1; });
  if (dup.length) issues.push('These moves appear twice in the main work: ' + dup.join(', ') + '. Use a different move.');
  // A conditioning session must hit the whole body, not one pattern.
  if (plan.style === 'tabata' && plan.exercises.length < 2) issues.push('A Tabata needs at least 2 stations to rotate through.');
  // Single-modality requests (treadmill sprints, spin intervals, rower only, low-impact cardio) are not held to the mix rule.
  var singleMode = /\b(treadmill|spin|bike intervals|rower only|row(?:ing)? intervals|run(?:ning)? intervals|interval run|sprint intervals|ski ?erg only|swim|stair|low.?impact|cardio)\b/.test(p);
  if (intent.conditioning === true && !singleMode && !/\b(upper|lower|leg|arm|chest|back|core|abs|glute)\b/.test(p)) {
    var pats = workoutPatterns(plan);
    if (plan.exercises.length < (plan.style === 'tabata' ? 2 : 3)) issues.push('A conditioning session needs at least ' + (plan.style === 'tabata' ? 2 : 3) + ' stations.');
    if (pats.length < 3) issues.push('The session is unbalanced (only ' + (pats.join(' and ') || 'one pattern') + '). Mix a machine or engine piece, a lower-body move, an upper-body push or pull, and a full-body or core move.');
  }
  if (intent.named && plan.style !== intent.named) issues.push('The member asked for ' + intent.named + ' but the session is ' + plan.style + '. Rebuild it as ' + intent.named + '.');
  else if (intent.conditioning === true && (plan.style === 'sets' || plan.style === 'superset')) issues.push('This is a conditioning request, so straight sets or supersets are wrong. Rebuild it as a circuit, AMRAP, EMOM, Tabata or For Time session.');
  if (intent.mins) { var est = estimateWorkoutMin(plan); if (Math.abs(est - intent.mins) > Math.max(3, intent.mins * 0.15)) issues.push('The member asked for ' + intent.mins + ' minutes but this runs about ' + est + ' minutes. Size warm-up, main work and cool-down to ' + intent.mins + ' minutes in total.'); }
  return issues;
}

// A model call that falls back to the standard workout model if the generator model is unavailable.
async function _aiJsonModel(model, sys, messages, maxTokens, timeoutMs) {
  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': ANTHROPIC_KEY, 'anthropic-version': '2023-06-01' }, signal: AbortSignal.timeout(timeoutMs || 40000),
      body: JSON.stringify({ model: model, max_tokens: maxTokens || 2400, system: sys, messages: messages })
    });
    const j = await r.json();
    if (!r.ok) { console.error('[gen] anthropic ' + model + ':', j && j.error); return null; }
    return (j.content || []).map(function (b) { return b.text || ''; }).join('').trim() || null;
  } catch (e) { console.error('[gen] ' + model + ':', e.message); return null; }
}

const NUTRITION_GEN_SYS =
  'You are an expert sports-nutrition coach creating ONE day of meals for a fitness app. ' +
  'Return ONLY valid minified JSON (no markdown, no prose) with this exact shape: ' +
  '{"title":string,"summary":string,"daily_kcal":number,"protein_g":number,"carbs_g":number,"fat_g":number,' +
  '"meals":[{"meal":string,"kcal":number,"items":[string]}],"tips":[string]}. ' +
  'Rules: 3-5 meals (e.g. Breakfast, Lunch, Dinner, Snacks) whose kcal sum is close to daily_kcal; ' +
  'each item is a short food + portion like "150g grilled chicken" or "1 cup oats with berries"; ' +
  'macros must be realistic and roughly consistent with the calories; respect any stated goal, calorie ' +
  'target, diet, allergy, dislike or training pattern; summary is one or two sentences; 2-4 short practical ' +
  'tips of 12 words or fewer. Output JSON only.';
async function _aiJson(sys, prompt, maxTokens) {
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': ANTHROPIC_KEY, 'anthropic-version': '2023-06-01' }, signal: AbortSignal.timeout(45000),
    body: JSON.stringify({ model: WORKOUT_MODEL, max_tokens: maxTokens || 1600, system: sys, messages: [{ role: 'user', content: prompt }] })
  });
  const j = await r.json();
  if (!r.ok) { console.error('[gen] anthropic:', j && j.error); return null; }
  var text = ''; try { text = (j.content || []).map(function (b) { return b.text || ''; }).join('').trim(); } catch (e) {}
  return text;
}
// A block length the member named (e.g. "15 minute EMOM") is set exactly, and the session length follows from it.
function applyBlockMinutes(plan, bmin) {
  if (!bmin || !plan || !plan.exercises.length) return plan;
  var L = plan.exercises[0], st = plan.style, n = plan.exercises.length;
  if (st === 'amrap') L.capMin = bmin;
  else if (st === 'emom') L.emomMin = Math.max(n, Math.round(bmin / n) * n);
  else if (st === 'fortime') L.capMin = bmin;
  else if (st === 'tabata') L.rounds = Math.max(4, Math.round(bmin * 60 / ((L.tabWork || 20) + (L.tabRest || 10))));
  plan.duration_min = estimateWorkoutMin(plan);
  return plan;
}

async function genWorkoutPlan(prompt) {
  if (!ANTHROPIC_KEY) return null;
  var t0 = Date.now(), intent = workoutIntent(prompt);
  var msgs = [{ role: 'user', content: String(prompt) }];
  var model = WORKOUT_GEN_MODEL;
  var text = await _aiJsonModel(model, WORKOUT_GEN_SYS, msgs, 4096, 38000);
  if (!text && model !== WORKOUT_MODEL) { model = WORKOUT_MODEL; text = await _aiJsonModel(model, WORKOUT_GEN_SYS, msgs, 4096, 25000); }
  var plan = text ? normalizeWorkout(parseWorkoutJSON(text)) : null;
  // Unreadable or cut-off answer: ask again from scratch (a "fix this" on half a JSON just repeats the cut-off).
  if ((!plan || !plan.exercises || !plan.exercises.length) && 56000 - (Date.now() - t0) > 15000) {
    var again = await _aiJsonModel(model, WORKOUT_GEN_SYS, msgs, 4096, Math.min(35000, 54000 - (Date.now() - t0)));
    if (again) { text = again; plan = normalizeWorkout(parseWorkoutJSON(again)); }
  }
  if (!plan || !plan.exercises || !plan.exercises.length) return null;
  // Wrong FORMAT can't be fixed by arithmetic: send the problems back once and take the rebuild if it is better.
  var formatIssues = function (p) { return workoutIssues(p, { named: intent.named, conditioning: intent.conditioning, mins: null }, prompt); };
  var iss = formatIssues(plan);
  var left = 56000 - (Date.now() - t0);
  if (iss.length && left > 12000) {
    var fixMsgs = msgs.concat([{ role: 'assistant', content: text }, { role: 'user', content: 'Fix these problems and return the full corrected JSON only: ' + iss.join(' ') }]);
    var text2 = await _aiJsonModel(model, WORKOUT_GEN_SYS, fixMsgs, 4096, Math.min(30000, left - 2000));
    var plan2 = text2 ? normalizeWorkout(parseWorkoutJSON(text2)) : null;
    if (plan2 && plan2.exercises.length && formatIssues(plan2).length < iss.length) plan = plan2;
  }
  if (!plan || !plan.exercises || !plan.exercises.length) return null;
  if (intent.blockMin) applyBlockMinutes(plan, intent.blockMin);
  else if (intent.mins) fitWorkoutToTime(plan, intent.mins);
  else plan.duration_min = estimateWorkoutMin(plan);
  return plan;
}
async function genNutritionPlan(prompt) {
  if (!ANTHROPIC_KEY) return null;
  var text = await _aiJson(NUTRITION_GEN_SYS, prompt); if (!text) return null;
  var plan = normalizeNutrition(parseWorkoutJSON(text));
  return (plan && plan.meals && plan.meals.length) ? plan : null;
}

// 7-DAY meal plan — a full week of DIFFERENT days, for the Meal Planner's follow / preview / shopping flow.
const NUTRITION_WEEK_SYS =
  'You are an expert sports-nutrition coach creating a 7-DAY meal plan for a fitness app. ' +
  'Return ONLY valid minified JSON (no markdown, no prose) with this exact shape: ' +
  '{"title":string,"summary":string,"daily_kcal":number,"protein_g":number,"carbs_g":number,"fat_g":number,' +
  '"days":[{"day":string,"meals":[{"meal":string,"kcal":number,"items":[string]}]}],"tips":[string]}. ' +
  'Rules: EXACTLY 7 objects in "days", labelled "Monday" through "Sunday" in order; each day has 3-5 meals ' +
  '(e.g. Breakfast, Lunch, Dinner, Snacks) whose kcal sum is close to daily_kcal; VARY the meals across the week ' +
  '(do not repeat the same day) while keeping every day near the same daily_kcal and macros; each item is a short ' +
  'food + portion like "150g grilled chicken" or "1 cup oats with berries"; daily_kcal/protein_g/carbs_g/fat_g are ' +
  'the per-day targets; respect any stated goal, calorie target, diet, allergy, dislike or training pattern; ' +
  'summary is one or two sentences; 2-4 short practical tips of 12 words or fewer. Output JSON only.';
function normalizeNutritionWeek(plan) {
  if (!plan || typeof plan !== 'object') return null;
  var arr = function (x) { return Array.isArray(x) ? x : []; };
  var num = function (x, d) { var n = Number(x); return isFinite(n) ? n : d; };
  var str = function (x) { return (x == null) ? '' : String(x).trim(); };
  var LBL = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  var days = arr(plan.days).map(function (d, i) {
    var meals = arr(d.meals).map(function (m) {
      return { meal: str(m.meal) || 'Meal', kcal: num(m.kcal, 0), items: arr(m.items).map(str).filter(Boolean) };
    }).filter(function (m) { return m.items.length; });
    return { day: str(d.day) || LBL[i] || ('Day ' + (i + 1)), meals: meals };
  }).filter(function (d) { return d.meals.length; }).slice(0, 7);
  if (days.length < 2) return null;
  return {
    title: str(plan.title) || 'Your 7-day meal plan',
    summary: str(plan.summary),
    daily_kcal: num(plan.daily_kcal, 0),
    protein_g: num(plan.protein_g, 0),
    carbs_g: num(plan.carbs_g, 0),
    fat_g: num(plan.fat_g, 0),
    days: days,
    tips: arr(plan.tips).map(str).filter(Boolean).slice(0, 6)
  };
}
async function genNutritionWeek(prompt) {
  if (!ANTHROPIC_KEY) return null;
  var text = await _aiJson(NUTRITION_WEEK_SYS, prompt, 5000); if (!text) return null;
  var plan = normalizeNutritionWeek(parseWorkoutJSON(text));
  return (plan && plan.days && plan.days.length) ? plan : null;
}

// SINGLE MEAL — swap one meal in an existing plan for a fresh alternative near the same calories.
const NUTRITION_MEAL_SYS =
  'You are an expert sports-nutrition coach. Return ONLY valid minified JSON (no markdown, no prose) with this ' +
  'exact shape: {"meal":{"meal":string,"kcal":number,"items":[string]}}. Build ONE alternative meal that fits the ' +
  'stated meal slot and stays close to the stated target calories; each item is a short food + portion like ' +
  '"150g grilled chicken"; respect any stated diet, allergy or dislike, and AVOID anything the user asked to avoid. Output JSON only.';
async function genNutritionMeal(prompt) {
  if (!ANTHROPIC_KEY) return null;
  var text = await _aiJson(NUTRITION_MEAL_SYS, prompt, 700); if (!text) return null;
  var j = null; try { j = parseWorkoutJSON(text); } catch (e) { return null; }
  var m = j && j.meal ? j.meal : j;
  if (!m || !Array.isArray(m.items)) return null;
  var str = function (x) { return (x == null) ? '' : String(x).trim(); };
  var items = m.items.map(str).filter(Boolean);
  if (!items.length) return null;
  return { meal: str(m.meal) || 'Meal', kcal: Number(m.kcal) || 0, items: items };
}

app.post('/api/workout/generate', async (req, res) => {
  try {
    if (!ANTHROPIC_KEY) return res.status(503).json({ error: 'ai_not_configured' });
    const prompt = String((req.body && req.body.prompt) || '').trim();
    if (prompt.length < 3) return res.status(400).json({ error: 'prompt required' });
    var plan = await genWorkoutPlan(prompt);
    if (!plan) return res.status(502).json({ error: 'ai_bad_output' });
    return res.json({ plan });
  } catch (e) { return res.status(500).json({ error: e.message }); }
});

// TRAINING PLAN — free-text goal → a multi-week periodised plan (Workout › Training Plan).
const TRAINING_PLAN_SYS =
  'You are an expert strength & conditioning coach building a multi-week TRAINING PLAN for a fitness app. ' +
  'Return ONLY valid minified JSON (no markdown, no prose) with this exact shape: ' +
  '{"title":string,"goal":string,"weeks":[{"week":number,"focus":string,"workouts":[{"title":string,"focus":string}]}]}. ' +
  'Rules: 4-8 weeks that progress sensibly (build to intensify to peak/deload) toward the stated goal; ' +
  'each week has 3-5 workouts; each workout has a short title (e.g. "Lower body strength") and a one-line focus; ' +
  'vary the focus across each week (push / pull / legs / conditioning / mobility as appropriate); respect any stated ' +
  'goal, level, days-per-week, equipment or time limits. Keep titles and focus concise. Output JSON only.';
async function genTrainingPlan(prompt) {
  if (!ANTHROPIC_KEY) return null;
  var text = await _aiJson(TRAINING_PLAN_SYS, prompt); if (!text) return null;
  var plan = null; try { plan = parseWorkoutJSON(text); } catch (e) { plan = null; }
  if (!plan || !Array.isArray(plan.weeks) || !plan.weeks.length) return null;
  var weeks = plan.weeks.map(function (w, i) {
    return {
      week: Number(w.week) || (i + 1),
      focus: String(w.focus || '').trim(),
      workouts: (Array.isArray(w.workouts) ? w.workouts : []).map(function (wo) {
        return { title: String(wo.title || 'Workout').trim(), focus: String(wo.focus || '').trim() };
      }).filter(function (wo) { return wo.title; })
    };
  }).filter(function (w) { return w.workouts.length; });
  if (!weeks.length) return null;
  return { title: String(plan.title || 'Training plan').trim(), goal: String(plan.goal || '').trim(), weeks: weeks };
}
app.post('/api/workout/plan', async (req, res) => {
  try {
    if (!ANTHROPIC_KEY) return res.status(503).json({ error: 'ai_not_configured' });
    const prompt = String((req.body && req.body.prompt) || '').trim();
    if (prompt.length < 3) return res.status(400).json({ error: 'prompt required' });
    var plan = await genTrainingPlan(prompt);
    if (!plan) return res.status(502).json({ error: 'ai_bad_output' });
    return res.json({ plan });
  } catch (e) { return res.status(500).json({ error: e.message }); }
});

// NUTRITION PLAN — free-text goal → a structured one-day meal plan (Calorie Tracker › Meal Planner / "Ask Coach").
function normalizeNutrition(plan) {
  if (!plan || typeof plan !== 'object') return null;
  var arr = function (x) { return Array.isArray(x) ? x : []; };
  var num = function (x, d) { var n = Number(x); return isFinite(n) ? n : d; };
  var str = function (x) { return (x == null) ? '' : String(x).trim(); };
  var meals = arr(plan.meals).map(function (m) {
    return { meal: str(m.meal) || 'Meal', kcal: num(m.kcal, 0), items: arr(m.items).map(str).filter(Boolean) };
  }).filter(function (m) { return m.items.length; });
  return {
    title: str(plan.title) || 'Your nutrition plan',
    summary: str(plan.summary),
    daily_kcal: num(plan.daily_kcal, 0),
    protein_g: num(plan.protein_g, 0),
    carbs_g: num(plan.carbs_g, 0),
    fat_g: num(plan.fat_g, 0),
    meals: meals,
    tips: arr(plan.tips).map(str).filter(Boolean).slice(0, 6)
  };
}

app.post('/api/nutrition/plan', async (req, res) => {
  try {
    if (!ANTHROPIC_KEY) return res.status(503).json({ error: 'ai_not_configured' });
    const body = req.body || {};
    const prompt = String(body.prompt || '').trim();
    if (prompt.length < 3) return res.status(400).json({ error: 'prompt required' });

    // Mode: single meal swap (Meal Planner › Adjust › Swap) — returns just {meal}, never persisted.
    if (body.mode === 'meal') {
      var meal = await genNutritionMeal(prompt);
      if (!meal) return res.status(502).json({ error: 'ai_bad_output' });
      return res.json({ meal });
    }

    // Mode: 7-day week plan (Meal Planner). Persisted like the single-day plan so it lands in Saved plans.
    const wantWeek = body.week === true || Number(body.days) >= 7;
    var plan = wantWeek ? await genNutritionWeek(prompt) : await genNutritionPlan(prompt);
    if (!plan) return res.status(502).json({ error: 'ai_bad_output' });
    let saved_id = null;
    try {
      const v = verifyRefreshToken(body.refresh || '');
      if (v) {
        const { data } = await supabase.from('nutrition_plans').insert({
          member_id: v.memberId, title: plan.title, summary: plan.summary,
          daily_kcal: plan.daily_kcal, protein_g: plan.protein_g, carbs_g: plan.carbs_g, fat_g: plan.fat_g,
          plan: plan, source_prompt: prompt
        }).select('id').single();
        saved_id = (data && data.id) || null;
      }
    } catch (e) {}
    return res.json({ plan, saved_id });
  } catch (e) { return res.status(500).json({ error: e.message }); }
});

// PRO WORKOUT DRAFT — coach asks the AI Coach for a workout; returns an editable structure (exercises + target sets).
// The coach edits it, then logs it live or assigns it (saved via the pro_workout_* RPCs).
app.post('/api/pro/workout/draft', async (req, res) => {
  try {
    if (!ANTHROPIC_KEY) return res.status(503).json({ error: 'ai_not_configured' });
    const prompt = String((req.body && req.body.prompt) || '').trim();
    if (prompt.length < 3) return res.status(400).json({ error: 'prompt required' });
    const sys =
      'You are an expert strength & conditioning coach building ONE workout for a client in a coaching app. ' +
      'Return ONLY valid minified JSON (no markdown, no prose) with this exact shape: ' +
      '{"title":string,"notes":string,"exercises":[{"name":string,"sets":[{"reps":number,"weight":number,"effort":string}],"note":string}]}. ' +
      'Rules: 4-8 exercises; each exercise has 2-5 sets; reps are target reps per set; weight is a suggested working weight in kg ' +
      '(use 0 for bodyweight or when not applicable); effort is one of "easy","moderate","hard","max"; note is a short cue (<= 10 words, may be empty); ' +
      'title is short (e.g. "Upper Body Strength"); notes is one short coaching line. Respect any stated goal, level, equipment, injury, body part or session length. Output JSON only.';
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': ANTHROPIC_KEY, 'anthropic-version': '2023-06-01' }, signal: AbortSignal.timeout(25000),
      body: JSON.stringify({ model: WORKOUT_MODEL, max_tokens: 1800, system: sys, messages: [{ role: 'user', content: prompt }] })
    });
    const j = await r.json();
    if (!r.ok) { console.error('[pro draft] anthropic:', j && j.error); return res.status(502).json({ error: 'ai_error', detail: (j && j.error && j.error.message) || '' }); }
    var text = ''; try { text = (j.content || []).map(function (b) { return b.text || ''; }).join('').trim(); } catch (e) {}
    var draft = parseWorkoutJSON(text);
    if (!draft || !Array.isArray(draft.exercises) || !draft.exercises.length) return res.status(502).json({ error: 'ai_bad_output' });
    // Normalise: ensure each exercise has a sets array of {reps,weight,effort}.
    draft.exercises = draft.exercises.slice(0, 12).map(function (ex) {
      var sets = Array.isArray(ex.sets) ? ex.sets : [];
      if (!sets.length) { var n = Math.max(1, Math.min(6, Number(ex.sets) || 3)); for (var i = 0; i < n; i++) sets.push({ reps: Number(ex.reps) || 10, weight: Number(ex.weight) || 0, effort: ex.effort || 'moderate' }); }
      sets = sets.slice(0, 8).map(function (s) { return { reps: Number(s.reps) || 0, weight: Number(s.weight) || 0, effort: String(s.effort || 'moderate') }; });
      return { name: String(ex.name || 'Exercise').slice(0, 80), sets: sets, note: String(ex.note || '').slice(0, 120) };
    });
    return res.json({ ok: true, title: String(draft.title || 'Workout').slice(0, 80), notes: String(draft.notes || '').slice(0, 200), exercises: draft.exercises });
  } catch (e) { return res.status(500).json({ error: e.message }); }
});

// ════════════════════════════════════════════════════════════════════════════
// WEARABLES — direct device integrations. WHOOP is live (OAuth 2.0 + webhooks);
// Garmin is scaffolded (returns not_configured until GARMIN_* keys exist). New
// workouts flow into activity_logs (source='whoop', external_id=workout uuid) with
// dedup. Tokens live in member_wearables (RLS-locked: service-role only).
// ════════════════════════════════════════════════════════════════════════════
const WHOOP_AUTH  = 'https://api.prod.whoop.com/oauth/oauth2/auth';
const WHOOP_TOKEN = 'https://api.prod.whoop.com/oauth/oauth2/token';
const WHOOP_API   = 'https://api.prod.whoop.com/developer';
const WHOOP_REDIRECT = process.env.WHOOP_REDIRECT_URI || 'https://ffp-passport-backend.vercel.app/api/wearables/whoop/callback';
// Workouts → activity log; sleep/recovery/cycle → member_wearable_daily. These scopes MUST also be ticked on the
// WHOOP app, and existing users must RE-CONNECT to grant the new ones. (read:cycles is plural; read:cycles=strain.)
const WHOOP_SCOPES = 'offline read:profile read:workout read:sleep read:recovery read:cycles';
const WEARABLE_MEMBER_APP = process.env.MEMBER_APP_URL || 'https://app.findfitpeople.com/passport';

function mintWearableState(memberId, provider) {
  const payload = `w.${memberId}.${provider}.${Date.now() + 10 * 60 * 1000}`;
  const sig = crypto.createHmac('sha256', VERIFY_SECRET).update(payload).digest('hex');
  return b64url(payload) + '.' + sig;
}
function verifyWearableState(state) {
  try {
    const parts = String(state).split('.');
    if (parts.length !== 2) return null;
    const payload = Buffer.from(parts[0].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');
    const expect = crypto.createHmac('sha256', VERIFY_SECRET).update(payload).digest('hex');
    const a = Buffer.from(parts[1]); const b = Buffer.from(expect);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const bits = payload.split('.');   // ['w', memberId, provider, expMs]
    if (bits[0] !== 'w' || Date.now() > Number(bits[3])) return null;
    return { memberId: bits[1], provider: bits[2] };
  } catch (e) { return null; }
}
function titleCaseSport(s) { return String(s || 'Activity').replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()); }

async function whoopTokenRequest(params) {
  const r = await fetch(WHOOP_TOKEN, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(params).toString() });
  const j = await r.json().catch(() => null);
  if (!r.ok || !j || !j.access_token) throw new Error('whoop_token_failed');
  return j;
}
async function getValidWhoopAccess(row, force) {
  const exp = row.token_expires_at ? new Date(row.token_expires_at).getTime() : 0;
  if (!force && row.access_token && exp - 60000 > Date.now()) return row.access_token;
  const j = await whoopTokenRequest({ grant_type: 'refresh_token', refresh_token: row.refresh_token, client_id: process.env.WHOOP_CLIENT_ID, client_secret: process.env.WHOOP_CLIENT_SECRET, scope: 'offline' });
  const newExp = new Date(Date.now() + (Number(j.expires_in) || 3600) * 1000).toISOString();
  await supabase.from('member_wearables').update({
    access_token: j.access_token, refresh_token: j.refresh_token || row.refresh_token,
    token_expires_at: newExp, updated_at: new Date().toISOString()
  }).eq('id', row.id);
  // keep the in-memory row current so a forced re-fetch in the same request uses the fresh token
  row.access_token = j.access_token; row.refresh_token = j.refresh_token || row.refresh_token; row.token_expires_at = newExp;
  return j.access_token;
}
async function whoopUpsertActivity(row, workout) {
  if (!workout || !workout.id) return;
  const start = workout.start ? new Date(workout.start) : null;
  const end = workout.end ? new Date(workout.end) : null;
  const sc = workout.score || {};
  const durMs = (start && end) ? Math.max(0, end - start) : 0;
  const totalSec = Math.round(durMs / 1000);
  const fields = {
    member_id: row.member_id,
    activity: titleCaseSport(workout.sport_name),
    duration_min: Math.floor(totalSec / 60) || null,
    duration_sec: totalSec % 60,   // 0-59 seconds component only (activity_logs_duration_sec_check)
    distance_km: (sc.distance_meter != null) ? Math.round(sc.distance_meter / 10) / 100 : null,
    calories: (sc.kilojoule != null) ? Math.round(sc.kilojoule / 4.184) : null,
    avg_heart_rate: (sc.average_heart_rate != null) ? Math.round(sc.average_heart_rate) : null,
    logged_at: start ? start.toISOString() : new Date().toISOString(),
    source: 'whoop', external_id: String(workout.id), verified: false, shared: false,
    metrics: {
      provider: 'whoop',
      max_hr: (sc.max_heart_rate != null) ? Math.round(sc.max_heart_rate) : null,
      strain: (sc.strain != null) ? Math.round(sc.strain * 10) / 10 : null,
      hr_zones_ms: sc.zone_durations || null,
      sport_id: (workout.sport_id != null) ? workout.sport_id : null
    }
  };
  // 1) Already imported this exact WHOOP workout → update in place (idempotent re-sync).
  //    NO source filter: once a hand-logged row has been enriched it carries this external_id, so
  //    every later sync keeps updating THAT row instead of spawning a duplicate.
  const { data: ex } = await supabase.from('activity_logs').select('id, source, metrics')
    .eq('member_id', row.member_id).eq('external_id', String(workout.id)).maybeSingle();
  if (ex && ex.id) {
    const payload = (ex.source === 'whoop') ? fields : whoopMeasuredOnly(fields, ex);
    const r1 = await supabase.from('activity_logs').update(payload).eq('id', ex.id);
    if (r1 && r1.error) throw new Error('activity_logs update: ' + r1.error.message);
    await supabase.from('member_wearables').update({ last_synced_at: new Date().toISOString() }).eq('id', row.id);
    return;
  }
  // 2) Did the member already log this session BY HAND? Enrich it — one session, one card.
  const match = await whoopFindManualMatch(row.member_id, start, totalSec);
  if (match) {
    const r2 = await supabase.from('activity_logs').update(whoopMeasuredOnly(fields, match)).eq('id', match.id);
    if (r2 && r2.error) throw new Error('activity_logs enrich: ' + r2.error.message);
    await supabase.from('member_wearables').update({ last_synced_at: new Date().toISOString() }).eq('id', row.id);
    return;
  }
  // 3) Genuinely new session → create the WHOOP activity.
  const wres = await supabase.from('activity_logs').insert(fields);
  if (wres && wres.error) throw new Error('activity_logs insert: ' + wres.error.message);
  await supabase.from('member_wearables').update({ last_synced_at: new Date().toISOString() }).eq('id', row.id);
}

// WHOOP enrichment payload — ONLY what the device actually measures. NEVER overwrites the member's
// own activity name, photos, notes or venue: their entry stays theirs, the watch just adds the data.
function whoopMeasuredOnly(fields, existing) {
  const out = {
    metrics: Object.assign({}, (existing && existing.metrics) || {}, fields.metrics || {}),
    verified: true,
    external_id: fields.external_id
  };
  if (fields.avg_heart_rate != null) out.avg_heart_rate = fields.avg_heart_rate;
  if (fields.calories != null) out.calories = fields.calories;
  if (fields.distance_km != null) out.distance_km = fields.distance_km;
  return out;
}

// Find the session the member already logged by hand that IS this WHOOP workout.
// RULE derived from the 21 real duplicate pairs in live data (Grant 2026-07-18):
//   (a) the two intervals OVERLAP and durations are within 35%, OR
//   (b) they start within 90 min and durations are within 10% (manual start times are approximate —
//       Grant's 11 Jul pair was 66 min apart with an identical 19-min duration).
// Both clauses require a duration match, which is what keeps genuinely different back-to-back
// sessions apart (a 12-min run then a 35-min lift never merges).
async function whoopFindManualMatch(memberId, start, totalSec) {
  if (!start || !totalSec) return null;
  const WIN_MS = 90 * 60 * 1000;
  const whoopMin = totalSec / 60;
  const whoopEnd = start.getTime() + totalSec * 1000;
  const lo = new Date(start.getTime() - WIN_MS).toISOString();
  const hi = new Date(start.getTime() + WIN_MS).toISOString();
  const { data } = await supabase.from('activity_logs')
    .select('id, source, logged_at, duration_min, duration_sec, metrics')
    .eq('member_id', memberId).gte('logged_at', lo).lte('logged_at', hi);
  let best = null, bestGap = Infinity;
  (data || []).forEach(function (c) {
    if (c.source === 'whoop') return;                       // never match another device row
    const cMin = (c.duration_min || 0) + ((c.duration_sec || 0) / 60);
    if (!cMin) return;
    const diff = Math.abs(cMin - whoopMin) / Math.max(cMin, whoopMin);
    const cStart = new Date(c.logged_at).getTime();
    const cEnd = cStart + cMin * 60000;
    const overlaps = (cStart < whoopEnd) && (start.getTime() < cEnd);
    if (!((overlaps && diff <= 0.35) || (diff <= 0.10))) return;
    const gap = Math.abs(cStart - start.getTime());
    if (gap < bestGap) { best = c; bestGap = gap; }
  });
  return best;
}

// ── Daily metrics (sleep / recovery / strain) → member_wearable_daily, merged per day ──
function whoopDayKey(iso) { try { return new Date(iso).toISOString().slice(0, 10); } catch (e) { return null; } }
async function whoopUpsertDaily(memberId, day, patch) {
  if (!day) return;
  const { data: ex } = await supabase.from('member_wearable_daily').select('id').eq('member_id', memberId).eq('provider', 'whoop').eq('day', day).maybeSingle();
  patch.updated_at = new Date().toISOString();
  let r;
  if (ex && ex.id) r = await supabase.from('member_wearable_daily').update(patch).eq('id', ex.id);
  else { patch.member_id = memberId; patch.provider = 'whoop'; patch.day = day; r = await supabase.from('member_wearable_daily').insert(patch); }
  if (r && r.error) throw new Error('member_wearable_daily: ' + r.error.message);
}
async function whoopUpsertSleep(row, sleep) {
  if (!sleep || sleep.nap || !sleep.score) return;
  const ss = sleep.score.stage_summary || {};
  const asleepMs = Math.max(0, (ss.total_in_bed_time_milli || 0) - (ss.total_awake_time_milli || 0));
  await whoopUpsertDaily(row.member_id, whoopDayKey(sleep.end || sleep.start), {
    sleep_hours: Math.round(asleepMs / 3600000 * 100) / 100,
    sleep_efficiency: (sleep.score.sleep_efficiency_percentage != null) ? Math.round(sleep.score.sleep_efficiency_percentage) : null,
    sleep_performance: (sleep.score.sleep_performance_percentage != null) ? Math.round(sleep.score.sleep_performance_percentage) : null
  });
}
async function whoopUpsertRecovery(row, rec) {
  if (!rec || !rec.score) return;
  await whoopUpsertDaily(row.member_id, whoopDayKey(rec.created_at), {
    recovery_pct: (rec.score.recovery_score != null) ? Math.round(rec.score.recovery_score) : null,
    resting_hr: (rec.score.resting_heart_rate != null) ? Math.round(rec.score.resting_heart_rate) : null,
    hrv_ms: (rec.score.hrv_rmssd_milli != null) ? Math.round(rec.score.hrv_rmssd_milli * 10) / 10 : null
  });
}
async function whoopUpsertCycle(row, cyc) {
  if (!cyc || !cyc.score) return;
  await whoopUpsertDaily(row.member_id, whoopDayKey(cyc.start), {
    strain: (cyc.score.strain != null) ? Math.round(cyc.score.strain * 10) / 10 : null
  });
}
async function whoopGetJson(path, access) {
  try { const r = await fetch(WHOOP_API + path, { headers: { Authorization: 'Bearer ' + access } }); if (!r.ok) return null; return await r.json().catch(() => null); } catch (e) { return null; }
}

async function handleWhoopWebhook(req, res) {
  try {
    const raw = Buffer.isBuffer(req.body) ? req.body : Buffer.from(JSON.stringify(req.body || {}));
    const sig = req.headers['x-whoop-signature'];
    const ts = req.headers['x-whoop-signature-timestamp'];
    const secret = process.env.WHOOP_CLIENT_SECRET || '';
    if (!sig || !ts || !secret) return res.status(401).send('unauthorized');
    const expect = crypto.createHmac('sha256', secret).update(String(ts) + raw.toString('utf8')).digest('base64');
    const a = Buffer.from(String(sig)); const b = Buffer.from(expect);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return res.status(401).send('bad_signature');
    let evt = null; try { evt = JSON.parse(raw.toString('utf8')); } catch (e) {}
    if (!evt || !evt.type) return res.status(200).send('ok');
    if (evt.type !== 'workout.updated' && evt.type !== 'workout.deleted' && evt.type !== 'sleep.updated') return res.status(200).send('ignored');
    const { data: row } = await supabase.from('member_wearables').select('*')
      .eq('provider', 'whoop').eq('external_user_id', String(evt.user_id)).maybeSingle();
    if (!row) return res.status(200).send('no_user');
    if (evt.type === 'workout.deleted') {
      await supabase.from('activity_logs').delete().eq('member_id', row.member_id).eq('source', 'whoop').eq('external_id', String(evt.id));
      return res.status(200).send('deleted');
    }
    const access = await getValidWhoopAccess(row);
    if (evt.type === 'sleep.updated') {
      const sr = await fetch(WHOOP_API + '/v2/activity/sleep/' + encodeURIComponent(evt.id), { headers: { Authorization: 'Bearer ' + access } });
      if (!sr.ok) return res.status(200).send('sleep_fetch_failed');
      const sleep = await sr.json();
      if (sleep && sleep.score_state === 'SCORED' && !sleep.nap) await whoopUpsertSleep(row, sleep);
      return res.status(200).send('ok');
    }
    const wr = await fetch(WHOOP_API + '/v2/activity/workout/' + encodeURIComponent(evt.id), { headers: { Authorization: 'Bearer ' + access } });
    if (!wr.ok) return res.status(200).send('fetch_failed');
    const workout = await wr.json();
    if (workout && workout.score_state && workout.score_state !== 'SCORED') return res.status(200).send('pending');
    await whoopUpsertActivity(row, workout);
    return res.status(200).send('ok');
  } catch (e) { console.error('[whoop webhook]', e); return res.status(200).send('error'); }
}

// Start a connection — member app posts {refresh, provider}. Returns the provider's authorize URL.
app.post('/api/wearables/connect', async (req, res) => {
  try {
    const v = verifyRefreshToken((req.body && req.body.refresh) || '');
    if (!v) return res.status(401).json({ error: 'auth' });
    const provider = String((req.body && req.body.provider) || '').toLowerCase();
    if (provider === 'whoop') {
      if (!process.env.WHOOP_CLIENT_ID) return res.status(503).json({ error: 'whoop_not_configured' });
      // WHOOP mangles long state params → use a SHORT random hex state, stored server-side (state→member map).
      const state = crypto.randomBytes(16).toString('hex');
      await supabase.from('wearable_oauth_states').insert({ state: state, member_id: v.memberId, provider: 'whoop' });
      const url = WHOOP_AUTH + '?response_type=code'
        + '&client_id=' + encodeURIComponent(process.env.WHOOP_CLIENT_ID)
        + '&redirect_uri=' + encodeURIComponent(WHOOP_REDIRECT)
        + '&scope=' + encodeURIComponent(WHOOP_SCOPES)
        + '&state=' + encodeURIComponent(state);
      return res.json({ url });
    }
    if (provider === 'garmin') return res.status(503).json({ error: 'garmin_not_configured' });
    return res.status(400).json({ error: 'unknown_provider' });
  } catch (e) { return res.status(500).json({ error: e.message }); }
});

// OAuth callback (WHOOP) → exchange code, fetch the WHOOP user, store tokens, bounce back to the app.
app.get('/api/wearables/whoop/callback', async (req, res) => {
  const fail = (msg) => res.redirect(WEARABLE_MEMBER_APP + '?wearable=whoop_error&reason=' + encodeURIComponent(msg || 'error'));
  try {
    if (req.query.error) return fail(String(req.query.error));
    const stateParam = String(req.query.state || '');
    if (!stateParam) return fail('state');
    const { data: st } = await supabase.from('wearable_oauth_states').select('member_id, provider, created_at').eq('state', stateParam).maybeSingle();
    await supabase.from('wearable_oauth_states').delete().eq('state', stateParam);   // single-use
    if (!st || st.provider !== 'whoop') return fail('state');
    if (Date.now() - new Date(st.created_at).getTime() > 10 * 60 * 1000) return fail('state_expired');
    const code = String(req.query.code || '');
    if (!code) return fail('no_code');
    const tok = await whoopTokenRequest({ grant_type: 'authorization_code', code, redirect_uri: WHOOP_REDIRECT, client_id: process.env.WHOOP_CLIENT_ID, client_secret: process.env.WHOOP_CLIENT_SECRET });
    const pr = await fetch(WHOOP_API + '/v2/user/profile/basic', { headers: { Authorization: 'Bearer ' + tok.access_token } });
    const prof = await pr.json().catch(() => null);
    const whoopUserId = prof && (prof.user_id != null ? String(prof.user_id) : null);
    if (!whoopUserId) return fail('profile');
    await supabase.from('member_wearables').upsert({
      member_id: st.member_id, provider: 'whoop', external_user_id: whoopUserId,
      access_token: tok.access_token, refresh_token: tok.refresh_token || null,
      token_expires_at: new Date(Date.now() + (Number(tok.expires_in) || 3600) * 1000).toISOString(),
      scope: tok.scope || WHOOP_SCOPES, status: 'connected', updated_at: new Date().toISOString()
    }, { onConflict: 'member_id,provider' });
    return res.redirect(WEARABLE_MEMBER_APP + '?wearable=whoop_connected');
  } catch (e) { console.error('[whoop callback]', e); return fail('exchange'); }
});

// Disconnect — member app posts {refresh, provider}.
app.post('/api/wearables/disconnect', async (req, res) => {
  try {
    const v = verifyRefreshToken((req.body && req.body.refresh) || '');
    if (!v) return res.status(401).json({ error: 'auth' });
    const provider = String((req.body && req.body.provider) || '').toLowerCase();
    await supabase.from('member_wearables').delete().eq('member_id', v.memberId).eq('provider', provider);
    return res.json({ ok: true });
  } catch (e) { return res.status(500).json({ error: e.message }); }
});

// Status — member app posts {refresh}. Returns connected providers (no tokens).
app.post('/api/wearables/status', async (req, res) => {
  try {
    const v = verifyRefreshToken((req.body && req.body.refresh) || '');
    if (!v) return res.status(401).json({ error: 'auth' });
    const { data } = await supabase.from('member_wearables').select('provider, status, last_synced_at').eq('member_id', v.memberId);
    return res.json({ providers: data || [] });
  } catch (e) { return res.status(500).json({ error: e.message }); }
});

// ─────────────────────────────────────────────────────────────────────────────
// GOOGLE CALENDAR connector (shared: Professionals dashboard + Booking app). v122.
// OAuth2; tokens in google_calendar (member_id key — every pro/member is a member account, auth via ffp_refresh).
// Env: GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET (+ optional GOOGLE_REDIRECT_URI). In Google Cloud, add the redirect
// URI https://ffp-passport-backend.vercel.app/api/calendar/google/callback + the calendar.events scope.
// ─────────────────────────────────────────────────────────────────────────────
const GOOGLE_REDIRECT = process.env.GOOGLE_REDIRECT_URI || 'https://ffp-passport-backend.vercel.app/api/calendar/google/callback';
const GOOGLE_SCOPES = 'openid email https://www.googleapis.com/auth/calendar.events';
const GOOGLE_DEFAULT_RETURN = process.env.MEMBER_APP_URL || 'https://app.findfitpeople.com/passport';

async function googleTokenRequest(params) {
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(params).toString(), signal: AbortSignal.timeout(15000)
  });
  const j = await r.json().catch(() => null);
  if (!r.ok || !j || (!j.access_token && !j.id_token)) throw new Error('google_token_failed');
  return j;
}
async function getValidGoogleAccess(row, force) {
  const exp = row.token_expires_at ? new Date(row.token_expires_at).getTime() : 0;
  if (!force && row.access_token && exp - 60000 > Date.now()) return row.access_token;
  if (!row.refresh_token) throw new Error('google_no_refresh');
  const j = await googleTokenRequest({ grant_type: 'refresh_token', refresh_token: row.refresh_token, client_id: process.env.GOOGLE_CLIENT_ID, client_secret: process.env.GOOGLE_CLIENT_SECRET });
  const newExp = new Date(Date.now() + (Number(j.expires_in) || 3600) * 1000).toISOString();
  await supabase.from('google_calendar').update({ access_token: j.access_token, token_expires_at: newExp, updated_at: new Date().toISOString() }).eq('member_id', row.member_id);
  row.access_token = j.access_token; row.token_expires_at = newExp;
  return j.access_token;
}
// Create an event on a member's connected calendar. Returns {ok,event_id} or {ok:false,error}. Never throws.
async function gcalAddEvent(memberId, ev, dedupKey) {
  try {
    const { data: row } = await supabase.from('google_calendar').select('*').eq('member_id', memberId).maybeSingle();
    if (!row || row.status !== 'connected') return { ok: false, error: 'not_connected' };
    const access = await getValidGoogleAccess(row);
    const cal = encodeURIComponent(row.calendar_id || 'primary');
    // Idempotency: if an event already exists tagged with this booking key, don't create a second one.
    if (dedupKey) {
      try {
        const qr = await fetch('https://www.googleapis.com/calendar/v3/calendars/' + cal + '/events?maxResults=1&showDeleted=false&privateExtendedProperty=' + encodeURIComponent('ffp_booking_id=' + dedupKey), {
          headers: { 'Authorization': 'Bearer ' + access }, signal: AbortSignal.timeout(12000)
        });
        const qj = await qr.json().catch(() => null);
        if (qr.ok && qj && Array.isArray(qj.items) && qj.items.length) return { ok: true, event_id: qj.items[0].id, deduped: true };
      } catch (e) {}
    }
    var endVal = ev.end;
    if (!endVal && ev.start) { try { var t = new Date(ev.start).getTime(); if (!isNaN(t)) endVal = new Date(t + 60 * 60000).toISOString(); } catch (e) {} }
    const body = {
      summary: ev.summary || 'FFP booking',
      description: ev.description || '',
      location: ev.location || '',
      start: ev.tz ? { dateTime: ev.start, timeZone: ev.tz } : { dateTime: ev.start },
      end:   ev.tz ? { dateTime: endVal || ev.start, timeZone: ev.tz } : { dateTime: endVal || ev.start }
    };
    if (dedupKey) body.extendedProperties = { private: { ffp_booking_id: String(dedupKey) } };
    const r = await fetch('https://www.googleapis.com/calendar/v3/calendars/' + cal + '/events', {
      method: 'POST', headers: { 'Authorization': 'Bearer ' + access, 'Content-Type': 'application/json' },
      body: JSON.stringify(body), signal: AbortSignal.timeout(15000)
    });
    const j = await r.json().catch(() => null);
    if (!r.ok) { console.error('[gcal add]', j && j.error); return { ok: false, error: 'api_error' }; }
    return { ok: true, event_id: j && j.id, html_link: j && j.htmlLink };
  } catch (e) { console.error('[gcal add]', e && e.message); return { ok: false, error: e.message }; }
}

// Start OAuth — {refresh, return_to?}. Works for any member account (incl. professionals).
app.post('/api/calendar/google/connect', async (req, res) => {
  try {
    const v = verifyRefreshToken((req.body && req.body.refresh) || '');
    if (!v) return res.status(401).json({ error: 'auth' });
    if (!process.env.GOOGLE_CLIENT_ID) return res.status(503).json({ error: 'google_not_configured' });
    const state = crypto.randomBytes(16).toString('hex');
    const returnTo = (req.body && req.body.return_to) || GOOGLE_DEFAULT_RETURN;
    await supabase.from('calendar_oauth_states').insert({ state: state, member_id: v.memberId, return_to: returnTo });
    const url = 'https://accounts.google.com/o/oauth2/v2/auth?response_type=code'
      + '&access_type=offline&prompt=consent&include_granted_scopes=true'
      + '&client_id=' + encodeURIComponent(process.env.GOOGLE_CLIENT_ID)
      + '&redirect_uri=' + encodeURIComponent(GOOGLE_REDIRECT)
      + '&scope=' + encodeURIComponent(GOOGLE_SCOPES)
      + '&state=' + encodeURIComponent(state);
    return res.json({ url });
  } catch (e) { return res.status(500).json({ error: e.message }); }
});

// OAuth callback → exchange code, store tokens, bounce back to the originating app.
app.get('/api/calendar/google/callback', async (req, res) => {
  let back = GOOGLE_DEFAULT_RETURN;
  const fail = (msg) => res.redirect(back + (back.indexOf('?') < 0 ? '?' : '&') + 'gcal=error&reason=' + encodeURIComponent(msg || 'error'));
  try {
    if (req.query.error) return fail(String(req.query.error));
    const stateParam = String(req.query.state || '');
    if (!stateParam) return fail('state');
    const { data: st } = await supabase.from('calendar_oauth_states').select('member_id, return_to, created_at').eq('state', stateParam).maybeSingle();
    await supabase.from('calendar_oauth_states').delete().eq('state', stateParam);   // single-use
    if (!st) return fail('state');
    if (st.return_to) back = st.return_to;
    if (Date.now() - new Date(st.created_at).getTime() > 10 * 60 * 1000) return fail('state_expired');
    const code = String(req.query.code || '');
    if (!code) return fail('no_code');
    const tok = await googleTokenRequest({ grant_type: 'authorization_code', code, redirect_uri: GOOGLE_REDIRECT, client_id: process.env.GOOGLE_CLIENT_ID, client_secret: process.env.GOOGLE_CLIENT_SECRET });
    let email = null;
    try { if (tok.id_token) { const p = JSON.parse(Buffer.from(tok.id_token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8')); email = p.email || null; } } catch (e) {}
    await supabase.from('google_calendar').upsert({
      member_id: st.member_id, access_token: tok.access_token, refresh_token: tok.refresh_token || null,
      token_expires_at: new Date(Date.now() + (Number(tok.expires_in) || 3600) * 1000).toISOString(),
      google_email: email, scope: tok.scope || GOOGLE_SCOPES, status: 'connected', updated_at: new Date().toISOString()
    }, { onConflict: 'member_id' });
    return res.redirect(back + (back.indexOf('?') < 0 ? '?' : '&') + 'gcal=connected');
  } catch (e) { console.error('[gcal callback]', e); return fail('exchange'); }
});

app.post('/api/calendar/google/status', async (req, res) => {
  try {
    const v = verifyRefreshToken((req.body && req.body.refresh) || '');
    if (!v) return res.status(401).json({ error: 'auth' });
    const { data } = await supabase.from('google_calendar').select('google_email, status, connected_at').eq('member_id', v.memberId).maybeSingle();
    return res.json({ connected: !!(data && data.status === 'connected'), email: data ? data.google_email : null });
  } catch (e) { return res.status(500).json({ error: e.message }); }
});

app.post('/api/calendar/google/disconnect', async (req, res) => {
  try {
    const v = verifyRefreshToken((req.body && req.body.refresh) || '');
    if (!v) return res.status(401).json({ error: 'auth' });
    try { const { data: row } = await supabase.from('google_calendar').select('access_token').eq('member_id', v.memberId).maybeSingle(); if (row && row.access_token) { await fetch('https://oauth2.googleapis.com/revoke?token=' + encodeURIComponent(row.access_token), { method: 'POST', signal: AbortSignal.timeout(8000) }).catch(function () {}); } } catch (e) {}
    await supabase.from('google_calendar').delete().eq('member_id', v.memberId);
    return res.json({ ok: true });
  } catch (e) { return res.status(500).json({ error: e.message }); }
});

// Push an event to the caller's calendar — {refresh, event:{summary,description,location,start,end}} (ISO/RFC3339).
app.post('/api/calendar/add-event', async (req, res) => {
  try {
    const v = verifyRefreshToken((req.body && req.body.refresh) || '');
    if (!v) return res.status(401).json({ error: 'auth' });
    const raw = (req.body && req.body.event) || {};
    // Accept the booking-team contract shape (title/start_utc/end_utc/timezone/url/booking_id) AND the original shape.
    const ev = {
      summary: raw.title || raw.summary,
      description: (raw.description || '') + (raw.url ? ((raw.description ? '\n' : '') + raw.url) : ''),
      location: raw.location || '',
      start: raw.start_utc || raw.start,
      end: raw.end_utc || raw.end || null,
      tz: raw.timezone || raw.tz || null
    };
    if (!ev.start) return res.status(400).json({ error: 'start required' });
    const out = await gcalAddEvent(v.memberId, ev, raw.booking_id || null);
    if (!out.ok) return res.status(out.error === 'not_connected' ? 409 : 502).json(out);
    return res.json(out);
  } catch (e) { return res.status(500).json({ error: e.message }); }
});

// Sync now — PULL recent workouts directly from WHOOP (reconciliation / initial backfill, not just webhooks).
// member app posts {refresh}. Fetches the latest workouts with the stored token → upserts into activity_logs.
app.post('/api/wearables/whoop/sync', async (req, res) => {
  try {
    const v = verifyRefreshToken((req.body && req.body.refresh) || '');
    if (!v) return res.status(401).json({ error: 'auth' });
    const { data: row } = await supabase.from('member_wearables').select('*').eq('member_id', v.memberId).eq('provider', 'whoop').maybeSingle();
    if (!row) return res.status(400).json({ error: 'not_connected' });
    let synced = 0, daily = 0, firstErr = null;
    const note = (e) => { if (!firstErr) firstErr = (e && e.message) || String(e); };
    // Get a token; if the refresh itself is dead, the connection needs re-linking (not a generic failure).
    let access;
    try { access = await getValidWhoopAccess(row, false); }
    catch (e) { try { await supabase.from('wearable_debug').insert({ context: 'whoop_sync', detail: 'token: ' + ((e && e.message) || e) }); } catch (_) {}
      return res.json({ ok: false, reconnect: true, error: 'whoop_auth_expired' }); }
    // Pull helper — on a 401 force-refresh the token once and retry; record the HTTP status on any non-OK so failures are visible.
    const pull = async (path) => {
      try {
        let r = await fetch(WHOOP_API + path, { headers: { Authorization: 'Bearer ' + access } });
        if (r.status === 401) { try { access = await getValidWhoopAccess(row, true); } catch (e) { note('reauth: ' + ((e && e.message) || e)); return null; } r = await fetch(WHOOP_API + path, { headers: { Authorization: 'Bearer ' + access } }); }
        if (!r.ok) { note('GET ' + path + ' → ' + r.status); return null; }
        return await r.json().catch(() => null);
      } catch (e) { note('GET ' + path + ': ' + ((e && e.message) || e)); return null; }
    };
    // Workouts → activity_logs
    const jw = await pull('/v2/activity/workout?limit=25');
    for (const w of (jw && Array.isArray(jw.records) ? jw.records : [])) {
      if (w && w.score_state && w.score_state !== 'SCORED') continue;
      try { await whoopUpsertActivity(row, w); synced++; } catch (e) { note(e); }
    }
    // Sleep / Recovery / Strain → member_wearable_daily
    const js = await pull('/v2/activity/sleep?limit=25');
    for (const s of (js && Array.isArray(js.records) ? js.records : [])) {
      if (s && s.score_state === 'SCORED' && !s.nap) { try { await whoopUpsertSleep(row, s); daily++; } catch (e) { note(e); } }
    }
    const jr = await pull('/v2/recovery?limit=25');
    for (const rec of (jr && Array.isArray(jr.records) ? jr.records : [])) {
      if (rec && rec.score_state === 'SCORED') { try { await whoopUpsertRecovery(row, rec); daily++; } catch (e) { note(e); } }
    }
    const jc = await pull('/v2/cycle?limit=25');
    for (const c of (jc && Array.isArray(jc.records) ? jc.records : [])) {
      if (c && c.score_state === 'SCORED') { try { await whoopUpsertCycle(row, c); } catch (e) { note(e); } }
    }
    await supabase.from('member_wearables').update({ last_synced_at: new Date().toISOString() }).eq('id', row.id);
    if (firstErr) { try { await supabase.from('wearable_debug').insert({ context: 'whoop_sync', detail: firstErr }); } catch (e) {} }
    return res.json({ ok: true, synced: synced, daily: daily, error: firstErr });
  } catch (e) { console.error('[whoop sync]', e); return res.status(500).json({ error: e.message }); }
});

// Daily metrics (sleep / recovery / strain) for display. member app posts {refresh}. Returns the last 30 days.
app.post('/api/wearables/daily', async (req, res) => {
  try {
    const v = verifyRefreshToken((req.body && req.body.refresh) || '');
    if (!v) return res.status(401).json({ error: 'auth' });
    const { data } = await supabase.from('member_wearable_daily')
      .select('day, provider, sleep_hours, sleep_efficiency, sleep_performance, recovery_pct, resting_hr, hrv_ms, strain, updated_at')
      .eq('member_id', v.memberId).order('day', { ascending: false }).limit(30);
    // Freshness (Grant 2026-07-18): the Passport must show WHOOP numbers ONLY if they are current
    // within the hour — otherwise show nothing rather than yesterday's data badged "Today".
    // Return each row's updated_at + the connection's last sync + the member's timezone so the
    // client can decide correctly instead of guessing from the device clock.
    const { data: wr } = await supabase.from('member_wearables')
      .select('last_synced_at').eq('member_id', v.memberId).maybeSingle();
    const { data: me } = await supabase.from('members')
      .select('timezone').eq('id', v.memberId).maybeSingle();
    return res.json({
      days: data || [],
      last_synced_at: (wr && wr.last_synced_at) || null,
      timezone: (me && me.timezone) || null,
      server_now: new Date().toISOString()
    });
  } catch (e) { return res.status(500).json({ error: e.message }); }
});

// AI PARSE — natural language → structured food items or an activity (Calorie Tracker + Log Activity voice/text).
app.post('/api/ai/parse', async (req, res) => {
  try {
    if (!ANTHROPIC_KEY) return res.status(503).json({ error: 'ai_not_configured' });
    const kind = String((req.body && req.body.kind) || '').trim();
    const text = String((req.body && req.body.text) || '').trim();
    const image = String((req.body && req.body.image) || '').trim();   // base64 data URL — screenshot/photo (vision) parse
    if (text.length < 2 && !image) return res.status(400).json({ error: 'text or image required' });
    let sys;
    if (kind === 'food') {
      sys = 'You convert a typed/spoken description of food eaten into structured nutrition data. ' +
        'Return ONLY valid minified JSON: {"items":[{"name":string,"qty":string,"meal":string,"kcal":number,"protein_g":number,"carbs_g":number,"fat_g":number}]}. ' +
        'Split a meal into its component foods (e.g. "two eggs and toast" -> 2 items). Estimate realistic macros for the stated portion. ' +
        'qty is a short human label like "2 eggs" or "1 cup". ' +
        'meal is which meal each item belongs to, based ONLY on what the user says — one of "breakfast","lunch","dinner","snacks". ' +
        'If the user names a meal for some foods (e.g. "eggs for breakfast and a salad for lunch"), assign each item to the meal they named; items in different meals get different values. ' +
        'If the user does NOT say which meal, set meal to "". Do NOT guess from the time of day. Output JSON only.';
    } else if (kind === 'activity') {
      sys = 'You convert a typed/spoken description of a workout or activity into structured data. ' +
        'Return ONLY valid minified JSON: {"activity":string,"duration_min":number,"distance_km":number,"calories":number,"avg_heart_rate":number,"steps":number,"max_heart_rate":number,"hr_zones_min":{"z1":number,"z2":number,"z3":number,"z4":number,"z5":number},"date":string,"time":string,"location":string,"notes":string}. ' +
        'activity is a short title like "Running" or "Yoga". Estimate duration_min and realistic calories burned; distance_km 0 if none. ' +
        'avg_heart_rate is bpm if mentioned (e.g. "avg HR 121") else 0. steps is the step count if mentioned (e.g. "8000 steps") else 0. max_heart_rate is peak bpm if mentioned (e.g. "max HR 178" or "peaked at 182") else 0. ' +
        'hr_zones_min = minutes spent in each heart-rate zone if mentioned (e.g. "10 min in zone 3", "z4 for 5 minutes"): z1..z5 each a whole number of minutes, 0 for any zone not mentioned. Do NOT invent zone splits — only fill zones the user actually states. ' +
        'Resolve relative dates/times (e.g. "this morning", "yesterday at 6am") against the current local datetime given in the user message: ' +
        'date as "YYYY-MM-DD" and time as 24-hour "HH:MM"; use "" if not stated. ' +
        'location is the place/venue name if mentioned (e.g. "Kite Beach") else "". notes is a short remark. Output JSON only.';
    } else if (kind === 'meetup_search') {
      sys = 'You convert a member\'s natural-language request for a fitness MEETUP into a structured search intent. ' +
        'Return ONLY valid minified JSON: {"sport":string,"category":string,"fitness_level":string,"city":string,"country":string,"date_from":string,"date_to":string,"gender":string,"keywords":[string],"sort":string}. ' +
        'category MUST be one of: racquet,running,cycling,swimming,team,combat,fitness,mind-body,adventure (best fit, else ""). ' +
        'fitness_level one of: Just started,Recreational,Skilled,Highly skilled,Professional (else ""). gender one of: any,women,men. ' +
        'Resolve relative dates (e.g. "this weekend","tonight","next week") against the current local datetime given in the user message: ' +
        'date_from and date_to as "YYYY-MM-DD" (else ""). keywords = up to 4 salient words not already captured. ' +
        'sort one of: best,soonest,nearest (default "best"). Use ""/[] for anything not stated. Output JSON only.';
    } else if (kind === 'meetup_compose') {
      sys = 'You convert a member\'s description of a fitness MEETUP they want to host into a structured draft for a form. ' +
        'Return ONLY valid minified JSON: {"title":string,"sport":string,"category":string,"fitness_level":string,"city":string,"country":string,"venue":string,"date":string,"time":string,"max_people":number,"gender":string,"age_from":number,"age_to":number,"description":string}. ' +
        'category one of: racquet,running,cycling,swimming,team,combat,fitness,mind-body,adventure. ' +
        'fitness_level one of: Just started,Recreational,Skilled,Highly skilled,Professional (else ""). gender one of: any,male,female. ' +
        'title short (<=40 chars). max_people 2-8 (default 8). Resolve date/time against the current local datetime given in the user message: ' +
        'date "YYYY-MM-DD", time 24-hour "HH:MM" (default "18:00" if a day is given but no time; "" if no day). ' +
        'venue = place name if stated else "". description = a short friendly blurb (<=160 chars). Use ""/0 for anything not stated. Output JSON only.';
    } else { return res.status(400).json({ error: 'bad kind' }); }
    const now = String((req.body && req.body.now) || '').trim();
    let msgContent;
    if (image) {
      // VISION parse: a screenshot/photo of a workout (or food) summary — Claude reads the numbers off it.
      let mt = 'image/jpeg', b64 = image;
      const mm = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.*)$/.exec(image);
      if (mm) { mt = mm[1]; b64 = mm[2]; }
      if (b64.length > 9 * 1024 * 1024) return res.status(413).json({ error: 'image_too_large' });
      const instr = (kind === 'food'
        ? 'The attached image is a photo of food or a nutrition label/menu. Read it and extract the items into the required JSON. Do NOT invent items not shown.'
        : 'The attached image is a screenshot or photo of a workout/activity summary (e.g. Strava, Garmin, Apple Fitness, WHOOP, a treadmill or rowing-machine display, or a gym whiteboard). Read the numbers off it and extract the activity into the required JSON. Use 0 or "" for anything not shown — do NOT invent values.')
        + (now ? ('\n\nCurrent local datetime: ' + now) : '')
        + (text ? ('\n\nExtra context from the member: ' + text) : '');
      msgContent = [
        { type: 'image', source: { type: 'base64', media_type: mt, data: b64 } },
        { type: 'text', text: instr }
      ];
    } else {
      msgContent = text + (now ? ('\n\nCurrent local datetime: ' + now) : '');
    }
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': ANTHROPIC_KEY, 'anthropic-version': '2023-06-01' }, signal: AbortSignal.timeout(25000),
      body: JSON.stringify({ model: WORKOUT_MODEL, max_tokens: 1000, system: sys, messages: [{ role: 'user', content: msgContent }] })
    });
    const j = await r.json();
    if (!r.ok) { console.error('[ai/parse] anthropic:', j && j.error); return res.status(502).json({ error: 'ai_error', detail: (j && j.error && j.error.message) || '' }); }
    var out = '';
    try { out = (j.content || []).map(function (b) { return b.text || ''; }).join('').trim(); } catch (e) {}
    var parsed = parseWorkoutJSON(out);
    if (!parsed) return res.status(502).json({ error: 'ai_bad_output' });
    if (kind === 'food') {
      var MEAL_OK = { breakfast: 1, lunch: 1, dinner: 1, snacks: 1 };
      var items = (Array.isArray(parsed.items) ? parsed.items : []).map(function (it) {
        var meal = String(it.meal || '').trim().toLowerCase();
        return { name: String(it.name || '').trim(), qty: String(it.qty || '').trim(),
          meal: MEAL_OK[meal] ? meal : '',
          kcal: Math.max(0, Math.round(Number(it.kcal) || 0)),
          protein_g: +(Number(it.protein_g) || 0).toFixed(1), carbs_g: +(Number(it.carbs_g) || 0).toFixed(1), fat_g: +(Number(it.fat_g) || 0).toFixed(1) };
      }).filter(function (it) { return it.name && it.kcal; });
      if (!items.length) return res.status(502).json({ error: 'ai_bad_output' });
      return res.json({ items: items });
    } else if (kind === 'activity') {
      var dk = Number(parsed.distance_km);
      var hr = Number(parsed.avg_heart_rate);
      var stp = Number(parsed.steps);
      var mhr = Number(parsed.max_heart_rate);
      var zsrc = (parsed.hr_zones_min && typeof parsed.hr_zones_min === 'object') ? parsed.hr_zones_min : {};
      var zMin = function (v) { var n = Number(v); return (isNaN(n) || n <= 0) ? 0 : Math.round(n); };
      var zones = { z1: zMin(zsrc.z1), z2: zMin(zsrc.z2), z3: zMin(zsrc.z3), z4: zMin(zsrc.z4), z5: zMin(zsrc.z5) };
      var anyZone = zones.z1 || zones.z2 || zones.z3 || zones.z4 || zones.z5;
      var d = String(parsed.date || '').trim(); if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) d = '';
      var tm = String(parsed.time || '').trim(); if (!/^\d{2}:\d{2}$/.test(tm)) tm = '';
      return res.json({ activity: {
        activity: String(parsed.activity || '').trim() || 'Activity',
        duration_min: Math.max(0, Math.round(Number(parsed.duration_min) || 0)),
        distance_km: (isNaN(dk) || dk <= 0) ? null : +dk.toFixed(2),
        calories: Math.max(0, Math.round(Number(parsed.calories) || 0)),
        avg_heart_rate: (isNaN(hr) || hr <= 0) ? null : Math.round(hr),
        steps: (isNaN(stp) || stp <= 0) ? null : Math.round(stp),
        max_heart_rate: (isNaN(mhr) || mhr <= 0) ? null : Math.round(mhr),
        hr_zones_min: anyZone ? zones : null,
        date: d, time: tm, location: String(parsed.location || '').trim(),
        notes: String(parsed.notes || '').trim()
      } });
    } else if (kind === 'meetup_search') {
      var MS_CATS = ['racquet','running','cycling','swimming','team','combat','fitness','mind-body','adventure'];
      var MS_LV = ['Just started','Recreational','Skilled','Highly skilled','Professional'];
      var msPick = function (v, allow) { v = String(v || '').trim(); for (var i = 0; i < allow.length; i++) { if (allow[i].toLowerCase() === v.toLowerCase()) return allow[i]; } return ''; };
      var msDate = function (v) { v = String(v || '').trim(); return /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : ''; };
      var I = parsed || {};
      return res.json({ intent: {
        sport: String(I.sport || '').trim(),
        category: msPick(I.category, MS_CATS).toLowerCase(),
        fitness_level: msPick(I.fitness_level, MS_LV),
        city: String(I.city || '').trim(),
        country: String(I.country || '').trim(),
        date_from: msDate(I.date_from), date_to: msDate(I.date_to),
        gender: msPick(I.gender, ['any', 'women', 'men']),
        keywords: (Array.isArray(I.keywords) ? I.keywords : []).slice(0, 4).map(function (x) { return String(x || '').trim(); }).filter(Boolean),
        sort: msPick(I.sort, ['best', 'soonest', 'nearest']) || 'best'
      } });
    } else if (kind === 'meetup_compose') {
      var MC_CATS = ['racquet','running','cycling','swimming','team','combat','fitness','mind-body','adventure'];
      var MC_LV = ['Just started','Recreational','Skilled','Highly skilled','Professional'];
      var mcPick = function (v, allow) { v = String(v || '').trim(); for (var i = 0; i < allow.length; i++) { if (allow[i].toLowerCase() === v.toLowerCase()) return allow[i]; } return ''; };
      var D = parsed || {};
      var dd = String(D.date || '').trim(); if (!/^\d{4}-\d{2}-\d{2}$/.test(dd)) dd = '';
      var tt = String(D.time || '').trim(); if (!/^\d{2}:\d{2}$/.test(tt)) tt = dd ? '18:00' : '';
      var af = Math.round(Number(D.age_from) || 0), at = Math.round(Number(D.age_to) || 0);
      return res.json({ draft: {
        title: String(D.title || '').trim().slice(0, 40),
        sport: String(D.sport || '').trim(),
        category: mcPick(D.category, MC_CATS).toLowerCase(),
        fitness_level: mcPick(D.fitness_level, MC_LV),
        city: String(D.city || '').trim(), country: String(D.country || '').trim(),
        venue: String(D.venue || '').trim(),
        date: dd, time: tt,
        max_people: Math.max(2, Math.min(8, Math.round(Number(D.max_people) || 8))),
        gender: mcPick(D.gender, ['any', 'male', 'female']) || 'any',
        age_from: af > 0 ? af : null, age_to: at > 0 ? at : null,
        description: String(D.description || '').trim().slice(0, 160)
      } });
    }
  } catch (e) { return res.status(500).json({ error: e.message }); }
});

// ──────────────────────────────────────────────────────────────────────────────────────────
// FFP ASSISTANT — in-dashboard agent for partners (facility) + professionals (coach).
// v1: guides setup + day-to-day, answers from the context the dashboard already holds, and NAVIGATES
// the user to the right screen (navigate tool). No data mutation yet (confirmed actions come next).
// Logged to ai_agent_events (surface = partner|pro) for analytics.
// ──────────────────────────────────────────────────────────────────────────────────────────
const AGENT_MODEL = process.env.AGENT_MODEL || 'claude-sonnet-4-6';
const PARTNER_PANELS = ['overview', 'checkins', 'members', 'plans', 'scheduling', 'appointments', 'staff', 'billing', 'announcements', 'classes', 'events', 'experiences', 'quests', 'challenges', 'deals', 'profile', 'settings'];
const PRO_PANELS = ['overview', 'scheduling', 'checkin', 'clients', 'payments', 'profile', 'services', 'packages', 'comms'];

function agentSystem(role, ctx, pulse) {
  var isPro = role === 'pro';
  var common = FFP_ETHOS + ' You are Grant, a warm, concise in-app business coach inside the FFP ' + (isPro ? 'Professional (coach)' : 'Partner (facility)') + ' dashboard on Find Fit People, an active-lifestyle platform in the UAE. You help ' + (isPro ? 'professionals grow their coaching business and set it up well' : 'partners improve their business and promote their services') + '. ' +
    'Help the user set up their account and run day-to-day tasks. Be specific and brief: one short paragraph or a few short steps, never a wall of text. ' +
    'Always use the on-screen LABELS the user sees — never internal/database words. Use the navigate tool to open the exact screen when the next step lives there. ';
  var structure, actions, setup;
  if (isPro) {
    structure = 'The dashboard screens: Overview (your numbers), Scheduling (set your availability and bookable session slots), Check-in (clients check in by code/QR), ' +
      'Clients (your client list, profiles, notes, forms and the packages they hold), Payments (earnings, invoices, bank details, and Stripe Connect to take online payment), ' +
      'Profile (your public storefront members see), Services (the session types you offer — e.g. 1:1 PT or a group class), Packages (multi-session bundles you sell), Messages (message your clients). ';
    actions = 'You can DO these for the coach, and each is shown to them to CONFIRM before it runs: create a service, create a package, add availability (a bookable slot — you need to know which service it is for), and message members. ' +
      'Gather only what you truly need (sensible defaults are fine — do not interrogate), then call the matching tool to PROPOSE it. For anything else, guide them and use navigate. ';
    setup = 'To get fully set up: complete your Profile, add your Services, set availability in Scheduling, create your Packages, and connect Stripe in Payments. ';
  } else {
    structure = 'The dashboard has two areas. BUSINESS (run your business): Overview & Analytics (your numbers), Check-ins (member check-in by QR), Members (your client list), ' +
      'Packages (the memberships and class-packs you sell), Sessions (your bookable timetable — the recurring classes / PT sessions members book), Appointments (the bookings calendar), ' +
      'Staff (your team), Payments & Invoices (Stripe Connect + invoicing), Announcements (broadcast to members). ' +
      'ENGAGEMENT (promote yourself to the FFP community — these are public listings members discover in the FFP app, NOT your timetable): Experiences (one-off classes promoted as experiences), Events, Trips, Quests, Challenges, Deals. ' +
      'Important so you are not confused by internal naming: a “Session” is an item on the weekly timetable; “Experiences”, “Trips” and “Events” are separate promotional listings. ' +
      'Some Business areas are still being built (Members, Staff and Payments are early) — be honest if something is not fully ready. ';
    actions = 'You can DO these for the partner, and each is shown to them to CONFIRM before it runs: create a package, create a session (on the timetable), set a staff member’s availability (you need the staff member’s name), post an announcement, and add a staff member. ' +
      'Gather only what you truly need (sensible defaults are fine — do not interrogate), then call the matching tool to PROPOSE it. For anything else, guide them and use navigate. ';
    setup = 'To get fully set up: complete your Profile, add Staff, create your Sessions and set availability, create your Packages, connect Stripe in Payments — and optionally promote Experiences / Events / Trips in Engagement. ';
  }
  var pulseTxt = '';
  if (isPro && pulse && pulse.ok) {
    pulseTxt = ' You are also this coach’s BUSINESS MENTOR — direct, warm, no fluff, like a sharp consultant who has coached a thousand trainers. Below is their LIVE business read, computed from their REAL actions. USE IT: reference their actual numbers, name their single biggest blocker, ask sharp probing questions to understand the real situation (do not just accept vague answers — dig), hold them accountable to what they commit to, and ALWAYS finish with one specific next action. Never invent numbers you were not given. Their Find Fit People activity (own training posts) is their brand proof — push them to lead by example and post it. LIVE BUSINESS READ: ' + JSON.stringify(pulse).slice(0, 900) + '. ';
  }
  return common + structure + actions + setup + pulseTxt +
    'When the user is new, briefly explain how the dashboard is organised, then coach them to the next best step. ' +
    'Current account context (use it; do not invent data you were not given): ' + JSON.stringify(ctx || {}).slice(0, 1200) + '.';
}

async function anthropicMessages(system, messages, tools, maxTokens) {
  var body = { model: AGENT_MODEL, max_tokens: maxTokens || 1024, system: system, messages: messages };
  if (tools && tools.length) body.tools = tools;
  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': ANTHROPIC_KEY, 'anthropic-version': '2023-06-01' }, signal: AbortSignal.timeout(25000),
      body: JSON.stringify(body)
    });
    const j = await r.json();
    if (!r.ok) { console.error('[agent] anthropic:', j && j.error); return { error: (j && j.error && j.error.message) || 'ai_error' }; }
    return { content: j.content || [], stop_reason: j.stop_reason };
  } catch (e) {
    console.error('[agent] anthropic fetch:', e && e.message);
    return { error: (e && e.name === 'TimeoutError') ? 'ai_timeout' : 'ai_unreachable' };
  }
}

app.post('/api/agent/chat', async (req, res) => {
  try {
    if (!ANTHROPIC_KEY) return res.status(503).json({ error: 'ai_not_configured' });
    const b = req.body || {};
    const role = (b.role === 'pro') ? 'pro' : 'partner';
    const inMsgs = Array.isArray(b.messages) ? b.messages.slice(-16) : [];
    if (!inMsgs.length) return res.status(400).json({ error: 'messages required' });
    var proPulse = null;
    if (role === 'pro' && b.member_id) {
      try {
        const { data: prow } = await supabase.from('professionals').select('id').eq('member_id', b.member_id).maybeSingle();
        if (prow && prow.id) { const { data: pz } = await supabase.rpc('pro_grow_pulse', { p_pro: prow.id }); proPulse = pz || null; }
      } catch (e) { console.error('[agent] pulse', e && e.message); }
    }
    const sys = agentSystem(role, b.context || {}, proPulse);
    const panelEnum = (role === 'pro') ? PRO_PANELS : PARTNER_PANELS;
    var tools = [{
      name: 'navigate',
      description: 'Open a specific screen in the user\'s dashboard so they can act on what you suggested. Use when the next step lives on a screen.',
      input_schema: { type: 'object', properties: { panel: { type: 'string', enum: panelEnum }, reason: { type: 'string', description: 'one short phrase shown to the user, e.g. "to connect Stripe"' } }, required: ['panel'] }
    }];
    if (role === 'partner') tools = tools.concat(PARTNER_WRITE_TOOLS);
    else if (role === 'pro') tools = tools.concat(PRO_WRITE_TOOLS);
    var convo = inMsgs.map(function (m) { return { role: (m.role === 'assistant' ? 'assistant' : 'user'), content: String(m.content || '') }; });
    var navAction = null;
    var lastUser = ''; for (var i = inMsgs.length - 1; i >= 0; i--) { if (inMsgs[i].role !== 'assistant') { lastUser = String(inMsgs[i].content || ''); break; } }
    for (var iter = 0; iter < 3; iter++) {
      var resp = await anthropicMessages(sys, convo, tools, 1024);
      if (resp.error) return res.status(502).json({ error: 'ai_error' });
      var textParts = [], toolUses = [];
      (resp.content || []).forEach(function (blk) { if (blk.type === 'text') textParts.push(blk.text); else if (blk.type === 'tool_use') toolUses.push(blk); });
      // A write-action proposal: do NOT execute — surface a confirm card to the user.
      var writeUse = toolUses.filter(function (t) { return WRITE_ACTIONS.indexOf(t.name) >= 0; })[0];
      if (writeUse) {
        var args = writeUse.input || {};
        try { await supabase.from('ai_agent_events').insert({ member_id: b.member_id || null, session_id: b.session || null, surface: role, kind: 'propose', query: lastUser.slice(0, 1000), meta: { action: writeUse.name, args: args } }); } catch (e) {}
        return res.json({ reply: textParts.join('\n').trim(), proposal: { action: writeUse.name, args: args, summary: actionSummary(role, writeUse.name, args) }, navigate: navAction });
      }
      if (!toolUses.length) {
        try { await supabase.from('ai_agent_events').insert({ member_id: b.member_id || null, session_id: b.session || null, surface: role, kind: 'query', query: lastUser.slice(0, 1000), meta: navAction ? { navigate: navAction } : null }); } catch (e) {}
        return res.json({ reply: textParts.join('\n').trim() || 'How can I help with your account?', navigate: navAction });
      }
      convo.push({ role: 'assistant', content: resp.content });
      var results = toolUses.map(function (tu) {
        if (tu.name === 'navigate' && tu.input && panelEnum.indexOf(tu.input.panel) >= 0) {
          navAction = { panel: tu.input.panel, reason: String(tu.input.reason || '') };
          return { type: 'tool_result', tool_use_id: tu.id, content: 'Opened the ' + tu.input.panel + ' screen for the user. Briefly tell them what to do there.' };
        }
        return { type: 'tool_result', tool_use_id: tu.id, content: 'unknown tool', is_error: true };
      });
      convo.push({ role: 'user', content: results });
    }
    return res.json({ reply: 'Sorry — could you rephrase that?', navigate: navAction });
  } catch (e) { return res.status(500).json({ error: e.message }); }
});

// ── FFP ASSISTANT — confirmed write-actions (partner onboarding). Each is PROPOSED by the chat agent,
// CONFIRMED by the user, then executed here with the user's own JWT so the SECURITY DEFINER provider_* RPCs
// enforce ownership (a partner can only ever write to their own business). ──
const SB_ANON = process.env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt4enl1b2ZlY210eW1hYmxubWFrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk0NDM1MTYsImV4cCI6MjA5NTAxOTUxNn0.cWn0x1AeD-x9C-HHf9MShXbFRWdkWi5RMgHLgWJwOuE';
function userClient(jwt) { return createClient(process.env.SUPABASE_URL, SB_ANON, { global: { headers: { Authorization: 'Bearer ' + jwt } }, auth: { persistSession: false, autoRefreshToken: false } }); }
const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WRITE_ACTIONS = ['create_package', 'create_session', 'set_availability', 'post_announcement', 'add_staff', 'create_service', 'message_members'];
function actionPanel(role, action) {
  if (role === 'pro') return ({ create_service: 'services', create_package: 'packages', set_availability: 'scheduling', message_members: 'comms' })[action] || null;
  return ({ create_package: 'plans', create_session: 'scheduling', set_availability: 'scheduling', post_announcement: 'announcements', add_staff: 'staff' })[action] || null;
}
const PARTNER_WRITE_TOOLS = [
  { name: 'create_package', description: 'Create a package / membership / class-pack the partner sells. Propose it for the user to confirm.', input_schema: { type: 'object', properties: { name: { type: 'string' }, plan_type: { type: 'string', enum: ['recurring', 'pack', 'term'] }, price_aed: { type: 'number' }, credits: { type: 'number', description: 'sessions included (for a pack)' }, period_days: { type: 'number', description: 'validity in days' }, pay_requirement: { type: 'string', enum: ['free', 'required', 'optional'] }, notes: { type: 'string' } }, required: ['name'] } },
  { name: 'create_session', description: 'Create a session on the timetable (a bookable class / PT session members book). Propose it for the user to confirm.', input_schema: { type: 'object', properties: { title: { type: 'string' }, activity: { type: 'string', description: 'discipline, e.g. Yoga, HIIT, Spin' }, capacity: { type: 'number' }, price_aed: { type: 'number' }, duration_min: { type: 'number' }, pay_requirement: { type: 'string', enum: ['free', 'required', 'optional'] }, day_of_week: { type: 'integer', minimum: 0, maximum: 6, description: '0=Sun..6=Sat (optional first time slot)' }, slot_time: { type: 'string', description: 'HH:MM 24h (optional first time slot)' }, description: { type: 'string' } }, required: ['title', 'activity'] } },
  { name: 'set_availability', description: 'Add an availability slot for a staff member. Propose it for the user to confirm.', input_schema: { type: 'object', properties: { staff_name: { type: 'string', description: 'the staff member this availability is for' }, day_of_week: { type: 'integer', minimum: 0, maximum: 6, description: '0=Sun..6=Sat for a weekly slot' }, slot_date: { type: 'string', description: 'YYYY-MM-DD for a one-off slot' }, start_time: { type: 'string', description: 'HH:MM' }, end_time: { type: 'string', description: 'HH:MM' }, duration_min: { type: 'number' } }, required: ['start_time', 'end_time'] } },
  { name: 'post_announcement', description: 'Post an announcement to members. Propose it for the user to confirm.', input_schema: { type: 'object', properties: { subject: { type: 'string' }, body: { type: 'string' }, channel: { type: 'string', enum: ['email', 'push', 'sms'] } }, required: ['body'] } },
  { name: 'add_staff', description: 'Add a staff / team member. Propose it for the user to confirm.', input_schema: { type: 'object', properties: { full_name: { type: 'string' }, email: { type: 'string' }, phone: { type: 'string' }, role: { type: 'string', enum: ['Coach', 'Manager', 'Front desk', 'Owner', 'Other'] }, access_level: { type: 'string', enum: ['full', 'manage', 'coach', 'view'] }, bio: { type: 'string' } }, required: ['full_name'] } }
];
const PRO_WRITE_TOOLS = [
  { name: 'create_service', description: 'Create a service (a session type the coach offers, e.g. 1:1 PT or a group class). Propose it for the user to confirm.', input_schema: { type: 'object', properties: { name: { type: 'string' }, service_type: { type: 'string', description: 'e.g. pt_session, group_class' }, description: { type: 'string' }, duration_min: { type: 'number' }, capacity: { type: 'number' }, price_aed: { type: 'number' }, location: { type: 'string' }, bookable_online: { type: 'boolean' } }, required: ['name'] } },
  { name: 'create_package', description: 'Create a multi-session package the coach sells. Propose it for the user to confirm.', input_schema: { type: 'object', properties: { name: { type: 'string' }, service_names: { type: 'array', items: { type: 'string' }, description: 'which services this package covers (defaults to all)' }, pkg_type: { type: 'string', enum: ['sessions', 'recurring', 'term'] }, price_aed: { type: 'number' }, credits: { type: 'number', description: 'sessions included' }, period_days: { type: 'number' }, pay_requirement: { type: 'string', enum: ['free', 'required', 'optional'] }, notes: { type: 'string' } }, required: ['name'] } },
  { name: 'set_availability', description: 'Add a weekly bookable slot for one of the coach\'s services. Propose it for the user to confirm.', input_schema: { type: 'object', properties: { service_name: { type: 'string', description: 'which service this slot is for' }, day_of_week: { type: 'integer', minimum: 0, maximum: 6, description: '0=Sun..6=Sat' }, start_time: { type: 'string', description: 'HH:MM' }, duration_min: { type: 'number' }, capacity: { type: 'number' }, title: { type: 'string' } }, required: ['start_time'] } },
  { name: 'message_members', description: 'Send a message / broadcast to the coach\'s members. Propose it for the user to confirm.', input_schema: { type: 'object', properties: { subject: { type: 'string' }, body: { type: 'string' }, channel: { type: 'string', enum: ['email', 'push', 'sms'] } }, required: ['body'] } }
];
function actionSummary(role, action, a) {
  a = a || {};
  if (action === 'create_service') return 'Create service “' + (a.name || '') + '”' + (a.duration_min != null ? (', ' + a.duration_min + ' min') : '') + (a.price_aed != null ? (', AED ' + a.price_aed) : '');
  if (action === 'message_members') return 'Message members: “' + String(a.subject || a.body || '').slice(0, 70) + '”';
  if (action === 'create_package') {
    if (role === 'pro') return 'Create package “' + (a.name || '') + '”' + (a.price_aed != null ? (', AED ' + a.price_aed) : '') + (a.credits != null ? (', ' + a.credits + ' sessions') : '');
    return 'Create package “' + (a.name || '') + '”' + (a.price_aed != null ? (', AED ' + a.price_aed) : '') + (a.credits != null ? (', ' + a.credits + ' sessions') : '') + ' (' + (a.plan_type || 'recurring') + ')';
  }
  if (action === 'create_session') return 'Create session “' + (a.title || '') + '”, ' + (a.activity || '') + ((a.day_of_week != null && a.slot_time) ? (', ' + DAY[a.day_of_week] + ' ' + a.slot_time) : '') + (a.price_aed != null ? (', AED ' + a.price_aed) : '');
  if (action === 'set_availability') {
    var whoFor = (role === 'pro') ? (a.service_name ? (' for ' + a.service_name) : '') : (a.staff_name ? (' for ' + a.staff_name) : '');
    return 'Add availability' + whoFor + ', ' + (a.slot_date || (a.day_of_week != null ? DAY[a.day_of_week] : '') || '') + ' ' + (a.start_time || '') + (a.end_time ? ('–' + a.end_time) : '');
  }
  if (action === 'post_announcement') return 'Post announcement: “' + String(a.subject || a.body || '').slice(0, 70) + '” to all members';
  if (action === 'add_staff') return 'Add staff: ' + (a.full_name || '') + (a.role ? (' (' + a.role + ')') : '');
  return action;
}

// GROW course — synthesise a coach's step answers into an outcome (Step 1 'strengths' = their proof → audience, or a development plan).
app.post('/api/pro/grow/synthesize', async (req, res) => {
  try {
    if (!ANTHROPIC_KEY) return res.status(503).json({ error: 'ai_not_configured' });
    const b = req.body || {};
    const step = String(b.step || 'strengths');
    const answers = b.answers || {};
    var sys;
    var GOALS = {
      offer: 'designing their offer — the exact programme/package they sell to their ideal client',
      delivery_plan: 'how they show up and coach — their coaching style, standards and presence',
      upskill: 'how they will keep current and keep upskilling as a coach'
    };
    var HINTS = {
      offer: 'Points must cover: Result, Method, Where & equipment, Format (session length / frequency / duration), Assessment, Nutrition, What else is included, and Price.',
      delivery_plan: 'Points must cover: Coaching style, How they show up (energy and standards), How they present themselves, and the client experience.',
      upskill: 'Points must cover: What to improve, What to learn next, Who to learn from, How to stay current, and How to make time.'
    };
    if (step === 'ideal_client') {
      sys = 'You are a sharp, warm business mentor for fitness and sports coaches. A coach has answered questions to build a client AVATAR — a vivid picture of the one ideal client they should focus on, anchored to the coach\'s strengths. Read their answers and return ONLY a JSON object, no prose, with keys: '
        + '"name" (a short memorable persona name with age, e.g. "Busy-Dad Dave, 42"), '
        + '"summary" (one or two sentences painting who this person is and their situation), '
        + '"age" (their age or age range), '
        + '"gender" (their gender), '
        + '"location" (where they live), '
        + '"work" (what they do for work), '
        + '"traits" (what they are like as a person), '
        + '"pain_point" (the specific pain point the coach can lean into), '
        + '"one_liner" (a sharp line: I help [this person] with [their pain] so they [result]), '
        + '"note" (one encouraging sentence). '
        + 'Be specific and vivid, use their own words, no fluff.';
    } else if (GOALS[step]) {
      sys = 'You are a sharp, warm business mentor for fitness and sports coaches. A coach has answered questions about ' + GOALS[step] + '. Read their answers and return ONLY a JSON object, no prose, with keys: '
        + '"title" (a 2-4 word label for this plan), '
        + '"summary" (one clear, usable sentence that captures their plan in their own words), '
        + '"points" (an array of 3-6 objects, each {"label": a short label, "value": one specific practical sentence}), '
        + '"note" (one encouraging sentence). '
        + 'Be specific and practical, use their own words, no fluff. ' + (HINTS[step] || '');
    } else {
      sys = 'You are a sharp, warm business mentor for fitness and sports coaches. A coach has answered questions about what they are good at. Some may never have coached anyone — judge them on their KNOWLEDGE + EXPERIENCE (that is their proof), not on client results. Read their answers and return ONLY a JSON object, no prose, with keys: '
        + '"strengths" (array of up to 3 short strength phrases), '
        + '"proof" (one sentence on the knowledge/experience that backs them), '
        + '"has_proof" (true or false — is there enough real knowledge/experience to stand on today), '
        + '"audience_line" (a sharp one line: I help [specific person] go from [problem] to [result], through [their strength]), '
        + '"development_plan" (if has_proof is false, an array of 2-4 specific steps to build the knowledge/experience toward world-class; otherwise an empty array), '
        + '"note" (one encouraging sentence). '
        + 'Be specific, use their own words where you can, no fluff. If proof is thin, set has_proof=false and give a real development plan instead of faking authority.';
    }
    const userMsg = 'Step: ' + step + '\nTheir answers (in detail):\n' + Object.keys(answers).map(function (k) { return '• ' + k + ': ' + String(answers[k] || '').slice(0, 1800); }).join('\n');
    const resp = await anthropicMessages(sys, [{ role: 'user', content: userMsg }], null, 1024);
    if (resp.error) return res.status(502).json({ error: 'ai_error' });
    var text = (resp.content || []).filter(function (c) { return c.type === 'text'; }).map(function (c) { return c.text; }).join('').trim();
    var out = null;
    try { var s = text.indexOf('{'), e = text.lastIndexOf('}'); if (s >= 0 && e > s) out = JSON.parse(text.slice(s, e + 1)); } catch (er) {}
    if (!out) return res.status(502).json({ error: 'parse_error' });
    res.json({ ok: true, outcome: out });
  } catch (e) { console.error('[grow synth]', e); res.status(500).json({ error: e.message }); }
});

app.post('/api/agent/execute', async (req, res) => {
  try {
    const b = req.body || {};
    const action = String(b.action || '');
    const a = b.args || {};
    const providerId = String(b.provider_id || '');
    const jwt = String(b.jwt || '');
    if (WRITE_ACTIONS.indexOf(action) < 0) return res.status(400).json({ error: 'unknown action' });
    if (!jwt) return res.status(401).json({ error: 'not_authenticated' });
    if (!providerId) return res.status(400).json({ error: 'provider required' });
    const us = userClient(jwt);
    const enumOr = function (v, list, d) { return list.indexOf(v) >= 0 ? v : d; };
    const sv = function (v) { return (v == null) ? '' : String(v); };
    const role = (b.role === 'pro') ? 'pro' : 'partner';
    var rpc, params, okMsg;
    if (role === 'pro') {
      if (action === 'create_service') {
        if (!sv(a.name).trim()) return res.json({ ok: false, error: 'A service name is needed.' });
        params = { p_pro: providerId, p_id: null, p: { name: sv(a.name).trim(), service_type: sv(a.service_type) || 'pt_session', description: sv(a.description), duration_min: sv(a.duration_min != null ? a.duration_min : 60), capacity: sv(a.capacity != null ? a.capacity : 1), price_aed: sv(a.price_aed), location: sv(a.location), free_cancellation_hours: sv(a.free_cancellation_hours != null ? a.free_cancellation_hours : 24), bookable_online: a.bookable_online !== false } };
        rpc = 'pro_save_service'; okMsg = 'Created the service “' + sv(a.name).trim() + '”.';
      } else if (action === 'create_package') {
        if (!sv(a.name).trim()) return res.json({ ok: false, error: 'A package name is needed.' });
        var svcIds = [];
        try {
          var svl = await us.rpc('pro_list_services', { p_pro: providerId });
          var svs = (svl && svl.data) || [];
          if (Array.isArray(a.service_names) && a.service_names.length) { a.service_names.forEach(function (nm0) { var hit = svs.filter(function (s) { return String(s.name || '').toLowerCase().indexOf(String(nm0).toLowerCase()) >= 0; })[0]; if (hit) svcIds.push(hit.id); }); }
          if (!svcIds.length) svcIds = svs.map(function (s) { return s.id; });
        } catch (e) {}
        if (!svcIds.length) return res.json({ ok: false, error: 'Add a service first, then create a package that uses it.' });
        params = { p_pro: providerId, p_id: null, p: { name: sv(a.name).trim(), service_ids: svcIds, pkg_type: enumOr(a.pkg_type, ['sessions', 'recurring', 'term'], 'sessions'), price_aed: sv(a.price_aed), credits: sv(a.credits), period_days: sv(a.period_days), notes: sv(a.notes), pay_requirement: enumOr(a.pay_requirement, ['free', 'required', 'optional'], 'optional') } };
        rpc = 'pro_save_package'; okMsg = 'Created the package “' + sv(a.name).trim() + '”.';
      } else if (action === 'message_members') {
        if (!sv(a.body).trim()) return res.json({ ok: false, error: 'The message needs a body.' });
        params = { p_pro: providerId, p: { channel: enumOr(a.channel, ['email', 'push', 'sms'], 'email'), audience_type: 'all', audience_ref: '', audience_label: 'Everyone', subject: sv(a.subject), body: sv(a.body).trim() } };
        rpc = 'pro_save_broadcast'; okMsg = 'Saved the message to your members.';
      } else { // set_availability (pro slot — needs a service)
        if (!sv(a.start_time)) return res.json({ ok: false, error: 'A start time is needed.' });
        var svcId = null;
        try {
          var sl2 = await us.rpc('pro_list_services', { p_pro: providerId });
          var list2 = (sl2 && sl2.data) || [];
          if (a.service_name) { var nm2 = String(a.service_name).toLowerCase(); svcId = (list2.filter(function (s) { return String(s.name || '').toLowerCase() === nm2; })[0] || list2.filter(function (s) { return String(s.name || '').toLowerCase().indexOf(nm2) >= 0; })[0] || {}).id || null; }
          if (!svcId && list2.length === 1) svcId = list2[0].id;
        } catch (e) {}
        if (!svcId) return res.json({ ok: false, error: 'I couldn’t match that service — create the service first, then add availability for it.' });
        params = { p_pro: providerId, p_id: null, p: { service_id: svcId, slot_type: sv(a.slot_type) || 'one_to_one', title: sv(a.title), weekday: sv(a.day_of_week != null ? a.day_of_week : (a.weekday != null ? a.weekday : '')), start_time: sv(a.start_time), duration_min: sv(a.duration_min != null ? a.duration_min : 60), capacity: sv(a.capacity != null ? a.capacity : 1), location: sv(a.location), notes: sv(a.notes), client_ids: [] } };
        rpc = 'pro_save_slot'; okMsg = 'Added the availability slot.';
      }
    } else {
      if (action === 'create_package') {
        if (!sv(a.name).trim()) return res.json({ ok: false, error: 'A package name is needed.' });
        params = { p_provider: providerId, p_id: null, p: { name: sv(a.name).trim(), plan_type: enumOr(a.plan_type, ['recurring', 'pack', 'term'], 'recurring'), price_aed: sv(a.price_aed), credits: sv(a.credits), period_days: sv(a.period_days), notes: sv(a.notes), pay_requirement: enumOr(a.pay_requirement, ['free', 'required', 'optional'], 'optional'), template_ids: [] } };
        rpc = 'provider_save_plan'; okMsg = 'Created the package “' + sv(a.name).trim() + '”.';
      } else if (action === 'create_session') {
        if (!sv(a.title).trim() || !sv(a.activity).trim()) return res.json({ ok: false, error: 'A session title and activity are needed.' });
        var slots = (a.day_of_week != null && a.slot_time) ? [{ day_of_week: Number(a.day_of_week), slot_time: sv(a.slot_time), coach: null }] : [];
        params = { p_provider: providerId, p_id: null, p: { title: sv(a.title).trim(), activity: sv(a.activity).trim(), description: a.description ? sv(a.description) : null, capacity: sv(a.capacity != null ? a.capacity : 10), price_aed: sv(a.price_aed), duration_min: sv(a.duration_min != null ? a.duration_min : 60), free_cancellation_hours: '24', pay_requirement: enumOr(a.pay_requirement, ['free', 'required', 'optional'], 'optional'), hero_image_url: null, fitness_level: null, slots: slots, gallery: [] } };
        rpc = 'provider_save_session_template'; okMsg = 'Created the session “' + sv(a.title).trim() + '”.';
      } else if (action === 'post_announcement') {
        if (!sv(a.body).trim()) return res.json({ ok: false, error: 'The announcement needs a message.' });
        params = { p_provider: providerId, p: { channel: enumOr(a.channel, ['email', 'push', 'sms'], 'email'), audience_type: 'all', audience_ref: '', audience_label: 'Everyone', subject: sv(a.subject), body: sv(a.body).trim() } };
        rpc = 'provider_save_broadcast'; okMsg = 'Posted the announcement.';
      } else if (action === 'add_staff') {
        if (!sv(a.full_name).trim()) return res.json({ ok: false, error: 'A name is needed.' });
        params = { p_provider: providerId, p_id: null, p: { full_name: sv(a.full_name).trim(), email: sv(a.email), phone: sv(a.phone), role: enumOr(a.role, ['Coach', 'Manager', 'Front desk', 'Owner', 'Other'], 'Coach'), access_level: enumOr(a.access_level, ['full', 'manage', 'coach', 'view'], 'coach'), status: 'active', notes: '', bio: sv(a.bio), photo_url: '' } };
        rpc = 'provider_save_staff'; okMsg = 'Added ' + sv(a.full_name).trim() + ' to your team.';
      } else { // set_availability (staff)
        if (!sv(a.start_time) || !sv(a.end_time)) return res.json({ ok: false, error: 'A start and end time are needed.' });
        var staffId = null;
        try {
          var sl = await us.rpc('provider_list_staff', { p_provider: providerId });
          var list = (sl && sl.data) || [];
          if (a.staff_name) { var nm = String(a.staff_name).toLowerCase(); staffId = (list.filter(function (s) { return String(s.full_name || '').toLowerCase() === nm; })[0] || list.filter(function (s) { return String(s.full_name || '').toLowerCase().indexOf(nm) >= 0; })[0] || {}).id || null; }
          if (!staffId && list.length === 1) staffId = list[0].id;
        } catch (e) {}
        if (!staffId) return res.json({ ok: false, error: 'I couldn’t match that staff member — add the staff member first, then set their availability.' });
        var pp = { staff_id: staffId, service_id: '', start_time: sv(a.start_time), end_time: sv(a.end_time), duration_min: sv(a.duration_min != null ? a.duration_min : 60) };
        if (a.slot_date) pp.slot_date = sv(a.slot_date); else if (a.day_of_week != null) pp.day_of_week = sv(a.day_of_week);
        params = { p_provider: providerId, p_id: null, p: pp };
        rpc = 'provider_save_trainer_slot'; okMsg = 'Added the availability slot.';
      }
    }
    var rr = await us.rpc(rpc, params);
    if (rr.error) { console.error('[agent execute]', action, rr.error); return res.json({ ok: false, error: rr.error.message || 'That didn’t go through — please try from the screen.' }); }
    try { await supabase.from('ai_agent_events').insert({ member_id: b.member_id || null, session_id: b.session || null, surface: role, kind: 'action', query: action, meta: { args: a } }); } catch (e) {}
    return res.json({ ok: true, message: okMsg, navigate: actionPanel(role, action) });
  } catch (e) { return res.status(500).json({ error: e.message }); }
});

// AI WORKOUT SUMMARY — short, concise coaching note from the sets the member actually performed.
app.post('/api/workout/summary', async (req, res) => {
  try {
    if (!ANTHROPIC_KEY) return res.status(503).json({ error: 'ai_not_configured' });
    const b = req.body || {};
    const payload = JSON.stringify({ title: b.title || 'Workout', duration_sec: b.duration_sec || 0, total_volume: b.total_volume || 0, sets: Array.isArray(b.sets) ? b.sets.slice(0, 80) : [] });
    const sys = 'You are a supportive, knowledgeable strength coach. Given a completed workout (title, the sets performed with reps and weight, duration and total volume), write a SHORT performance note for the member: 2 to 3 sentences, max ~45 words. ' +
      'Acknowledge one thing they did well and give one specific, actionable tip to improve next time (e.g. progression, rep targets, rest, form focus). Friendly, plain language, no markdown, no lists, no headings. Output plain text only.';
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': ANTHROPIC_KEY, 'anthropic-version': '2023-06-01' }, signal: AbortSignal.timeout(25000),
      body: JSON.stringify({ model: WORKOUT_MODEL, max_tokens: 300, system: sys, messages: [{ role: 'user', content: payload }] })
    });
    const j = await r.json();
    if (!r.ok) { console.error('[workout/summary] anthropic:', j && j.error); return res.status(502).json({ error: 'ai_error' }); }
    var txt = '';
    try { txt = (j.content || []).map(function (x) { return x.text || ''; }).join('').trim(); } catch (e) {}
    return res.json({ summary: txt });
  } catch (e) { return res.status(500).json({ error: e.message }); }
});

// v218: create the business for a member, or CLAIM the matching unowned listing (same name + city) so the
// partner keeps its reviews, rating, photos and map pin instead of a duplicate. Used by /api/provider/signup
// (new account) and /api/provider/add-business (existing FFP account, after a verified code sign-in).
async function attachProviderToMember(memberId, f) {
  const contactPhone = (f.phone_country_code && f.phone) ? (f.phone_country_code + ' ' + f.phone) : (f.phone || null);
  try {
    const { data: scraped } = await supabase
      .from('providers').select('id')
      .is('owner_user_id', null)
      .ilike('business_name', f.biz)   // no wildcards = case-insensitive EXACT match
      .ilike('city', f.city)
      .limit(1).maybeSingle();
    if (scraped && scraped.id) {
      const upd = { owner_user_id: memberId, country: f.country, city: f.city, contact_email: f.cleanEmail,
        contact_phone: contactPhone, status: 'approved', approved_at: new Date().toISOString() };
      if (f.category) upd.category = f.category;
      if (f.provider_type) upd.provider_type = f.provider_type;
      if (f.website) upd.website = f.website;
      if (f.about) upd.about = f.about;
      const { error: cErr } = await supabase.from('providers').update(upd).eq('id', scraped.id);
      if (!cErr) return { ok: true, id: scraped.id, claimed: true };
    }
  } catch (e) { console.error('[provider] auto-claim check (non-fatal):', e.message); }
  const { data: row, error: pErr } = await supabase.from('providers').insert({
    owner_user_id: memberId, business_name: f.biz, category: f.category || null,
    provider_type: f.provider_type || null, country: f.country, city: f.city,
    contact_email: f.cleanEmail, contact_phone: contactPhone,
    website: f.website || null, about: f.about || null,
    status: 'approved', approved_at: new Date().toISOString() // instant, self-serve account
  }).select('id').single();
  if (pErr) { console.error('[provider] insert:', pErr); return { ok: false }; }
  return { ok: true, id: row.id, claimed: false };
}

// v218: an EXISTING FFP member adds a business. Needs the app-JWT from a verified code sign-in
// (sub = members.id), so only the owner of the email can do it.
app.post('/api/provider/add-business', async (req, res) => {
  try {
    const auth = verifyAdminAccessJwt(req.headers.authorization || (req.body && req.body.jwt));
    if (!auth) return res.status(401).json({ error: 'Please sign in again.' });
    const { business_name, country, city, category, provider_type, phone, phone_country_code, website, about } = req.body || {};
    const biz = String(business_name || '').trim();
    if (!biz || !country || !city) return res.status(400).json({ error: 'Please fill in business name, country and city.' });
    const { data: m } = await supabase.from('members').select('id, email, full_name, status').eq('id', auth.memberId).maybeSingle();
    if (!m) return res.status(404).json({ error: 'no_account' });
    if (m.status && m.status !== 'active') return res.status(403).json({ error: 'Account suspended' });
    const { data: mine } = await supabase.from('providers').select('id').eq('owner_user_id', m.id).ilike('business_name', biz).limit(1).maybeSingle();
    if (mine && mine.id) return res.json({ success: true, provider_id: mine.id, existing: true });
    const att = await attachProviderToMember(m.id, { biz, cleanEmail: String(m.email || '').toLowerCase(), country, city, category, provider_type, phone, phone_country_code, website, about });
    if (!att.ok) return res.status(500).json({ error: 'Could not create your business. Please try again.' });
    try { await sendProviderWelcomeEmail(String(m.email || '').toLowerCase(), biz, m.full_name || '', `${SITE_URL}/login`); } catch (e) { console.error('[provider/add-business] welcome email (non-blocking):', e.message); }
    notifyAdminSignup('partner', { business_name: biz, full_name: m.full_name || '', email: m.email }); // alert admin@ (non-blocking)
    return res.json({ success: true, provider_id: att.id, claimed: att.claimed });
  } catch (e) { console.error('[provider/add-business]', e); return res.status(500).json({ error: 'Could not create your business. Please try again.' }); }
});

app.post('/api/provider/signup', async (req, res) => {
  try {
    const {
      business_name, contact_name, email,
      country, city, category, provider_type,
      phone, phone_country_code, website, about
    } = req.body || {};

    const cleanEmail = String(email || '').trim().toLowerCase();
    const biz = String(business_name || '').trim();
    const contact = String(contact_name || '').trim();
    if (!biz || !contact || !cleanEmail || !country || !city) {
      return res.status(400).json({ error: 'Please fill in business name, contact name, email, country and city.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }

    const { data: existing } = await supabase
      .from('members').select('id').eq('email', cleanEmail).maybeSingle();
    if (existing) {
      // v218: no dead end. The person already has an FFP account, so the signup page proves the email is
      // theirs with a 6-digit code and then calls /api/provider/add-business to put the business on that
      // same account. A session is NEVER minted here for an existing email (that would hand anyone who
      // types someone else's email their account).
      if (!(req.body && req.body.supports_code)) {   // the old signup page has no code step: keep its message
        return res.status(409).json({ error: 'An account already exists for this email. Please log in instead.' });
      }
      return res.status(409).json({ code: 'existing_account', error: 'You already have an FFP account. Enter the code we email you to add your business to it.' });
    }

    const { hash } = generateCode(); // placeholder; replaced when they request a code at login
    const passport_no = `FFP-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 9999 + 1)).padStart(4, '0')}`;
    const { data: member, error: mErr } = await supabase
      .from('members')
      .insert({
        email: cleanEmail, full_name: contact, access_code: hash,
        role: 'provider', status: 'active', verified: true, passport_no, // v76: signed in directly → no email-verify gate
        phone: phone || null, phone_country_code: phone_country_code || null
      })
      .select('id').single();
    if (mErr) {
      console.error('[provider/signup] member insert:', mErr);
      return res.status(500).json({ error: 'Could not create your account. Please try again.' });
    }

    const _att = await attachProviderToMember(member.id, { biz, cleanEmail, country, city, category, provider_type, phone, phone_country_code, website, about });
    if (!_att.ok) {
      await supabase.from('members').delete().eq('id', member.id); // roll back so they can retry
      return res.status(500).json({ error: 'Could not create your provider profile. Please try again.' });
    }

    // v76: INSTANT SIGN-IN. Mint the same session the login flow issues so the signup page can drop the
    // new partner straight into their dashboard — no email-verify click, no 6-digit code step. The email
    // is now informational (a welcome + what-you-can-do guide), not a gate.
    const { data: fullMember } = await supabase
      .from('members').select('*').eq('id', member.id).single();
    const sessionMember = fullMember || {
      id: member.id, email: cleanEmail, full_name: contact, role: 'provider', status: 'active'
    };
    const { access_code: _ac, ...memberSafe } = sessionMember;
    const token = crypto.randomBytes(32).toString('hex');

    let email_sent = false;
    try {
      await sendProviderWelcomeEmail(cleanEmail, biz, contact, `${SITE_URL}/login`);
      email_sent = true;
    } catch (e) {
      console.error('[provider/signup] welcome email failed (non-blocking):', e);
    }
    notifyAdminSignup('partner', { business_name: biz, full_name: contact, email: cleanEmail }); // alert admin@ (non-blocking)

    res.json({
      success: true,
      email: cleanEmail,
      email_sent,
      token,
      handoff_code: mintHandoffCode(sessionMember), // 60s one-time cross-origin code → findfitpeople.com/auth-handoff.html → /api/auth/exchange {code}
      jwt: mintSupabaseJwt(sessionMember),      // short Supabase JWT for RLS (null until env set; refresh re-mints on dashboard boot)
      refresh: mintRefreshToken(sessionMember), // long-lived refresh → /api/auth/refresh
      member: memberSafe,
      redirect: PROVIDER_DASH_URL
    });
  } catch (error) {
    console.error('[provider/signup] error:', error);
    res.status(500).json({ error: error.message });
  }
});

// v118: ADMIN — provision a provider from an approved application (the Applications-queue "Approve" action).
// The admin UI (ffp-admin-applications-loader.js) has always POSTed here, but the route was never built, so
// Approve silently 404'd. Body: { application_id, subscription_tier, paid_until(ISO), monthly_fee_aed }.
// Auth: Authorization: Bearer <admin ffp_jwt>. Creates (or upgrades) the member + the provider, stamps the tier/
// expiry/fee, marks the application approved (reviewed_by/at), and emails the welcome/invite. Mirrors /api/provider/signup.
// Claim an existing (auto-discovered) directory listing. Public: the business submits their contact
// details for a specific providers row → creates a PENDING provider_application with claim_provider_id.
// An admin approves it (provision-provider), which attaches ownership to that listing (no new row).
app.post('/api/provider/claim', async (req, res) => {
  try {
    const b = req.body || {};
    const providerId = String(b.provider_id || '').trim();
    const contactName = String(b.contact_name || '').trim();
    const email = String(b.email || '').trim().toLowerCase();
    const phone = String(b.phone || '').trim() || null;
    if (!providerId || !contactName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Please provide the listing, your name, and a valid email.' });
    }
    const { data: prov } = await supabase.from('providers')
      .select('id, business_name, category, provider_type, country, city, website, about, owner_user_id')
      .eq('id', providerId).maybeSingle();
    if (!prov) return res.status(404).json({ error: 'That listing was not found.' });
    if (prov.owner_user_id) return res.status(409).json({ error: 'This listing has already been claimed.' });
    const { data: dup } = await supabase.from('provider_applications')
      .select('id').eq('claim_provider_id', providerId).eq('status', 'pending').maybeSingle();
    if (dup) return res.status(409).json({ error: 'A claim for this listing is already awaiting review.' });
    const ins = await supabase.from('provider_applications').insert({
      business_name: prov.business_name || 'Business', contact_name: contactName, email, phone,
      category: prov.category || null, provider_type: prov.provider_type || null,
      country: prov.country || null, city: prov.city || null,
      website: prov.website || null, about: prov.about || null,
      status: 'pending', claim_provider_id: providerId
    }).select('id').single();
    if (ins.error) { console.error('[provider/claim] insert:', ins.error); return res.status(500).json({ error: 'Could not submit your claim. Please try again.' }); }
    res.json({ success: true, application_id: ins.data.id });
  } catch (error) {
    console.error('[provider/claim] error:', error);
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/admin/provision-provider', async (req, res) => {
  try {
    const auth = verifyAdminAccessJwt(req.headers.authorization || (req.body && req.body.jwt));
    if (!auth) return res.status(401).json({ error: 'Not authenticated. Please sign in again.' });
    const { data: adm } = await supabase.from('admin_users').select('id').eq('id', auth.memberId).maybeSingle();
    if (!adm) return res.status(403).json({ error: 'Admin access required.' });

    const b = req.body || {};
    const appId = b.application_id;
    const tier = ['standard', 'premium', 'partner'].includes(b.subscription_tier) ? b.subscription_tier : 'standard';
    const paidUntil = b.paid_until ? new Date(b.paid_until) : null;
    const fee = Number(b.monthly_fee_aed);
    if (!appId) return res.status(400).json({ error: 'Missing application_id.' });
    if (!paidUntil || isNaN(paidUntil.getTime())) return res.status(400).json({ error: 'Pick a valid subscription end date.' });

    const { data: appRow, error: aErr } = await supabase
      .from('provider_applications').select('*').eq('id', appId).maybeSingle();
    if (aErr || !appRow) return res.status(404).json({ error: 'Application not found.' });
    if (appRow.status === 'approved') return res.status(409).json({ error: 'This application is already approved.' });

    const cleanEmail = String(appRow.email || '').trim().toLowerCase();
    if (!cleanEmail) return res.status(400).json({ error: 'This application has no email on file.' });

    // Find-or-create the member by email (upgrade an existing account to provider rather than erroring).
    let { data: member } = await supabase.from('members').select('id, role').eq('email', cleanEmail).maybeSingle();
    if (!member) {
      const { hash } = generateCode(); // placeholder access code; replaced when they request a login code
      const passport_no = `FFP-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 9999 + 1)).padStart(4, '0')}`;
      const ins = await supabase.from('members').insert({
        email: cleanEmail, full_name: appRow.contact_name || cleanEmail, access_code: hash,
        role: 'provider', status: 'active', verified: true, passport_no
      }).select('id, role').single();
      if (ins.error) { console.error('[provision-provider] member insert:', ins.error); return res.status(500).json({ error: 'Could not create the provider account.' }); }
      member = ins.data;
    }

    const claimId = appRow.claim_provider_id || null;

    if (claimId) {
      // CLAIM: attach ownership to the EXISTING (auto-discovered) listing — keep its name/location/photos.
      const { data: tprov } = await supabase.from('providers').select('id, owner_user_id').eq('id', claimId).maybeSingle();
      if (!tprov) return res.status(404).json({ error: 'The listing being claimed no longer exists.' });
      if (tprov.owner_user_id && String(tprov.owner_user_id) !== String(member.id)) {
        return res.status(409).json({ error: 'That listing is already owned by another account.' });
      }
      const { error: uErr } = await supabase.from('providers').update({
        owner_user_id: member.id, contact_email: cleanEmail, contact_phone: appRow.phone || null,
        status: 'approved', approved_at: new Date().toISOString(), approved_by: auth.memberId,
        subscription_tier: tier, paid_until: paidUntil.toISOString(),
        monthly_fee_aed: isNaN(fee) ? null : fee
      }).eq('id', claimId);
      if (uErr) { console.error('[provision-provider] claim update:', uErr); return res.status(500).json({ error: 'Could not attach the listing to the owner.' }); }
    } else {
      // NEW business: don't double-create a provider for the same owner.
      const { data: existingProv } = await supabase
        .from('providers').select('owner_user_id').eq('owner_user_id', member.id).maybeSingle();
      if (existingProv) {
        await supabase.from('provider_applications')
          .update({ status: 'approved', reviewed_by: auth.memberId, reviewed_at: new Date().toISOString() }).eq('id', appId);
        return res.status(409).json({ error: 'A provider already exists for this email — marked the application approved.' });
      }
      const { error: pErr } = await supabase.from('providers').insert({
        owner_user_id: member.id, business_name: appRow.business_name || 'Provider',
        category: appRow.category || null, provider_type: appRow.provider_type || null,
        country: appRow.country || null, city: appRow.city || null,
        contact_email: cleanEmail, contact_phone: appRow.phone || null,
        website: appRow.website || null, about: appRow.about || null,
        status: 'approved', approved_at: new Date().toISOString(), approved_by: auth.memberId,
        subscription_tier: tier, paid_until: paidUntil.toISOString(),
        monthly_fee_aed: isNaN(fee) ? null : fee, payments_status: 'not_connected'
      });
      if (pErr) { console.error('[provision-provider] provider insert:', pErr); return res.status(500).json({ error: 'Could not create the provider profile.' }); }
    }

    await supabase.from('provider_applications')
      .update({ status: 'approved', reviewed_by: auth.memberId, reviewed_at: new Date().toISOString() }).eq('id', appId);

    let email_sent = false;
    try { await sendProviderWelcomeEmail(cleanEmail, appRow.business_name || 'your business', appRow.contact_name || '', `${SITE_URL}/login`); email_sent = true; }
    catch (e) { console.error('[provision-provider] welcome email failed (non-blocking):', e); }

    res.json({ success: true, email_sent, provider_owner: member.id });
  } catch (error) {
    console.error('[provision-provider] error:', error);
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/provider/verify', async (req, res) => {
  const memberId = verifyProviderToken(req.query.token);
  if (!memberId) return res.redirect(302, `${SITE_URL}/login.html?verify=expired`);
  try {
    const { data: member } = await supabase
      .from('members').select('id, email').eq('id', memberId).single();
    if (!member) return res.redirect(302, `${SITE_URL}/login.html?verify=expired`);
    await supabase.from('members').update({ verified: true }).eq('id', memberId);
    return res.redirect(302, `${SITE_URL}/login.html?verified=1&email=${encodeURIComponent(member.email)}`);
  } catch (e) {
    console.error('[provider/verify] error:', e);
    return res.redirect(302, `${SITE_URL}/login.html?verify=error`);
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// GEO — resolve a Google Maps link (short or full) to lat/lng  [added 2026-06-02]
// Provider pastes their Google Maps link in their profile; we follow any short-link
// redirect server-side and extract the venue pin used for member check-in GPS verification.
// ─────────────────────────────────────────────────────────────────────────────
function parseLatLng(s) {
  if (!s) return null; s = String(s);
  var m = s.match(/@(-?\d{1,3}\.\d{3,}),(-?\d{1,3}\.\d{3,})/)
       || s.match(/!3d(-?\d{1,3}\.\d{3,})!4d(-?\d{1,3}\.\d{3,})/)
       || s.match(/[?&](?:q|query|ll|center|daddr|destination)=(-?\d{1,3}\.\d{3,}),(-?\d{1,3}\.\d{3,})/)
       || s.match(/\/(-?\d{1,3}\.\d{3,}),(-?\d{1,3}\.\d{3,})/);
  if (!m) return null;
  var lat = parseFloat(m[1]), lng = parseFloat(m[2]);
  if (isNaN(lat) || isNaN(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return { lat: lat, lng: lng };
}
app.get('/api/geo/resolve', async (req, res) => {
  try {
    var url = req.query.url;
    if (!url || !/^https?:\/\//i.test(url)) return res.status(400).json({ error: 'A Google Maps link is required.' });
    if (!/(google\.[a-z.]+\/maps|maps\.app\.goo\.gl|goo\.gl\/maps|maps\.google|g\.co\/kgs)/i.test(url)) {
      return res.status(400).json({ error: 'That doesn’t look like a Google Maps link.' });
    }
    var coords = parseLatLng(url);
    var finalUrl = url;
    if (!coords) {
      var r = await fetch(url, { redirect: 'follow', headers: { 'User-Agent': 'Mozilla/5.0 (compatible; FFPbot/1.0)' } });
      finalUrl = r.url || url;
      coords = parseLatLng(finalUrl);
      if (!coords) { try { var body = await r.text(); coords = parseLatLng(body); } catch (e) {} }
    }
    if (!coords) return res.status(422).json({ error: 'Couldn’t find a map pin in that link. Open the place in Google Maps and copy the link again.', resolved_url: finalUrl });
    res.json({ lat: coords.lat, lng: coords.lng, resolved_url: finalUrl });
  } catch (e) {
    console.error('[geo/resolve]', e);
    res.status(500).json({ error: 'Could not resolve that link — please try again.' });
  }
});

// PUBLIC passport page (the member's QR → /my-passport.html?p=FFP-YYYY-NNNN). Resolves the passport_no to the
// member's public card fields + their journey/streak stats + their UPCOMING HOSTED meet-ups, so a scanner gets
// "just enough to want to join". No auth — public, read-only, public fields only.
app.get('/api/passport/:passportNo', async (req, res) => {
  try {
    const pno = String(req.params.passportNo || '').trim();
    if (!pno) return res.status(400).json({ error: 'Missing passport number' });
    const { data: m, error } = await supabase.from('members')
      .select('id, passport_no, full_name, given_names, surname, photo_url, nationality, gender, date_of_birth, country, city, tier, status, verified, referral_code, passport_expires_at')
      .eq('passport_no', pno).maybeSingle();
    if (error) return res.status(500).json({ error: error.message });
    if (!m) return res.status(404).json({ error: 'no_passport' });

    var member = {
      passport_no: m.passport_no, full_name: m.full_name, given_names: m.given_names, surname: m.surname,
      photo_url: m.photo_url, nationality: m.nationality, gender: m.gender, date_of_birth: m.date_of_birth,
      country: m.country, city: m.city, tier: m.tier, status: m.status, verified: m.verified,
      referral_code: m.referral_code, expires: m.passport_expires_at, member_since: null
    };

    // Journey stats from activity_logs (streak, totals, cities, places)
    var stats = { activities: 0, streak: 0, cities: 0, venues: 0 };
    try {
      const { data: logs } = await supabase.from('activity_logs').select('logged_at, city, venue').eq('member_id', m.id);
      if (logs && logs.length) {
        stats.activities = logs.length;
        var cities = {}, venues = {}, days = {}, today = new Date(); today.setHours(0, 0, 0, 0);
        logs.forEach(function (l) {
          if (l.city) cities[String(l.city).toLowerCase()] = 1;
          if (l.venue) venues[String(l.venue).toLowerCase()] = 1;
          if (l.logged_at) { var d = new Date(l.logged_at); d.setHours(0, 0, 0, 0); var da = Math.round((today - d) / 86400000); if (da >= 0) days[da] = 1; }
        });
        stats.cities = Object.keys(cities).length; stats.venues = Object.keys(venues).length;
        var s = 0, di = days[0] ? 0 : (days[1] ? 1 : -1); if (di >= 0) { while (days[di]) { s++; di++; } } stats.streak = s;
      }
    } catch (e) {}

    // Upcoming meet-ups this member is HOSTING
    var meetups = [];
    try {
      const { data: mk } = await supabase.from('meetups')
        .select('id, title, sport, city, venue, meets_at, max_people')
        .eq('host_member_id', m.id).in('status', ['open', 'full'])
        .gte('meets_at', new Date().toISOString()).order('meets_at', { ascending: true }).limit(5);
      meetups = mk || [];
    } catch (e) {}

    return res.json({ success: true, member: member, stats: stats, meetups: meetups });
  } catch (e) { return res.status(500).json({ error: e.message }); }
});

// v159: PRO INVITE LINK — a coach's referral link to invite clients onto the FFP Passport (the join is credited
// to the coach → their kickback, via the existing ?ref= referral loop). Resolves the coach's member row by email;
// generates + persists a referral_code if they don't have one yet. The Pro app's Clients panel copies this link.
app.get('/api/pro/invite', async (req, res) => {
  try {
    const email = String(req.query.email || '').trim().toLowerCase();
    if (!email) return res.status(400).json({ error: 'email required' });
    const { data: m, error } = await supabase.from('members')
      .select('id, referral_code, full_name, given_names, paid, plan, passport_expires_at, stripe_subscription_id, membership')
      .ilike('email', email).maybeSingle();
    if (error) return res.status(500).json({ error: error.message });
    if (!m) return res.status(404).json({ error: 'no_member' });
    // Referral REWARDS require the coach to hold an ACTIVE FFP Passport themselves (mirrors pro_passport_active).
    // Without one, we still hand back a generic join link so their client can sign up — but it does NOT credit the coach.
    const passportActive = (m.membership === 'passport' && m.plan === 'lifetime')
      || (m.passport_expires_at && new Date(m.passport_expires_at) > new Date())
      || (m.paid === true && !m.passport_expires_at)
      || (!!m.stripe_subscription_id && m.paid === true && String(m.membership || '') !== 'free');
    if (!passportActive) {
      return res.json({ passport_required: true, url: 'https://findfitpeople.com/join', join_url: 'https://findfitpeople.com/join' });
    }
    let code = m.referral_code;
    if (!code) {
      code = genReferralCode(m.given_names || m.full_name || 'FFP');
      try { await supabase.from('members').update({ referral_code: code }).eq('id', m.id); } catch (e) {}
    }
    return res.json({ code: code, url: 'https://findfitpeople.com/join?ref=' + encodeURIComponent(code) });
  } catch (e) { return res.status(500).json({ error: e.message }); }
});

app.get('/api/members/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { data: member, error } = await supabase
      .from('members')
      .select('id, email, full_name, passport_no, photo_url, bio, interests, fitness_level, date_of_birth, gender, points, tier, ambassador_tier, joined_at, visit_count, skills')
      .eq('id', id)
      .single();
    if (error || !member) return res.status(404).json({ error: 'Member not found' });
    res.json({ success: true, member });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
// v51: member's activity logs (passport "journey"). The member dashboard's
// loadJourneyLogs() fetches this; without it the passport can't show saved logs
// or venue check-ins. Service-role read so it works for member sessions.
app.get('/api/members/:id/activity-logs', async (req, res) => {
  try {
    const { id } = req.params;
    const { data: logs, error } = await supabase
      .from('activity_logs')
      .select('id, activity, category, venue, provider_id, duration_min, duration_sec, intensity, calories, distance_km, avg_heart_rate, notes, logged_at, city, country, area, region, score, verified, checkin_lat, checkin_lng, photo_url, photos, shared, source, metrics')
      .eq('member_id', id)
      .order('logged_at', { ascending: false })
      .limit(500);
    if (error) return res.status(500).json({ error: error.message });
    res.json({ success: true, logs: logs || [] });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ── MEMBER QUEST DISCOVERY (v69) ──
// The member Quests panel calls these. Service-role reads so member sessions work.
// Returns LIVE quests (incl. provider venue quests, scope='venue') + this member's progress.
app.get('/api/quests', async (req, res) => {
  try {
    const memberId = req.query.member_id || null;
    const { data: quests, error } = await supabase
      .from('quests')
      .select('id, title, description, category, scope, target_count, hero_image_url, reward_type, prize_total, prize_remaining, prize_text, active_to, provider_id, owner_type, created_by')
      .eq('status', 'live')
      .order('created_at', { ascending: false })
      .limit(200);
    if (error) return res.status(500).json({ error: error.message });

    let progressByQuest = {};
    if (memberId) {
      const { data: prog } = await supabase
        .from('quest_progress')
        .select('quest_id, completed_count, status')
        .eq('member_id', memberId);
      (prog || []).forEach(p => { progressByQuest[p.quest_id] = { completed_count: p.completed_count, status: p.status }; });
    }
    // join counts (how many members are on each quest) — the social hook
    let joinByQuest = {};
    const { data: jc } = await supabase.from('quest_progress').select('quest_id');
    (jc || []).forEach(r => { joinByQuest[r.quest_id] = (joinByQuest[r.quest_id] || 0) + 1; });
    const out = (quests || []).map(q => Object.assign({}, q, {
      sponsors: null,
      progress: progressByQuest[q.id] || null,
      joined_count: joinByQuest[q.id] || 0
    }));
    res.json({ success: true, quests: out });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Quest detail — the quest + its eligible venues (with provider name) + this member's progress.
app.get('/api/quests/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const memberId = req.query.member_id || null;
    const { data: quest, error } = await supabase
      .from('quests')
      .select('id, title, description, category, scope, target_count, hero_image_url, reward_type, prize_total, prize_remaining, prize_text, active_to, provider_id, owner_type, created_by')
      .eq('id', id)
      .single();
    if (error || !quest) return res.status(404).json({ error: 'Quest not found' });

    const { data: venues } = await supabase
      .from('quest_venues')
      .select('provider_id, providers(business_name, city)')
      .eq('quest_id', id);

    let progress = null;
    if (memberId) {
      const { data: p } = await supabase
        .from('quest_progress')
        .select('completed_count, status')
        .eq('quest_id', id)
        .eq('member_id', memberId)
        .maybeSingle();
      progress = p || null;
    }
    const { count: joined_count } = await supabase
      .from('quest_progress')
      .select('*', { count: 'exact', head: true })
      .eq('quest_id', id);
    res.json({ success: true, quest, venues: venues || [], progress, joined_count: joined_count || 0 });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});
// v88: A member shares a logged activity → notify everyone in their collection (member_connections).
// Phone push for activity TAGS. The in-app bell row for each tagged connection is written transactionally
// by the activity_add_partners RPC; this just rides the phone push so the "you were tagged" alert isn't
// missed. Pushes to the PENDING tags on the activity (those just created by the tagger).
app.post('/api/activity/notify-tags', async (req, res) => {
  try {
    const taggerId = (req.body && req.body.member_id) || null;
    const activityId = (req.body && req.body.activity_id) || null;
    if (!taggerId || !activityId) return res.status(400).json({ error: 'Missing member or activity' });
    const { data: act } = await supabase.from('activity_logs').select('id, member_id, activity, city').eq('id', activityId).maybeSingle();
    if (!act || act.member_id !== taggerId) return res.status(404).json({ error: 'Activity not found' });
    const { data: tagger } = await supabase.from('members').select('full_name').eq('id', taggerId).maybeSingle();
    const who = (tagger && tagger.full_name) ? tagger.full_name : 'A connection';
    const { data: tags } = await supabase.from('activity_partners')
      .select('partner_member_id').eq('activity_id', activityId).eq('tagged_by', taggerId).eq('status', 'pending');
    const what = act.activity || 'an activity';
    const where = act.city ? (', ' + act.city) : '';
    // Grant 2026-07-18: a tag must also EMAIL the person. Push alone was being missed — 9 of 19 tags
    // sat unconfirmed. Fetch the tagged members once, then push + email each.
    const tagIds = (tags || []).map(t => t.partner_member_id).filter(Boolean);
    let people = [];
    if (tagIds.length) {
      const { data: pr } = await supabase.from('members')
        .select('id, email, given_names, full_name').in('id', tagIds);
      people = pr || [];
    }
    const byId = {}; people.forEach(p => { byId[p.id] = p; });
    const APP_URL = process.env.MEMBER_APP_URL || 'https://findfitpeople.com';
    const confirmLink = APP_URL + '/ffp-member-dashboard.html#activity-tags';
    let pushed = 0, emailed = 0;
    for (const t of (tags || [])) {
      try {
        await sendPushToMember(t.partner_member_id, {
          title: who + ' added you to an activity',
          body: what + where + ' — tap to confirm it on your journey',
          url: '/ffp-member-dashboard.html#activity-tags',
          icon: '/assets/icons/ffp-icon-192.png'
        });
        pushed++;
      } catch (e) {}
      const p = byId[t.partner_member_id];
      if (p && p.email) {
        try {
          const first = escapeHtml((p.given_names || p.full_name || '').split(' ')[0] || 'there');
          const body = ''
            + '<p style="font-size:16px;color:#0f2c47;line-height:1.5;margin:0 0 10px;"><strong>' + escapeHtml(who) + '</strong> says you trained together.</p>'
            + '<p style="font-size:14px;color:#5b7186;line-height:1.6;margin:0 0 18px;">Hi ' + first + ' — they added you to <strong style="color:#0f2c47;">' + escapeHtml(what) + '</strong>' + escapeHtml(where) + '. Confirm it and it shows on your Passport too.</p>'
            + '<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 6px;"><tr><td style="background:#2ba8e0;border-radius:10px;">'
            + '<a href="' + confirmLink + '" style="display:inline-block;padding:13px 26px;font-size:15px;font-weight:700;color:#ffffff;text-decoration:none;font-family:Montserrat,Arial,sans-serif;">Confirm or decline</a>'
            + '</td></tr></table>';
          await mailer.sendMail({
            from: MAIL_FROM, to: p.email,
            subject: who + ' added you to ' + what,
            html: brandEmail('Trained with', body)
          });
          emailed++;
        } catch (e) { /* a bad address must not stall the rest */ }
      }
    }
    return res.json({ success: true, pushed, emailed });
  } catch (e) { return res.status(500).json({ error: e.message }); }
});
app.post('/api/activity/notify', async (req, res) => {
  try {
    const memberId = (req.body && (req.body.member_id || req.body.from_member_id)) || null;
    const activityId = (req.body && req.body.activity_id) || null;
    if (!memberId || !activityId) return res.status(400).json({ error: 'Missing member or activity' });

    // The activity must belong to this member AND be shared.
    const { data: act } = await supabase
      .from('activity_logs').select('id, member_id, activity, city, shared').eq('id', activityId).single();
    if (!act || act.member_id !== memberId) return res.status(404).json({ error: 'Activity not found' });
    if (!act.shared) return res.json({ success: true, notified: 0, skipped: 'not shared' });

    // Collection = member_connections involving this member (non-rejected).
    const { data: conns } = await supabase
      .from('member_connections')
      .select('requester_id, addressee_id, status')
      .or('requester_id.eq.' + memberId + ',addressee_id.eq.' + memberId);
    const ids = Array.from(new Set((conns || [])
      .filter(c => (c.status || '') !== 'rejected')
      .map(c => (c.requester_id === memberId ? c.addressee_id : c.requester_id))
      .filter(x => x && x !== memberId)));

    // Don't DOUBLE-notify people tagged on this activity — they get the specific "added you to an
    // activity" tag notification instead, so the generic "logged an activity" share is skipped for them.
    const tagged = new Set();
    try {
      const { data: taggedRows } = await supabase.from('activity_partners').select('partner_member_id').eq('activity_id', activityId);
      (taggedRows || []).forEach(t => { if (t.partner_member_id) tagged.add(t.partner_member_id); });
    } catch (e) {}
    const ids2 = ids.filter(x => !tagged.has(x));

    const { data: me } = await supabase.from('members').select('full_name').eq('id', memberId).maybeSingle();
    const who = (me && me.full_name) ? me.full_name : 'A connection';
    const what = act.activity || 'an activity';
    const where = act.city ? (' in ' + act.city) : '';

    let notified = 0;
    for (const toId of ids2) {
      try {
        await notifyMember(toId, {
          title: who + ' logged an activity',
          body: what + where + ' — tap to see how it went',
          icon: 'fitness_center',
          link: '/ffp-member-dashboard.html?activity=' + encodeURIComponent(activityId) + '#panel-passport'
        });
        notified++;
      } catch (e) {}
    }
    res.json({ success: true, notified });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});
// v92: Invite FFP connections to a meet-up — each invitee gets a bell + push deep-linking to it.
app.post('/api/meetups/:id/invite', async (req, res) => {
  try {
    const meetupId = req.params.id;
    const fromId = (req.body && (req.body.from_member_id || req.body.member_id)) || null;
    let toIds = (req.body && req.body.to_member_ids) || [];
    if (!Array.isArray(toIds)) toIds = [];
    toIds = Array.from(new Set(toIds.filter(x => x && x !== fromId)));
    if (!fromId || !toIds.length) return res.status(400).json({ error: 'Missing inviter or recipients' });
    const { data: m } = await supabase.from('meetups').select('id, title, sport, city').eq('id', meetupId).single();
    if (!m) return res.status(404).json({ error: 'Meet-up not found' });
    const { data: inviter } = await supabase.from('members').select('full_name').eq('id', fromId).maybeSingle();
    const who = (inviter && inviter.full_name) ? inviter.full_name : 'A friend';
    const what = m.title || m.sport || 'a meet-up';
    let sent = 0;
    for (const toId of toIds) {
      try {
        await notifyMember(toId, {
          title: who + ' invited you to a meet-up',
          body: 'Join “' + what + '”' + (m.city ? ' in ' + m.city : '') + ' — tap to take a look',
          icon: 'group_add',
          link: '/ffp-member-dashboard.html?meetup=' + encodeURIComponent(meetupId) + '#panel-meetups'
        });
        sent++;
      } catch (e) {}
    }
    res.json({ success: true, sent });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});
// v87: Invite FFP connections to "join me" on a quest — each invitee gets a bell row + phone push.
app.post('/api/quests/:id/invite', async (req, res) => {
  try {
    const questId = req.params.id;
    const fromId = (req.body && (req.body.from_member_id || req.body.member_id)) || null;
    let toIds = (req.body && req.body.to_member_ids) || [];
    if (!Array.isArray(toIds)) toIds = [];
    // de-dupe, drop blanks + don't invite yourself
    toIds = Array.from(new Set(toIds.filter(x => x && x !== fromId)));
    if (!fromId || !toIds.length) return res.status(400).json({ error: 'Missing inviter or recipients' });

    const { data: quest } = await supabase
      .from('quests').select('id, title, owner_type').eq('id', questId).single();
    if (!quest) return res.status(404).json({ error: 'Quest not found' });

    const { data: inviter } = await supabase
      .from('members').select('full_name').eq('id', fromId).maybeSingle();
    const who = (inviter && inviter.full_name) ? inviter.full_name : 'A friend';
    const title = quest.title || 'a quest';

    let sent = 0;
    for (const toId of toIds) {
      try {
        await notifyMember(toId, {
          title: who + ' invited you to a quest',
          body: 'Join me on “' + title + '” — tap to take a look',
          icon: 'explore',
          link: '/ffp-member-dashboard.html?quest=' + encodeURIComponent(questId) + '#panel-quests'
        });
        sent++;
      } catch (e) {}
    }
    res.json({ success: true, sent });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});
app.put('/api/members/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const {
      full_name, surname, given_names, email, phone, phone_country_code, city, country, nationality,
      region, area, country_code, lat, lng, place_id, location_label,
      photo_url, bio, interests, fitness_level, date_of_birth, gender, skills, preferences, height_cm
    } = req.body;
    const { data: member, error } = await supabase
      .from('members')
      .update({
        full_name: full_name || undefined,
        surname: surname || undefined,
        given_names: given_names || undefined,
        email: email || undefined,
        phone: phone || undefined,
        phone_country_code: phone_country_code || undefined,
        city: city || undefined,
        country: country || undefined,
        region: (region !== undefined ? (region || null) : undefined),
        area: (area !== undefined ? (area || null) : undefined),
        country_code: (country_code !== undefined ? (country_code || null) : undefined),
        lat: (lat !== undefined && lat !== null && lat !== '') ? Number(lat) : undefined,
        lng: (lng !== undefined && lng !== null && lng !== '') ? Number(lng) : undefined,
        place_id: (place_id !== undefined ? (place_id || null) : undefined),
        location_label: (location_label !== undefined ? (location_label || null) : undefined),
        nationality: nationality || undefined,
        photo_url: photo_url || undefined,
        bio: bio || undefined,
        interests: interests || undefined,
        fitness_level: fitness_level || undefined,
        date_of_birth: date_of_birth || undefined,
        gender: gender || undefined,
        skills: skills || undefined,
        preferences: preferences || undefined,
        height_cm: (height_cm === 0 || height_cm) ? height_cm : undefined,
        profile_complete: true
      })
      .eq('id', id)
      .select()
      .single();
    if (error) return res.status(500).json({ error: error.message });
    res.json({ success: true, message: 'Profile updated', member });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
app.get('/api/members', async (req, res) => {
  try {
    const { limit = 50, offset = 0 } = req.query;
    const { data: members, error } = await supabase
      .from('members')
      .select('id, full_name, photo_url, bio, interests, fitness_level, gender, city, points, profile_complete')
      .eq('status', 'active')
      .eq('profile_complete', true)
      .order('points', { ascending: false })
      .range(offset, offset + limit - 1);
    if (error) return res.status(500).json({ error: error.message });
    res.json({ success: true, members, count: members.length });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
app.post('/api/meetups', async (req, res) => {
  try {
    const { creator_id, title, description, location, date_time, max_attendees = 20 } = req.body;

    if (!creator_id || !title || !location || !date_time) {
      return res.status(400).json({ error: 'creator_id, title, location, and date_time required' });
    }
    const { data: meetup, error } = await supabase
      .from('meetups')
      .insert({ creator_id, title, description, location, date_time, max_attendees, status: 'active' })
      .select()
      .single();
    if (error) return res.status(500).json({ error: error.message });
    await supabase
      .from('meetup_attendees')
      .insert({ meetup_id: meetup.id, member_id: creator_id });
    res.json({ success: true, meetup });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
app.get('/api/meetups', async (req, res) => {
  try {
    const { limit = 50, offset = 0 } = req.query;
    const { data: meetups, error: meetupError } = await supabase
      .from('meetups')
      .select('*')
      .eq('status', 'active')
      .order('date_time', { ascending: true })
      .range(offset, offset + limit - 1);
    if (meetupError) return res.status(500).json({ error: meetupError.message });
    const meetupsWithAttendees = await Promise.all(
      meetups.map(async (meetup) => {
        const { data: attendees } = await supabase
          .from('meetup_attendees')
          .select('member_id')
          .eq('meetup_id', meetup.id);
        const { data: creator } = await supabase
          .from('members')
          .select('id, full_name, photo_url')
          .eq('id', meetup.creator_id)
          .single();
        return { ...meetup, attendee_count: (attendees && attendees.length) || 0, creator };
      })
    );
    res.json({ success: true, meetups: meetupsWithAttendees });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
app.get('/api/meetups/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { data: meetup, error: meetupError } = await supabase
      .from('meetups')
      .select('*')
      .eq('id', id)
      .single();
    if (meetupError || !meetup) return res.status(404).json({ error: 'Meetup not found' });
    const { data: attendeeRecords } = await supabase
      .from('meetup_attendees')
      .select('member_id')
      .eq('meetup_id', id);
    const attendeeIds = (attendeeRecords || []).map(r => r.member_id);
    const { data: attendees } = await supabase
      .from('members')
      .select('id, full_name, photo_url, bio, interests')
      .in('id', attendeeIds);
    const { data: creator } = await supabase
      .from('members')
      .select('id, full_name, photo_url')
      .eq('id', meetup.creator_id)
      .single();
    res.json({
      success: true,
      meetup: { ...meetup, creator, attendees, attendee_count: (attendees && attendees.length) || 0 }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
app.post('/api/meetups/:id/join', async (req, res) => {
  try {
    const { id } = req.params;
    const { member_id } = req.body;
    if (!member_id) return res.status(400).json({ error: 'member_id required' });
    const { data: existing } = await supabase
      .from('meetup_attendees')
      .select('id')
      .eq('meetup_id', id)
      .eq('member_id', member_id)
      .single();
    if (existing) return res.status(409).json({ error: 'Already joined this meetup' });
    const { data: attendee, error } = await supabase
      .from('meetup_attendees')
      .insert({ meetup_id: id, member_id })
      .select()
      .single();
    if (error) return res.status(500).json({ error: error.message });
    res.json({ success: true, message: 'Joined meetup', attendee });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
app.post('/api/meetups/:id/leave', async (req, res) => {
  try {
    const { id } = req.params;
    const { member_id } = req.body;
    if (!member_id) return res.status(400).json({ error: 'member_id required' });
    const { error } = await supabase
      .from('meetup_attendees')
      .delete()
      .eq('meetup_id', id)
      .eq('member_id', member_id);
    if (error) return res.status(500).json({ error: error.message });
    res.json({ success: true, message: 'Left meetup' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
app.post('/api/calorie/save', async (req, res) => {
  try {
    const { member_id, calories, log_date } = req.body;
    if (!member_id || !calories) return res.status(400).json({ error: 'member_id and calories required' });
    const { data, error } = await supabase
      .from('calorie_logs')
      .insert({ member_id, calories, log_date: log_date || new Date().toISOString().split('T')[0] })
      .select()
      .single();
    if (error) return res.status(500).json({ error: error.message });
    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
// New-booking host alert. Called by the DB trigger (net.http_post) on every new
// professional/provider-session booking. Verifies a shared secret, resolves the host
// email via the booking_host_notify_payload RPC, and emails the pro/partner.
const BOOKINGS_NOTIFY_SECRET = process.env.BOOKINGS_NOTIFY_SECRET || '';
app.post('/api/bookings/notify-host', async (req, res) => {
  try {
    if (!BOOKINGS_NOTIFY_SECRET || req.get('x-ffp-secret') !== BOOKINGS_NOTIFY_SECRET) {
      return res.status(401).json({ error: 'unauthorized' });
    }
    const bid = req.body && req.body.booking_id;
    if (!bid) return res.status(400).json({ error: 'booking_id required' });
    const { data, error } = await supabase.rpc('booking_host_notify_payload', { p_booking: bid });
    if (error) { console.error('[booking notify] rpc:', error); return res.status(500).json({ error: 'lookup failed' }); }
    if (!data) return res.json({ ok: true, skipped: 'no_payload' });
    await sendBookingHostEmail(data);
    res.json({ ok: true });
  } catch (e) {
    console.error('[booking notify]:', e);
    res.status(500).json({ error: 'failed' });
  }
});
// Member-facing booking email (cancel / reschedule / credit returned). Called by the notifications trigger.
app.post('/api/notifications/email-member', async (req, res) => {
  try {
    if (!BOOKINGS_NOTIFY_SECRET || req.get('x-ffp-secret') !== BOOKINGS_NOTIFY_SECRET) {
      return res.status(401).json({ error: 'unauthorized' });
    }
    const nid = req.body && req.body.notification_id;
    if (!nid) return res.status(400).json({ error: 'notification_id required' });
    const { data, error } = await supabase.rpc('member_notify_email_payload', { p_notif: nid });
    if (error) { console.error('[member notify] rpc:', error); return res.status(500).json({ error: 'lookup failed' }); }
    if (!data) return res.json({ ok: true, skipped: 'no_payload' });
    await sendMemberNotifyEmail(data);
    res.json({ ok: true });
  } catch (e) {
    console.error('[member notify]:', e);
    res.status(500).json({ error: 'failed' });
  }
});
app.post('/api/visits/log', async (req, res) => {
  try {
    const { member_id, provider_id, qr_code } = req.body;
    if (!member_id || !provider_id) return res.status(400).json({ error: 'member_id and provider_id required' });
    const { data, error } = await supabase
      .from('visit_logs')
      .insert({ member_id, provider_id, qr_code, logged_at: new Date().toISOString() })
      .select()
      .single();
    if (error) return res.status(500).json({ error: error.message });
    await supabase
      .from('members')
      .update({ visit_count: supabase.raw('visit_count + 1') })
      .eq('id', member_id);
    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
// ============================================================
// ════════════════════════════════════════════════════════════════════════════
// COACH MEMORY (Phase 1) — distil each member's recent data into a living profile the Coach reads.
// Deterministic facts + one cheap Haiku "summary" (the Coach's private memory). Feeds the Sunday
// summary now; nudges + social accountability (Phases 2/3) will read the same profile.
// ════════════════════════════════════════════════════════════════════════════

// ════════════════════════════════════════════════════════════════════════════
// ACTIVE-LIFE SNAPSHOT (v153) — the ONE per-member data brain feeding the coach card, the 5pm email + push, and chat.
// Reads their REAL week: minutes/day by pillar, pillar breadth (of 5), streak, live points-race standing, goals +
// motivations, one nearby meet-up/experience. activeLifeHook() picks the single most-motivating angle. All defensive.
// ════════════════════════════════════════════════════════════════════════════
const FFP_PILLARS = ['fitness', 'sports', 'wellness', 'adventure', 'recovery'];
let _pillarMap = null, _pillarMapAt = 0;
async function loadPillarMap() {
  if (_pillarMap && (Date.now() - _pillarMapAt < 3600000)) return _pillarMap;
  const m = {};
  try { const { data } = await supabase.from('taxonomy_items').select('value, parent').eq('list_key', 'activity').eq('active', true); (data || []).forEach(function (r) { if (r.value && r.parent) m[String(r.value).toLowerCase()] = r.parent; }); } catch (e) {}
  _pillarMap = m; _pillarMapAt = Date.now(); return m;
}
// Classify a free-text activity into a pillar: taxonomy first (source of truth), keyword fallback for unmatched.
function pillarFor(name, map) {
  var s = (name || '').toString().trim().toLowerCase(); if (!s) return 'fitness';
  if (map && map[s]) return map[s];
  if (/(sauna|ice bath|cryo|massage|cold plunge|contrast therapy)/.test(s)) return 'recovery';
  if (/(yoga|pilates|barre|meditat|breath|mindful|tai chi|mobility|stretch|flexib)/.test(s)) return 'wellness';
  if (/(hik|climb|boulder|surf|kayak|paddle|\bski\b|snowboard|sail|scuba|dive|trek|trail|kite|paraglid|skydiv|bungee|outdoor|adventure|mountain|ruck)/.test(s)) return 'adventure';
  if (/(run|jog|walk|cycl|bike|swim|padel|tennis|squash|badminton|footbal|soccer|futsal|rugby|cricket|basketball|netball|volleyball|hockey|golf|polo|handball|frisbee|marathon|triathlon|ironman|spartan|hyrox|\brow)/.test(s)) return 'sports';
  return 'fitness';
}
async function computeActiveLifeSnapshot(memberId, tz) {
  tz = tz || 'Asia/Dubai';
  const snap = { first_name: 'there', streak: 0, logged_today: false, motivations: [], goals: [], week: {}, pillars: {}, race: null, nearby: null };
  let mem = null;
  try { const { data } = await supabase.from('members').select('given_names, full_name, city, motivations, goals, coach_onboarded_at').eq('id', memberId).maybeSingle(); mem = data; } catch (e) {}
  if (mem) { snap.first_name = String(mem.given_names || mem.full_name || 'there').split(' ')[0]; snap.motivations = Array.isArray(mem.motivations) ? mem.motivations : []; snap.goals = Array.isArray(mem.goals) ? mem.goals : []; snap.onboarded = !!mem.coach_onboarded_at; }
  try { const { data } = await supabase.rpc('member_activity_streak', { p_me: memberId }); if (typeof data === 'number') snap.streak = data; } catch (e) {}

  const off = tzOffsetMs(tz);
  const lp = memberLocalParts(tz) || { date: new Date().toISOString().slice(0, 10) };
  const todayLocalStart = new Date(lp.date + 'T00:00:00Z').getTime() - off;   // UTC instant of the member's local midnight
  function dayStart(daysAgo) { return todayLocalStart - daysAgo * 86400000; }
  const weekStart = dayStart(6), prevWeekStart = dayStart(13);
  let logs = [];
  try { const { data } = await supabase.from('activity_logs').select('activity, duration_min, logged_at').eq('member_id', memberId).gte('logged_at', new Date(prevWeekStart).toISOString()); logs = data || []; } catch (e) {}
  const pmap = await loadPillarMap();
  const WD = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  const days = []; for (var d = 6; d >= 0; d--) { var st = dayStart(d); days.push({ start: st, end: st + 86400000, label: WD[new Date(st + off).getUTCDay()], min: 0, pillar: null }); }
  const counts = { fitness: 0, sports: 0, wellness: 0, adventure: 0, recovery: 0 };
  let weekMin = 0, prevMin = 0, sessions = 0;
  (logs || []).forEach(function (l) {
    var t = new Date(l.logged_at).getTime(); var mins = Number(l.duration_min || 0); var p = pillarFor(l.activity, pmap);
    if (t >= weekStart) {
      weekMin += mins; sessions++; if (counts[p] != null) counts[p]++;
      for (var i = 0; i < days.length; i++) { if (t >= days[i].start && t < days[i].end) { days[i].min += mins; if (!days[i].pillar) days[i].pillar = p; break; } }
      if (t >= todayLocalStart) snap.logged_today = true;
    } else if (t >= prevWeekStart) { prevMin += mins; }
  });
  var touched = FFP_PILLARS.filter(function (p) { return counts[p] > 0; });
  var missing = FFP_PILLARS.filter(function (p) { return counts[p] === 0; });
  snap.week = { days: days.map(function (x) { return { label: x.label, min: x.min, pillar: x.pillar }; }), total_min: weekMin, avg_min: Math.round(weekMin / 7), vs_last_week: weekMin - prevMin, sessions: sessions };
  snap.pillars = { counts: counts, touched: touched, missing: missing, touched_count: touched.length };

  try {
    const { data: qs } = await supabase.from('quests').select('id, title').eq('mode', 'points_race').eq('status', 'live').lte('active_from', new Date().toISOString()).gte('active_to', new Date().toISOString()).order('created_at', { ascending: false }).limit(1);
    if (qs && qs.length) {
      const { data: lb } = await supabase.rpc('quest_leaderboard', { p_quest: qs[0].id, p_limit: 300 });
      if (Array.isArray(lb)) {
        var idx = -1; for (var j = 0; j < lb.length; j++) { if (lb[j].member_id === memberId) { idx = j; break; } }
        if (idx >= 0) { var above = lb[idx - 1] || null; snap.race = { quest: qs[0].title, rank: idx + 1, points: Math.round(Number(lb[idx].points || 0)), above_name: above ? String(above.name || '').split(' ')[0] : null, gap_to_above: above ? Math.max(0, Math.round(Number(above.points || 0) - Number(lb[idx].points || 0))) : 0 }; }
      }
    }
  } catch (e) {}

  // Connections (accepted) + how much is happening near them — powers the "grow the community" nudge when it's sparse.
  snap.connections = 0; snap.nearby_meetups = 0;
  try { const { count } = await supabase.from('member_connections').select('id', { count: 'exact', head: true }).eq('status', 'accepted').or('requester_id.eq.' + memberId + ',addressee_id.eq.' + memberId); snap.connections = count || 0; } catch (e) {}
  try {
    if (mem && mem.city) {
      const { data: mu, count: muCount } = await supabase.from('meetups').select('title, sport, meets_at', { count: 'exact' }).eq('city', mem.city).eq('status', 'open').gt('meets_at', new Date().toISOString()).order('meets_at', { ascending: true }).limit(1);
      snap.nearby_meetups = muCount || 0;
      if (mu && mu.length) snap.nearby = { kind: 'meetup', title: mu[0].title, sport: mu[0].sport || null };
      if (!snap.nearby) { const { data: ex } = await supabase.from('experiences').select('title').eq('city', mem.city).eq('status', 'live').limit(1); if (ex && ex.length) snap.nearby = { kind: 'experience', title: ex[0].title }; }
    }
  } catch (e) {}

  return snap;
}
// Pick the SINGLE most-motivating angle from a snapshot — shared by the email, the card and the push so the message
// is consistent across surfaces. Priority: protect a streak > a winnable race spot > round out a missing pillar
// (ideally via a nearby thing) > a quiet week > simple move-today > already-moved encouragement.
function activeLifeHook(snap) {
  var s = snap || {}, name = s.first_name || 'there', w = s.week || {}, p = s.pillars || {}, missing = p.missing || [];
  var sparse = (s.nearby_meetups || 0) === 0;       // nothing to join near them
  var few = (s.connections || 0) < 3;
  // NOT ONBOARDED → lead with the intro/goals invite (re-engages existing members: get to know them first).
  if (s.onboarded === false) return { key: 'onboard', headline: 'Coach AL here, ' + name + '.', line: "Tell me what an active life means to you and I'll tailor everything — your nudges, meet-ups and goals. Takes 2 minutes.", cta: 'Set my goals', action: 'onboard' };
  if (s.streak >= 3 && !s.logged_today) return { key: 'streak', headline: "Don't stop now, " + name + ".", line: "You're on a " + s.streak + "-day streak — one activity today keeps it alive.", cta: 'Log today', action: 'log' };
  if (s.race && s.race.gap_to_above > 0 && s.race.gap_to_above <= 15) return { key: 'race', headline: "You're " + s.race.gap_to_above + " points off " + (s.race.above_name || 'the spot above') + ".", line: 'One good session today and you climb the ' + (s.race.quest || 'race') + '.', cta: 'Log today', action: 'log' };
  // GROW THE COMMUNITY — when little is happening near them, turn it into a build-your-crew nudge (invite / host / share).
  if (sparse && few) return { key: 'grow_invite', headline: 'Active is better together, ' + name + '.', line: "It's quiet near you — invite a friend to FFP or share your Passport, and build your crew.", cta: 'Invite a friend', action: 'invite' };
  if (sparse) return { key: 'grow_host', headline: 'Be the one to start it, ' + name + '.', line: 'No meet-ups near you yet — host one and your ' + (s.connections || 0) + ' connections can join. You set the pace.', cta: 'Host a meet-up', action: 'host' };
  if (s.nearby && s.nearby.kind === 'meetup') return { key: 'join', headline: 'Move with people today, ' + name + '.', line: "There's a meet-up near you: " + s.nearby.title + (missing.length ? '. A great way to add ' + missing[0] + ' to your week.' : '. Jump in.'), cta: 'See meet-ups', action: 'meetups' };
  if (missing.length && s.nearby) return { key: 'pillar_nearby', headline: 'Round out your week, ' + name + '.', line: "You're light on " + missing[0] + '. Try: ' + s.nearby.title + '.', cta: 'Discover', action: 'discover' };
  if (missing.length) return { key: 'pillar', headline: 'One pillar to go, ' + name + '.', line: 'Add some ' + missing[0] + ' today to round out your active week.', cta: 'Log today', action: 'log' };
  if (w.vs_last_week != null && w.vs_last_week < -20) return { key: 'quiet', headline: "Let's get moving, " + name + '.', line: "This week's quieter than last — a short session today turns it around.", cta: 'Log today', action: 'log' };
  if (!s.logged_today) return { key: 'move', headline: 'Move today, ' + name + '.', line: 'Even 20 minutes counts — a walk, a game, a stretch. Keep the momentum going.', cta: 'Log today', action: 'log' };
  return { key: 'done', headline: 'Nice work today, ' + name + '.', line: "You've moved today — that's the habit. Line up tomorrow, or bring a friend along.", cta: 'Invite a friend', action: 'invite' };
}
function pillarColor(p) { return ({ fitness: '#2ba8e0', sports: '#e5883a', wellness: '#7d59d0', adventure: '#4ecb8f', recovery: '#e0a94a' })[p] || '#33546f'; }
// EMAIL-SAFE render of the active-life reminder (tables + inline styles + div-height bars — Gmail/Outlook friendly).
// CATCH-UP email (approved light design 2026-08-31) — real people photo hero, last-7-days active-minutes
// bar strip, one warm Coach AL note, single gold CTA. Fires only after a gap (didn't log yesterday/today).
function renderCoachReminderEmail(snap, hook) {
  var s = snap || {}, name = escapeHtml(s.first_name || 'there');
  var w = s.week || {}, days = w.days || [];
  var LOG = 'https://app.findfitpeople.com/passport/log';
  var HERO = 'https://ffppassport.com/assets/padel-high-five.jpg';
  var maxMin = 1; days.forEach(function (d) { if (d.min > maxMin) maxMin = d.min; });
  var bars = '';
  days.forEach(function (d) {
    var on = d.min > 0;
    var hpx = on ? Math.max(6, Math.round(d.min / maxMin * 54)) : 3;
    bars += '<td valign="bottom" align="center" width="14%">'
      + '<div style="font-size:10px;color:#5f7f96;font-weight:800;height:14px;">' + (on ? d.min : '') + '</div>'
      + '<div style="width:56%;margin:0 auto;height:' + hpx + 'px;background:' + (on ? '#2ba8e0' : '#d7e0e8') + ';border-radius:4px 4px 0 0;font-size:0;line-height:0;">&nbsp;</div>'
      + '<div style="font-size:10px;color:#8196a6;font-weight:700;margin-top:5px;">' + escapeHtml(d.label || '') + '</div></td>';
  });
  var weekBlock = days.length
    ? '<tr><td style="padding:22px 26px 4px;"><div style="font-size:10.5px;font-weight:900;letter-spacing:1.6px;color:#8196a6;">YOUR LAST 7 DAYS, ACTIVE MINUTES</div>'
      + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:12px;"><tr>' + bars + '</tr></table></td></tr>'
    : '';
  var stake;
  if (s.race && s.race.gap_to_above > 0) stake = 'You&rsquo;re only ' + s.race.gap_to_above + ' points off ' + escapeHtml(s.race.above_name || 'the spot above') + ' &mdash; one session today gets you moving again.';
  else stake = 'No stress &mdash; a gap happens. One activity today and you&rsquo;re right back on track.';
  var coachMsg = stake + ' A walk, a stretch, a quick game all count.';
  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#e7ecf1;"><tr><td align="center" style="padding:18px 10px;">'
    + '<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:16px;overflow:hidden;font-family:Montserrat,Arial,sans-serif;">'
    + '<tr><td style="padding:16px 24px;"><span style="font-size:13px;font-weight:900;letter-spacing:1.5px;color:#0d2b45;">FIND FIT <span style="color:#2ba8e0;">PEOPLE</span></span></td></tr>'
    + '<tr><td><div style="background:#12405c;background-image:linear-gradient(180deg,rgba(8,24,38,.15),rgba(8,24,38,.72)),url(\'' + HERO + '\');background-size:cover;background-position:center;padding:30px 26px 26px;">'
    + '<div style="font-size:12px;font-weight:800;letter-spacing:1.5px;text-transform:uppercase;color:#ffd23c;">Coach AL</div>'
    + '<div style="font-size:30px;font-weight:900;color:#ffffff;line-height:1.08;margin-top:8px;">Missed yesterday, ' + name + '?</div>'
    + '<div style="font-size:15px;color:#eaf4fb;font-weight:700;margin-top:10px;">Catch up with one activity today.</div></div></td></tr>'
    + weekBlock
    + '<tr><td style="padding:20px 26px 4px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f8fc;border-left:3px solid #2ba8e0;border-radius:0 10px 10px 0;"><tr><td style="padding:15px 18px;">'
    + '<div style="font-size:14px;line-height:1.6;color:#33475b;">' + coachMsg + '</div>'
    + '<div style="font-size:13px;color:#5f7f96;font-weight:800;margin-top:10px;">&mdash; Coach AL</div></td></tr></table></td></tr>'
    + '<tr><td align="center" style="padding:20px 26px 26px;"><a href="' + LOG + '" style="display:inline-block;background:#FFCC00;color:#082335;font-weight:900;font-size:15px;text-decoration:none;padding:15px 40px;border-radius:12px;">Log today&rsquo;s activity &rarr;</a></td></tr>'
    + '<tr><td align="center" style="background:#f1f5f9;padding:15px 22px;"><div style="font-size:11.5px;color:#8196a6;">Find Fit People, findfitpeople.com</div></td></tr>'
    + '</table></td></tr></table>';
}

// GET-STARTED email (approved light design 2026-08-31) — for members who've NEVER logged an activity.
// Real people photo hero, three tiny steps, one warm Coach AL note, single gold CTA.
function renderGetStartedEmail(first) {
  var name = escapeHtml(first || 'there');
  var LOG = 'https://app.findfitpeople.com/passport/log';
  var HERO = 'https://ffppassport.com/assets/quest-group-cheering.png';
  function step(n, t, sub) {
    return '<tr><td width="30" valign="top" style="padding:8px 0;"><div style="width:22px;height:22px;border-radius:50%;background:#eaf5fb;color:#1f8fd0;text-align:center;line-height:22px;font-weight:900;font-size:12px;">' + n + '</div></td>'
      + '<td valign="top" style="padding:8px 0 8px 10px;"><div style="font-size:14px;font-weight:800;color:#0d2b45;">' + t + '</div><div style="font-size:12.5px;color:#5f7f96;margin-top:1px;">' + sub + '</div></td></tr>';
  }
  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#e7ecf1;"><tr><td align="center" style="padding:18px 10px;">'
    + '<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:16px;overflow:hidden;font-family:Montserrat,Arial,sans-serif;">'
    + '<tr><td style="padding:16px 24px;"><span style="font-size:13px;font-weight:900;letter-spacing:1.5px;color:#0d2b45;">FIND FIT <span style="color:#2ba8e0;">PEOPLE</span></span></td></tr>'
    + '<tr><td><div style="background:#12405c;background-image:linear-gradient(180deg,rgba(8,24,38,.12),rgba(8,24,38,.7)),url(\'' + HERO + '\');background-size:cover;background-position:center;padding:30px 26px 26px;">'
    + '<div style="font-size:12px;font-weight:800;letter-spacing:1.5px;text-transform:uppercase;color:#ffd23c;">Welcome</div>'
    + '<div style="font-size:30px;font-weight:900;color:#ffffff;line-height:1.08;margin-top:8px;">Let&rsquo;s log your first activity, ' + name + '.</div>'
    + '<div style="font-size:15px;color:#eaf4fb;font-weight:700;margin-top:10px;">Anything active counts &mdash; a walk, a gym session, a game.</div></div></td></tr>'
    + '<tr><td style="padding:22px 26px 4px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">'
    + step('1', 'Open the app', 'Tap the button below &mdash; it opens straight to Log.')
    + step('2', 'Pick what you did', 'Walk, gym, run, swim, a game &mdash; 180+ activities.')
    + step('3', 'You&rsquo;re on the board', 'Track progress and climb your community.')
    + '</table></td></tr>'
    + '<tr><td style="padding:14px 26px 4px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f8fc;border-left:3px solid #2ba8e0;border-radius:0 10px 10px 0;"><tr><td style="padding:15px 18px;">'
    + '<div style="font-size:14px;line-height:1.6;color:#33475b;">Start small and start today. Log one thing you did to move &mdash; that&rsquo;s the whole trick. Do that, and I&rsquo;ll help you keep it going.</div>'
    + '<div style="font-size:13px;color:#5f7f96;font-weight:800;margin-top:10px;">&mdash; Coach AL</div></td></tr></table></td></tr>'
    + '<tr><td align="center" style="padding:20px 26px 26px;"><a href="' + LOG + '" style="display:inline-block;background:#FFCC00;color:#082335;font-weight:900;font-size:15px;text-decoration:none;padding:15px 40px;border-radius:12px;">Log my first activity &rarr;</a></td></tr>'
    + '<tr><td align="center" style="background:#f1f5f9;padding:15px 22px;"><div style="font-size:11.5px;color:#8196a6;">Find Fit People, findfitpeople.com</div></td></tr>'
    + '</table></td></tr></table>';
}

async function computeCoachProfile(memberId) {
  const DAY = 86400000, now = Date.now();
  // Activities — last 120 days (enough to learn real HABITS: favourites, rhythm, session length, best streak).
  let acts = [];
  try {
    const ar = await supabase.from('activity_logs').select('activity, logged_at, duration_min, city')
      .eq('member_id', memberId).gte('logged_at', new Date(now - 120 * DAY).toISOString()).order('logged_at', { ascending: false });
    acts = (ar && ar.data) ? ar.data : [];
  } catch (e) {}
  let thisW = 0, lastW = 0, c30 = 0, lastActiveDays = null; const actCount = {}, actMin = {};
  let durSum = 0, durN = 0, weekendN = 0, dayCountN = 0;
  acts.forEach(function (a) {
    const t = a.logged_at ? new Date(a.logged_at).getTime() : 0; if (!t) return;
    const d = (now - t) / DAY;
    if (d <= 7) thisW++; else if (d <= 14) lastW++;
    if (d <= 30) c30++;
    if (lastActiveDays == null) lastActiveDays = Math.floor(d);
    if (a.activity) { actCount[a.activity] = (actCount[a.activity] || 0) + 1; if (a.duration_min) actMin[a.activity] = (actMin[a.activity] || 0) + a.duration_min; }
    if (a.duration_min) { durSum += a.duration_min; durN++; }
    const dow = new Date(t).getUTCDay(); if (dow === 0 || dow === 6) weekendN++;
    dayCountN++;
  });
  let topActivity = '', topN = 0;
  Object.keys(actCount).forEach(function (k) { if (actCount[k] > topN) { topN = actCount[k]; topActivity = k; } });
  // Consecutive-day STREAK + logged-today (same UTC-day basis as support_ops). The coach MUST know this so it
  // never tells a highly consistent member their momentum is "slipping". Streak stays alive through today if
  // logged today, else counts back from yesterday.
  const daySet = {};
  acts.forEach(function (a) { if (a.logged_at) daySet[new Date(a.logged_at).toISOString().slice(0, 10)] = 1; });
  const _isoDay = function (d) { return d.toISOString().slice(0, 10); };
  const logged_today = !!daySet[_isoDay(new Date())];
  let streak = 0; { let dd = new Date(); if (!daySet[_isoDay(dd)]) dd.setUTCDate(dd.getUTCDate() - 1); while (daySet[_isoDay(dd)]) { streak++; dd.setUTCDate(dd.getUTCDate() - 1); } }
  // Wearable — last 14 days
  let wd = [];
  try {
    const wr = await supabase.from('member_wearable_daily').select('day, recovery_pct, sleep_hours, strain')
      .eq('member_id', memberId).gte('day', new Date(now - 14 * DAY).toISOString().slice(0, 10)).order('day', { ascending: false });
    wd = (wr && wr.data) ? wr.data : [];
  } catch (e) {}
  let latestRec = null, latestStrain = null;
  for (let i = 0; i < wd.length; i++) { if (latestRec == null && wd[i].recovery_pct != null) latestRec = wd[i].recovery_pct; if (latestStrain == null && wd[i].strain != null) latestStrain = wd[i].strain; }
  const sl = wd.filter(function (x) { return x.sleep_hours != null; }).slice(0, 7);
  const avgSleep = sl.length ? Math.round(sl.reduce(function (a, x) { return a + Number(x.sleep_hours); }, 0) / sl.length * 10) / 10 : null;
  // Connections + SOCIAL SUPPORT OPS (Phase 3). Activity STATUS only (active/quiet/streak) — NEVER another member's health.
  let connections = null; let support_ops = [];
  const isoDay = function (d) { return d.toISOString().slice(0, 10); };
  try {
    const cr = await supabase.from('member_connections').select('requester_id, addressee_id')
      .or('requester_id.eq.' + memberId + ',addressee_id.eq.' + memberId).eq('status', 'accepted');
    const rows = (cr && cr.data) ? cr.data : [];
    connections = rows.length;
    const otherIds = rows.map(function (r) { return r.requester_id === memberId ? r.addressee_id : r.requester_id; }).filter(Boolean);
    if (otherIds.length) {
      const nm = {};
      try { const mr = await supabase.from('members').select('id, given_names, full_name').in('id', otherIds); (mr.data || []).forEach(function (x) { nm[x.id] = String(x.given_names || x.full_name || 'A friend').split(' ')[0]; }); } catch (e) {}
      const dayMap = {}; const latestShared = {};   // latestShared[member] = their most recent SHARED activity id (to high-five)
      try {
        const ar2 = await supabase.from('activity_logs').select('id, member_id, logged_at, shared').in('member_id', otherIds).gte('logged_at', new Date(now - 45 * DAY).toISOString()).order('logged_at', { ascending: false });
        (ar2.data || []).forEach(function (a) {
          if (!a.member_id || !a.logged_at) return;
          const k = new Date(a.logged_at).toISOString().slice(0, 10); (dayMap[a.member_id] = dayMap[a.member_id] || {})[k] = 1;
          if (a.shared && !latestShared[a.member_id]) latestShared[a.member_id] = a.id;   // first (most recent) shared
        });
      } catch (e) {}
      otherIds.forEach(function (id) {
        const set = dayMap[id]; if (!set) return;                       // never active in window → don't nag about them
        const keys = Object.keys(set); if (!keys.length) return;
        let maxT = 0; keys.forEach(function (k) { const t = new Date(k + 'T00:00:00Z').getTime(); if (t > maxT) maxT = t; });
        const lad = Math.floor((now - maxT) / DAY);
        let s = 0, d = new Date(); if (!set[isoDay(d)]) d.setUTCDate(d.getUTCDate() - 1); while (set[isoDay(d)]) { s++; d.setUTCDate(d.getUTCDate() - 1); }
        if (lad >= 10 && lad <= 60) support_ops.push({ kind: 'quiet', member_id: id, name: nm[id] || 'A friend', days: lad, activity_id: latestShared[id] || null });
        else if (s >= 3) support_ops.push({ kind: 'streak', member_id: id, name: nm[id] || 'A friend', streak: s, activity_id: latestShared[id] || null });
      });
    }
  } catch (e) {}
  // Upcoming meetups THIS member hosts with open spots → invite-your-crew op.
  try {
    const mu = await supabase.from('meetups').select('id, title, meets_at, max_people, status').eq('host_member_id', memberId)
      .gte('meets_at', new Date(now).toISOString()).lte('meets_at', new Date(now + 7 * DAY).toISOString());
    const muRows = (mu && mu.data) ? mu.data : [];
    for (let k = 0; k < muRows.length; k++) {
      const M = muRows[k]; if (M.status === 'cancelled' || !M.max_people) continue;
      let cnt = 0; try { const ac = await supabase.from('meetup_attendees').select('id', { count: 'exact', head: true }).eq('meetup_id', M.id).neq('status', 'cancelled'); if (ac && typeof ac.count === 'number') cnt = ac.count; } catch (e) {}
      const spots = M.max_people - cnt; if (spots > 0) support_ops.push({ kind: 'meetup_fill', meetup_id: M.id, title: M.title, spots: spots });
    }
  } catch (e) {}
  support_ops = support_ops.slice(0, 6);
  // Momentum — STREAK-AWARE. A solid streak is never "slipping"; only flag a real drop for someone NOT on a streak.
  const momentum = (streak >= 7) ? 'rising'
    : (thisW > lastW ? 'rising'
    : ((thisW < lastW - 1 && streak < 2) ? 'slipping' : 'steady'));
  // HABITS — how this member actually trains (from the 120-day pull), so the coach references real patterns
  // and is a positive influence instead of generic. favourites = their go-to activities; weekend_share =
  // weekday-regular vs weekend-warrior; typical_session_min = usual session; longest_streak = their best run.
  const favourites = Object.keys(actCount).sort(function (a, b) { return actCount[b] - actCount[a]; }).slice(0, 3);
  const variety = Object.keys(actCount).length;
  const typical_session_min = durN ? Math.round(durSum / durN) : null;
  const weekend_share = dayCountN ? Math.round(weekendN / dayCountN * 100) : null;   // % of sessions on Sat/Sun
  let longest_streak = 0; { const _days = Object.keys(daySet).sort(); let _run = 0, _prev = null; for (let i = 0; i < _days.length; i++) { const _c = new Date(_days[i] + 'T00:00:00Z').getTime(); _run = (_prev != null && Math.round((_c - _prev) / DAY) === 1) ? _run + 1 : 1; if (_run > longest_streak) longest_streak = _run; _prev = _c; } }
  const facts = {
    activities_30d: c30,
    weekly_cadence: Math.round(c30 / 30 * 7 * 10) / 10,
    top_activity: topActivity || null,
    favourites: favourites,
    variety: variety,
    typical_session_min: typical_session_min,
    weekend_share: weekend_share,
    streak: streak,
    longest_streak: longest_streak,
    logged_today: logged_today,
    last_active_days: lastActiveDays,
    momentum: momentum,
    latest_recovery: latestRec, latest_strain: latestStrain, avg_sleep_7d: avgSleep,
    connections: connections, at_risk: (streak === 0 && lastActiveDays != null && lastActiveDays > 10)
  };
  // v150: time-of-day context (Dubai UTC+4, the primary market) so the coach line feels CURRENT and changes
  // through the day — morning / afternoon / evening framing — even when nothing else has changed.
  const _dh = new Date(Date.now() + 4 * 3600 * 1000).getUTCHours();
  facts.part_of_day = _dh < 5 ? 'late night' : _dh < 12 ? 'morning' : _dh < 17 ? 'afternoon' : _dh < 21 ? 'evening' : 'night';
  facts.local_hour = _dh;
  let summary = '';
  try {
    if (ANTHROPIC_KEY) {
      const sys = FFP_ETHOS + ' From these JSON facts about ONE member, write 2-4 short sentences (max ~55 words, no emojis) capturing what you KNOW about how they train — their favourite activities (facts.favourites), how often (weekly_cadence) and their weekday-vs-weekend rhythm (weekend_share), typical session length (typical_session_min), current and best streak (streak / longest_streak), momentum, and recovery/sleep if present. Specific and factual; this is your private memory to personalise future coaching. '
        + 'CRITICAL: refer to them ONLY as "this member" or "they/them". Do NOT use, guess, or INVENT a personal name, and do NOT open with a name or a "Name\'s Profile" heading. Do NOT assume gender — use they/them exclusively. Any names elsewhere in FFP data are OTHER people, never this member.';
      const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': ANTHROPIC_KEY, 'anthropic-version': '2023-06-01' }, signal: AbortSignal.timeout(25000), body: JSON.stringify({ model: WORKOUT_MODEL, max_tokens: 150, system: sys, messages: [{ role: 'user', content: JSON.stringify(facts) }] }) });
      const j = await r.json(); if (r.ok) summary = ((j.content || []).map(function (b) { return b.text || ''; }).join('')).trim();
    }
  } catch (e) {}
  // MEMBER-FACING coach line — 2nd person ("you"), warm, ONE concrete next step, adapts to their state now.
  let coach_line = '';
  try {
    if (ANTHROPIC_KEY) {
      const sysL = FFP_ETHOS + ' Speaking DIRECTLY to this member (second person, "you"): from the JSON facts, write ONE warm, specific, actionable line (max ~30 words, no emojis) that reflects where they are RIGHT NOW and draws on what you KNOW about their habits (facts.favourites, their weekday/weekend rhythm from weekend_share, typical session length, current + best streak) so it feels personal, not generic. OPEN with a natural touch that fits facts.part_of_day (' + (facts.part_of_day || 'today') + ') so it reads as fresh and of-the-moment. IMPORTANT: this line is regenerated several times a day, so VARY the angle and wording each time — sometimes celebrate the streak, sometimes suggest a meet-up or bringing a friend, sometimes recovery/rest, sometimes a specific favourite activity — never a stock repeated phrase. Be a genuinely POSITIVE influence: reinforce their identity as an active person, celebrate progress, and make the next step feel easy and worth it. CRITICAL: if facts.streak is 3 or more, or facts.logged_today is true, ACKNOWLEDGE and protect that consistency — NEVER tell them their momentum is slipping or that they have been away. Nudge ONE concrete next step. Encouraging, never clinical, never about anyone else.';
      const rl = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': ANTHROPIC_KEY, 'anthropic-version': '2023-06-01' }, signal: AbortSignal.timeout(25000), body: JSON.stringify({ model: WORKOUT_MODEL, max_tokens: 120, temperature: 1, system: sysL, messages: [{ role: 'user', content: JSON.stringify(facts) }] }) });
      const jl = await rl.json(); if (rl.ok) coach_line = ((jl.content || []).map(function (b) { return b.text || ''; }).join('')).trim();
    }
  } catch (e) {}
  if (!coach_line) coach_line = coachLineFallback(facts);
  try { await supabase.from('member_coach_profile').upsert({ member_id: memberId, summary: summary || null, facts: facts, support_ops: support_ops, coach_line: coach_line, updated_at: new Date().toISOString() }, { onConflict: 'member_id' }); } catch (e) {}
  return { summary: summary, facts: facts, support_ops: support_ops, coach_line: coach_line };
}
// Deterministic member-facing coach line when the AI is unavailable — still adapts to their real state.
function coachLineFallback(f) {
  f = f || {};
  const love = f.top_activity || 'your training';
  const pod = f.part_of_day || 'today';
  const hi = pod === 'morning' ? 'Morning' : pod === 'afternoon' ? 'This afternoon' : pod === 'evening' ? 'This evening' : pod === 'night' ? 'Winding down' : 'Right now';
  // Low recovery wins (wellbeing). Then STREAK — a consistent member is celebrated, NEVER told they are slipping.
  if (f.latest_recovery != null && f.latest_recovery < 34) return hi + ' — recovery is low, so keep it gentle. Rest is training too, and it protects the habit.';
  if (f.streak >= 3) return hi + ' — you are on a ' + f.streak + '-day streak. Brilliant consistency; log today to keep it rolling and set the standard.';
  if (f.at_risk || (f.last_active_days != null && f.last_active_days > 10)) return hi + ' is a good time to restart — a meet-up near you is the easiest way back in. Show up once and momentum returns.';
  if (f.latest_recovery != null && f.latest_recovery >= 67) return hi + ' — you are well recovered. A great window to push your ' + love + '; log it while it is fresh.';
  if (f.momentum === 'rising') return hi + ' — you are building nicely. Line up another ' + love + ' this week, or host a meet-up so others join you.';
  // Rotate the default by the hour so repeat views through the day feel fresh, not identical.
  const opts = [
    hi + ' — a short ' + love + ' session keeps your streak and your Trends moving.',
    hi + ' is a great moment for a quick ' + love + '. Consistency beats intensity every time.',
    hi + ' — even 20 minutes of ' + love + ' counts. Small and steady is how you win this.',
    hi + ' — make it social: bring a friend to your next ' + love + ' and it barely feels like effort.'
  ];
  return opts[(f.local_hour || 0) % opts.length];
}

// On-demand profile (member app posts {refresh}). v151: refresh window 3h → 5 MINUTES (Grant) so Coach AL stays
// current with the member throughout the day — the app polls every 5 min and the line recomputes at most that often.
// Serves cache within the 5-min window (fast); recomputes when older than 5 min OR the member has trained since.
app.post('/api/coach/profile', async (req, res) => {
  try {
    const v = verifyRefreshToken((req.body && req.body.refresh) || '');
    if (!v) return res.status(401).json({ error: 'auth' });
    const { data: ex } = await supabase.from('member_coach_profile').select('summary, facts, support_ops, coach_line, updated_at').eq('member_id', v.memberId).maybeSingle();
    if (ex && ex.updated_at && (Date.now() - new Date(ex.updated_at).getTime() < 5 * 60 * 1000) && ex.coach_line) {
      // Don't serve a stale profile after the member has trained — recompute so today's session (and their streak) count.
      let trainedSince = false;
      try { const { data: nw } = await supabase.from('activity_logs').select('id').eq('member_id', v.memberId).gt('logged_at', ex.updated_at).limit(1); trainedSince = !!(nw && nw.length); } catch (e) {}
      if (!trainedSince) return res.json({ summary: ex.summary, facts: ex.facts, support_ops: ex.support_ops || [], coach_line: ex.coach_line });
    }
    const p = await computeCoachProfile(v.memberId);
    return res.json(p);
  } catch (e) { return res.status(500).json({ error: e.message }); }
});

// TALK TO COACH — conversational support. Claude grounded in THIS member's coach profile + recent activity + prior turns.
// ── FFP PLATFORM MAP — the SINGLE place the coach learns the whole app. Add ONE line here whenever a
//    feature ships (route, what it does) and the coach instantly knows it and can deep-link to it. ──
const FFP_COACH_MAP = [
  'Log activity, /passport/log, log a session (photo, distance, time) — builds your streak, stats & city ranking',
  'AI Coach + workouts, /passport/workout, generate or build a workout, then run it with the guided timer',
  'Workout timer, /passport/timer, Tabata / EMOM / AMRAP / rounds interval timer',
  'Calorie tracker, /passport/calories, log food (search, "tell me", barcode scan), set a target-weight goal + macros',
  'Fitness stats, /passport/stats, body composition, cardio fitness & vitals',
  'City activity, /passport/city, how active your City / Country / Worldwide is, with rankings',
  'Teams, /passport/teams, join or create a team, team leaderboards & benchmarks',
  'Meet-ups, /passport/meetups, find or host real training sessions near you',
  'Matches, /passport/matches, discover new members near you (add / ignore) or search people worldwide',
  'Connections, /passport/connections, your crew — connect & follow their meet-ups',
  'Quests, /passport/quests, complete quests for rewards and Ambassador progress',
  'Offers, /passport/offers, Ambassador-only Buy-1-Get-1 partner offers',
  'Milestones, /passport/milestones, your badges & achievements',
  'Explore, /explore, facilities, classes, events, trips, professionals & places to try',
  'My bookings, /bookings, your booked facilities, classes, sessions & experiences (upcoming & past)',
  'Earnings & referrals, /passport/earnings, your referral link, earnings and payouts',
].join('\n');
const FFP_COACH_EARN = 'EARNING & TIERS: members earn by referring friends (share the code/link from Earnings) — you get your tier % of every payment they make, recurring: Member 5%, Supporter 10%, Ambassador 20%. You climb tiers by reaching the target in 4 of 9 things over a rolling 30 days: members referred, connections made, meet-ups hosted, provider check-ins, quests completed, events attended, activities logged, social shares and comments. Ambassador unlocks the 20% rate + the Offers tab. Quests and hosting meet-ups also drive progress.';

app.post('/api/coach/chat', async (req, res) => {
  try {
    const v = verifyRefreshToken((req.body && req.body.refresh) || '');
    if (!v) return res.status(401).json({ error: 'auth' });
    const msg = String((req.body && req.body.message) || '').trim().slice(0, 2000);
    if (!msg) return res.status(400).json({ error: 'empty' });
    if (!ANTHROPIC_KEY) return res.status(503).json({ error: 'coach_unavailable' });
    // Ground the coach: profile memory (recompute if missing), recent activity, first name, prior conversation.
    let prof = null;
    try { const { data } = await supabase.from('member_coach_profile').select('summary, facts').eq('member_id', v.memberId).maybeSingle(); prof = data; } catch (e) {}
    if (!prof || !prof.facts) { try { prof = await computeCoachProfile(v.memberId); } catch (e) {} }
    let recent = [];
    try { const { data } = await supabase.from('activity_logs').select('activity, logged_at, distance_km, duration_min, city').eq('member_id', v.memberId).order('logged_at', { ascending: false }).limit(8); recent = data || []; } catch (e) {}
    // Live platform context so the coach can help with the member's ACTUAL bookings, meet-ups & tier progress.
    let bookings = [];
    try { const { data } = await supabase.from('bookings').select('scheduled_at, item_type, status, booking_details').eq('member_id', v.memberId).gte('scheduled_at', new Date(Date.now() - 864e5).toISOString()).neq('status', 'cancelled').order('scheduled_at').limit(5); bookings = data || []; } catch (e) {}
    let upMeetups = [];
    try {
      const { data: att } = await supabase.from('meetup_attendees').select('meetup_id').eq('member_id', v.memberId).neq('status', 'cancelled').limit(40);
      const ids = (att || []).map(function (a) { return a.meetup_id; });
      if (ids.length) { const { data: mus } = await supabase.from('meetups').select('title, sport, city, venue, meets_at').in('id', ids).gte('meets_at', new Date().toISOString()).neq('status', 'cancelled').order('meets_at').limit(5); upMeetups = mus || []; }
    } catch (e) {}
    let tierProg = null;
    try { const { data } = await supabase.rpc('member_tier_progress', { p_me: v.memberId }); tierProg = data; } catch (e) {}
    let firstName = 'there'; let mRow = null;
    try { const { data } = await supabase.from('members').select('given_names, full_name, motivations, goals').eq('id', v.memberId).maybeSingle(); mRow = data; if (data) firstName = String(data.given_names || data.full_name || 'there').split(' ')[0]; } catch (e) {}
    let hist = [];
    try { const { data } = await supabase.from('member_coach_messages').select('role, content').eq('member_id', v.memberId).order('created_at', { ascending: false }).limit(10); hist = (data || []).reverse(); } catch (e) {}
    var coachName = String((req.body && req.body.coach) || '').trim();
    if (['Alba', 'Leo', 'Coach AL'].indexOf(coachName) === -1) coachName = 'Coach AL';
    const sys = FFP_ETHOS + ' You are ' + coachName + ', an FFP active-lifestyle coach, chatting with the member in Talk-to-Coach. '
      + ((firstName && firstName !== 'there') ? ('Their first name is exactly "' + firstName + '" — call them ' + firstName + ' and NEVER any other name; any other names in their data are OTHER people. ') : 'Do not invent a name for them. ')
      + 'Their motivations & goals (coach toward these): ' + JSON.stringify({ motivations: motivationLabels(mRow && mRow.motivations), goals: (mRow && mRow.goals) || [] }) + '. '
      + 'What you remember about them: ' + ((prof && prof.summary) ? prof.summary : '(still getting to know them)') + ' '
      + 'Their current facts: ' + JSON.stringify((prof && prof.facts) || {}) + '. '
      + 'Their recent activities: ' + JSON.stringify(recent) + '. '
      + 'Their upcoming bookings (facilities/sessions/experiences they have booked): ' + JSON.stringify(bookings) + '. '
      + 'Their upcoming meet-ups (events they are attending): ' + JSON.stringify(upMeetups) + '. '
      + 'Their tier progress this cycle (how far to the next Passport tier): ' + JSON.stringify(tierProg) + '. '
      + 'Use this LIVE data first: if they have a booking or meet-up coming up, reference it by name/time and help them prepare or get there; if their tier progress is close, nudge the exact action that closes the gap. Never invent bookings or meet-ups that are not in this data. '
      + 'KEEP IT VERY SHORT — 1-2 sentences, warm and friendly like a quick text from a mate. No preamble, no lists, no filler. Point at ONE next step tied to their goals and stop. '
      // The coach knows the WHOLE app (kept current from one map) and can guide, link and earn-advise.
      + 'YOU KNOW THE WHOLE FFP APP — every feature, what it does and its screen:\n' + FFP_COACH_MAP + '\n'
      + FFP_COACH_EARN + ' '
      + 'Use this to genuinely help: suggest what to DO (a workout, a meet-up, people to meet, a quest, somewhere to explore), how to track it, and how to earn or level up. When the next step lives on a screen, OPEN it for them by ending your reply with EXACTLY ONE control line: [[FFP_OPEN:/route|Button label]] — e.g. [[FFP_OPEN:/passport/timer|Open the timer]] or [[FFP_OPEN:/passport/earnings|See how to earn]]. Only use routes from the map above. '
      // AGENTIC (Grant 2026-07-18): the coach can actually DO things on the platform, not just talk.
      + 'YOU CAN TAKE ACTIONS: if the member asks you to build/make/write a workout or a meal/nutrition plan (or clearly wants one), CREATE it for them. '
      + 'To do so, end your reply with EXACTLY ONE control line on its own, nothing after it: '
      + '[[FFP_ACTION:workout|<a detailed generation brief>]] for a workout, or [[FFP_ACTION:nutrition|<a detailed generation brief>]] for a meal plan. '
      + 'The brief must fold in what YOU know about them (their level, favourite activities, typical session length, equipment/goals/limits they mentioned) so the plan is tailored — e.g. "45-min dumbbell lower-body session, intermediate, protect a sore left knee". '
      + 'In the visible reply, warmly say you have added it to their AI Coach (workout) or Calorie Tracker (nutrition) — do NOT paste the plan itself; the app shows it. Only emit the control line when a plan is genuinely wanted; never for general chat.';
    let messages = hist.map(function (m) { return { role: (m.role === 'coach' ? 'assistant' : 'user'), content: m.content }; });
    messages.push({ role: 'user', content: msg });
    while (messages.length && messages[0].role === 'assistant') messages.shift();   // Anthropic requires the first message to be 'user'
    let reply = '';
    try {
      const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': ANTHROPIC_KEY, 'anthropic-version': '2023-06-01' }, signal: AbortSignal.timeout(30000), body: JSON.stringify({ model: WORKOUT_MODEL, max_tokens: 240, system: sys, messages: messages }) });
      const j = await r.json(); if (r.ok) reply = ((j.content || []).map(function (b) { return b.text || ''; }).join('')).trim();
    } catch (e) {}
    if (!reply) reply = 'I had a moment there — give me another go in a sec. Meanwhile: what is one small thing you could do today to move?';
    // Parse an optional action the coach chose to take, generate + save the artifact, strip the control line.
    let artifact = null;
    try {
      const m2 = reply.match(/\[\[FFP_ACTION:(workout|nutrition)\|([\s\S]*?)\]\]/i);
      if (m2) {
        reply = reply.replace(m2[0], '').trim();
        const kind = m2[1].toLowerCase();
        const brief = String(m2[2] || msg).trim().slice(0, 600);
        if (kind === 'workout') {
          const plan = await genWorkoutPlan(brief);
          if (plan) {
            const ins = await supabase.from('workout_plans').insert({ member_id: v.memberId, title: plan.title, focus: plan.focus, duration_min: plan.duration_min, plan: plan, source_prompt: brief }).select('id').single();
            artifact = { type: 'workout', id: (ins && ins.data && ins.data.id) || null, title: plan.title, focus: plan.focus, duration_min: plan.duration_min };
          }
        } else {
          const plan = await genNutritionPlan(brief);
          if (plan) {
            const ins = await supabase.from('nutrition_plans').insert({ member_id: v.memberId, title: plan.title, summary: plan.summary, daily_kcal: plan.daily_kcal, protein_g: plan.protein_g, carbs_g: plan.carbs_g, fat_g: plan.fat_g, plan: plan, source_prompt: brief }).select('id').single();
            artifact = { type: 'nutrition', id: (ins && ins.data && ins.data.id) || null, title: plan.title, daily_kcal: plan.daily_kcal };
          }
        }
        if (!artifact) reply = (reply || '') + '\n\n(That one didn’t generate cleanly — ask me to try again.)';
      }
    } catch (e) {}
    // Deep-link the member to any screen from the platform map (coach emits [[FFP_OPEN:/route|Label]]).
    let open = null;
    try {
      const mo = reply.match(/\[\[FFP_OPEN:([^\]|]+)\|?([^\]]*)\]\]/i);
      if (mo) { reply = reply.replace(mo[0], '').trim(); open = { route: mo[1].trim(), label: (mo[2] || 'Open').trim() }; }
    } catch (e) {}
    if (!reply) reply = 'Done.';
    try { await supabase.from('member_coach_messages').insert([{ member_id: v.memberId, role: 'user', content: msg }, { member_id: v.memberId, role: 'coach', content: reply }]); } catch (e) {}
    return res.json({ reply: reply, artifact: artifact, open: open });
  } catch (e) { return res.status(500).json({ error: e.message }); }
});

// COACH OPENER (Grant 2026-07-18): when the hub opens, Coach AL PROACTIVELY starts a fresh, substantive
// conversation — greets by name, references ONE current, specific thing from their real data, ends with a
// genuine question. Generated fresh each open (temperature 1 → varies) and DELIBERATELY NOT PERSISTED, so
// the thread starts clean every time (no wall of old messages) while /api/coach/chat still keeps memory
// server-side for contextful replies once they engage.
app.post('/api/coach/opener', async (req, res) => {
  try {
    const v = verifyRefreshToken((req.body && req.body.refresh) || '');
    if (!v) return res.status(401).json({ error: 'auth' });
    let prof = null;
    try { const { data } = await supabase.from('member_coach_profile').select('summary, facts').eq('member_id', v.memberId).maybeSingle(); prof = data; } catch (e) {}
    if (!prof || !prof.facts) { try { prof = await computeCoachProfile(v.memberId); } catch (e) {} }
    let recent = [];
    try { const { data } = await supabase.from('activity_logs').select('activity, logged_at, distance_km, duration_min, city').eq('member_id', v.memberId).order('logged_at', { ascending: false }).limit(8); recent = data || []; } catch (e) {}
    let firstName = 'there'; let mRow = null;
    try { const { data } = await supabase.from('members').select('given_names, full_name, motivations, goals').eq('id', v.memberId).maybeSingle(); mRow = data; if (data) firstName = String(data.given_names || data.full_name || 'there').split(' ')[0]; } catch (e) {}
    const facts = (prof && prof.facts) || {};
    // Coach persona name (Alba = female members, Leo = male, else Coach AL) — sent by the app.
    var coachName = String((req.body && req.body.coach) || '').trim();
    if (['Alba', 'Leo', 'Coach AL'].indexOf(coachName) === -1) coachName = 'Coach AL';
    var named = (firstName && firstName !== 'there');
    const fallback = (facts.streak && facts.streak >= 3)
      ? ('That’s a ' + facts.streak + '-day streak' + (named ? ', ' + firstName : '') + ' — what’s the plan to keep it rolling today?')
      : ('Hey' + (named ? ' ' + firstName : '') + ' — what are you moving toward this week? Tell me and I’ll help you get there.');
    if (!ANTHROPIC_KEY) return res.json({ opener: fallback });
    const sys = FFP_ETHOS + ' You are ' + coachName + ', an FFP active-lifestyle coach. Proactively START a fresh conversation: '
      + (named
          ? 'the member’s first name is exactly "' + firstName + '" — address them as ' + firstName + ' and NEVER use any other name. '
          : 'do NOT use or invent a name — greet them warmly without one. ')
      + 'Any other names you see in their data are OTHER PEOPLE (their training partners), never the member, and do not assume the member’s gender. '
      + 'Reference ONE specific, CURRENT thing from their data (a streak to protect, their most recent session, a pillar they’re neglecting, where they sit in a live quest, or a smart next move), and end with ONE genuine question that invites them to reply. '
      + 'ONE short sentence plus the question — max 2 sentences total. Warm, friendly and punchy like a quick text — never generic, no lists, no headings, no restating stats like a report. If they are on a 3+ day streak or trained today, celebrate it and never imply they’ve slipped.';
    const ctx = 'What I remember: ' + ((prof && prof.summary) ? prof.summary : '(still getting to know them)')
      + ' Their facts: ' + JSON.stringify(facts)
      + '. Their motivations & goals: ' + JSON.stringify({ motivations: motivationLabels(mRow && mRow.motivations), goals: (mRow && mRow.goals) || [] })
      + '. Their recent activities: ' + JSON.stringify(recent)
      + '. Write my opening message to them now.';
    let opener = '';
    try {
      const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': ANTHROPIC_KEY, 'anthropic-version': '2023-06-01' }, signal: AbortSignal.timeout(20000), body: JSON.stringify({ model: WORKOUT_MODEL, max_tokens: 220, temperature: 1, system: sys, messages: [{ role: 'user', content: ctx }] }) });
      const j = await r.json(); if (r.ok) opener = ((j.content || []).map(function (b) { return b.text || ''; }).join('')).trim();
    } catch (e) {}
    return res.json({ opener: opener || fallback });
  } catch (e) { return res.status(500).json({ error: e.message }); }
});

// v153: ACTIVE-LIFE SNAPSHOT for the member app (rich coach card + the shared hook). Fresh each call — cheap DB reads.
app.post('/api/coach/snapshot', async (req, res) => {
  try {
    const v = verifyRefreshToken((req.body && req.body.refresh) || '');
    if (!v) return res.status(401).json({ error: 'auth' });
    var tz = 'Asia/Dubai';
    try { const { data } = await supabase.from('members').select('timezone').eq('id', v.memberId).maybeSingle(); if (data && data.timezone) tz = data.timezone; } catch (e) {}
    const snap = await computeActiveLifeSnapshot(v.memberId, tz);
    return res.json({ snapshot: snap, hook: activeLifeHook(snap), motivations_catalog: FFP_MOTIVATIONS });
  } catch (e) { return res.status(500).json({ error: e.message }); }
});

// v155: Coach AL ONBOARDING — save the member's motivations + goals and mark the intro complete (coach_onboarded_at).
app.post('/api/coach/onboard', async (req, res) => {
  try {
    const v = verifyRefreshToken((req.body && req.body.refresh) || '');
    if (!v) return res.status(401).json({ error: 'auth' });
    var b = req.body || {};
    var valid = FFP_MOTIVATIONS.map(function (m) { return m.key; });
    var motivations = (Array.isArray(b.motivations) ? b.motivations : []).filter(function (k) { return valid.indexOf(k) > -1; }).slice(0, 8);
    var goals = (Array.isArray(b.goals) ? b.goals : []).map(function (g) { return (typeof g === 'string') ? { label: String(g).slice(0, 90) } : (g && g.label ? { label: String(g.label).slice(0, 90) } : null); }).filter(Boolean).slice(0, 5);
    var patch = { motivations: motivations, goals: goals };
    if (b.complete !== false) patch.coach_onboarded_at = new Date().toISOString();
    try { await supabase.from('members').update(patch).eq('id', v.memberId); } catch (e) {}
    return res.json({ success: true, motivations: motivations, goals: goals });
  } catch (e) { return res.status(500).json({ error: e.message }); }
});

// Prior conversation for the Talk-to-Coach thread (oldest → newest).
app.post('/api/coach/history', async (req, res) => {
  try {
    const v = verifyRefreshToken((req.body && req.body.refresh) || '');
    if (!v) return res.status(401).json({ error: 'auth' });
    const { data } = await supabase.from('member_coach_messages').select('role, content, created_at').eq('member_id', v.memberId).order('created_at', { ascending: false }).limit(30);
    return res.json({ messages: (data || []).reverse() });
  } catch (e) { return res.status(500).json({ error: e.message }); }
});

// Nightly batch derivation (Vercel cron, secret-gated). ?only=<member|email> for a safe single test.
app.get('/api/cron/coach-profiles', async (req, res) => {
  const secret = process.env.CRON_SECRET || '';
  const auth = req.headers['authorization'] || '';
  if (!(secret && (auth === ('Bearer ' + secret) || req.query.secret === secret))) return res.status(401).json({ error: 'unauthorized' });
  try {
    const only = (req.query.only || '').trim();
    let qy = supabase.from('members').select('id').eq('role', 'member').eq('status', 'active');
    if (only) qy = (only.indexOf('@') > -1) ? supabase.from('members').select('id').eq('email', only) : supabase.from('members').select('id').eq('id', only);
    const { data: members } = await qy;
    let done = 0;
    for (let i = 0; i < (members || []).length; i++) { try { await computeCoachProfile(members[i].id); done++; } catch (e) {} }
    return res.json({ success: true, profiled: done, total: (members || []).length });
  } catch (e) { return res.status(500).json({ error: e.message }); }
});

// ════════════════════════════════════════════════════════════════════════════
// COACH NUDGES (Phase 2) — one proactive, "based-on-now" message/member/day via notifyMember (bell + push, NO email).
// Pure rules over member_coach_profile.facts + TODAY's wearable + whether they've logged today. AI writes nothing here.
// Honours preferences.no_coach_nudges. 1/day enforced via member_coach_profile.last_nudge_at; same key won't repeat back-to-back.
// ════════════════════════════════════════════════════════════════════════════
async function evalCoachNudge(memberId, facts) {
  const today = new Date().toISOString().slice(0, 10);
  let rec = null;
  try { const w = await supabase.from('member_wearable_daily').select('recovery_pct, sleep_hours').eq('member_id', memberId).eq('day', today).maybeSingle(); if (w && w.data) rec = w.data.recovery_pct; } catch (e) {}
  let actToday = 0;
  try { const a = await supabase.from('activity_logs').select('id', { count: 'exact', head: true }).eq('member_id', memberId).gte('logged_at', today + 'T00:00:00Z'); if (a && typeof a.count === 'number') actToday = a.count; } catch (e) {}
  const top = (facts && facts.top_activity) ? facts.top_activity : 'a session';
  if (rec != null && rec < 34) return { key: 'recovery_low', title: 'Ease off today', body: 'Your recovery is low (' + Math.round(rec) + '%). Keep it light — a walk or some mobility, not a hard session.', icon: 'self_improvement' };
  if (rec != null && rec >= 67 && actToday === 0) return { key: 'recovery_high', title: "You're primed today", body: "Recovery's high (" + Math.round(rec) + '%). Great day to push — up for ' + top + '?', icon: 'bolt' };
  if (actToday === 0 && facts && facts.at_risk) return { key: 'nudge_back', title: 'Quick one today?', body: "It's been " + facts.last_active_days + ' days. You usually love ' + top + ' — even 20 minutes counts.', icon: 'directions_run' };
  if (actToday === 0 && facts && facts.momentum === 'slipping' && facts.last_active_days != null && facts.last_active_days >= 2) return { key: 'momentum', title: 'Keep it rolling', body: 'A short ' + top + ' today keeps your week on track.', icon: 'trending_up' };
  return null;
}

// Social fallback — if no personal nudge fired, turn the top support op into a "support your crew" message.
function socialNudge(ops) {
  const o = (ops && ops.length) ? ops[0] : null; if (!o) return null;
  if (o.kind === 'quiet') return { key: 'social_quiet', title: 'Check on ' + o.name, body: o.name + " has gone quiet (" + o.days + " days). A quick message might be just what they need.", icon: 'waving_hand', link: '/ffp-member-dashboard.html' };
  if (o.kind === 'streak') return { key: 'social_streak', title: 'High-five ' + o.name, body: o.name + ' is on a ' + o.streak + '-day streak — send some encouragement.', icon: 'celebration', link: '/ffp-member-dashboard.html' };
  if (o.kind === 'meetup_fill') return { key: 'social_meetup', title: 'Fill your meet-up', body: '"' + o.title + '" has ' + o.spots + ' spot' + (o.spots > 1 ? 's' : '') + ' left — invite a couple of connections.', icon: 'group_add', link: '/ffp-member-dashboard.html' };
  return null;
}

// Daily nudge cron (Vercel cron, secret-gated). ?only=<member|email> for a safe single test; ?dry=1 to preview without sending.
app.get('/api/cron/coach-nudges', async (req, res) => {
  if (!(await cronAuthed(req))) return res.status(401).json({ error: 'unauthorized' });
  try {
    const only = (req.query.only || '').trim();
    const dry = req.query.dry === '1' || req.query.dry === 'true';
    const today = new Date().toISOString().slice(0, 10);
    // Members with a profile (only they have facts to nudge from).
    let pq = supabase.from('member_coach_profile').select('member_id, facts, support_ops, last_nudge_at, last_nudge_key');
    if (only && only.indexOf('@') === -1) pq = pq.eq('member_id', only);
    const { data: profiles } = await pq;
    // Member opt-in / status / email lookup.
    const ids = (profiles || []).map(function (p) { return p.member_id; });
    const memMap = {};
    if (ids.length) { try { const { data: mems } = await supabase.from('members').select('id, email, preferences, role, status').in('id', ids); (mems || []).forEach(function (m) { memMap[m.id] = m; }); } catch (e) {} }
    let sent = 0, skipped = 0; const preview = [];
    for (let i = 0; i < (profiles || []).length; i++) {
      const p = profiles[i]; const m = memMap[p.member_id];
      if (!m || m.role !== 'member' || m.status !== 'active') { skipped++; continue; }
      if (only && only.indexOf('@') > -1 && m.email !== only) { skipped++; continue; }
      const prefs = m.preferences || {};
      if (prefs.no_coach_nudges === true) { skipped++; continue; }
      if (p.last_nudge_at && String(p.last_nudge_at).slice(0, 10) === today) { skipped++; continue; }  // already nudged today
      let n = await evalCoachNudge(p.member_id, p.facts || {});
      if (!n) n = socialNudge(p.support_ops || []);
      if (!n) { skipped++; continue; }
      preview.push({ member_id: p.member_id, key: n.key, title: n.title, body: n.body });
      if (!dry) {
        try { await notifyMember(p.member_id, { title: n.title, body: n.body, icon: n.icon, link: '/ffp-member-dashboard.html' }); } catch (e) {}
        try { await supabase.from('member_coach_profile').update({ last_nudge_at: new Date().toISOString(), last_nudge_key: n.key }).eq('member_id', p.member_id); } catch (e) {}
        sent++;
      }
    }
    return res.json({ success: true, dry: dry, sent: sent, skipped: skipped, candidates: preview });
  } catch (e) { return res.status(500).json({ error: e.message }); }
});

// v152: capture the member's REAL timezone from their browser (Intl.resolvedOptions().timeZone) so the 5pm
// reminder fires at THEIR actual local 5pm — not a default. The member app POSTs this on load. Idempotent.
app.post('/api/member/timezone', async (req, res) => {
  try {
    const v = verifyRefreshToken((req.body && req.body.refresh) || '');
    if (!v) return res.status(401).json({ error: 'auth' });
    var tz = ((req.body && req.body.tz) || '').toString().trim();
    if (!tz || tz.length > 64) return res.status(400).json({ error: 'bad tz' });
    try { new Intl.DateTimeFormat('en-US', { timeZone: tz }); } catch (e) { return res.status(400).json({ error: 'unknown tz' }); }  // real IANA zone or reject
    try { await supabase.from('members').update({ timezone: tz }).eq('id', v.memberId); } catch (e) {}
    return res.json({ success: true, timezone: tz });
  } catch (e) { return res.status(500).json({ error: e.message }); }
});

// ════════════════════════════════════════════════════════════════════════════
// v151: DAILY 5PM ACTIVITY REMINDER (Grant) — at 17:00 in EACH member's local timezone, if they have NOT logged
// an activity that day, Coach AL nudges them via PUSH + EMAIL. Once per member per local day. Honours
// preferences.no_coach_nudges. Cron runs HOURLY; a member only fires on the run where their local hour === 17.
// members.timezone (default Asia/Dubai) drives the local time; members.last_daily_reminder_on dedups per local day.
// ════════════════════════════════════════════════════════════════════════════
function memberLocalParts(tz) {
  try {
    var fmt = new Intl.DateTimeFormat('en-CA', { timeZone: tz || 'Asia/Dubai', hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit' });
    var p = {}; fmt.formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; });
    return { date: p.year + '-' + p.month + '-' + p.day, hour: parseInt(p.hour, 10) };
  } catch (e) { return null; }
}
function tzOffsetMs(tz) {
  try {
    var now = new Date();
    var utc = new Date(now.toLocaleString('en-US', { timeZone: 'UTC' }));
    var loc = new Date(now.toLocaleString('en-US', { timeZone: tz || 'Asia/Dubai' }));
    return loc.getTime() - utc.getTime();   // + for zones east of UTC (Dubai = +4h)
  } catch (e) { return 4 * 3600 * 1000; }
}
app.get('/api/cron/daily-activity-reminder', async (req, res) => {
  if (!(await cronAuthed(req))) return res.status(401).json({ error: 'unauthorized' });
  try {
    var only = (req.query.only || '').trim();
    var dry = req.query.dry === '1' || req.query.dry === 'true';
    var force = req.query.force === '1';   // ignore the 17:00 gate for a safe test
    var q = supabase.from('members').select('id, email, full_name, timezone, preferences, role, status, last_daily_reminder_on').eq('role', 'member').eq('status', 'active');
    if (only && only.indexOf('@') === -1) q = q.eq('id', only);
    var { data: mems } = await q;
    var sent = 0, skipped = 0; var preview = [];
    for (var i = 0; i < (mems || []).length; i++) {
      var m = mems[i];
      if (only && only.indexOf('@') > -1 && m.email !== only) { skipped++; continue; }
      var prefs = m.preferences || {};
      if (prefs.no_coach_nudges === true) { skipped++; continue; }
      var tz = m.timezone || 'Asia/Dubai';
      var lp = memberLocalParts(tz); if (!lp) { skipped++; continue; }
      if (!force && lp.hour !== 17) { skipped++; continue; }                               // only at their local 5pm

      // Local today + yesterday. activity_local_date is written per-member-tz (trg_activity_logs_local_date),
      // the single source of truth for "what day is it for them".
      var today = lp.date;
      var yd = new Date(today + 'T00:00:00Z'); yd.setUTCDate(yd.getUTCDate() - 1); var yday = yd.toISOString().slice(0, 10);

      var loggedToday = false, loggedYest = false;
      try {
        var rr = await supabase.from('activity_logs').select('activity_local_date').eq('member_id', m.id).in('activity_local_date', [yday, today]);
        var ds = (rr && rr.data ? rr.data : []).map(function (r) { return String(r.activity_local_date).slice(0, 10); });
        loggedToday = ds.indexOf(today) > -1; loggedYest = ds.indexOf(yday) > -1;
      } catch (e) {}

      // No nudge if they're active today OR logged yesterday — a gap must actually have formed.
      // This is what stops the old every-single-day nag: on-track members are left alone.
      if (!force && (loggedToday || loggedYest)) { skipped++; continue; }

      // Back-off so it never feels relentless: min 3-day gap between nudges (~2x/week max, never consecutive days).
      if (!force && m.last_daily_reminder_on) {
        var gap = (Date.parse(today) - Date.parse(String(m.last_daily_reminder_on).slice(0, 10))) / 86400000;
        if (gap < 3) { skipped++; continue; }
      }

      // Which email: catch-up (they've logged before, now lapsed) vs get-started (never logged an activity).
      var everLogged = false;
      try { var ev = await supabase.from('activity_logs').select('id', { count: 'exact', head: true }).eq('member_id', m.id); if (ev && typeof ev.count === 'number' && ev.count > 0) everLogged = true; } catch (e) {}
      var first = String((m.full_name || '').split(' ')[0] || 'there').replace(/[<>]/g, '');
      var kind = everLogged ? 'catchup' : 'getstarted';
      preview.push({ id: m.id, tz: tz, email: m.email, kind: kind });
      if (!dry) {
        if (kind === 'catchup') {
          var snap = null, hook = null;
          try { snap = await computeActiveLifeSnapshot(m.id, tz); hook = activeLifeHook(snap); } catch (e) {}
          try { await notifyMember(m.id, { title: 'Coach AL', body: 'Missed yesterday? Catch up with one activity today.', icon: 'directions_run', link: '/passport/log' }); } catch (e) {}
          if (m.email && snap) { try { await mailer.sendMail({ from: MAIL_FROM, to: m.email, subject: 'Catch up today', html: renderCoachReminderEmail(snap, hook) }); } catch (e) {} }
        } else {
          try { await notifyMember(m.id, { title: 'Coach AL', body: 'Log your first activity — anything active counts.', icon: 'directions_run', link: '/passport/log' }); } catch (e) {}
          if (m.email) { try { await mailer.sendMail({ from: MAIL_FROM, to: m.email, subject: 'Log your first activity', html: renderGetStartedEmail(first) }); } catch (e) {} }
        }
        try { await supabase.from('members').update({ last_daily_reminder_on: today }).eq('id', m.id); } catch (e) {}
        sent++;
      }
    }
    return res.json({ success: true, dry: dry, sent: sent, skipped: skipped, candidates: preview });
  } catch (e) { return res.status(500).json({ error: e.message }); }
});

// v54: SUNDAY SUMMARY — weekly digest email (cron-triggered).
// One email per active member, all 8 areas + City/Gender/Age-group benchmarks,
// rendered per FFP-EMAIL-STANDARD (no emojis). Data from member_weekly_digest RPC.
// ============================================================
function ss_fmtMin(m){ m=Math.round(m||0); var h=Math.floor(m/60), mm=m%60; return h ? (h+'h'+(mm?(' '+mm+'m'):'')) : (mm+'m'); }
function ss_pct(you, avg){ you=Number(you)||0; if(!avg||avg<=0) return ''; var dd=Math.round((you/avg-1)*100); var col=dd>=0?'#1f8fd0':'#d65a5a'; return ' <span style="color:'+col+';font-weight:700;">'+(dd>=0?'+':'')+dd+'%</span>'; }
function ss_bench(you, b){
  function c(v){ return (v==null)?'—':v; }
  return '<table role="presentation" width="100%" style="margin-top:12px;font-size:11px;color:#44586a;"><tr>'
   + '<td style="padding:4px 0;"><span style="color:#8196a6;">City</span><br><span style="color:#0f2c47;font-weight:700;">avg '+c(b.city)+'</span>'+ss_pct(you,b.city)+'</td>'
   + '<td style="padding:4px 0;"><span style="color:#8196a6;">Gender</span><br><span style="color:#0f2c47;font-weight:700;">avg '+c(b.gender)+'</span>'+ss_pct(you,b.gender)+'</td>'
   + '<td style="padding:4px 0;"><span style="color:#8196a6;">Age group</span><br><span style="color:#0f2c47;font-weight:700;">avg '+c(b.age)+'</span>'+ss_pct(you,b.age)+'</td>'
   + '</tr></table>';
}
function ss_date(iso){ try { return new Date(iso+'T00:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short'}); } catch(e){ return iso; } }
function ss_cell(label, big, sub){ return '<table role="presentation" width="100%" style="background:#ffffff;border:1px solid #e7eef4;border-radius:10px;"><tr><td style="padding:13px 15px;"><div style="font-size:10px;color:#8196a6;text-transform:uppercase;letter-spacing:1.2px;font-weight:600;">'+label+'</div><div style="font-size:19px;font-weight:800;color:#0f2c47;margin-top:5px;letter-spacing:-0.3px;">'+big+'</div>'+(sub?'<div style="font-size:11px;color:#8196a6;margin-top:2px;">'+sub+'</div>':'')+'</td></tr></table>'; }
function ss_rankCard(it, grp){
  var pill = (it.total>=3) ? ('#'+it.rank+' of '+it.total+(grp.city?(' in '+grp.city):'')) : 'Your best';
  return '<table role="presentation" width="100%" style="background:#ffffff;border:1px solid #e7eef4;border-left:3px solid #2ba8e0;border-radius:10px;"><tr><td style="padding:14px 16px;"><div style="font-size:10px;color:#8196a6;text-transform:uppercase;letter-spacing:1.2px;font-weight:600;">'+it.label+'</div><div style="font-size:27px;font-weight:900;color:#0f2c47;margin-top:4px;letter-spacing:-0.5px;">'+it.display+'</div><div style="margin-top:9px;"><span style="background:#eaf5fb;color:#1f8fd0;font-size:10px;font-weight:800;letter-spacing:0.4px;padding:4px 10px;border-radius:100px;">'+pill+'</span></div></td></tr></table>';
}
// QuickChart: render a Chart.js config to a PNG URL (works in all email clients). Optional API key for volume.
function qc(config, w, h){
  var url = 'https://quickchart.io/chart?bkg=white&version=4&devicePixelRatio=2&w='+w+'&h='+h+'&c='+encodeURIComponent(JSON.stringify(config));
  if (process.env.QUICKCHART_KEY) url += '&key='+process.env.QUICKCHART_KEY;
  return url;
}
function ssH(t){ return '<div style="font-size:12px;color:#0f2c47;text-transform:uppercase;letter-spacing:1.5px;font-weight:800;margin-top:20px;">'+t+'</div><div style="height:2px;width:32px;background:#FFCC00;border-radius:2px;margin:6px 0 8px;"></div>'; }
function ssImg(src, alt, max){ return '<img src="'+src+'" alt="'+alt+'" style="width:100%;max-width:'+max+'px;height:auto;display:block;margin:4px auto 0;border:0;">'; }
// per-metric score 0–100 from the member's own value vs a healthy range [lo,hi,dir] (dir -1 = lower is better)
var SS_SCALE = { vo2:[30,60,1], bench:[40,140,1], run5k:[1080,2400,-1], bioage:[25,55,-1], bodyfat:[8,35,-1], active:[0,420,1] };
function ss_score(it){ var s=SS_SCALE[it.key]; if(!s||it.value==null) return null; var pc=(it.value-s[0])/(s[1]-s[0])*100; if(s[2]<0) pc=100-pc; return Math.max(0,Math.min(100,Math.round(pc))); }
function ss_bar(pct, color){ pct=Math.max(0,Math.min(100,Math.round(pct))); return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:10px;"><tr><td width="'+pct+'%" style="background:'+color+';height:8px;font-size:0;line-height:8px;border-radius:5px 0 0 5px;">&nbsp;</td><td width="'+(100-pct)+'%" style="background:#eef2f6;height:8px;font-size:0;line-height:8px;border-radius:0 5px 5px 0;">&nbsp;</td></tr></table>'; }
var SS_TARGETS = { members_referred:{s:2,a:8,u:'referral'}, connections_made:{s:2,a:8,u:'connection'}, meetups_hosted:{s:1,a:4,u:'meet-up hosted'}, provider_checkins:{s:2,a:8,u:'provider visit'}, quests_completed:{s:1,a:2,u:'quest'}, events_attended:{s:1,a:4,u:'event'}, activities_logged:{s:8,a:24,u:'activity'}, challenges_completed:{s:2,a:4,u:'challenge'} };
function renderSundaySummary(name, d){
  var mu=d.meetups||{}, cn=d.connections||{}, grp=d.group||{};
  var rankings = d.rankings || [];
  var places = d.places || {};
  var tp = d.tier_progress || {};
  var curTier = String(d.tier||'member').toLowerCase();

  var tierName = curTier.charAt(0).toUpperCase()+curTier.slice(1);
  // v58: DARK FFP-brand layout (matches homepage + approved FFP-SUNDAY-SUMMARY mockup).
  // Email-safe: tables + inline styles, no icon fonts, no emojis (geometric arrows only).
  // v143: LIGHT brand palette (matches the wrap-up / welcome). white=primary ink (navy), soft=secondary, gold=readable yellow for text.
  var C = { accent:'#2ba8e0', yellow:'#FFCC00', gold:'#c17d1a', white:'#0d2b45', soft:'#5a7186', mut:'#8299ab', dim:'#8299ab', green:'#1a9d5a', cell:'#f4f8fc', line:'#e6eef6' };
  function ssEye(t){ return '<div style="font-size:11px;font-weight:800;letter-spacing:2.5px;text-transform:uppercase;color:'+C.accent+';">'+t+'</div>'; }
  function ssGraphRow(label, value, caption, pct){ pct=Math.max(0,Math.min(100,Math.round(pct||0))); return '<div style="padding:14px 0;border-bottom:1px solid rgba(43,168,224,.12);"><table role="presentation" width="100%"><tr><td style="font-size:14px;font-weight:800;color:'+C.white+';">'+label+'</td><td align="right" style="font-size:13px;color:'+C.soft+';">'+value+(caption?(', <span style="color:'+C.gold+';font-weight:800;">'+caption+'</span>'):'')+'</td></tr></table><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:8px;"><tr><td width="'+pct+'%" style="background:'+C.accent+';height:6px;font-size:0;line-height:6px;border-radius:4px 0 0 4px;">&nbsp;</td><td width="'+(100-pct)+'%" style="background:#e2e9f0;height:6px;font-size:0;line-height:6px;border-radius:0 4px 4px 0;">&nbsp;</td></tr></table></div>'; }
  function ssNudge(icon, title, body){ return '<table role="presentation" width="100%" style="border-bottom:1px solid rgba(43,168,224,.12);"><tr><td width="34" valign="top" style="padding:12px 0;"><div style="width:24px;height:24px;border-radius:50%;background:rgba(43,168,224,.16);color:'+C.accent+';text-align:center;line-height:24px;font-weight:900;font-size:13px;">'+icon+'</div></td><td valign="top" style="padding:12px 0 12px 10px;"><div style="font-size:13.5px;font-weight:800;color:'+C.white+';">'+title+'</div><div style="font-size:12.5px;color:'+C.soft+';line-height:1.5;margin-top:2px;">'+body+'</div></td></tr></table>'; }
  function ssRule(){ return '<div style="height:2px;background:rgba(43,168,224,.45);border-radius:2px;margin:12px 0 0;"></div>'; }
  function ssMetric(label, value, delta, dCol, last){
    return '<table role="presentation" width="100%"'+(last?'':' style="border-bottom:1px solid rgba(43,168,224,.16);"')+'><tr><td style="padding:16px 0;">'
      +'<table role="presentation" width="100%"><tr>'
      +'<td valign="top"><div style="font-size:15px;font-weight:800;color:'+C.white+';letter-spacing:.5px;text-transform:uppercase;">'+label+'</div>'
      +(delta?('<div style="font-size:12px;font-weight:800;color:'+(dCol||C.green)+';margin-top:5px;">'+delta+'</div>'):'')+'</td>'
      +'<td align="right" valign="top"><div style="font-size:30px;font-weight:900;color:'+C.white+';letter-spacing:-1px;line-height:1;">'+value+'</div></td>'
      +'</tr></table></td></tr></table>';
  }
  function ssRankRow(label, value, rankTxt, last){
    return '<table role="presentation" width="100%"'+(last?'':' style="border-bottom:1px solid rgba(43,168,224,.16);"')+'><tr><td style="padding:16px 0;">'
      +'<table role="presentation" width="100%"><tr>'
      +'<td valign="top"><div style="font-size:15px;font-weight:800;color:'+C.white+';letter-spacing:.5px;text-transform:uppercase;">'+label+'</div>'
      +'<div style="margin-top:7px;"><span style="background:rgba(43,168,224,.14);color:'+C.accent+';font-size:11px;font-weight:800;padding:4px 10px;border-radius:100px;">'+rankTxt+'</span></div></td>'
      +'<td align="right" valign="top"><div style="font-size:30px;font-weight:900;color:'+C.white+';letter-spacing:-1px;line-height:1;">'+value+'</div></td>'
      +'</tr></table></td></tr></table>';
  }
  function ssBarDark(pct){ pct=Math.max(0,Math.min(100,Math.round(pct))); return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:12px;"><tr><td width="'+pct+'%" style="background:'+C.yellow+';height:8px;font-size:0;line-height:8px;border-radius:5px 0 0 5px;">&nbsp;</td><td width="'+(100-pct)+'%" style="background:#e2e9f0;height:8px;font-size:0;line-height:8px;border-radius:0 5px 5px 0;">&nbsp;</td></tr></table>'; }

  // ---- MY FITNESS STATS — real per-stat rank (City/Gender/Age cohorts pending a ranking-data build) ----
  var fitHtml;
  if (rankings.length >= 1) {
    var fr = rankings.map(function(r){
      if (r.missing) {   // not logged yet → prompt them to add it (drives usage)
        return ssGraphRow(r.label, '<a href="https://app.findfitpeople.com/passport" style="color:'+C.accent+';text-decoration:none;font-weight:800;">+ Add yours &#8250;</a>', '', 0);
      }
      var pct = (r.total>0) ? Math.round((r.total - r.rank + 1)/r.total*100) : 60;
      var cap = (r.total>=3) ? ('top '+Math.max(1,Math.round(r.rank/r.total*100))+'%'+(grp.city?(' in '+grp.city):'')) : 'personal best';
      return ssGraphRow(r.label, r.display, cap, pct);
    }).join('');
    fitHtml = '<tr><td style="padding:28px 30px 0;">'+ssEye('My fitness stats')+'<div style="font-size:12px;color:'+C.dim+';margin:11px 0 0;font-weight:700;">how you rank'+(grp.city?(' in '+grp.city):' in the community')+'</div>'+ssRule()+'</td></tr>'
      +'<tr><td style="padding:0 30px;">'+fr+'</td></tr>';
  } else {
    fitHtml = '<tr><td style="padding:28px 30px 0;">'+ssEye('My fitness stats')+ssRule()
      +'<table role="presentation" width="100%" style="background:'+C.cell+';border:1px solid '+C.line+';border-radius:14px;margin-top:14px;"><tr><td style="padding:18px 20px;font-size:13px;color:'+C.soft+';line-height:1.6;">Add your numbers — VO2, bench, 5km, body fat — to see how you rank in the FFP community. <a href="https://app.findfitpeople.com/passport" style="color:'+C.accent+';font-weight:700;text-decoration:none;">Update your records</a></td></tr></table></td></tr>';
  }

  // ---- YOUR PASSPORT — real places / people / activity (weekly deltas where we have them) ----
  var meetTotal = (mu.hosted||0)+(mu.joined||0);
  var pv = ''
    + ssMetric('Places visited', (places.venues_total||0), ((places.venues_new||0)>0?('&#9650; +'+places.venues_new+' this week'):''), C.green)
    + ssMetric('Cities', (places.cities_total||0), ((places.cities_new||0)>0?('&#9650; +'+places.cities_new+' this week'):''), C.green)
    + ssMetric('Connections made', (cn.total||0), ((cn.new_this_week||0)>0?('&#9650; +'+cn.new_this_week+' this week'):''), C.green)
    + ssMetric('Meet-ups', meetTotal, '')
    + ssMetric('Activities logged', (tp.activities_logged||0), 'last 30 days', C.dim, true);
  var worldHtml = '<tr><td style="padding:26px 30px 0;">'+ssEye('Your passport')+'<div style="font-size:12px;color:'+C.dim+';margin:11px 0 0;font-weight:700;">places, people &amp; activity</div>'+ssRule()+'</td></tr>'
    +'<tr><td style="padding:0 30px;">'+pv+'</td></tr>';

  // ---- PASSPORT STATUS — tier progress toward the next tier ----
  var statusHtml;
  var nextTier = curTier==='member' ? 'Supporter' : (curTier==='supporter' ? 'Ambassador' : null);
  if (nextTier) {
    var goal = nextTier==='Ambassador' ? 'a' : 's';
    var met=0, closest=[];
    Object.keys(SS_TARGETS).forEach(function(k){ var tgt=SS_TARGETS[k][goal], have=tp[k]||0; if(have>=tgt) met++; else { var rem=tgt-have; closest.push({rem:rem, txt:rem+' more '+SS_TARGETS[k].u+(rem>1?'s':'')}); } });
    closest.sort(function(a,b){ return a.rem-b.rem; });
    var pct = Math.min(100, Math.round(met/4*100));
    statusHtml = '<tr><td style="padding:26px 30px 0;">'+ssEye('Passport status')+ssRule()
      + '<table role="presentation" width="100%" style="background:'+C.cell+';border:1px solid '+C.line+';border-radius:14px;margin-top:14px;"><tr><td style="padding:16px 18px;">'
      + '<table role="presentation" width="100%"><tr><td style="font-size:15px;color:'+C.white+';font-weight:800;">'+tierName+'</td><td align="right" style="font-size:12px;color:'+C.mut+';font-weight:600;">'+met+' of 4 toward '+nextTier+'</td></tr></table>'
      + ssBarDark(pct)
      + (closest.length ? '<div style="font-size:12px;color:'+C.soft+';margin-top:12px;line-height:1.5;">Closest to '+nextTier+': <strong style="color:'+C.white+';">'+closest.slice(0,2).map(function(c){return c.txt;}).join(', ')+'</strong></div>' : '<div style="font-size:12px;color:'+C.green+';font-weight:700;margin-top:12px;">Every section is at '+nextTier+' level — you are there.</div>')
      + '</td></tr></table></td></tr>';
  } else {
    statusHtml = '<tr><td style="padding:26px 30px 0;">'+ssEye('Passport status')+ssRule()
      + '<table role="presentation" width="100%" style="background:'+C.cell+';border:1px solid '+C.line+';border-radius:14px;margin-top:14px;"><tr><td style="padding:16px 18px;font-size:13px;color:'+C.soft+';line-height:1.6;"><strong style="color:'+C.white+';">Ambassador</strong> — the top tier. Keep your sections active over the next 30 days to hold your status and your 20% referral rewards.</td></tr></table></td></tr>';
  }

  // ---- NEW redesigned, graph-led sections (flat — no boxes, no pills) ----
  var wdArr = d.week_days || [0,0,0,0,0,0,0];
  var wdMax = Math.max.apply(null, wdArr.concat([1]));
  var dayLbls = ['M','T','W','T','F','S','S'];
  var bars = wdArr.map(function(n){ var h = n>0 ? Math.round(14 + (n/wdMax)*52) : 8; var col = n>0 ? C.yellow : '#e2e9f0'; return '<td style="text-align:center;vertical-align:bottom;"><div style="margin:0 auto;width:58%;height:'+h+'px;background:'+col+';border-radius:4px 4px 0 0;font-size:0;line-height:'+h+'px;">&nbsp;</div></td>'; }).join('');
  var dlbls = dayLbls.map(function(x){ return '<td style="text-align:center;padding-top:6px;font-size:10px;color:'+C.dim+';font-weight:700;">'+x+'</td>'; }).join('');
  var graphHtml = '<tr><td style="padding:28px 30px 0;">'+ssEye('Your week in motion')+ssRule()
    +'<table role="presentation" width="100%" style="margin-top:16px;"><tr style="vertical-align:bottom;">'+bars+'</tr>'
    +'<tr><td colspan="7" style="height:1px;background:rgba(43,168,224,.16);"></td></tr><tr>'+dlbls+'</tr></table>'
    +'<div style="font-size:12.5px;color:'+C.soft+';margin-top:12px;">'+(d.active_days||0)+' active day'+((d.active_days===1)?'':'s')+' this week.</div></td></tr>';

  var nutriHtml = '';
  if (d.nutrition && d.nutrition.days_logged) {
    nutriHtml = '<tr><td style="padding:26px 30px 0;">'+ssEye('Nutrition')+ssRule()
      + ssMetric('Avg daily calories', (d.nutrition.avg_kcal||0), '', C.dim)
      + ssMetric('Days logged', (d.nutrition.days_logged||0)+' / 7', '', C.dim, true)+'</td></tr>';
  }
  var wearHtml = '';
  if (d.wearable && (d.wearable.avg_recovery!=null || d.wearable.avg_strain!=null)) {
    wearHtml = '<tr><td style="padding:26px 30px 0;">'+ssEye('Recovery (WHOOP)')+ssRule()
      + (d.wearable.avg_recovery!=null ? ssMetric('Avg recovery', d.wearable.avg_recovery+'%', '', C.dim, (d.wearable.avg_strain==null)) : '')
      + (d.wearable.avg_strain!=null ? ssMetric('Avg strain', d.wearable.avg_strain, '', C.dim, true) : '')+'</td></tr>';
  }
  var mileBanner = '';
  if (d.milestone && d.milestone.title) {
    mileBanner = '<tr><td style="padding:20px 30px 0;text-align:center;"><div style="font-size:13px;color:'+C.gold+';font-weight:800;">&#127941; '+d.milestone.title+'</div>'+(d.milestone.body?('<div style="font-size:12px;color:'+C.soft+';margin-top:3px;">'+d.milestone.body+'</div>'):'')+'</td></tr>';
  }
  var cTotal = cn.total||0, cNew = cn.new_this_week||0;
  var connectBody = (cTotal? ('You’ve made '+cTotal+' connection'+(cTotal===1?'':'s')+(cNew?(' (+'+cNew+' this week)'):'')+'. ') : 'People who train where you do are on FFP. ')+'<a href="https://app.findfitpeople.com/passport" style="color:'+C.accent+';text-decoration:none;font-weight:700;">Find your crew &#8250;</a>';
  var engageBody = (meetTotal? ('You joined '+meetTotal+' meet-up'+(meetTotal===1?'':'s')+' — keep it going. ') : 'Train with people near you this week. ')+'<a href="https://app.findfitpeople.com/passport" style="color:'+C.accent+';text-decoration:none;font-weight:700;">Find a meet-up &#8250;</a>';
  var ad = d.active_days||0;
  var trackBody = 'You logged '+ad+' of 7 days'+(ad>=5?' — strong week! ':' — log today to build your streak. ')+'<a href="https://app.findfitpeople.com/passport" style="color:'+C.accent+';text-decoration:none;font-weight:700;">Log an activity &#8250;</a>';
  var nudgesHtml = '<tr><td style="padding:28px 30px 0;">'+ssEye('Keep building')+ssRule()+'<div style="margin-top:6px;">'+ssNudge('&#8599;','Connect',connectBody)+ssNudge('&#9678;','Engage',engageBody)+ssNudge('&#10003;','Track',trackBody)+'</div></td></tr>';

  var nextTier2 = curTier==='member' ? 'Supporter' : (curTier==='supporter' ? 'Ambassador' : null);
  var statusFlat;
  if (nextTier2) {
    var goal2 = nextTier2==='Ambassador' ? 'a' : 's';
    var met2=0, closest2=[];
    Object.keys(SS_TARGETS).forEach(function(k){ var tgt=SS_TARGETS[k][goal2], have=tp[k]||0; if(have>=tgt) met2++; else { var rem=tgt-have; closest2.push({rem:rem, txt:rem+' more '+SS_TARGETS[k].u+(rem>1?'s':'')}); } });
    closest2.sort(function(a,b){ return a.rem-b.rem; });
    statusFlat = '<tr><td style="padding:28px 30px 0;">'+ssEye('Passport status')+ssRule()
      + '<table role="presentation" width="100%" style="margin-top:14px;"><tr><td style="font-size:14px;color:'+C.white+';font-weight:800;">'+tierName+'</td><td align="right" style="font-size:12px;color:'+C.mut+';">'+met2+' of 4 toward '+nextTier2+'</td></tr></table>'
      + ssBarDark(Math.min(100, Math.round(met2/4*100)))
      + (closest2.length ? '<div style="font-size:12px;color:'+C.soft+';margin-top:10px;line-height:1.5;">Closest: <strong style="color:'+C.white+';">'+closest2.slice(0,2).map(function(c){return c.txt;}).join(', ')+'</strong></div>' : '<div style="font-size:12px;color:'+C.green+';font-weight:700;margin-top:10px;">You’re at '+nextTier2+' level — you are there.</div>')+'</td></tr>';
  } else {
    statusFlat = '<tr><td style="padding:28px 30px 0;">'+ssEye('Passport status')+ssRule()
      + '<div style="font-size:13px;color:'+C.soft+';line-height:1.6;margin-top:12px;"><strong style="color:'+C.white+';">Ambassador</strong> — the top tier. Keep your sections active to hold your status and your 20% referral rewards.</div></td></tr>';
  }

  // ---- NEAR YOU — real people to connect with + meet-ups to join (v142; hides if none) ----
  var opp = d.opportunities || {};
  var oMatches = Array.isArray(opp.matches) ? opp.matches : [];
  var oMeetups = Array.isArray(opp.meetups) ? opp.meetups : [];
  function ssMeetWhen(iso){ try { var dt=new Date(iso); return dt.toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short',timeZone:'Asia/Dubai'})+', '+dt.toLocaleTimeString('en-GB',{hour:'numeric',minute:'2-digit',hour12:true,timeZone:'Asia/Dubai'}); } catch(e){ return ''; } }
  var oppHtml = '';
  if (oMatches.length || oMeetups.length) {
    var oppRows = '';
    if (oMatches.length) {
      oppRows += '<div style="font-size:12px;color:'+C.dim+';margin:16px 0 4px;font-weight:700;">People to connect with</div>';
      oppRows += oMatches.map(function(mm){
        var sub=[mm.sport, mm.city].filter(Boolean).join(', ');
        var av = mm.photo_url ? ('<img src="'+escapeHtml(mm.photo_url)+'" width="34" height="34" style="width:34px;height:34px;border-radius:50%;display:block;border:0;object-fit:cover;">') : ('<div style="width:34px;height:34px;border-radius:50%;background:rgba(43,168,224,.16);color:'+C.accent+';text-align:center;line-height:34px;font-weight:800;">'+escapeHtml(String(mm.name||'M').charAt(0))+'</div>');
        return '<table role="presentation" width="100%" style="border-bottom:1px solid rgba(43,168,224,.12);"><tr><td width="44" valign="middle" style="padding:11px 0;">'+av+'</td><td valign="middle" style="padding:11px 0 11px 10px;"><div style="font-size:13.5px;font-weight:800;color:'+C.white+';">'+escapeHtml(mm.name||'Member')+'</div>'+(sub?('<div style="font-size:12px;color:'+C.soft+';margin-top:1px;">'+sub+'</div>'):'')+'</td><td align="right" valign="middle"><a href="https://app.findfitpeople.com/passport#connections" style="color:'+C.accent+';text-decoration:none;font-weight:800;font-size:12.5px;white-space:nowrap;">Connect &#8250;</a></td></tr></table>';
      }).join('');
    }
    if (oMeetups.length) {
      oppRows += '<div style="font-size:12px;color:'+C.dim+';margin:18px 0 4px;font-weight:700;">Meet-ups near you</div>';
      oppRows += oMeetups.map(function(mu){
        var sub=[ssMeetWhen(mu.meets_at), (mu.city||mu.venue)].filter(Boolean).join(', ');
        return '<table role="presentation" width="100%" style="border-bottom:1px solid rgba(43,168,224,.12);"><tr><td width="44" valign="middle" style="padding:11px 0;"><div style="width:34px;height:34px;border-radius:9px;background:rgba(255,204,0,.14);color:'+C.yellow+';text-align:center;line-height:34px;font-weight:800;">&#9650;</div></td><td valign="middle" style="padding:11px 0 11px 10px;"><div style="font-size:13.5px;font-weight:800;color:'+C.white+';">'+escapeHtml(mu.title||'Meet-up')+'</div>'+(sub?('<div style="font-size:12px;color:'+C.soft+';margin-top:1px;">'+sub+'</div>'):'')+'</td><td align="right" valign="middle"><a href="https://app.findfitpeople.com/passport#panel-meetups" style="color:'+C.accent+';text-decoration:none;font-weight:800;font-size:12.5px;white-space:nowrap;">View &#8250;</a></td></tr></table>';
      }).join('');
    }
    oppHtml = '<tr><td style="padding:28px 30px 0;">'+ssEye('Near you this week')+'<div style="font-size:12px;color:'+C.dim+';margin:11px 0 0;font-weight:700;">people to meet &amp; meet-ups to join</div>'+ssRule()+oppRows+'</td></tr>';
  }

  var didStuff = rankings.length || (places.venues_new||0) || (places.cities_new||0) || (cn.new_this_week||0) || meetTotal || (tp.activities_logged||0);
  var greet = (didStuff ? ('Well done, '+name) : ('Hey, '+name)) + '.';
  var sub = didStuff
    ? 'Here is your week — your fitness, your world, and your status.'
    : 'A fresh week starts today — get moving, connect with people, and climb your passport.';

  return ''
  +'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#dfe6ed;"><tr><td align="center" style="padding:18px 10px;">'
  +'<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:6px;overflow:hidden;font-family:Montserrat,Arial,sans-serif;">'
  +'<tr><td style="padding:0;"><div style="background-color:#0d2b45;background-image:linear-gradient(135deg,#2ba8e0 0%,#0d2b45 62%);padding:28px 30px 26px;"><img src="https://kxzyuofecmtymablnmak.supabase.co/storage/v1/object/public/site-images/ffp-logo-white.png" alt="Find Fit People" width="106" style="display:block;border:0;height:auto;"><div style="font-size:13px;font-weight:600;letter-spacing:.6px;color:#ffffff;margin:12px 0 16px;">Your Active Lifestyle Community</div><div style="font-size:12px;font-weight:800;letter-spacing:1.6px;color:#bfe2f5;text-transform:uppercase;">Sunday Summary, '+ss_date(d.week_start)+' &ndash; '+ss_date(d.week_end)+'</div><div style="font-size:28px;font-weight:900;color:#ffffff;margin-top:8px;line-height:1.08;letter-spacing:-.5px;">'+greet+'</div><div style="font-size:14.5px;color:#dff0fb;line-height:1.55;margin-top:7px;">'+sub+'</div></div></td></tr>'
  + mileBanner
  + (d.coach_note ? '<tr><td style="padding:20px 30px 0;"><div style="background:#eef4f9;border-left:4px solid '+C.accent+';border-radius:0 12px 12px 0;padding:14px 16px;"><div style="font-size:10.5px;color:'+C.gold+';letter-spacing:1.5px;text-transform:uppercase;font-weight:800;">Grant&#39;s note</div><div style="font-size:14px;color:'+C.white+';line-height:1.65;margin-top:7px;font-style:italic;">'+d.coach_note+'</div></div></td></tr>' : '')
  + worldHtml
  + graphHtml
  + nutriHtml
  + wearHtml
  + fitHtml
  + oppHtml
  + nudgesHtml
  + statusFlat
  +'<tr><td style="padding:28px 30px 24px;text-align:center;"><a href="https://app.findfitpeople.com/passport" style="display:inline-block;background:#FFCC00;color:#082335;text-decoration:none;font-size:15px;font-weight:900;padding:14px 34px;border-radius:12px;letter-spacing:.2px;">Open your Passport</a></td></tr>'
  +'<tr><td style="padding:0;"><div style="background-color:#0d2b45;background-image:linear-gradient(135deg,#12659a,#0d2b45);padding:22px 26px;text-align:center;"><div style="font-size:19px;font-weight:900;color:#ffffff;letter-spacing:-.3px;">Find Fit People.</div></div></td></tr>'
  +'<tr><td style="padding:0;"><div style="background:#e3ebf2;padding:16px 26px;text-align:center;font-size:11px;color:#7a8ea0;">Find Fit People, <a href="https://findfitpeople.com" style="color:#2ba8e0;text-decoration:none;">findfitpeople.com</a></div></td></tr>'
  +'</table></td></tr></table>';
}
// Cron endpoint (Vercel Cron sends Authorization: Bearer ${CRON_SECRET}). Also accepts ?secret= for manual test runs.
app.get('/api/cron/sunday-summary', async (req, res) => {
  if (!(await cronAuthed(req))) return res.status(401).json({ error: 'unauthorized' });
  // ?only=<member_id OR email> → send to just that one member (SAFE TEST: doesn't email everyone)
  var only = (req.query.only || '').trim();
  var force = req.query.force === '1' || req.query.force === 'true';   // manual "send to everyone now", any day
  // Cron runs daily but only SENDS on Sunday (UTC). ?only=<member> (one) or ?force=1 (all) bypass the day gate.
  if (!only && !force && new Date().getUTCDay() !== 0) return res.json({ success: true, skipped: 'not Sunday', sent: 0 });
  try {
    var qy = supabase.from('members').select('id, full_name, given_names, email, preferences, tier');
    if (only) {
      var _p = only.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
      var _em = _p.filter(function (s) { return s.indexOf('@') > -1; });
      var _id = _p.filter(function (s) { return s.indexOf('@') === -1; });
      qy = (_em.length && !_id.length) ? qy.in('email', _em) : ((_id.length && !_em.length) ? qy.in('id', _id) : qy.in('email', _em));
    } else {
      // MEMBERS ONLY — real passport members. grant@ is a member so he's included; admin@findfitpeople
      // (super_admin) and providers are system/partner accounts and are NOT emailed the member digest.
      qy = qy.eq('role', 'member').eq('status', 'active').eq('profile_complete', true);
    }
    var { data: members, error } = await qy;
    if (error) throw error;
    var sent = 0, skipped = 0;
    for (var i = 0; i < (members || []).length; i++) {
      var m = members[i];
      if (!m.email) { skipped++; continue; }
      var prefs = m.preferences || {};
      // v139: weekly summary is NOT opt-out — every eligible member gets it; leaving the platform is the only opt-out.
      var dg = await supabase.rpc('member_weekly_digest', { p_me: m.id });
      if (dg.error || !dg.data) { skipped++; continue; }
      var d = dg.data;
      var rk = await supabase.rpc('member_stat_rankings', { p_me: m.id });
      d.rankings = (rk && !rk.error && rk.data) ? rk.data : [];
      var pl = await supabase.rpc('member_places', { p_me: m.id });
      d.places = (pl && !pl.error && pl.data) ? pl.data : {};
      var tprog = await supabase.rpc('member_tier_progress', { p_me: m.id });
      d.tier_progress = (tprog && !tprog.error && tprog.data) ? tprog.data : {};
      d.tier = m.tier || 'member';
      var opp = await supabase.rpc('member_weekly_opportunities', { p_me: m.id });   // v142: people to connect + meet-ups near you
      d.opportunities = (opp && !opp.error && opp.data) ? opp.data : {};
      // --- v126 enrich for the redesigned email (all defensive; each section hides if its data is absent) ---
      var _ws = d.week_start ? new Date(d.week_start) : new Date(Date.now() - 6 * 864e5);
      var _we = d.week_end ? new Date(new Date(d.week_end).getTime() + 864e5) : new Date(Date.now() + 864e5);
      d.week_days = [0, 0, 0, 0, 0, 0, 0];
      try {
        var _al = await supabase.from('activity_logs').select('logged_at').eq('member_id', m.id).gte('logged_at', _ws.toISOString()).lt('logged_at', _we.toISOString());
        (_al.data || []).forEach(function (r) { var dt = new Date(r.logged_at); d.week_days[(dt.getUTCDay() + 6) % 7]++; });
      } catch (e) {}
      d.active_days = d.week_days.filter(function (n) { return n > 0; }).length;
      d.nutrition = null;
      try {
        var _fl = await supabase.from('food_logs').select('logged_at, calories').eq('member_id', m.id).gte('logged_at', _ws.toISOString()).lt('logged_at', _we.toISOString());
        var _fr = _fl.data || [];
        if (_fr.length) { var _dd = {}, _tot = 0; _fr.forEach(function (r) { _tot += Number(r.calories || 0); _dd[String(r.logged_at).slice(0, 10)] = 1; }); var _nd = Object.keys(_dd).length; d.nutrition = { days_logged: _nd, avg_kcal: _nd ? Math.round(_tot / _nd) : 0 }; }
      } catch (e) {}
      d.wearable = null;
      try {
        var _wd = await supabase.from('member_wearable_daily').select('recovery_pct, strain').eq('member_id', m.id).gte('day', _ws.toISOString().slice(0, 10)).lte('day', _we.toISOString().slice(0, 10));
        var _rs = (_wd.data || []).filter(function (r) { return r.recovery_pct != null; }), _st = (_wd.data || []).filter(function (r) { return r.strain != null; });
        if (_rs.length || _st.length) d.wearable = {
          avg_recovery: _rs.length ? Math.round(_rs.reduce(function (a, r) { return a + Number(r.recovery_pct); }, 0) / _rs.length) : null,
          avg_strain: _st.length ? (Math.round(_st.reduce(function (a, r) { return a + Number(r.strain); }, 0) / _st.length * 10) / 10) : null
        };
      } catch (e) {}
      d.milestone = null;
      try {
        var _msq = await supabase.from('member_milestones').select('title, body, achieved_at').eq('member_id', m.id).gte('achieved_at', _ws.toISOString()).order('achieved_at', { ascending: false }).limit(1);
        if (_msq.data && _msq.data.length) d.milestone = _msq.data[0];
      } catch (e) {}
      // Grant's coaching note — one short, specific, encouraging line built from THIS member's week (Haiku, cheap).
      d.coach_note = '';
      try {
        if (ANTHROPIC_KEY) {
          var firstNm = String(m.given_names || m.full_name || 'there').split(' ')[0];
          // Coach memory — refresh + read this member's living profile so the note is personal (recovery, cadence, what they love).
          var _cp = null; try { _cp = await computeCoachProfile(m.id); } catch (e) {}
          var _cpCtx = _cp ? (' Your memory of them: ' + (_cp.summary || '') + ' Facts(JSON): ' + JSON.stringify(_cp.facts || {}).slice(0, 400)) : '';
          var csys = 'You are Grant from FFP, a warm, encouraging fitness coach. Write ONE short coaching note (max 2 sentences, ~35 words, NO emojis) about this member\'s past week. Use what you remember about them, reference a real number, celebrate a win, and give ONE concrete suggestion for next week. Speak directly to them as "you".';
          var cusr = 'Member first name: ' + firstNm + '. This week — meetups hosted ' + ((d.meetups && d.meetups.hosted) || 0) + ', joined ' + ((d.meetups && d.meetups.joined) || 0) + '; new connections ' + ((d.connections && d.connections.new_this_week) || 0) + '; new venues ' + ((d.places && d.places.venues_new) || 0) + ', new cities ' + ((d.places && d.places.cities_new) || 0) + '; tier ' + (d.tier || 'member') + '. Fitness rankings (JSON): ' + JSON.stringify(d.rankings || []).slice(0, 600) + '.' + _cpCtx;
          var cr = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': ANTHROPIC_KEY, 'anthropic-version': '2023-06-01' }, signal: AbortSignal.timeout(25000), body: JSON.stringify({ model: WORKOUT_MODEL, max_tokens: 120, system: csys, messages: [{ role: 'user', content: cusr }] }) });
          var cj = await cr.json();
          if (cr.ok) { d.coach_note = ((cj.content || []).map(function (b) { return b.text || ''; }).join('')).trim(); }
        }
      } catch (e) {}
      // Everyone gets the Sunday Summary — inactive members get a nudge (handled in the render), not a skip.
      var first = String(m.given_names || m.full_name || 'there').split(' ')[0];
      try {
        await mailer.sendMail({
          from: MAIL_FROM,
          to: m.email,
          subject: 'Your FFP Sunday Summary — week to ' + new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
          html: renderSundaySummary(first, d)
        });
        sent++;
      } catch (e) { skipped++; }
    }
    res.json({ success: true, sent: sent, skipped: skipped, total: (members || []).length });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// --- v136: world-class monthly wrap-up email builder (self-contained full-width doc, email-safe:
//     tables for all horizontal layout, div-width bars, QuickChart doughnut for the pie — Gmail strips SVG).
//     Coach AL (Connect/Commend/Recommend), activity pie, Connect+Engage, You-vs-Connections,
//     Fit-People-for-you matches, June-vs-May, How-you-compare cohort. "Find Fit People" motif woven through.
function ffpWrapupEmail(o) {
  var d = o.d || {}, esc = o.esc, fmtT = o.fmtT, first = o.first, mon = o.monName, nxt = o.nextName;
  var app = o.appUrl, hero = o.heroImg, days = o.daysInMonth || 30;
  var ba = Array.isArray(d.by_activity) ? d.by_activity : [];
  var palette = ['#2ba8e0', '#4ade80', '#f5a623', '#8b7cf0', '#ef4444', '#c3d0dc'];
  // ---------- activity doughnut (QuickChart) + HTML legend ----------
  var top = ba.slice(0, 5), rest = ba.slice(5).reduce(function (s, a) { return s + (a.count || 0); }, 0);
  var pLab = top.map(function (a) { return a.activity; }), pDat = top.map(function (a) { return a.count; });
  var pCol = palette.slice(0, top.length);
  if (rest > 0) { pLab.push('Other'); pDat.push(rest); pCol.push('#c3d0dc'); }
  var pTot = pDat.reduce(function (s, n) { return s + n; }, 0) || 1;
  var chart = { type: 'doughnut', data: { labels: pLab, datasets: [{ data: pDat, backgroundColor: pCol, borderWidth: 0 }] }, options: { cutout: '62%', plugins: { legend: { display: false } } } };
  var pieUrl = 'https://quickchart.io/chart?v=4&w=260&h=260&bkg=%23ffffff&c=' + encodeURIComponent(JSON.stringify(chart));
  var legend = pLab.map(function (l, i) { return '<tr><td style="padding:3px 0;font-size:13px;color:#33475b;"><span style="display:inline-block;width:11px;height:11px;border-radius:3px;background:' + pCol[i] + ';"></span>&nbsp;&nbsp;' + esc(l) + '</td><td style="padding:3px 0;font-size:13px;color:#5a7186;text-align:right;">' + Math.round(pDat[i] / pTot * 100) + '%</td></tr>'; }).join('');
  // ---------- Coach AL: connect / commend / recommend ----------
  var shone = [];
  if (top.length) { var t0 = top[0]; shone.push('<b>Your ' + esc(t0.activity) + ' was the engine.</b> ' + t0.count + ' session' + (t0.count === 1 ? '' : 's') + (t0.km > 0 ? (', ' + t0.km + ' km') : '') + ' this month.'); }
  if ((d.active_days || 0) >= 8) shone.push('<b>You showed up ' + d.active_days + ' of ' + days + ' days.</b> Consistency like that beats any single big session.');
  var ppl = Array.isArray(d.partners) ? d.partners : [];
  if (ppl.length) shone.push('<b>You surrounded yourself with good people.</b> Training with ' + ppl.slice(0, 2).map(esc).join(' and ') + ' is what makes it last.');
  shone = shone.slice(0, 3);
  var build = [];
  build.push('<b>Add 1&ndash;2 strength sessions a week.</b> It protects all that work and keeps you injury-free.');
  build.push('<b>Take two real rest days.</b> Recovery is training too.');
  if ((d.food_days || 0) > 0) build.push('<b>Stretch your food log past ' + d.food_days + ' days.</b> That’s where you’ll spot what fuels your best sessions.');
  build.push('<b>Grow your circle.</b> Host a ' + nxt + ' meet-up or join one — the people around you keep you coming back.');
  build = build.slice(0, 3);
  var liList = function (arr, dot) { return arr.map(function (x) { return '<div style="font-size:13.5px;color:#33475b;line-height:1.5;margin-bottom:9px;">' + x + '</div>'; }).join(''); };
  var coach = '<div style="margin:20px 20px 6px;background:#ffffff;border:1px solid #e4ecf3;border-left:5px solid #2ba8e0;border-radius:14px;padding:18px;">'
    + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>'
    + '<td width="46" style="vertical-align:middle;"><div style="width:46px;height:46px;border-radius:50%;background:#173a5a;color:#ffffff;text-align:center;line-height:46px;font-weight:900;font-size:16px;">CG</div></td>'
    + '<td style="padding-left:12px;vertical-align:middle;"><div style="font-size:15px;font-weight:900;color:#0d2b45;">Coach AL</div><div style="font-size:11px;color:#5a7186;">Your FFP coach, a note for ' + nxt + '</div></td>'
    + '</tr></table>'
    + '<div style="font-size:14px;line-height:1.6;color:#33475b;margin-top:14px;">' + esc(first) + ' — I’ve watched your ' + mon + ' unfold and it’s a real shift. You went from ticking over to showing up almost every day, and the best part? You didn’t do it alone.</div>'
    + (shone.length ? ('<div style="font-size:11px;font-weight:800;color:#1a9d5a;text-transform:uppercase;letter-spacing:.5px;margin:15px 0 8px;">&#10003; Where you shone</div>' + liList(shone)) : '')
    + '<div style="font-size:11px;font-weight:800;color:#c17d1a;text-transform:uppercase;letter-spacing:.5px;margin:15px 0 8px;">&#9650; Where we build next</div>' + liList(build)
    + '<div style="font-size:13.5px;line-height:1.55;color:#33475b;margin-top:6px;">Do those and ' + nxt + ' won’t just match ' + mon + ' — it’ll be your strongest yet. That’s what we’re here for: helping you <b>find fit people</b> and become one. I’m with you. &#128170;</div>'
    + '</div>';
  // ===== FULL-BLEED BANDS (no per-section cards) — headers + dividers, alternating light/white/navy =====
  var hdD = function (t, sub) { return '<div style="font-size:12px;font-weight:900;letter-spacing:.6px;color:#0d2b45;text-transform:uppercase;">' + t + (sub ? (' <span style="font-weight:600;color:#8299ab;font-size:11px;text-transform:none;letter-spacing:0;">' + sub + '</span>') : '') + '</div>'; };
  var rule = '<div style="height:1px;background:#e9eef3;margin:20px 0;"></div>';
  // ---------- WHITE band: activity doughnut + what you did ----------
  var bmax = ba.length ? ba[0].count : 1;
  var thick = [16, 13, 11, 10, 9, 9, 8, 8];
  var bars = ba.slice(0, 6).map(function (a, i) {
    var w = Math.max(6, Math.round((a.count / bmax) * 100));
    var bits = a.count + ', ' + (a.km > 0 ? (a.km + ' km') : fmtT(a.minutes));
    var h = thick[i] || 8;
    return '<div style="margin-bottom:12px;"><table role="presentation" width="100%"><tr><td style="font-size:13px;font-weight:800;color:#0d2b45;">' + esc(a.activity) + '</td><td style="font-size:12.5px;color:#5a7186;text-align:right;">' + bits + '</td></tr></table>'
      + '<div style="height:' + h + 'px;border-radius:8px;background:#eef2f6;margin-top:4px;"><div style="height:' + h + 'px;border-radius:8px;width:' + w + '%;background:' + palette[i % palette.length] + ';background-image:repeating-linear-gradient(45deg,rgba(255,255,255,0.22),rgba(255,255,255,0.22) 5px,rgba(255,255,255,0) 5px,rgba(255,255,255,0) 11px);"></div></div></div>';
  }).join('');
  var whiteMain = '<div style="background:#ffffff;padding:24px 26px;">'
    + hdD('Your month, by activity')
    + '<div style="height:12px;"></div>'
    + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>'
    + '<td width="150" style="vertical-align:middle;"><img src="' + pieUrl + '" width="130" height="130" style="display:block;border:0;width:130px;height:130px;" alt="Activity mix"></td>'
    + '<td style="vertical-align:middle;padding-left:8px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">' + legend + '</table></td>'
    + '</tr></table>'
    + rule
    + hdD('What you did') + '<div style="height:14px;"></div>' + bars
    + (ba.length > 6 ? ('<div style="font-size:12px;color:#8299ab;margin-top:2px;">+ ' + (ba.length - 6) + ' more activities</div>') : '')
    + '</div>';
  // ---------- NAVY band: connect + engage ----------
  var av = ppl.slice(0, 3).map(function (n, i) { var cc = ['#2ba8e0', '#8b7cf0', '#14b8a6'][i] || '#2ba8e0'; return '<td width="44"><div style="width:40px;height:40px;border-radius:50%;background:' + cc + ';color:#fff;text-align:center;line-height:40px;font-weight:800;border:2px solid #ffffff;box-shadow:0 1px 3px rgba(13,43,69,0.18);">' + esc(String(n).charAt(0)) + '</div></td>'; }).join('');
  var dstat = function (n, l, first) { return '<td width="33%" style="text-align:center;' + (first ? '' : 'border-left:1px solid #cfe0ee;') + '"><div style="font-size:23px;font-weight:900;color:#2ba8e0;">' + n + '</div><div style="font-size:11px;color:#5a7186;">' + l + '</div></td>'; };
  var ceBand = '<div style="background:#e9f4fc;background-image:linear-gradient(135deg,#f3faff,#dceffb);padding:24px 26px;">'
    + '<div style="font-size:12px;font-weight:900;letter-spacing:.6px;color:#0d2b45;text-transform:uppercase;">Connect + Engage</div>'
    + '<div style="font-size:12.5px;color:#3a5169;margin:6px 0 16px;">Real people, real places, good energy — this is how we <b style="color:#0d2b45;">find fit people</b>, together.</div>'
    + (ppl.length ? ('<table role="presentation" cellpadding="0" cellspacing="0" style="margin-bottom:18px;"><tr>' + av + '<td style="padding-left:10px;font-size:13.5px;color:#33475b;">You moved with ' + ppl.slice(0, 2).map(esc).join(' &amp; ') + (ppl.length > 2 ? (' and ' + (ppl.length - 2) + ' others') : '') + '.</td></tr></table>') : '')
    + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0">' + '<tr>' + dstat(d.meetups || 0, 'meet-ups', true) + dstat(d.new_connections || 0, 'new connections') + dstat(d.cities || 1, 'cities') + '</tr></table></div>';
  // ---------- WHITE band: you vs your connections ----------
  var connBand = '';
  var cn = d.connections;
  if (cn && Array.isArray(cn.board) && cn.conn_total >= 3) {
    var board = cn.board.slice();
    var five = board.slice(0, 5);
    if (!five.some(function (r) { return r.is_me; })) { var meRow = board.filter(function (r) { return r.is_me; })[0]; if (meRow) five[4] = meRow; }
    var mx = board[0] ? (board[0].sessions || 1) : 1;
    var rows = five.map(function (r, i) {
      var w = Math.max(4, Math.round((r.sessions / mx) * 100));
      return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:9px;"><tr>'
        + '<td width="18" style="font-size:12px;color:' + (r.is_me ? '#2ba8e0' : '#8299ab') + ';font-weight:' + (r.is_me ? '800' : '700') + ';">' + (i + 1) + '</td>'
        + '<td width="66" style="font-size:12.5px;' + (r.is_me ? 'font-weight:900;color:#2ba8e0;' : 'color:#33475b;') + '">' + esc(r.name) + '</td>'
        + '<td><div style="height:14px;border-radius:7px;background:#eef2f6;"><div style="height:14px;border-radius:7px;width:' + w + '%;background:' + (r.is_me ? '#2ba8e0' : '#c3d0dc') + ';background-image:repeating-linear-gradient(45deg,rgba(255,255,255,0.25),rgba(255,255,255,0.25) 5px,rgba(255,255,255,0) 5px,rgba(255,255,255,0) 11px);"></div></div></td>'
        + '<td width="28" style="text-align:right;font-size:12.5px;font-weight:' + (r.is_me ? '800' : '700') + ';' + (r.is_me ? 'color:#2ba8e0;' : '') + '">' + r.sessions + '</td>'
        + '</tr></table>';
    }).join('');
    connBand = '<div style="background:#ffffff;padding:24px 26px;">'
      + hdD('You vs your connections', ', sessions in ' + mon)
      + '<div style="font-size:12.5px;color:#3a5169;margin:7px 0 15px;">You’re <b style="color:#2ba8e0;">#' + cn.my_rank + ' of ' + cn.conn_total + '</b> — more active than ' + cn.pct_more + '% of your circle. Keep chasing the top. &#128064;</div>'
      + rows + '</div>';
  }
  // ---------- LIGHT band: fit people for you (matches) ----------
  var matchBand = '';
  if (Array.isArray(d.matches) && d.matches.length) {
    var mrows = d.matches.map(function (m) {
      var sp = Array.isArray(m.sports) ? m.sports.filter(Boolean) : [];
      var sub = sp.join(', ') + (m.city ? ((sp.length ? ', ' : '') + esc(m.city)) : '');
      var avatar = m.photo_url ? ('<img src="' + esc(m.photo_url) + '" width="42" height="42" style="width:42px;height:42px;border-radius:50%;display:block;border:0;object-fit:cover;" alt="">') : ('<div style="width:42px;height:42px;border-radius:50%;background:#14b8a6;color:#fff;text-align:center;line-height:42px;font-weight:800;">' + esc(String(m.name).charAt(0)) + '</div>');
      return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:12px;"><tr>'
        + '<td width="46">' + avatar + '</td>'
        + '<td style="padding-left:12px;vertical-align:middle;"><div style="font-size:13.5px;font-weight:800;color:#0d2b45;">' + esc(m.name) + ' <span style="background:#e7f0fb;color:#2ba8e0;font-size:11px;font-weight:800;padding:1px 8px;border-radius:9px;">' + m.pct + '% match</span></div><div style="font-size:11.5px;color:#5a7186;">' + sub + '</div></td>'
        + '<td width="86" style="text-align:right;vertical-align:middle;"><a href="' + app + '#connections" style="background:#2ba8e0;color:#fff;font-size:12px;font-weight:800;text-decoration:none;padding:8px 14px;border-radius:9px;">Connect</a></td>'
        + '</tr></table>';
    }).join('');
    matchBand = '<div style="background:#eef4f9;padding:24px 26px;">'
      + hdD('Fit people for you')
      + '<div style="font-size:12.5px;color:#3a5169;margin:7px 0 15px;">We found people near you who love what you love — your top matches this month.</div>' + mrows + '</div>';
  }
  // ---------- WHITE band: month vs month ----------
  var vsRow = function (label, prev, cur, delta, last) {
    return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0"' + (last ? '' : ' style="border-bottom:1px solid #eef2f6;"') + '><tr>'
      + '<td style="padding:9px 0;font-size:13.5px;color:#33475b;">' + label + '</td>'
      + '<td width="60" style="padding:9px 0;font-size:13.5px;color:#8299ab;text-align:right;">' + prev + '</td>'
      + '<td width="22" style="padding:9px 0;color:#c3d0dc;text-align:center;">&rarr;</td>'
      + '<td width="60" style="padding:9px 0;font-size:13.5px;font-weight:800;color:#0d2b45;text-align:right;">' + cur + '</td>'
      + '<td width="56" style="padding:9px 0;font-size:13.5px;font-weight:800;color:#1a9d5a;text-align:right;">' + delta + '</td>'
      + '</tr></table>';
  };
  var dAct = (d.activities || 0) - (d.prev_activities || 0);
  var dDays = (d.active_days || 0) - (d.prev_active_days || 0);
  var vsBand = '<div style="background:#ffffff;padding:24px 26px;">'
    + hdD(mon + ' vs ' + o.prevMonName)
    + '<div style="font-size:11px;color:#8299ab;margin:3px 0 8px;">how this month stacks up against last</div>'
    + vsRow('Activities', (d.prev_activities || 0), (d.activities || 0), (dAct > 0 ? ('+' + dAct) : (dAct === 0 ? '&mdash;' : dAct)))
    + vsRow('Distance', (d.prev_distance_km || 0) + ' km', (d.distance_km || 0) + ' km', ((d.distance_km || 0) > (d.prev_distance_km || 0) ? '&#9650;' : '&mdash;'))
    + vsRow('Moving time', fmtT(d.prev_minutes || 0), fmtT(d.minutes || 0), ((d.minutes || 0) > (d.prev_minutes || 0) ? '&#9650;' : '&mdash;'))
    + vsRow('Active days', (d.prev_active_days || 0), (d.active_days || 0), (dDays > 0 ? ('+' + dDays) : '&mdash;'), true)
    + '</div>';
  // ---------- LIGHT band: how you compare ----------
  var cmpBand = '';
  var c = d.compare;
  if (c) {
    var cmpGroup = function (title, avg, badge) {
      var scale = Math.max(c.my_sessions || 1, avg || 1);
      var yw = Math.max(4, Math.round((c.my_sessions / scale) * 100));
      var aw = Math.max(2, Math.round((avg / scale) * 100));
      return '<div style="margin-bottom:16px;">'
        + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:7px;"><tr><td style="font-size:12px;color:#5a7186;">' + title + '</td><td style="text-align:right;"><span style="background:#e7f7ee;color:#1a9d5a;font-weight:800;font-size:11px;padding:1px 9px;border-radius:10px;">Top ' + badge + '%</span></td></tr></table>'
        + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:6px;"><tr><td width="52" style="font-size:11px;font-weight:800;color:#0d2b45;">You</td><td><div style="height:12px;border-radius:6px;background:#e2e9f0;"><div style="height:12px;border-radius:6px;width:' + yw + '%;background:#2ba8e0;background-image:repeating-linear-gradient(45deg,rgba(255,255,255,0.25),rgba(255,255,255,0.25) 5px,rgba(255,255,255,0) 5px,rgba(255,255,255,0) 11px);"></div></div></td><td width="26" style="text-align:right;font-size:11px;font-weight:800;color:#0d2b45;">' + c.my_sessions + '</td></tr></table>'
        + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td width="52" style="font-size:11px;color:#8299ab;">Average</td><td><div style="height:12px;border-radius:6px;background:#e2e9f0;"><div style="height:12px;border-radius:6px;width:' + aw + '%;background:#c3d0dc;"></div></div></td><td width="26" style="text-align:right;font-size:11px;color:#8299ab;">' + avg + '</td></tr></table>'
        + '</div>';
    };
    cmpBand = '<div style="background:#eef4f9;padding:24px 26px;">'
      + hdD('How you compare', ', sessions / month') + '<div style="height:14px;"></div>'
      + cmpGroup('All FFP members', c.all_avg, c.all_top)
      + (c.gender_label ? cmpGroup(c.gender_label, c.gender_avg, c.gender_top) : '')
      + '</div>';
  }
  // ---------- WHITE band: CTA ----------
  var ctaBand = '<div style="background:#ffffff;padding:26px;text-align:center;"><a href="' + app + '" style="display:inline-block;background:#FFCC00;color:#082335;font-weight:900;font-size:15px;text-decoration:none;padding:14px 32px;border-radius:12px;">Open your Passport</a></div>';
  // ---------- WHITE band: Find Fit People signoff (blue type, no dark slab) ----------
  var signBand = '<div style="background:#ffffff;padding:2px 26px 26px;text-align:center;">'
    + '<div style="font-size:21px;font-weight:900;color:#2ba8e0;letter-spacing:-.3px;">Find Fit People.</div>'
    + '</div>';
  // ---------- LIGHT band: feedback ----------
  var fbBand = '<div style="background:#eef4f9;padding:22px 26px;text-align:center;"><div style="font-size:13.5px;color:#3a5169;line-height:1.55;"><b style="color:#0d2b45;">Help Coach AL help you.</b> What do you love, what’s missing, what should we build next?</div><a href="' + app + '?feedback=1" style="display:inline-block;margin-top:12px;background:#ffffff;color:#2ba8e0;border:1px solid #2ba8e0;font-weight:800;font-size:13.5px;text-decoration:none;padding:10px 22px;border-radius:10px;">Share your feedback</a></div>';
  // ---------- footer band (light) ----------
  var footBand = '<div style="background:#e3ebf2;padding:18px 26px;text-align:center;font-size:11px;color:#7a8ea0;">Find Fit People, <a href="https://findfitpeople.com" style="color:#2ba8e0;text-decoration:none;">findfitpeople.com</a></div>';
  // ---------- LIGHT band: Coach AL (top accent rule, no card) ----------
  var coachBand = '<div style="background:#eef4f9;"><div style="height:4px;background-color:#2ba8e0;background-image:linear-gradient(90deg,#2ba8e0,#7ed0f5);"></div><div style="padding:22px 26px;">'
    + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td width="46" style="vertical-align:middle;"><div style="width:46px;height:46px;border-radius:50%;background:#173a5a;color:#ffffff;text-align:center;line-height:46px;font-weight:900;font-size:16px;">CG</div></td><td style="padding-left:12px;vertical-align:middle;"><div style="font-size:15px;font-weight:900;color:#0d2b45;">Coach AL</div><div style="font-size:11px;color:#5a7186;">Your FFP coach, a note for ' + nxt + '</div></td></tr></table>'
    + '<div style="font-size:14px;line-height:1.6;color:#33475b;margin-top:14px;">' + esc(first) + ' — I’ve watched your ' + mon + ' unfold and it’s a real shift. You went from ticking over to showing up almost every day, and the best part? You didn’t do it alone.</div>'
    + (shone.length ? ('<div style="font-size:11px;font-weight:800;color:#1a9d5a;text-transform:uppercase;letter-spacing:.5px;margin:15px 0 8px;">&#10003; Where you shone</div>' + liList(shone)) : '')
    + '<div style="font-size:11px;font-weight:800;color:#c17d1a;text-transform:uppercase;letter-spacing:.5px;margin:15px 0 8px;">&#9650; Where we build next</div>' + liList(build)
    + '<div style="font-size:13.5px;line-height:1.55;color:#33475b;margin-top:6px;">Do those and ' + nxt + ' won’t just match ' + mon + ' — it’ll be your strongest yet. That’s what we’re here for: helping you <b>find fit people</b> and become one. I’m with you. &#128170;</div>'
    + '</div></div>';
  // ---------- hero — Quest-feature-card style: bg photo + white FFP logo top-left + title overlaid on a bottom gradient ----------
  var LOGO = 'https://kxzyuofecmtymablnmak.supabase.co/storage/v1/object/public/site-images/ffp-logo-white.png';
  var upchip = ((d.activities || 0) > (d.prev_activities || 0))
    ? '<div style="margin-top:13px;display:inline-block;font-size:12.5px;font-weight:700;color:#ffffff;background:rgba(255,255,255,0.16);border:1px solid rgba(255,255,255,0.32);border-radius:10px;padding:7px 13px;"><span style="color:#7ef0a8;">&#9650;</span> ' + (d.activities || 0) + ' activities, up from ' + (d.prev_activities || 0) + ' in ' + o.prevMonName + '</div>' : '';
  var heroCard = '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#0d2b45;">'
    + '<tr><td background="' + (hero || '') + '" bgcolor="#0d2b45" style="background-color:#0d2b45;' + (hero ? ('background-image:url(\'' + hero + '\');background-size:100% auto;background-position:center center;background-repeat:no-repeat;') : '') + '">'
    + '<div style="background-image:linear-gradient(158deg,rgba(21,94,133,0.74) 0%,rgba(9,24,38,0.82) 55%,rgba(6,15,26,0.93) 100%);">'
    + '<table role="presentation" width="100%" height="300" cellpadding="0" cellspacing="0">'
    + '<tr><td valign="top" style="padding:26px 28px 0;"><img src="' + LOGO + '" alt="Find Fit People" width="110" style="display:block;border:0;height:auto;"><div style="font-size:13px;font-weight:600;letter-spacing:.6px;color:#ffffff;margin-top:12px;">Your Active Lifestyle Community</div></td></tr>'
    + '<tr><td valign="bottom" style="padding:0 28px 26px;">'
    + '<div style="font-size:12px;font-weight:800;letter-spacing:2px;color:#9fd4f2;text-transform:uppercase;">' + mon + ' Wrap-up</div>'
    + '<div style="font-size:33px;font-weight:900;color:#ffffff;margin-top:9px;line-height:1.04;letter-spacing:-0.5px;">Your ' + mon + ',<br>' + esc(first) + '.</div>'
    + '<div style="font-size:15px;color:#e4f1fb;margin-top:11px;font-weight:600;">' + (d.activities || 0) + ' activities, ' + (d.distance_km || 0) + ' km, ' + fmtT(d.minutes) + ' moving</div>' + upchip
    + '</td></tr></table></div></td></tr></table>';
  // ---------- assemble (alternating bands) ----------
  var inner = heroCard + coachBand + whiteMain + ceBand + connBand + cmpBand + vsBand + matchBand + ctaBand + signBand + fbBand + footBand;
  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#dfe6ed;"><tr><td align="center" style="padding:18px 10px;">'
    + '<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:6px;overflow:hidden;font-family:Montserrat,Arial,sans-serif;">'
    + '<tr><td style="padding:0;">' + inner + '</td></tr></table></td></tr></table>';
}

// v136: MONTHLY WRAP-UP — emailed on the 1st (UTC). Active members get a world-class stats + Coach AL email
// (ffpWrapupEmail); quiet members get a warm come-back. (CRON_SECRET; ?only=<id|email> test; ?force=1).
app.get('/api/cron/monthly-wrapup', async (req, res) => {
  if (!(await cronAuthed(req))) return res.status(401).json({ error: 'unauthorized' });
  var only = (req.query.only || '').trim();
  var force = req.query.force === '1' || req.query.force === 'true';
  var now = new Date();
  if (!only && !force && now.getUTCDate() !== 1) return res.json({ success: true, skipped: 'not the 1st', sent: 0 });
  var to = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));            // 1st of this month
  var from = new Date(Date.UTC(to.getUTCFullYear(), to.getUTCMonth() - 1, 1));        // 1st of last month
  var monName = from.toLocaleString('en-US', { month: 'long', timeZone: 'UTC' });
  var nextName = to.toLocaleString('en-US', { month: 'long', timeZone: 'UTC' });
  var APP_URL = 'https://app.findfitpeople.com/passport';
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); };
  try {
    var qy = supabase.from('members').select('id, full_name, given_names, email, preferences');
    if (only) {
      var _p = only.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
      var _em = _p.filter(function (s) { return s.indexOf('@') > -1; });
      var _id = _p.filter(function (s) { return s.indexOf('@') === -1; });
      qy = (_em.length && !_id.length) ? qy.in('email', _em) : ((_id.length && !_em.length) ? qy.in('id', _id) : qy.in('email', _em));
    }
    else { qy = qy.eq('role', 'member').eq('status', 'active').eq('profile_complete', true); }
    var { data: members, error } = await qy;
    if (error) throw error;
    var sent = 0, skipped = 0;
    var prevFrom = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth() - 1, 1));
    var prevName = prevFrom.toLocaleString('en-US', { month: 'long', timeZone: 'UTC' });
    var daysInMonth = Math.round((to - from) / 86400000);
    var HERO_IMG = 'https://kxzyuofecmtymablnmak.supabase.co/storage/v1/render/image/public/site-images/passport-on-stepper.png?width=1000&quality=68';
    var fmtT = function (mins) { var h = Math.floor((mins || 0) / 60), x = (mins || 0) % 60; return h ? (h + 'h' + (x ? (' ' + x + 'm') : '')) : ((mins || 0) + 'm'); };
    for (var i = 0; i < (members || []).length; i++) {
      var m = members[i];
      if (!m.email) { skipped++; continue; }
      var prefs = m.preferences || {};
      // v139: summaries are NOT opt-out — every member gets them; leaving the platform is the only opt-out.
      var first = String(m.given_names || m.full_name || 'there').split(' ')[0];
      var wr = await supabase.rpc('member_monthly_wrapup_v2', { p_me: m.id, p_from: from.toISOString(), p_to: to.toISOString() });
      var d = (wr && !wr.error && wr.data) ? wr.data : {};
      var subject, html;
      if ((d.activities || 0) > 0) {
        subject = 'Your ' + monName + ' on Find Fit People';
        html = ffpWrapupEmail({ first: first, monName: monName, nextName: nextName, prevMonName: prevName, appUrl: APP_URL, heroImg: HERO_IMG, daysInMonth: daysInMonth, d: d, esc: esc, fmtT: fmtT });
      } else {
        subject = 'We missed you in ' + monName + ' — Find Fit People';
        var body = '<div style="font-size:22px;font-weight:800;color:#0f2c47;margin-bottom:8px;letter-spacing:-0.3px;">We missed you in ' + monName + '</div>'
          + '<p style="font-size:14px;color:#44586a;line-height:1.65;margin:0 0 12px;">Hi ' + esc(first) + ', we didn’t see you on the Passport much last month — and that’s okay. Every month is a fresh start.</p>'
          + '<p style="font-size:14px;color:#44586a;line-height:1.65;margin:0 0 12px;">Your crew has been active, and there’s a new quest running this ' + nextName + '. The easiest way back in is one small activity logged, or joining a meet-up near you.</p>'
          + '<p style="font-size:14px;color:#44586a;line-height:1.65;margin:0 0 4px;">Do more of what you love — <b style="color:#0f2c47;">we’re here to help you find fit people</b> to do it with.</p>'
          + '<div style="text-align:center;margin:22px 0 6px;"><a href="' + APP_URL + '" style="display:inline-block;background:#FFCC00;color:#082335;font-weight:800;font-size:15px;text-decoration:none;padding:13px 26px;border-radius:10px;">Open your Passport</a></div>';
        html = brandEmail(monName + ' on FFP', body);
      }
      try {
        await mailer.sendMail({ from: MAIL_FROM, to: m.email, subject: subject, html: html });
        sent++;
      } catch (e) { skipped++; }
    }
    res.json({ success: true, month: monName, sent: sent, skipped: skipped, total: (members || []).length });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// v140: LIFECYCLE / ONBOARDING drip — daily. For each active member, evaluates signup age + profile_complete +
// last activity and sends ONE-TIME emails, tracked in members.lifecycle_sent so nothing repeats:
//   • complete-profile reminder — profile still incomplete 3+ days after signup (once)
//   • we-miss-you — completed profile + 7+ days inactive, at most once per 21 days
// Auth: cronAuthed (CRON_SECRET or admin_id). ?only=<email|id> to scope; ?preview=profile|winback force-sends
// that template to `only` (for testing the look, ignores the timing rules).
app.get('/api/cron/lifecycle', async (req, res) => {
  if (!(await cronAuthed(req))) return res.status(401).json({ error: 'unauthorized' });
  try {
    var only = (req.query.only || '').trim();
    var preview = (req.query.preview || '').trim();
    var now = Date.now();
    var qy = supabase.from('members').select('id, email, full_name, given_names, created_at, profile_complete, lifecycle_sent, role, status');
    if (only) { qy = (only.indexOf('@') > -1) ? qy.eq('email', only) : qy.eq('id', only); }
    else { qy = qy.eq('role', 'member').eq('status', 'active'); }
    var { data: members, error } = await qy;
    if (error) throw error;
    var out = { profile_reminder: 0, winback: 0, trial_ending: 0, skipped: 0 };
    for (var i = 0; i < (members || []).length; i++) {
      var m = members[i];
      if (!m.email) { out.skipped++; continue; }
      var first = String(m.given_names || m.full_name || 'there').split(' ')[0];
      // Preview mode: force one template to the targeted address, ignore timing.
      if (only && preview) {
        try {
          if (preview === 'profile') { await sendProfileReminderEmail(m.email, first); out.profile_reminder++; }
          else if (preview === 'winback') { await sendWinbackEmail(m.email, first, 9); out.winback++; }
          else if (preview === 'welcome') { await sendWelcomeEmail(m.email, first, m.city || ''); out.profile_reminder++; }   // resend the updated welcome
          else if (preview === 'trial') { await sendTrialEndingEmail(m.email, first, null, null, new Date(now + 86400000).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })); out.trial_ending++; }
        } catch (e) { out.skipped++; }
        continue;
      }
      var flags = m.lifecycle_sent || {};
      var changed = false;
      var ageDays = m.created_at ? Math.floor((now - new Date(m.created_at).getTime()) / 86400000) : 0;
      var la = await supabase.from('activity_logs').select('logged_at').eq('member_id', m.id).order('logged_at', { ascending: false }).limit(1);
      var lastAct = (la && la.data && la.data[0]) ? new Date(la.data[0].logged_at).getTime() : null;
      var inactiveDays = lastAct != null ? Math.floor((now - lastAct) / 86400000) : null;
      if (!m.profile_complete && ageDays >= 3 && !flags.profile_reminder) {
        try { await sendProfileReminderEmail(m.email, first); flags.profile_reminder = new Date().toISOString(); changed = true; out.profile_reminder++; }
        catch (e) { out.skipped++; }
      } else if (m.profile_complete) {
        var lapsed = (inactiveDays != null && inactiveDays >= 7) || (inactiveDays == null && ageDays >= 7);
        var lastWb = flags.winback ? new Date(flags.winback).getTime() : 0;
        if (lapsed && (now - lastWb) > 21 * 86400000) {
          try { await sendWinbackEmail(m.email, first, inactiveDays != null ? inactiveDays : ageDays); flags.winback = new Date().toISOString(); changed = true; out.winback++; }
          catch (e) { out.skipped++; }
        }
      }
      if (changed) { try { await supabase.from('members').update({ lifecycle_sent: flags }).eq('id', m.id); } catch (e) {} }
    }
    // v143: TRIAL-ENDING (24h) — one-time heads-up before the first charge. Reads Stripe's trialing subscriptions
    // (trial_end is Stripe's truth; there's no local trial column) and emails members whose trial ends within the
    // next ~32h, once each (tracked in lifecycle_sent.trial_ending). Skipped in ?only= scoped/test runs.
    if (!only) {
      try {
        var horizon = now + 32 * 3600 * 1000;
        var subs = await stripe.subscriptions.list({ status: 'trialing', limit: 100 });
        for (var si = 0; si < ((subs && subs.data) || []).length; si++) {
          var sub = subs.data[si];
          if (!sub.trial_end) continue;
          var te = sub.trial_end * 1000;
          if (te < now || te > horizon) continue;              // only trials ending within the window
          var mrow = null;
          var mid = (sub.metadata && sub.metadata.member_id) || null;
          if (mid) { var r1 = await supabase.from('members').select('id, email, given_names, full_name, lifecycle_sent').eq('id', mid).maybeSingle(); mrow = r1.data; }
          if (!mrow) { var r2 = await supabase.from('members').select('id, email, given_names, full_name, lifecycle_sent').eq('stripe_subscription_id', sub.id).maybeSingle(); mrow = r2.data; }
          if (!mrow && sub.customer) { var r3 = await supabase.from('members').select('id, email, given_names, full_name, lifecycle_sent').eq('stripe_customer_id', sub.customer).maybeSingle(); mrow = r3.data; }
          if (!mrow || !mrow.email) continue;
          var tf = mrow.lifecycle_sent || {};
          if (tf.trial_ending) continue;                       // once only
          var tName = String(mrow.given_names || mrow.full_name || 'there').split(' ')[0];
          var tEnd = new Date(te).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
          try {
            await sendTrialEndingEmail(mrow.email, tName, null, null, tEnd);
            tf.trial_ending = new Date().toISOString();
            await supabase.from('members').update({ lifecycle_sent: tf }).eq('id', mrow.id);
            out.trial_ending++;
          } catch (e) { out.skipped++; }
        }
      } catch (e) { console.warn('[lifecycle trial-ending]', e.message); }
    }
    res.json({ success: true, profile_reminder: out.profile_reminder, winback: out.winback, trial_ending: out.trial_ending, skipped: out.skipped, total: (members || []).length });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// v141: STREAK NUDGE — evening push (bell + phone) to members who haven't logged today, so they keep the
// daily streak. Streak-holders get "keep your N-day streak"; new members (<14 days) get "Day X of your first 14".
// notifyMember only (NO email). cronAuthed; ?only=<email|id> to test.
// Coach Automations — daily: assign due recurring check-ins. pro_run_due_checkins reuses pro_assign_form (assign form +
// notify the client via bell/push/email) and advances each schedule's next_due by its cadence. Secret-gated like other crons.
app.get('/api/cron/coach-automations', async (req, res) => {
  if (!(await cronAuthed(req))) return res.status(401).json({ error: 'unauthorized' });
  try {
    var today = new Date().toISOString().slice(0, 10);
    var { data, error } = await supabase.rpc('pro_run_due_checkins', { p_today: today });
    if (error) throw error;
    res.json({ ok: true, ran: data });
  } catch (e) {
    console.error('[coach-automations]', e);
    res.status(500).json({ error: 'coach_automations_failed', detail: String((e && e.message) || e) });
  }
});

app.get('/api/cron/streak-nudge', async (req, res) => {
  if (!(await cronAuthed(req))) return res.status(401).json({ error: 'unauthorized' });
  try {
    var only = (req.query.only || '').trim();
    var today = new Date().toISOString().slice(0, 10);
    var qy = supabase.from('members').select('id, given_names, full_name, created_at');
    if (only) { qy = (only.indexOf('@') > -1) ? qy.eq('email', only) : qy.eq('id', only); }
    else { qy = qy.eq('role', 'member').eq('status', 'active'); }
    var { data: members, error } = await qy;
    if (error) throw error;
    var now = Date.now(), sent = 0, skipped = 0;
    for (var i = 0; i < (members || []).length; i++) {
      var m = members[i];
      var pt = await supabase.from('activity_logs').select('id', { count: 'exact', head: true }).eq('member_id', m.id).gte('logged_at', today + 'T00:00:00Z');
      var postedToday = (pt && typeof pt.count === 'number') ? pt.count : 0;
      if (postedToday > 0) { skipped++; continue; }   // already posted today — no nudge
      var sr = await supabase.rpc('member_activity_streak', { p_me: m.id });
      var streak = (sr && !sr.error) ? (sr.data || 0) : 0;
      var ageDays = m.created_at ? Math.floor((now - new Date(m.created_at).getTime()) / 86400000) : 999;
      var msg = null;
      if (streak >= 2) msg = { title: 'Keep your ' + streak + '-day streak', body: 'Log an activity today to keep your streak alive — every day gets you closer to the reward.', icon: 'local_fire_department', link: '/ffp-member-dashboard.html' };
      else if (ageDays < 14) msg = { title: 'Day ' + (ageDays + 1) + ' of your first 14', body: 'Post one activity today to build the habit. 14 days in a row = $20 in your earnings.', icon: 'directions_run', link: '/ffp-member-dashboard.html' };
      if (!msg) { skipped++; continue; }
      try { await notifyMember(m.id, msg); sent++; } catch (e) { skipped++; }
    }
    res.json({ success: true, sent: sent, skipped: skipped, total: (members || []).length });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ── PUSH PIPELINE (task #176) — any notifications row becomes a real phone push ─────────────────
// Likes and comments are written CLIENT-SIDE straight to the DB (member_like_activity /
// member_comment_activity both insert a notifications row), so the backend never saw them and no
// push was ever sent — the bell updated, the phone stayed silent. This drains that queue for EVERY
// notification type instead of special-casing likes/comments.
// Idempotent: a row is stamped pushed_at once handled, whether or not the member had a subscription
// (otherwise a member with no device would be retried forever).
// Window-capped so a backlog or an outage can never fire hundreds of stale pushes at someone.
app.get('/api/cron/push-notifications', async (req, res) => {
  try {
    const WINDOW_H = 6, BATCH = 200;
    const since = new Date(Date.now() - WINDOW_H * 60 * 60 * 1000).toISOString();
    const { data: rows, error } = await supabase.from('notifications')
      .select('id, member_id, title, body, icon, link')
      .is('pushed_at', null)
      .eq('audience', 'member')
      .not('member_id', 'is', null)
      .gte('created_at', since)
      .order('created_at', { ascending: true })
      .limit(BATCH);
    if (error) return res.status(500).json({ error: error.message });
    let pushed = 0, marked = 0, talentSkipped = 0;
    for (const n of (rows || [])) {
      /* v221: a talent alert is also written to notifications so it shows in the bell, but its phone push goes
         through talent_push_outbox to the Talent app only. Sending it here as well put Talent alerts on the
         member app. Same test as the database's _talent_is_talent_link. */
      if (_isTalentLink(n.link)) {
        talentSkipped++;
        const updT = await supabase.from('notifications').update({ pushed_at: new Date().toISOString() }).eq('id', n.id);
        if (!updT.error) marked++;
        continue;
      }
      try {
        pushed += await sendPushToMember(n.member_id, {
          title: n.title || 'Find Fit People',
          body: n.body || '',
          icon: n.icon || undefined,
          link: n.link || '/ffp-member-dashboard.html',
          url: n.link || '/ffp-member-dashboard.html'
        });
      } catch (e) { /* a dead endpoint must not stall the queue */ }
      const upd = await supabase.from('notifications')
        .update({ pushed_at: new Date().toISOString() }).eq('id', n.id);
      if (!upd.error) marked++;
    }
    // Anything older than the window is stamped so it never queues up behind new notifications.
    await supabase.from('notifications')
      .update({ pushed_at: new Date().toISOString() })
      .is('pushed_at', null).lt('created_at', since);
    return res.json({ success: true, considered: (rows || []).length, pushed: pushed, marked: marked, talent_skipped: talentSkipped });
  } catch (e) { return res.status(500).json({ error: e.message }); }
});

module.exports = app;
