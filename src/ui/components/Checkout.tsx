"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useRef, useState } from "react";
import type { Customer, NewOrder, Order, PaymentMethod } from "../../domain/Order";
import { customerSchema } from "../../validators/OrderValidator";
import { totalCents } from "../cart/cart";
import { updateCart } from "../cart/useCart";
import { useCartBooks } from "../cart/useCartBooks";
import { formatPrice } from "../catalog/format";
import { address, PAYMENT_LABELS } from "../orders/format";
import { BookCover } from "./BookCover";
import { CartPlaceholder, StockNotice } from "./CartStates";
import { DottedList, Total } from "./DottedList";
import { BUTTON, QUIET_LINK } from "./styles";

const STEPS = ["Contact and address", "Payment", "Review"];
const REVIEW = 2;

const FIELDS: { name: keyof Customer; label: string; autoComplete: string; short?: boolean }[] = [
  { name: "name", label: "Full name", autoComplete: "name" },
  { name: "email", label: "Email", autoComplete: "email" },
  { name: "street", label: "Street and number", autoComplete: "street-address" },
  { name: "city", label: "City", autoComplete: "address-level2" },
  { name: "postalCode", label: "Postal code", autoComplete: "postal-code", short: true },
  { name: "country", label: "Country", autoComplete: "country-name" },
];

const PAYMENT_NOTES: Record<PaymentMethod, string> = {
  delivery: "You pay when the books arrive.",
  "test-card": "A simulated payment. No card details are asked for.",
};

type Errors = Partial<Record<keyof Customer, string>>;

/** The checkout: contact and address, payment, then a review before the order is placed. */
export function Checkout() {
  const router = useRouter();
  const { lines, books, status, adjusted, retry, applyStock } = useCartBooks();
  const [step, setStep] = useState(0);
  const [customer, setCustomer] = useState<Customer>({
    name: "",
    email: "",
    street: "",
    city: "",
    postalCode: "",
    country: "Romania",
  });
  const [errors, setErrors] = useState<Errors>({});
  const [payment, setPayment] = useState<PaymentMethod>("delivery");
  const [sending, setSending] = useState<"no" | "sending" | "failed" | "placed">("no");
  // Kept between attempts, so trying again after a lost answer cannot order twice.
  const code = useRef("");
  const form = useRef<HTMLFormElement>(null);

  const shownStep = useRef(step);
  useEffect(() => {
    // The button that was pressed is gone, so keyboard users continue from the new step.
    if (shownStep.current !== step) form.current?.focus();
    shownStep.current = step;
  }, [step]);

  useEffect(() => {
    if (sending !== "placed") return;
    // Next.js keeps the state of pages that were left, so the next order has to start fresh.
    return () => {
      code.current = "";
      setStep(0);
      setSending("no");
    };
  }, [sending]);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (step === REVIEW) void placeOrder();
    else if (step > 0 || checkCustomer()) setStep(step + 1);
  }

  function checkCustomer(): boolean {
    const found = findErrors(customer);
    setErrors(found);
    const first = FIELDS.find(({ name }) => found[name]);
    if (first) form.current?.querySelector<HTMLInputElement>(`[name=${first.name}]`)?.focus();
    return !first;
  }

  function change(name: keyof Customer, value: string) {
    const changed = { ...customer, [name]: value };
    setCustomer(changed);
    // A message goes away as soon as the field is right, but new ones wait for the button.
    if (errors[name]) setErrors({ ...errors, [name]: findErrors(changed)[name] });
  }

  async function placeOrder() {
    if (sending === "sending") return;
    setSending("sending");
    code.current ||= randomCode();
    try {
      const response = await sendOrder({ code: code.current, customer, payment, lines });
      if (response.status === 409) {
        const { books: left } = (await response.json()) as {
          books: { bookId: number; available: number }[];
        };
        applyStock(new Map(left.map(({ bookId, available }) => [bookId, available])));
        setSending("no");
        return;
      }
      if (!response.ok) throw new Error(`Placing the order failed with status ${response.status}`);
      const order: Order = await response.json();
      setSending("placed");
      router.replace(`/orders/${order.code}`);
      updateCart(() => []);
    } catch {
      setSending("failed");
    }
  }

  let content;
  if (sending === "placed") {
    content = <p className="py-16 text-muted">Opening your order…</p>;
  } else if (status !== "ready" || lines.length === 0) {
    content = <CartPlaceholder status={status} onRetry={retry} />;
  } else {
    content = (
      <>
        <Steps current={step} />
        <form
          ref={form}
          noValidate
          onSubmit={submit}
          tabIndex={-1}
          aria-label={STEPS[step]}
          className="outline-none"
        >
          {step === 0 && <CustomerFields customer={customer} errors={errors} onChange={change} />}
          {step === 1 && <PaymentChoice value={payment} onChange={setPayment} />}
          {step === REVIEW && (
            <>
              <ul className="mb-4 grid gap-4">
                {lines.map(({ bookId, quantity }) => {
                  const book = books.get(bookId)!;
                  return (
                    <li key={bookId} className="grid grid-cols-[3rem_minmax(0,1fr)_auto] gap-4">
                      <div>
                        <BookCover book={book} size="small" />
                      </div>
                      <div>
                        <p className="leading-snug font-bold break-words">{book.title}</p>
                        <p className="text-muted">
                          {quantity} {quantity === 1 ? "copy" : "copies"}
                        </p>
                      </div>
                      <p className="tabular-nums">{formatPrice(book.priceCents * quantity)}</p>
                    </li>
                  );
                })}
              </ul>
              <Total>{formatPrice(totalCents(lines, books))}</Total>
              <div className="mt-5">
                <DottedList
                  rows={[
                    ["Deliver to", address(customer)],
                    ["Email", customer.email],
                    ["Payment", PAYMENT_LABELS[payment]],
                  ]}
                />
              </div>
            </>
          )}
          <p role="alert" className="text-accent">
            {sending === "failed" && step === REVIEW && (
              <span className="mt-5 block">Your order could not be sent. Please try again.</span>
            )}
          </p>
          <div className="mt-7 flex items-center gap-6">
            <button type="submit" disabled={sending === "sending"} className={BUTTON}>
              {["Continue to payment", "Review order", "Place order"][step]}
            </button>
            {step > 0 && (
              <button
                type="button"
                disabled={sending === "sending"}
                onClick={() => setStep(step - 1)}
                className={`h-12 ${QUIET_LINK}`}
              >
                Back
              </button>
            )}
          </div>
        </form>
      </>
    );
  }

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="font-serif text-3xl">Checkout</h1>
      <p className="mt-1 mb-5 text-muted">
        This is a demo shop. No books are sent, so you can use made-up details.
      </p>
      <StockNotice show={adjusted && sending !== "placed"} />
      {content}
    </div>
  );
}

