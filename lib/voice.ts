/**
 * Voice recording in therapist speech exercises (record → AI transcription → assessment).
 * Off until a transcription service is configured for the assess-speech function
 * (EVOLVEA_STT_* / OpenAI or Deepgram key in Supabase secrets). While off, the Profil
 * toggle is hidden and speech exercises run without recording, even for families
 * that consented earlier. Turn on with EVOLVEA_VOICE=on (and redeploy). Server-only.
 */
export const VOICE_ENABLED = process.env.EVOLVEA_VOICE === "on";
