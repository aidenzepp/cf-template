import { BunRuntime, BunServices } from "@effect/platform-bun";
import { Array as Arr, Console, Effect, FileSystem, Option, Schema, Stdio } from "effect";

/**
 * The hidden marker on the first line of the `infra-plan` pull request comment. It is an HTML
 * comment, so GitHub does not show it, and `plan-prod.ts` strips `<` and `>` from every plan row
 * it renders, so a row name cannot spell it. The workflow reads it through `--marker`, so this
 * constant is the only place it is written.
 */
export const PLAN_COMMENT_MARKER = "<!-- infra-plan -->";

/**
 * The login GitHub gives the comments a workflow posts with `GITHUB_TOKEN`. A `[bot]` login cannot
 * be registered by a person, so a comment under it was posted by an Actions job of this repository.
 */
const PLAN_COMMENT_AUTHOR = "github-actions[bot]";

/**
 * The usage of the command, shown with every argument failure.
 */
const USAGE =
  "Usage, from the repository root: bun infra/scripts/find-plan-comment.ts <comments.json> prints the id of the infra-plan comment, or nothing; bun infra/scripts/find-plan-comment.ts --marker prints the marker.";

/**
 * The failure of a comment list that does not decode, or of arguments that are not a request.
 */
class FindPlanCommentError extends Schema.TaggedError<
  FindPlanCommentError,
  { readonly brand: unique symbol }
>()("FindPlanCommentError", {
  message: Schema.String,
}) {}

/**
 * The fields of a pull request's issue comments this script reads, as `gh api` returns them. A
 * comment of a deleted account has no `user` and a comment may omit its `body`; every other field
 * is ignored.
 */
const Comments = Schema.Array(
  Schema.Struct({
    body: Schema.optional(Schema.String),
    id: Schema.Int,
    user: Schema.optional(Schema.NullOr(Schema.Struct({ login: Schema.String }))),
  }),
);

/**
 * The failure of a comment list that does not decode.
 *
 * @param error - The schema error.
 * @returns The failure naming it and the command that produces a list this script reads.
 */
const undecodable = (error: Schema.SchemaError) =>
  new FindPlanCommentError({
    message: `The pull request comments are not a JSON array of comments with a numeric id (${error.message}). Pass the output of "gh api --paginate" through "jq -s 'add // []'".`,
  });

/**
 * Find the `infra-plan` comment in a pull request's comment list. A comment counts only when its
 * body carries {@link PLAN_COMMENT_MARKER} and the Actions bot wrote it, so a person's comment
 * that copies the marker is never updated. The first such comment in list order wins.
 *
 * @param text - The JSON array of issue comments from `gh api repos/<repo>/issues/<n>/comments`.
 * @returns The id of the comment to update, or none when no comment qualifies; fails when the text
 *   is not a comment list.
 */
export const findPlanComment = (text: string) =>
  Schema.decodeEffect(Schema.fromJsonString(Comments))(text).pipe(
    Effect.mapError(undecodable),
    Effect.map((comments) =>
      Arr.findFirst(
        comments,
        (comment) =>
          comment.user?.login === PLAN_COMMENT_AUTHOR &&
          comment.body?.includes(PLAN_COMMENT_MARKER) === true,
      ).pipe(Option.map((comment) => comment.id)),
    ),
  );

/**
 * One command line: print the marker, or find the comment in the list the file holds.
 */
type Request = { readonly kind: "marker" } | { readonly kind: "find"; readonly path: string };

/**
 * Read the arguments after the script path: `--marker`, or the path of one comments file.
 *
 * @param args - The process arguments after the script path.
 * @returns The request, or a failure on any other arguments.
 */
const parseRequest = (
  args: ReadonlyArray<string>,
): Effect.Effect<Request, FindPlanCommentError> => {
  const [first, ...extra] = args;

  if (first === "--marker" && extra.length === 0) {
    return Effect.succeed({ kind: "marker" });
  }

  return first !== undefined && !first.startsWith("--") && extra.length === 0
    ? Effect.succeed({ kind: "find", path: first })
    : Effect.fail(new FindPlanCommentError({ message: USAGE }));
};

/**
 * The program: print the marker for `--marker`, otherwise read the comment list from the file
 * named by the one argument and print the id of the `infra-plan` comment, or nothing.
 */
const program = Effect.gen(function* program() {
  const request = yield* parseRequest(yield* (yield* Stdio.Stdio).args);

  if (request.kind === "marker") {
    yield* Console.log(PLAN_COMMENT_MARKER);
  } else {
    const fs = yield* FileSystem.FileSystem;
    const id = yield* findPlanComment(yield* fs.readFileString(request.path));

    if (Option.isSome(id)) {
      yield* Console.log(id.value);
    }
  }
});

if (import.meta.main) {
  BunRuntime.runMain(
    program.pipe(
      Effect.tapError((failure) => Console.error(failure.message)),
      Effect.provide(BunServices.layer),
    ),
    { disableErrorReporting: true },
  );
}
