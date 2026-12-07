# AB#145 backend contract for AB#146

Krystelle approved the tested GPT-Live SDP exchange on December 7, 2026 (D31).
This replaces the Realtime client-secret shape in the original ticket.

## Start and stop

Read `voiceEnabled` from `/api/me` before showing Talk. The flag is off by
default. Guests cannot start a session even when the flag is enabled.

Create the `RTCPeerConnection`, microphone audio track and data channel as in
the voice pre-check. After setting its local description, send a normal
authenticated API request:

```http
POST /api/assistant/voice-session
Content-Type: application/json
Authorization: Bearer <Supabase token>

{"sdp":"<local audio SDP offer>","stepNumber":1}
```

`stepNumber` is optional. The offer is limited to 64 KB. The API supplies
instructions, roadmap/progress/current-step context, and the tool definition;
the browser supplies none of those fields.

```json
{"sdp":"<remote SDP answer>","maxDurationSeconds":180}
```

Set that SDP as the remote answer. Start the 180-second timer at connection
setup; on timeout, manual stop, navigation or connection failure, close the
peer connection and stop every microphone track. Do not automatically retry a
failed start. Errors: 400 invalid offer, 403 guest, 404 disabled/no roadmap or
invalid current step, 429 daily/assistant limit, 503 unavailable provider.
There are three start attempts per user per UTC day, including provider failures.

## Confirmed document checks

Live uses Responses delegation with the existing text model. Its only function
is `check_document({requirementId})`; the schema enumerates the current roadmap's
requirement ids. Backend ownership checks remain authoritative if the roadmap
changes while a session is open.

Process Live's `response.event` envelopes and their nested Responses events.
When a completed function call requests `check_document`, show the existing
document confirmation UI. On confirmation, use the existing authenticated
`PUT /api/roadmap/requirements/{requirementId}` with `{ "isPrepared": true }`.
Refresh the affected document/progress queries. Never send success to Live if
the API update failed or the user declined. A duplicate delivered call must
not create another confirmation while the same `call_id` is being handled.

Return a `response.item.create` event containing a `function_call_output` item,
the matching `call_id`, and a JSON-string output describing success, refusal or
failure. Then send `response.create` to resume. These are the only client event
types enabled; no `session.update` is needed. Do not mark a step completed.

Protocol reference: [Live delegation and tool results](https://developers.openai.com/api/docs/guides/live-delegation).
No API key, client secret or backend credentials belong in frontend code.

## Remaining live acceptance

AB#146/AB#147 must verify the SDP exchange, tool event delivery and confirmation,
browser cleanup, interruption handling and the 180-second timer on real devices.
The backend fake-handler tests do not establish those live behaviors. Leave
`OpenAI:VoiceEnabled` off until the frontend and live checks are ready.
