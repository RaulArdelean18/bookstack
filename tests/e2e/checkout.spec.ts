import { type APIRequestContext, expect, type Page, test } from "@playwright/test";
import { newOrder } from "../fixtures";

async function findBook(request: APIRequestContext, title: string) {
  const response = await request.get("/api/books", { params: { q: title } });
  return (await response.json()).content[0] as { id: number; stock: number };
}

/** Opens a book, puts it in the cart and goes to the checkout, using links like a customer. */
async function addAndCheckOut(page: Page, title: string) {
  await page.getByRole("searchbox").fill(title);
  await page.getByRole("link", { name: title, exact: true }).click();
  await page.getByRole("button", { name: "Add to cart" }).click();
  await page.getByRole("banner").getByRole("link", { name: /^Cart/ }).click();
  await expect(page.getByRole("heading", { name: "Your cart" })).toBeVisible();
  await page.getByRole("link", { name: "Checkout" }).click();
}

async function fillAddress(page: Page) {
  const { customer } = newOrder();
  await page.getByLabel("Full name").fill(customer.name);
  await page.getByLabel("Email").fill(customer.email);
  await page.getByLabel("Street and number").fill(customer.street);
  await page.getByLabel("City").fill(customer.city);
  await page.getByLabel("Postal code").fill(customer.postalCode);
  await page.getByRole("button", { name: "Continue to payment" }).click();
}

const thanks = (page: Page) => page.getByRole("heading", { name: "Thank you for your order" });

test("a customer finds a book and orders it", async ({ page, request }) => {
  const title = "The Blade Itself";
  const before = await findBook(request, title);
  await page.goto("/");
  await addAndCheckOut(page, title);

  await page.getByRole("button", { name: "Continue to payment" }).click();
  await expect(page.getByText("Enter your name.")).toBeVisible();
  await fillAddress(page);
  await page.getByLabel("Test card").check();
  await page.getByRole("button", { name: "Review order" }).click();
  await expect(page.getByRole("form", { name: "Review" })).toContainText(title);
  await page.getByRole("button", { name: "Place order" }).click();

  await expect(thanks(page)).toBeVisible();
  await page.reload();
  await expect(page.getByRole("article")).toContainText(title);
  await expect(page.getByRole("article")).toContainText("Paid");
  expect((await findBook(request, title)).stock).toBe(before.stock - 1);
});

test("a second order starts again from the first step", async ({ page }) => {
  await page.goto("/");
  for (const title of ["The Hero of Ages", "The Assassin’s Blade"]) {
    await addAndCheckOut(page, title);
    await fillAddress(page);
    await page.getByRole("button", { name: "Review order" }).click();
    await page.getByRole("button", { name: "Place order" }).click();
    await expect(thanks(page)).toBeVisible();
    await expect(page.getByRole("article").filter({ has: thanks(page) })).toContainText(title);
  }
});

test("the last copy goes to whoever orders first", async ({ page, request }) => {
  const title = "The Lies of Locke Lamora";
  const { id } = await findBook(request, title);
  await page.goto("/");
  await addAndCheckOut(page, title);
  await fillAddress(page);
  await page.getByRole("button", { name: "Review order" }).click();
  await expect(page.getByRole("button", { name: "Place order" })).toBeVisible();

  const other = newOrder({ lines: [{ bookId: id, quantity: 1 }] });
  expect((await request.post("/api/orders", { data: other })).status()).toBe(201);

  await page.getByRole("button", { name: "Place order" }).click();
  await expect(page.getByText("Your cart is empty.")).toBeVisible();
  await expect(page.getByText("Some books have fewer copies left")).toBeVisible();
});
