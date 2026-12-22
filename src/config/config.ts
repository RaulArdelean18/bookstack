import { z } from "zod";

const envSchema = z.object({
  REPO_TYPE: z.enum(["FILE", "MEMORY"]).default("FILE"),
  PAGE_SIZE: z.coerce.number().int().min(1).max(100).default(24),
  BOOKS_FILE: z.string().default("data/books-sample.json"),
});

/** Application settings, read from environment variables. */
export type Config = z.infer<typeof envSchema>;

/**
 * Reads and validates the settings. Missing values get a default.
 *
 * @param env the variables to read, process.env by default
 * @returns the validated settings
 * @throws ZodError if a value is invalid
 */
export function loadConfig(env: Record<string, string | undefined> = process.env): Config {
  return envSchema.parse(env);
}
