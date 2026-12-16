import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/mpesa/callback")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let payload: unknown;
        try {
          payload = await request.json();
        } catch {
          return Response.json({ ResultCode: 1, ResultDesc: "Invalid JSON" }, { status: 400 });
        }
        if (typeof payload !== "object" || payload === null || Array.isArray(payload)) {
          return Response.json(
            { ResultCode: 1, ResultDesc: "Invalid callback payload" },
            { status: 400 },
          );
        }
        const body = "Body" in payload ? payload.Body : null;
        const callback =
          typeof body === "object" && body !== null && "stkCallback" in body
            ? body.stkCallback
            : null;
        if (typeof callback !== "object" || callback === null || !("ResultCode" in callback)) {
          return Response.json(
            { ResultCode: 1, ResultDesc: "Invalid callback payload" },
            { status: 400 },
          );
        }
        if (typeof callback.ResultCode !== "number") {
          return Response.json(
            { ResultCode: 1, ResultDesc: "Invalid callback payload" },
            { status: 400 },
          );
        }

        console.info("[M-Pesa] STK callback received", {
          resultCode: callback.ResultCode,
          resultDescription:
            "ResultDesc" in callback && typeof callback.ResultDesc === "string"
              ? callback.ResultDesc
              : undefined,
        });
        return Response.json({ ResultCode: 0, ResultDesc: "Accepted" });
      },
    },
  },
});