function Steps({ current }: { current: number }) {
  return (
    <ol className="mb-8 flex flex-wrap gap-x-7 gap-y-2.5 text-muted">
      {STEPS.map((name, i) => (
        <li
          key={name}
          aria-current={i === current ? "step" : undefined}
          className="flex items-center gap-2 aria-[current]:font-bold aria-[current]:text-foreground"
        >
          <span
            className={`grid size-7 place-items-center rounded-full border text-base ${
              i <= current ? "border-transparent bg-button text-on-button" : "border-line"
            }`}
          >
            {i + 1}
          </span>
          {name}
        </li>
      ))}
    </ol>
  );
}

interface CustomerFieldsProps {
  customer: Customer;
  errors: Errors;
  onChange: (name: keyof Customer, value: string) => void;
}

function CustomerFields({ customer, errors, onChange }: CustomerFieldsProps) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_8rem] gap-4 sm:grid-cols-[minmax(0,1fr)_11rem]">
      {FIELDS.map(({ name, label, autoComplete, short }) => (
        <div key={name} className={short || name === "city" ? "" : "col-span-2"}>
          <label htmlFor={`customer-${name}`} className="mb-1 block font-medium">
            {label}
          </label>
          <input
            id={`customer-${name}`}
            name={name}
            type={name === "email" ? "email" : "text"}
            autoComplete={autoComplete}
            required
            value={customer[name]}
            onChange={(event) => onChange(name, event.target.value)}
            aria-invalid={errors[name] ? true : undefined}
            aria-describedby={errors[name] ? `error-${name}` : undefined}
            className="h-12 w-full rounded-xs border border-line bg-background px-3.5 aria-invalid:border-2 aria-invalid:border-accent"
          />
          {errors[name] && (
            <p id={`error-${name}`} className="mt-1 text-base text-accent">
              {errors[name]}
            </p>
          )}
        </div>
      ))}
    </div>
  );
}

interface PaymentChoiceProps {
  value: PaymentMethod;
  onChange: (value: PaymentMethod) => void;
}

function PaymentChoice({ value, onChange }: PaymentChoiceProps) {
  return (
    <fieldset className="grid gap-2.5">
      <legend className="sr-only">Payment</legend>
      {(Object.keys(PAYMENT_NOTES) as PaymentMethod[]).map((method) => (
        <label
          key={method}
          className="flex cursor-pointer items-center gap-4 rounded-xs border border-line px-4 py-3.5 has-checked:border-foreground has-checked:ring-1 has-checked:ring-foreground"
        >
          <input
            type="radio"
            name="payment"
            checked={value === method}
            onChange={() => onChange(method)}
            className="size-5 flex-none accent-button"
          />
          <span>
            <span className="block font-bold">{PAYMENT_LABELS[method]}</span>
            <span className="block text-base text-muted">{PAYMENT_NOTES[method]}</span>
          </span>
        </label>
      ))}
    </fieldset>
  );
}

/** Checks the fields with the same rules as the server. */
function findErrors(customer: Customer): Errors {
  const result = customerSchema.safeParse(customer);
  if (result.success) return {};
  // Only the first message of each field is shown.
  return Object.fromEntries(
    result.error.issues.map(({ path, message }) => [path[0], message] as const).reverse(),
  );
}

function sendOrder(order: NewOrder): Promise<Response> {
  return fetch("/api/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(order),
  });
}

/** @returns 32 random hexadecimal digits */
function randomCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}
