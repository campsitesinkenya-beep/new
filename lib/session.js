// Visitors who are not signed in never need the account code, so it is only
// fetched once there is a session to read.
export const account = () => import("./data");
const signedIn = () => {
  try {
    return (
      /[?#&](code|access_token)=/.test(location.href) ||
      Object.keys(localStorage).some((k) => /^sb-.+-auth-token/.test(k))
    );
  } catch {
    return false;
  }
};
// Calls run(db) when there is an account to read. run may return a clean-up.
export function withAccount(run) {
  let off = false,
    started = false,
    stop;
  const go = () => {
    if (started) return;
    started = true;
    account().then(({ db }) => {
      if (!off) stop = run(db);
    });
  };
  if (signedIn()) go();
  else addEventListener("camp-auth", go, { once: true });
  return () => {
    off = true;
    removeEventListener("camp-auth", go);
    stop?.();
  };
}
// One public database call, without the account code.
export async function call(name, body) {
  const response = await fetch("/api/backend/rest/v1/rpc/" + name, {
    method: "POST",
    headers: { "content-type": "application/json" },
    credentials: "omit",
    keepalive: true,
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok)
    throw Object.assign(Error(data?.message || "Try again in a moment."), {
      code: data?.code,
    });
  return data;
}
