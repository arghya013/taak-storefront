import Link from "next/link";
import { cookies } from "next/headers";
import { SESSION, loginConfig, readSession } from "@/lib/login";
import styles from "./account-link.module.css";

/** The header link. Nothing at all while sign-in is switched off. */
export async function AccountLink() {
  if (!loginConfig()) return null;
  const customer = readSession((await cookies()).get(SESSION)?.value);
  return customer ? <Link href="/account" className={styles.link}>Account</Link> : <a href="/account/login" className={styles.link}>Sign in</a>;
}
