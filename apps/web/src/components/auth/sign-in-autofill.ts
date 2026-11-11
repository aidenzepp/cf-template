import { Effect } from "effect";

/**
 * The email input's `autocomplete` tokens: `webauthn` lets the browser offer saved passkeys in the
 * field's autofill menu.
 */
export const EMAIL_AUTOCOMPLETE = "username webauthn";

/**
 * The browser's `PublicKeyCredential` as far as the autofill guard reads it.
 */
interface ConditionalMediation {
  readonly isConditionalMediationAvailable?: () => Promise<boolean>;
}

/**
 * Starts the conditional-UI passkey sign-in, only when the browser reports conditional mediation
 * as available. A failure at any step, including an abort, is dropped without output.
 *
 * @param signIn - Runs `signIn.passkey`.
 * @param credential - `PublicKeyCredential`, or `undefined` when the browser has none.
 * @param signal - Aborted when the form unmounts; also stops a call that has not started.
 * @returns The effect to run.
 */
export const passkeyAutofill = <Result>(
  signIn: (options: {
    readonly autoFill: true;
    readonly fetchOptions: { readonly signal: AbortSignal };
  }) => PromiseLike<Result>,
  credential: ConditionalMediation | undefined,
  signal: AbortSignal,
) =>
  Effect.gen(function* autofill() {
    const detect = credential?.isConditionalMediationAvailable;

    if (detect === undefined) {
      return;
    }

    const available = yield* Effect.tryPromise({
      catch: () => false,
      try: () => detect.call(credential),
    });

    if (available && !signal.aborted) {
      yield* Effect.tryPromise({
        catch: () => false,
        try: () => signIn({ autoFill: true, fetchOptions: { signal } }),
      });
    }
  }).pipe(Effect.ignore);
