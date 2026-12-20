export function onRequestError(error, request, context) {
  console.error(
    JSON.stringify({
      event: "server_error",
      route: context.routePath,
      method: request.method,
      digest: error.digest || "unknown",
    }),
  );
}
