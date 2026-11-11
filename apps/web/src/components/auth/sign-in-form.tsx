import { Button } from "@workspace/ui/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@workspace/ui/components/ui/field";
import { Input } from "@workspace/ui/components/ui/input";
import { useEffect } from "react";
import type { SyntheticEvent } from "react";
import { authClient } from "../../lib/auth-client.ts";
import type { fork as Fork } from "../../runtime.ts";
import { PasswordResetNotice } from "./email-off-notices.tsx";
import { ProviderButtons } from "./provider-buttons.tsx";
import { EMAIL_AUTOCOMPLETE, passkeyAutofill } from "./sign-in-autofill.ts";
import { readField, useAuthSubmit } from "./use-auth-submit.ts";

/**
 * The email and password sign-in form, with a button per live provider.
 *
 * @param props - The form's props.
 * @param props.email - `AuthMethods.email`: whether reset mail exists.
 * @param props.fork - The web runtime's `fork`, injected so this module never loads the runtime.
 * @param props.providers -The provider ids of `AuthMethods`.
 * @param props.redirect - The validated root-relative path to open after sign-in.
 * @returns The form.
 */
export const SignInForm = ({
  email: emailLive,
  fork,
  providers,
  redirect,
}: {
  readonly email: boolean;
  readonly fork: typeof Fork;
  readonly providers: ReadonlyArray<string>;
  readonly redirect: string;
}) => {
  const { message, pending, submit } = useAuthSubmit(redirect);

  useEffect(() => {
    const controller = new AbortController();
    const credential = typeof PublicKeyCredential === "undefined" ? undefined : PublicKeyCredential;

    fork(passkeyAutofill(authClient.signIn.passkey, credential, controller.signal), {
      signal: controller.signal,
    });

    return () => {
      controller.abort();
    };
  }, [fork]);

  const onSubmit = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();

    const form = new FormData(event.currentTarget);
    const email = readField(form, "email");
    const password = readField(form, "password");

    submit((signal) => authClient.signIn.email({ email, password }, { signal }));
  };

  return (
    <>
      <form onSubmit={onSubmit}>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="email">Email</FieldLabel>
            <Input
              autoComplete={EMAIL_AUTOCOMPLETE}
              id="email"
              name="email"
              required
              type="email"
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="password">Password</FieldLabel>
            <Input
              autoComplete="current-password"
              id="password"
              name="password"
              required
              type="password"
            />
          </Field>
          <FieldError>{message}</FieldError>
          <Button disabled={pending} type="submit">
            Sign in
          </Button>
        </FieldGroup>
      </form>
      <PasswordResetNotice email={emailLive} />
      <ProviderButtons callbackURL={redirect} providers={providers} />
    </>
  );
};
