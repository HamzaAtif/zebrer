"use client";
export default function ErrorPage({ reset }: { reset: () => void }) { return <main className="page-shell gate-page"><p className="eyebrow">Something went wrong</p><h1>We could not load this page.</h1><p>No order action should be repeated until you confirm its status in your account.</p><button className="button button-primary" onClick={reset}>Try again</button></main>; }

