import { createHmac } from "node:crypto";
import { afterEach, expect, test, vi } from "vitest";
import { createOrder, getRazorpayKeys, isValidSignature, toPaise } from "../lib/razorpay";

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

test("only a genuine signature for this exact order passes", () => {
  const good = createHmac("sha256", "s3cret").update("order_1|pay_1").digest("hex");
  expect(isValidSignature("order_1", "pay_1", good, "s3cret")).toBe(true);
  expect(isValidSignature("order_2", "pay_1", good, "s3cret")).toBe(false);
  expect(isValidSignature("order_1", "pay_1", good, "other")).toBe(false);
  expect(isValidSignature("order_1", "pay_1", "", "s3cret")).toBe(false);
});

test("live keys are refused", () => {
  vi.stubEnv("RAZORPAY_KEY_ID", "rzp_live_abc");
  vi.stubEnv("RAZORPAY_KEY_SECRET", "x");
  expect(() => getRazorpayKeys()).toThrow("test key");
});

test("orders are sent in paise with basic auth", async () => {
  vi.stubEnv("RAZORPAY_KEY_ID", "rzp_test_abc");
  vi.stubEnv("RAZORPAY_KEY_SECRET", "x");
  const mock = vi.fn(async (_url: string, _init: RequestInit) => Response.json({ id: "order_1", amount: 38000, currency: "INR" }));
  vi.stubGlobal("fetch", mock);
  await createOrder({ amount: "380.00", currencyCode: "INR" });
  const init = mock.mock.calls[0][1];
  expect(JSON.parse(init.body as string)).toMatchObject({ amount: 38000, currency: "INR" });
  expect(init.headers).toMatchObject({ Authorization: `Basic ${btoa("rzp_test_abc:x")}` });
  expect(toPaise({ amount: "19.99", currencyCode: "INR" })).toBe(1999);
});
