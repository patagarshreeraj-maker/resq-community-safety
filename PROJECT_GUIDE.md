# ResQ Project Guide

    **Purpose:** Shared project context for developers and AI coding agents  
**Last updated:** 2026-12-18  
**Product name:** ResQ

## Read this first

This guide records product decisions and feature plans discussed so far. It is not proof that every feature is implemented. The current workspace snapshot at C:/Users/patag/Documents/Codex/2026-12-12/si contains planning files but no Android source, Gradle files, manifest, or app README. The user reports that the Emergency Map is complete, but the implementation has not been inspected here. Report, SOS, and Alerts have been planned and prompt sets drafted; their implementation status is unknown.

The older tasks/plan.md describes a Google Maps JavaScript web app. That plan is stale relative to the current product direction: ResQ is intended to be a native Android app. Before changing or creating code, inspect the actual app project and preserve its existing stack. If this guide is opened in a workspace with no Android project, do not silently create a duplicate app; locate the intended project or ask the user where it is.

When reporting status, separate:

- **User-confirmed:** the user says the map feature is complete.
- **Discussed/planned:** the feature requirements below.
- **Code-confirmed:** what the actual repository proves is implemented.
- **Demo-only:** local sample behavior that does not contact people or authorities.
- **Production integration:** behavior verified against a real backend or authorized service.

## Product purpose

ResQ is a community disaster-support app for people in places at risk from hazards such as floods and earthquakes. It is intended to help residents find local safety information, report hazards, ask for help, and understand alerts. Many users may be unfamiliar with smartphone apps, so screens and messages must be simple, readable, and usable under stress.

The intended long-term setting is a local pilot with a Gram Panchayat or similar community authority. A local server, an admin portal, government alert feeds, emergency-service links, SMS, or feature-phone access are future deployment ideas. They are not assumed to exist in the current app.

## Scope and order

### Build now: resident Android app

1. Emergency Map (user reports it complete; inspect before changing).
2. Resident profile and preferences needed by the features.
3. Hazard reporting and My Reports.
4. SOS and Call 112 action.
5. Resident Emergency Alerts.
6. Offline information, truthful delivery states, and failure handling.

### Build later

- Admin/Panchayat dashboard and portal.
- Secure shared backend and responder assignment.
- Authorized integration with government emergency or alert systems.
- SMS, cell broadcast, IVR, loudspeaker, or other feature-phone channels.
- Production operations, data governance, and community rollout.

The resident app can be completed as a clearly labeled demo before the admin portal. Reports and SOS cannot truly reach other people until a backend and recipient services are connected. Never make a demo look like a real dispatch system.

## Product and implementation decisions

| Topic | Current direction | Status |
|---|---|---|
| App name | ResQ | Confirmed by user |
| Audience | Residents in disaster-prone communities, including non-technical users | Confirmed |
| Mobile platform | Android | Confirmed |
| Android stack | Prefer the existing project stack; if starting from scratch, Kotlin and Jetpack Compose are the discussed baseline | Target, not verified in this workspace |
| Map provider | Google Maps SDK for Android is the discussed choice | Intended; actual dependency and key setup unknown |
| Admin portal | Defer until the resident app is complete | Confirmed |
| Data in prototype | Clearly labeled fictional/sample data | Required |
| Resident report account | No mandatory account planned; provide a report code | Current plan |
| Video reports | Short recorded clips, not live streaming | Confirmed |
| Default alert area | Manually selected village/Panchayat; current-location alerts may be optional | Confirmed |
| Government dispatch | Only claim it when connected through an authorized integration | Required safety rule |

Do not infer a database, backend, package name, Gradle version, API key, authentication provider, or build command. Discover these from the actual project.

## Resident app features

### 1. Emergency Map

The map is the main way to understand local safety information. Expected features:

- Google basemap on Android when correctly configured; pan, zoom, recenter, compass, and clear map controls.
- Search for shelters or local map items.
- Map and list views, with filters for shelters, road hazards, and safe areas.
- Tappable markers with readable details and labels; do not rely on color alone.
- Shelters show location, open/full status, beds, supplies, and last update.
- Hazards show type, severity, reported time, and verification state.
- Safe areas are separately labeled.
- Show a visible demo/live-data status and last-updated time.
- Request location permission in context. If permission is denied, allow a manual starting location.
- Route preview and Start/Stop navigation are part of the discussed goal. Spoken directions should also appear as text; voice search is later/optional.
- For the prototype, calculate safe routes on ResQ's own sample road graph with Dijkstra or A*. Avoid confirmed closures and high-severity hazards, and route only to open shelters with available beds. A regular Google route does not know about ResQ's custom hazards.
- Show distance/time, simple directions, an alternate route when available, and reroute or explain when no safe route exists.
- Keep the latest shelter directory and emergency contacts available offline where possible. Clearly state that saved information does not make the Google basemap available offline.

