import { useRef } from "react";

/** Works on every page, unlike crypto.randomUUID, which needs HTTPS or localhost. */
const newId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");

/**
 * Sends a request with an ID, so the server saves it once. If the connection
 * drops and the person tries again with the same details, the ID stays the
 * same. After a success, or with other details, the next request is a new one.
 */
export function useRequestId() {
  const last = useRef({ details: "", id: "" });

  return async function send<Body extends object, Result>(
    body: Body,
    request: (body: Body & { request_id: string }) => Promise<Result>,
  ): Promise<Result> {
    const details = JSON.stringify(body);
    if (last.current.details !== details) {
      last.current = { details, id: newId() };
    }
    const result = await request({ ...body, request_id: last.current.id });
    last.current = { details: "", id: "" };
    return result;
  };
}
