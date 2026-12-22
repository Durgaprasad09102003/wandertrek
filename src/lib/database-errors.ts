const unavailable = new Set([
  "MongooseServerSelectionError",
  "MongoServerSelectionError",
  "MongoNetworkError",
  "MongoNetworkTimeoutError",
  "MongoNotConnectedError",
  "MongoTopologyClosedError",
  "MongoPoolClearedError",
  "MongoServerClosedError",
]);
export function isDatabaseUnavailable(error: unknown) {
  return (
    error instanceof Error &&
    (unavailable.has(error.name) ||
      /^query(Srv|Txt) (ENOTFOUND|ECONNREFUSED|ETIMEOUT|EAI_AGAIN)\b/.test(error.message))
  );
}
export function unavailableResponse() {
  const message = "The database is temporarily unavailable. Please try again shortly.";
  return Response.json(
    { message, error: message },
    { status: 503, headers: { "Retry-After": "5", "Cache-Control": "no-store" } },
  );
}
