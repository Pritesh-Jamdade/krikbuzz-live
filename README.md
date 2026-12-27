## AI Integration & Known Limitations

Krikbuzz Live integrates Google Gemini AI for:

- AI-generated ball-by-ball cricket commentary.
- AI-powered fan chat moderation.
- Ask the Match – an AI cricket assistant that answers cricket-related questions using match data.

**Current API limitation:**

During final production testing, the Gemini API quota was exhausted. As a result, Ask the Match temporarily cannot generate live AI responses. The application handles AI service unavailability gracefully, and fallback commentary is available to maintain the live match experience.

The AI integration is implemented; live AI response availability depends on the Gemini API quota.
