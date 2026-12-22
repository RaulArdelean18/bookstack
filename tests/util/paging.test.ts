import { paginate } from "@/src/util/paging/Page";

describe("paginate", () => {
  const items = [1, 2, 3, 4, 5];

  it("returns a full page", () => {
    expect(paginate(items, { page: 2, size: 2 })).toEqual({
      content: [3, 4], page: 2, size: 2, totalElements: 5, totalPages: 3,
    });
  });
  it("returns a shorter last page", () => {
    expect(paginate(items, { page: 3, size: 2 }).content).toEqual([5]);
  });
  it("returns no content past the last page", () => {
    expect(paginate(items, { page: 4, size: 2 }).content).toEqual([]);
  });
  it("has zero pages when there are no items", () => {
    expect(paginate([], { page: 1, size: 2 }).totalPages).toBe(0);
  });
});
