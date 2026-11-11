import { Button } from "@workspace/ui/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@workspace/ui/components/ui/field";
import { Input } from "@workspace/ui/components/ui/input";
import { useState } from "react";
import type { SyntheticEvent } from "react";
import { authClient } from "../../lib/auth-client.ts";
import { PasskeyNudge } from "./email-off-notices.tsx";
import { orphanGraceLine } from "./orphan-grace-line.ts";
import { ProviderButtons } from "./provider-buttons.tsx";
import { readField, useAuthSubmit } from "./use-auth-submit.ts";

/**
 * The email and password sign-up form. A new account is signed in at once.
 *
 * @param props - The form's props.
 * @param props.email - `AuthMethods.email`: whether reset mail exists.
 * @param props.graceSeconds - The bound `AUTH_ORPHAN_GRACE_SECONDS`, for the grace lines.
 * @param props.providers -The provider ids of `AuthMethods`.
 * @param props.redirect - The validated root-relative path to open after sign-up.
 * @returns The form.
 */
export const SignUpForm = ({
  email: emailLive,
  graceSeconds,
  providers,
  redirect,
}: {
  readonly email: boolean;
  readonly graceSeconds: number;
  readonly providers: ReadonlyArray<string>;
  readonly redirect: string;
}) => {
  const { message, pending, submit } = useAuthSubmit(redirect);
  const [graceLine, setGraceLine] = useState<string | null>(null);

  const onSubmit = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();

    const form = new FormData(event.currentTarget);
    const name = readField(form, "name");
    const email = readField(form, "email");
    const password = readField(form, "password");

    setGraceLine(null);
    submit((signal) =>
      authClient.signUp.email(
        { email, name, password },
        {
          onError: ({ error }) => {
            setGraceLine(orphanGraceLine(error, graceSeconds));
          },
          signal,
        },
      ),
    );
  };

  return (
    <>
      <form onSubmit={onSubmit}>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="name">Name</FieldLabel>
            <Input autoComplete="name" id="name" name="name" required type="text" />
          </Field>
          <Field>
            <FieldLabel htmlFor="email">Email</FieldLabel>
            <Input autoComplete="email" id="email" name="email" required type="email" />
          </Field>
          <Field>
            <FieldLabel htmlFor="password">Password</FieldLabel>
            <Input
              autoComplete="new-password"
              id="password"
              name="password"
              required
              type="password"
            />
          </Field>
          <FieldError>{message}</FieldError>
          {message === null || graceLine === null ? null : (
            <p className="text-muted-foreground text-sm">{graceLine}</p>
          )}
          <Button disabled={pending} type="submit">
            Create account
          </Button>
        </FieldGroup>
      </form>
      <PasskeyNudge email={emailLive} />
      <ProviderButtons callbackURL={redirect} providers={providers} />
    </>
  );
};
