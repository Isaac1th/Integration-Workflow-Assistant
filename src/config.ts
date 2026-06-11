/**
 * Application configuration loaded from environment variables.
 */
import "dotenv/config";

export const config = {
  openaiApiKey: process.env.OPENAI_API_KEY ?? "",
  mockLlm: process.env.MOCK_LLM === "true",
} as const;

export function assertApiKeyWhenNotMocking(): void {
  if (!config.mockLlm && !config.openaiApiKey) {
    throw new Error(
      "OPENAI_API_KEY is required when MOCK_LLM is not true. " +
        "Copy .env.example to .env or set MOCK_LLM=true for offline learning."
    );
  }
}
