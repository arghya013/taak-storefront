const card = /* GraphQL */ `
  fragment Card on Product {
    id handle title availableForSale
    priceRange { minVariantPrice { amount currencyCode } maxVariantPrice { amount } }
    featuredImage { url altText }
  }`;

const cart = /* GraphQL */ `
  fragment CartFields on Cart {
    id checkoutUrl totalQuantity
    cost { subtotalAmount { amount currencyCode } }
    lines(first: 100) {
      nodes {
        id quantity
        cost { totalAmount { amount currencyCode } }
        merchandise {
          ... on ProductVariant { title image { url altText } product { title handle } }
        }
      }
    }
  }`;

export const PRODUCTS = /* GraphQL */ `
  query Products($first: Int!, $after: String, $query: String, $sortKey: ProductSortKeys, $reverse: Boolean, $country: CountryCode)
  @inContext(country: $country) {
    products(first: $first, after: $after, query: $query, sortKey: $sortKey, reverse: $reverse) {
      nodes { ...Card }
      pageInfo { hasNextPage endCursor }
    }
  }
  ${card}`;

export const COLLECTION = /* GraphQL */ `
  query CollectionProducts($handle: String!, $first: Int!, $after: String, $sortKey: ProductCollectionSortKeys, $reverse: Boolean, $country: CountryCode)
  @inContext(country: $country) {
    collection(handle: $handle) {
      products(first: $first, after: $after, sortKey: $sortKey, reverse: $reverse) {
        nodes { ...Card }
        pageInfo { hasNextPage endCursor }
      }
    }
  }
  ${card}`;

export const COLLECTIONS = /* GraphQL */ `
  query Collections { collections(first: 8) { nodes { handle title } } }`;

export const PRODUCT = /* GraphQL */ `
  query Product($handle: String!, $country: CountryCode) @inContext(country: $country) {
    product(handle: $handle) {
      ...Card
      description
      images(first: 8) { nodes { url altText } }
      options { name optionValues { name } }
      variants(first: 100) {
        nodes {
          id title availableForSale
          price { amount currencyCode }
          compareAtPrice { amount currencyCode }
          selectedOptions { name value }
          image { url altText }
        }
      }
    }
  }
  ${card}`;

export const CART = /* GraphQL */ `
  query Cart($id: ID!) { cart(id: $id) { ...CartFields } }
  ${cart}`;

export const CART_CREATE = /* GraphQL */ `
  mutation CartCreate($input: CartInput!) {
    cartCreate(input: $input) { cart { ...CartFields } userErrors { message } warnings { message } }
  }
  ${cart}`;

export const CART_ADD = /* GraphQL */ `
  mutation CartAdd($cartId: ID!, $lines: [CartLineInput!]!) {
    cartLinesAdd(cartId: $cartId, lines: $lines) { cart { ...CartFields } userErrors { message } warnings { message } }
  }
  ${cart}`;

export const CART_UPDATE = /* GraphQL */ `
  mutation CartUpdate($cartId: ID!, $lines: [CartLineUpdateInput!]!) {
    cartLinesUpdate(cartId: $cartId, lines: $lines) { cart { ...CartFields } userErrors { message } warnings { message } }
  }
  ${cart}`;
