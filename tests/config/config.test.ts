import { loadConfig } from "@/src/config/config";

describe("loadConfig", () => {
  it("uses the sample file by default", () => {
    expect(loadConfig({})).toMatchObject({ REPO_TYPE: "FILE", PAGE_SIZE: 24 });
  });
  it("requires DATABASE_URL in DATABASE mode", () => {
    expect(() => loadConfig({ REPO_TYPE: "DATABASE" })).toThrow("DATABASE_URL is required");
    expect(loadConfig({ REPO_TYPE: "DATABASE", DATABASE_URL: "postgresql://x" }).REPO_TYPE).toBe("DATABASE");
  });
  it("rejects unknown repository types", () => {
    expect(() => loadConfig({ REPO_TYPE: "REDIS" })).toThrow();
  });
});