Use fictional road nodes and edges, shelters, hazards, and safe areas until verified local data is provided. Never present sample routes or locations as real emergency guidance.

### 2. Hazard Reports and My Reports

Report categories:

- Flooding or rising water.
- Blocked or damaged road or bridge.
- Landslide or debris.
- Earthquake damage to a building or road.
- Shelter full/closed or supplies unavailable.
- Other.

Resident report flow:

- Choose a category and incident location.
- The location can be a manually placed map pin or optional device location. Explain that incident location may differ from the reporter's current location.
- Add an optional short description, photo, and short recorded video clip. Video is not livestreaming.
- Review details before saving/submitting.
- Provide a report code and a My Reports screen.
- Suggested status vocabulary: Draft, Waiting to send, Pending review, Verified, Not confirmed, Duplicate, Resolved.
- Save an offline report as queued/unsent and show whether a server actually received it. Do not say “submitted” merely because it was saved locally.
- Map pins for unreviewed reports must say Unverified or Pending. They must not automatically close a road, change a safe route, or generate a public alert.
- Keep original media private to the reporter and authorized reviewers until approved. Do not place raw media or reporter identity on a public map.

### 3. SOS and Call 112

Resident SOS flow:

- A prominent SOS action can start a default “I need emergency help” request. Help type and a short note are optional and must not block a request.
- Use only profile details the resident chose to share, such as name and callback number.
- Include location, time recorded, and accuracy when available. Ask for location permission when needed; if unavailable, be honest and allow manual location entry or a direct emergency call.
- Notify the resident's selected trusted contacts and authorized ResQ responders only when an actual delivery service is configured.
- Nearby response requests should go only to opted-in, verified helpers. Recommended privacy rule: exact pin is given to selected trusted contacts and authorized responders; share it with a nearby helper after that helper accepts.
- Make location-sharing state visible and stop active sharing when the SOS is resolved or cancelled.
- Suggested statuses: Sending, Sent, Received, Accepted, Unable to send, Resolved, Cancelled. Show Sent/Received/Accepted only after an actual service or responder confirms it.
- Include a separate Call 112 action. On Android use Intent.ACTION_DIAL with 112 and let the resident confirm the call. Do not use ACTION_CALL to silently call an emergency number. In demo/emulator mode do not place a real call.
- Opening the dialer does not prove that ResQ sent profile/location data to government responders.

India already has the official ERSS/112 emergency system. ResQ should complement local disaster mapping and verified community coordination. Do not claim direct government dispatch without an authorized connection and confirmed receipt.

### 4. Emergency Alerts

Resident alert inbox:

- Manually selected village/Panchayat is the default area; current-location targeting can be optional and permission-based.
- Show source, hazard, affected area, urgency/severity/certainty when supplied, issue/update/expiry times, and official/verified/demo status.
- Put the source's recommended action in plain language; do not invent official emergency instructions.
- Link each alert to the relevant area on the map.
- Support local-language text and spoken playback.
- Link updates, cancellations, and all-clear messages to the original alert.
- Keep recent alert details available offline and show when the saved information may be old.
- Unverified citizen reports do not become official alerts automatically.
- SMS/cell broadcast and government alert feeds require authorized integrations. The app must not pretend that these channels are connected.

### 5. Profile, permissions, and settings

The resident app needs a simple profile/settings area for:

- Name and callback number.
- Trusted contacts selected by the resident.
- Default village/Panchayat and optional saved areas.
- Language and alert preferences.
- Clear controls and explanations for location, media, and contact sharing.

Avoid collecting data that the feature does not need. Never send a whole profile by default when only a few fields are needed.

## Trust, privacy, and safety rules

Use visibly different source states:

- **Demo:** fictional or simulated; not live.
- **Unverified report:** submitted by a resident and awaiting review.
- **Verified local update:** confirmed by an authorized local reviewer.
- **Official alert:** received from an identified authorized source.

Additional rules:

- Every time-sensitive shelter, hazard, or alert item should show when it was last updated.
- Old information must be visibly marked stale; never silently present it as current.
- Do not expose a reporter's exact identity or media publicly.
- Do not send exact SOS location to every nearby app user. Limit it to chosen contacts, authorized responders, or an opted-in helper who accepts.
- Do not claim that a request reached a contact, admin, government, or responder without an acknowledgment.
- Use role-based access and an audit trail before any production verification/admin workflow.
- Do not store API keys, passwords, phone credentials, or private server secrets in source control.
- Do not configure paid map billing, create credentials, or transmit real SOS/report messages as part of a demo.

## Proposed architecture (not confirmed by source code)

Preserve the architecture already in the real app. If the project is new, a reasonable Android structure is:

