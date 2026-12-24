"use client";
import "./globals.css";
export default function GlobalError() {
  return (
    <html lang="en"><body><main><section className="section">
      <h1>The shop couldn’t load</h1>
      <p>The store isn’t answering right now. Wait a moment, then reload the page.</p>
      <p>If this is your shop, the server log shows the cause. It is usually the store domain or token.</p>
      <p><button className="button" onClick={() => location.reload()}>Reload</button></p>
    </section></main></body></html>
  );
}
