"use client";
export default function Failure({ reset }) {
  return (
    <main>
      <h1>We couldn’t load this page.</h1>
      <button onClick={reset}>Try again</button> <a href="/">Home</a>
    </main>
  );
}
