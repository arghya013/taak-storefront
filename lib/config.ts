// Read at request time, so one Docker image works for any store.
export function getConfig() {
  const domain = process.env.SHOPIFY_STORE_DOMAIN?.trim().toLowerCase() ?? "";
  if (domain && !/^[a-z0-9][a-z0-9-]*\.myshopify\.com$/.test(domain)) {
    throw new Error("SHOPIFY_STORE_DOMAIN must look like your-store.myshopify.com (no https://, no path).");
  }
  return {
    domain,
    demo: domain === "",
    storeName: process.env.STORE_NAME?.trim() || "Taak",
    country: process.env.SHOPIFY_COUNTRY?.trim().toUpperCase() || "IN",
    apiVersion: process.env.SHOPIFY_API_VERSION?.trim() || "2026-10",
    privateToken: process.env.SHOPIFY_STOREFRONT_PRIVATE_TOKEN?.trim() || "",
    publicToken: process.env.SHOPIFY_STOREFRONT_PUBLIC_TOKEN?.trim() || "",
  };
}
