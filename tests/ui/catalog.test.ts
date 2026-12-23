import { catalogHref, parseCatalogQuery } from "@/src/ui/catalog/catalogQuery";
import { formatPrice, plainText, stockNote } from "@/src/ui/catalog/format";
import { pageNumbers } from "@/src/ui/catalog/pageNumbers";

describe("parseCatalogQuery", () => {
  const defaults = { q: "", genre: "", sort: "newest", page: 1 };

  it("reads the parameters", () => {
    expect(parseCatalogQuery({ q: " dune ", genre: "fantasy", sort: "title", page: "3" })).toEqual({
      q: "dune", genre: "fantasy", sort: "title", page: 3,
    });
  });
  it.each([{}, { page: "0" }, { page: "abc" }, { page: "1.5" }, { sort: "isbn" }, { q: "\0" }])(
    "uses the defaults for %j", (params) => {
      expect(parseCatalogQuery(params)).toEqual(defaults);
    },
  );
  it("uses the first value of a repeated parameter", () => {
    expect(parseCatalogQuery({ genre: ["poetry", "art"] }).genre).toBe("poetry");
  });
});

describe("catalogHref", () => {
  const query = parseCatalogQuery({ q: "a&b", genre: "science fiction", page: "5" });

  it("keeps the filters when the page changes", () => {
    expect(catalogHref(query, { page: 6 })).toBe("/?q=a%26b&genre=science+fiction&page=6");
  });
  it("goes back to page 1 when a filter changes", () => {
    expect(catalogHref(query, { genre: "", sort: "title" })).toBe("/?q=a%26b&sort=title");
  });
  it("is a plain address without filters", () => {
    expect(catalogHref(parseCatalogQuery({}))).toBe("/");
  });
});

describe("pageNumbers", () => {
  it.each([
    [1, 1, [1]],
    [1, 3, [1, 2, 3]],
    [1, 9, [1, 2, null, 9]],
    [3, 9, [1, 2, 3, 4, null, 9]],
    [4, 9, [1, 2, 3, 4, 5, null, 9]],
    [5, 9, [1, null, 4, 5, 6, null, 9]],
    [9, 9, [1, null, 8, 9]],
  ])("page %i of %i", (current, total, expected) => {
    expect(pageNumbers(current, total)).toEqual(expected);
  });
});

it("formats prices", () => {
  expect(formatPrice(1299)).toBe("€12.99");
});

it.each([
  [0, "Out of stock"],
  [3, "Only 3 left"],
  [4, null],
])("describes a stock of %i", (stock, note) => {
  expect(stockNote(stock)).toBe(note);
});

it("removes HTML tags from descriptions", () => {
  expect(plainText("<b>A tale.</b><br/> For ages 3 < 5 ")).toBe("A tale. For ages 3 < 5");
});
