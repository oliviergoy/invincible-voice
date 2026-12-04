# Project rules

- Every /api/* route calls `getUserContext` (src/lib/server-user.ts) and uses the caller's own keys from `user_settings`; why: each account pays for its own AI and voice usage.
- The browser calls our API routes through `authFetch` (src/lib/auth-fetch.ts); why: routes reject requests without the user's session.
- The whole app sits behind `AuthGate` in __root (Google sign-in); why: everything is personal per account.
- Both speaking views use the shared authenticated PCM streaming player, with provider sample rates and abortable playback; why: audio starts before synthesis finishes, including on Safari, without putting credentials in audio URLs.
- Keep API setup explanations in the shared AiApiHelp component used by settings and the guide; why: provider steps, billing caveats and troubleshooting must stay consistent.
- Read Mistral answers through `mistralText` (src/lib/server-user.ts) and keep its reasoning short; why: the model returns its reasoning as separate parts before the answer and spends the token budget on it.
