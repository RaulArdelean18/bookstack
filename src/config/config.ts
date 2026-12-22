import { z } from "zod";

const envSchema = z.object({
  REPO_TYPE: z.enum(["FILE", "MEMORY"]).default("FILE"),
  PAGE_SIZE: z.coerce.number().int().min(1).max(100).default(24),
  BOOKS_FILE: z.string().default("data/books-sample.json"),
});

export type Config = z.infer<typeof envSchema>;

export function loadConfig(env: Record<string, string | undefined> = process.env): Config {
  return envSchema.parse(env);
}
