import { AuthUnavailable } from "@workspace/contract/domain/auth-errors";

/**
 * The message of an {@link AuthUnavailable}. The router serializes an error to its message alone,
 * so the browser recognizes the failure by this text, not by its class.
 */
const AUTH_UNAVAILABLE_MESSAGE = new AuthUnavailable({ retryAfterSeconds: 0 }).message;

/**
 * Whether a route error is the sign-in outage the root `beforeLoad` reports.
 *
 * @param error - The error the router hands to the root `errorComponent`.
 * @returns `true` for an {@link AuthUnavailable}, on the server and after hydration.
 */
export const isAuthUnavailable = (error: Error): boolean =>
  error.message === AUTH_UNAVAILABLE_MESSAGE;
