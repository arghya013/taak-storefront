import type { Metadata } from "next";
import { cookies } from "next/headers";
import { SESSION, loginConfig, readSession } from "@/lib/login";
import styles from "./account.module.css";

export const metadata: Metadata = { title: "Your account", robots: { index: false } };

const problems: Record<string, string> = {
  away: "Signing in is not possible right now. You can still shop and check out. Please try again in a few minutes.",
  failed: "That sign-in did not work or took too long. Please try again.",
};

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ problem?: string }> }) {
  if (!loginConfig()) {
    return (
      <section className={styles.account}>
        <h1>Your account</h1>
        <p>This shop has no accounts at the moment. You can shop and check out without one.</p>
      </section>
    );
  }
  const customer = readSession((await cookies()).get(SESSION)?.value);
  const problem = problems[(await searchParams).problem ?? ""];
  return (
    <section className={styles.account}>
      <h1>{customer ? `Hello${customer.name ? `, ${customer.name}` : ""}` : "Your account"}</h1>
      {problem && !customer && <p role="alert">{problem}</p>}
      {customer ? (
        <>
          <p>You are signed in{customer.email ? ` as ${customer.email}` : ""}.</p>
          <form action="/account/logout" method="post"><button type="submit" className="button">Sign out</button></form>
        </>
      ) : (
        <>
          <p>Sign in, or make an account on the next page.</p>
          {/* Not a Link: Next.js would open it in advance and start a sign-in nobody asked for. */}
          <p><a className="button" href="/account/login">Sign in</a></p>
        </>
      )}
    </section>
  );
}
