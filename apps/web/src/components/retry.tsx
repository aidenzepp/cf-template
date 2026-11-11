import { useRouter } from "@tanstack/react-router";
import { Button } from "@workspace/ui/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@workspace/ui/components/ui/empty";

/**
 * The retry screen of a session read that could not complete. It clears nothing: the person stays
 * signed in, and the button runs the route's loaders again.
 *
 * @returns The screen.
 */
export const Retry = () => {
  const router = useRouter();

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 p-4">
      <Empty>
        <EmptyHeader>
          <EmptyTitle>We could not check your sign-in.</EmptyTitle>
          <EmptyDescription>
            This page needs it. You are not signed out. Try again in a moment.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button
            onClick={() => {
              void router.invalidate();
            }}
          >
            Try again
          </Button>
        </EmptyContent>
      </Empty>
    </main>
  );
};
