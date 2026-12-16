import type { Instrumentation } from "next";

// Every error the server did not handle (pages, actions, API routes): lib/error-mail.ts tells the operator.
export const onRequestError: Instrumentation.onRequestError = async (error, _request, context) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { reportError } = await import("./lib/error-mail");
  await reportError(error, context);
};
