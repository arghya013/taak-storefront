import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { buildClientSchema, parse, validate } from "graphql";
import { expect, test } from "vitest";
import * as queries from "../lib/queries";

// Checks every query against Shopify's published Storefront API schema.
const file = createRequire(import.meta.url).resolve("@shopify/hydrogen-react/storefront.schema.json");
const json = JSON.parse(readFileSync(file, "utf8"));
const schema = buildClientSchema(json.data ?? json, { assumeValid: true });

test.each(Object.entries(queries))("%s matches the Shopify schema", (_, query) => {
  expect(validate(schema, parse(query)).map((e) => e.message)).toEqual([]);
});
