# Project rules

- Store a shared bounded phrase history in user_phrase_history with owner-only RLS, a per-account limit of 50 (default), 75, 100 or 125, and database-side trimming when phrases are added or the setting is reduced; use PhraseHistoryProvider for both screens; `/api/chat` accepts only the new question, reads bounded earlier exchanges itself under the caller's RLS and quotes them inside the user message, never as assistant turns; why: persistence must not exceed the model limit or mix accounts, and callers must not fabricate model replies.

- Share supported discussion languages through src/lib/languages.ts in UI and request validation; append the German instruction in both AI modes so input language cannot override the selected German output.

- Share AI reference-document limits between request validation and document composition, counting document headings and separators; why: large personal documents must not make either speaking mode submit an invalid request.

- Store favorite sentence snapshots in user_favorites with owner-only RLS, and share their account-scoped Query state through FavoritesProvider; why: stars and the favorites tab must agree across modes without leaking data between accounts.
- Keep favorite categories in a shared client-safe module and persist category-only updates under owner-scoped RLS; why: grouping and selectors must agree without allowing ownership or sentence changes.
- Keep option choices in discussions, favorites and settings as visible PillGroup buttons with at least 48px targets and a checked active state, except third-party voice catalogs in settings, which use dropdowns; why: eye-gaze users need direct choices without excessively long voice lists.

- Count each playback start through `project.phrase_read` directly in the existing player callbacks with only a `dire` or `ask` mode; why: readings must remain separate from AI generations, exclude failures before audio starts, and include replays and typed phrases without recording text.

- Count successful nonempty AI responses through `project.phrase_generated` directly in the existing handlers, with only an `improve` or `ask` mode; why: anonymous aggregate measurement must exclude typed text, edits, playback and failures.

- A saved ElevenLabs or Gradium voice id reaches the provider only through `authorizedVoice` (src/lib/server-voice.ts), which finds it in the account's own voice list first; why: callers can write any id in their settings.
- Every /api/* route calls `getUserContext` (src/lib/server-user.ts) and uses the caller's own keys from `user_settings`; why: each account pays for its own AI and voice usage.
- The browser calls our API routes through `authFetch` (src/lib/auth-fetch.ts); why: routes reject requests without the user's session.
- The whole app sits behind `AuthGate` in __root (Google sign-in); why: everything is personal per account.
- Both speaking views use the shared authenticated PCM streaming player, with provider sample rates and abortable playback; why: audio starts before synthesis finishes, including on Safari, without putting credentials in audio URLs.
- Keep API setup explanations in the shared AiApiHelp component used by settings and the guide; why: provider steps, billing caveats and troubleshooting must stay consistent.
- Read Mistral answers through `mistralText` (src/lib/server-user.ts) and keep its reasoning short; why: the model returns its reasoning as separate parts before the answer and spends the token budget on it.
- Mistral falls back to `mistral-small-latest` when the account's plan refuses the large model (`tier_not_allowed`), and plan/budget refusals map to `ai_no_plan`, not `ai_key_rejected`; why: a valid key without an API plan must not be reported as a wrong key.
- Pocket TTS (`voice_provider` `pocket`) is the first and default voice provider, and accounts without a usable ElevenLabs or Gradium voice also speak with it on the device (wasm/pocket-tts, built into src/lib/pocket-tts/pkg with `bun run build:pocket-tts`): `/api/voices` answers the `local` provider, and the gated weights come through `/api/pocket-tts`, which signs Hugging Face URLs with the server's `HUGGINGFACE_API_TOKEN` secret (`HF_TOKEN` as fallback); why: the voice must work without any key, keep audio streaming on long texts, and never expose the token.
- Text for the on-device voice passes through `spokenNumbers` (src/lib/spoken-numbers.ts), which writes numbers out in French and German; why: those Pocket TTS models mumble digits.
- Keep a cloned on-device voice as its audio sample plus one voice state (KV cache) per language model, in the device cache only; why: the encoder runs once per language, and the voice never leaves the device.
- An overloaded AI provider (503, or 529 at Anthropic) gets one retry through `withBusyRetry`, Gemini then tries its lighter model, and the failure maps to `ai_busy`, never to a key or credit error; why: free Gemini keys are often overloaded while the key itself is valid.
- Keep the guide PDF in the private `guides` bucket, never in `public/`, and hand it out only through `/api/guide-pdf`, with no client rule on the bucket; why: public files bypass the sign-in screen, and a bucket-wide rule would expose every file added later.
- Keep the guide text in the server-only src/lib/guide-page.server.tsx and serve it only through `/api/guide`; why: `AuthGate` hides pages but anyone can download the browser code, so text written in a route file is public.
- The root document declares `lang="fr"` and opts out of browser page translation (`translate="no"`, `notranslate`); why: Chrome's translation rewrites text nodes React manages, so pressing Lire crashed into the error screen.