- Presentation: resident screens and reusable accessible UI components.
- Domain: map places, road graph, route calculation, reports, SOS requests, alerts, and status transitions.
- Data: repositories that can use local demo data now and a backend later.
- Platform integrations: Android location permissions, map SDK, TextToSpeech, notifications, and media capture.

Keep the emergency route calculation separate from the basemap. The map draws the route; ResQ's own road graph and verified hazard data determine which route is safe.

Use the existing persistence and backend if present. If none exists, implement local/demo behavior with truthful statuses and define a clear integration boundary. A local report or SOS cannot notify other devices by itself. The future admin portal should use the same backend and data definitions as the resident app.

## Development order for the resident app

1. Inspect the real project and record the actual stack, build commands, app package, screens, map provider, and backend.
2. Audit the user-reported completed map against the map checklist above; fix only missing requirements without replacing working code.
3. Finish profile, trusted contacts, area, and language settings.
4. Build Hazard Reports and My Reports with local/demo persistence, media, incident pin, and truthful states.
5. Build SOS and Call 112 with privacy rules and honest delivery statuses.
6. Build the resident Alerts inbox and map connection.
7. Finish offline states, permission-denied states, no-server states, stale-data states, and accessibility.
8. Keep the admin/Panchayat portal, real recipient delivery, and official integrations for the later phase requested by the user.

Work in small, focused changes. Before changing a major dependency or rewriting an existing screen, explain the concrete blocker. Keep the project buildable, report the exact commands discovered from the project rather than inventing them, and distinguish demo behavior from production integrations.

## Build and debugging notes

Build instructions are currently unknown because this workspace snapshot has no Android project files. When working in the real app, inspect the Gradle wrapper, settings, app module, manifest, and README before documenting commands.

Common diagnostic checks:

| Symptom | Check |
|---|---|
| Google map blank or showing an authorization message | Confirm Maps SDK for Android is enabled, the key is configured outside source control, the key is restricted to the app package and signing SHA-1, billing/project setup is valid, and the device/emulator has Google Play services and internet. |
| Location control missing or location unavailable | Check approximate/precise location permission, runtime permission state, device location setting, and the manual-location fallback. |
| Report appears saved but no one receives it | Check whether the app uses local demo storage or a real server; show queued/sent only according to actual persistence and server acknowledgment. |
| SOS status is stuck or misleading | Inspect connectivity, recipient setup, service acknowledgment, and error state. Do not infer government or responder receipt from opening a dialer. |
| Nearby helper receives too much personal data | Check opt-in/verification, recipient authorization, and exact-location disclosure rules. |
| Alert does not appear | Check selected area, alert source, notification permission, update/expiry status, and whether the feed is actually configured. |
| Offline data looks current | Check timestamp and stale indicator; preserve the last update time with cached information. |

## Definition of complete

### Resident app demo is complete when

- The map flow works with clearly labeled demo or real data.
- Residents can create and track reports with location and media.
- Residents can trigger the SOS flow, see honest status, choose trusted contacts, and open the 112 dialer deliberately.
- Residents can view relevant alerts, understand the source and age, listen to instructions, and open the affected map area.
- Offline, no-permission, no-server, and no-results states are clear and usable.
- No screen claims a real report, alert, or rescue request was delivered when only demo/local behavior occurred.

### Real-world deployment requires additional work

- A secure backend, authentication/roles for staff, delivery acknowledgments, and data retention rules.
- Verified local shelter/road/hazard information and a process to keep it current.
- Government/ERSS approval for direct emergency-data integration; telecom or authorized provider integration for SMS/cell broadcast.
- Operational staffing, escalation procedures, privacy/security review, and a supervised community pilot.

These production requirements are separate from finishing the resident app UI. The admin portal is intentionally deferred.

## Official references

- [Maps SDK for Android overview](https://developers.google.com/maps/documentation/android-sdk/overview)
- [Get an API key for Maps SDK for Android](https://developers.google.com/maps/documentation/android-sdk/get-api-key)
- [Maps SDK for Android policies](https://developers.google.com/maps/documentation/android-sdk/policies)
- [Android location data guide](https://developers.google.com/maps/documentation/android-sdk/location)
- [Android Intent reference](https://developer.android.com/reference/android/content/Intent)
- [India Ministry of Home Affairs: ERSS](https://www.mha.gov.in/scheme/dial-112-emergency-response-support-system-erss)
- [SACHET National Disaster Alert Portal](https://sachet.ndma.gov.in/)
- [C-DOT CAP-Integrated Alert System](https://cdot.in/cdotweb/web/product_page.php?catId=9&lang=en&pId=49)
- [OpenStreetMap tile usage policy](https://operations.osmfoundation.org/policies/tiles/)



