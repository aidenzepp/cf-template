/**
 * The line that tells a person how long an abandoned sign-up holds its email, or `null` when the
 * failure is not one the grace explains. It follows `authErrorCopy`'s own line for the same error.
 *
 * @param error - The failed call's status and code.
 * @param error.status - The HTTP status of the failure.
 * @param error.code - The Better Auth error code, when there is one.
 * @param graceSeconds - The bound `AUTH_ORPHAN_GRACE_SECONDS`.
 * @returns The grace line, or `null`.
 */
export const orphanGraceLine = (
  error: { readonly status: number; readonly code?: string | undefined },
  graceSeconds: number,
): string | null => {
  const count = Math.ceil(graceSeconds / 60);
  const minutes = count === 1 ? "1 minute" : `${count} minutes`;

  if (error.status >= 500) {
    return `We couldn't finish creating your account. Wait ${minutes}, then sign up again with the same email, or use another email.`;
  }

  return error.code === "USER_ALREADY_EXISTS"
    ? `If you just tried to sign up and it failed, wait ${minutes} and sign up again.`
    : null;
};
