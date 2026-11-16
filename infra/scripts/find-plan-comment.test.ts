import { assert, describe, it } from "@effect/vitest";
import { Effect, Option } from "effect";
import { PLAN_COMMENT_MARKER, findPlanComment } from "./find-plan-comment.ts";
import { renderSummary, verdictOf } from "./plan-prod.ts";

/**
 * The login of the comments the `infra-plan` job posts with `GITHUB_TOKEN`.
 */
const BOT = "github-actions[bot]";

/**
 * One issue comment as `gh api` returns it, reduced to the fields the finder reads.
 */
const comment = (id: number, login: string, body: string) => ({ body, id, user: { login } });

/**
 * A comment body that carries the marker, as the job writes it.
 */
const PLAN_BODY = `${PLAN_COMMENT_MARKER}\n\n### prod plan\n`;

/**
 * Run the finder over a comment list written as JSON.
 */
const find = (comments: ReadonlyArray<unknown>) => findPlanComment(JSON.stringify(comments));

describe("findPlanComment", () => {
  it.effect("finds nothing in a pull request with no comments", () =>
    Effect.gen(function* noComments() {
      assert.deepStrictEqual(yield* find([]), Option.none());
    }),
  );

  it.effect("finds the id of the comment the Actions bot marked", () =>
    Effect.gen(function* byBot() {
      const found = yield* find([
        comment(10, "aidenzepp", "Looks good."),
        comment(11, BOT, PLAN_BODY),
        comment(12, BOT, "Alchemy preview: https://example.workers.dev"),
      ]);

      assert.deepStrictEqual(found, Option.some(11));
    }),
  );

  it.effect("ignores a marker in a comment by any other author", () =>
    Effect.gen(function* byOther() {
      const found = yield* find([
        comment(10, "aidenzepp", PLAN_BODY),
        comment(11, "someone-else", PLAN_BODY),
        { body: PLAN_BODY, id: 12, user: null },
        { body: PLAN_BODY, id: 13 },
      ]);

      assert.deepStrictEqual(found, Option.none());
    }),
  );

  it.effect("takes the bot's comment when another user also carries the marker", () =>
    Effect.gen(function* byBoth() {
      const found = yield* find([
        comment(10, "someone-else", PLAN_BODY),
        comment(11, BOT, PLAN_BODY),
        comment(12, "aidenzepp", PLAN_BODY),
      ]);

      assert.deepStrictEqual(found, Option.some(11));
    }),
  );

  it.effect("ignores a bot comment without the marker and a comment with no body", () =>
    Effect.gen(function* unmarked() {
      const found = yield* find([
        comment(10, BOT, "no marker here"),
        { id: 11, user: { login: BOT } },
      ]);

      assert.deepStrictEqual(found, Option.none());
    }),
  );

  it.effect("fails through the error channel on input that is not a comment list", () =>
    Effect.gen(function* malformed() {
      const inputs = [
        "",
        "not json",
        '{"id":1}',
        JSON.stringify([{ body: PLAN_BODY, id: "1", user: { login: BOT } }]),
        JSON.stringify([{ body: PLAN_BODY, id: 1.5, user: { login: BOT } }]),
        JSON.stringify([{ body: 7, id: 1, user: { login: BOT } }]),
      ];

      for (const input of inputs) {
        const error = yield* Effect.flip(findPlanComment(input));

        assert.strictEqual(error._tag, "FindPlanCommentError");
        assert.include(error.message, "not a JSON array of comments");
      }
    }),
  );

  it.effect("keeps the marker out of any plan row the summary renders", () =>
    Effect.gen(function* inertMarker() {
      const verdict = yield* verdictOf([
        {
          action: "update",
          bindings: [],
          fqn: PLAN_COMMENT_MARKER,
          logicalId: "Marker",
          resourceType: PLAN_COMMENT_MARKER,
        },
      ]);

      assert.notInclude(renderSummary(verdict), PLAN_COMMENT_MARKER);
    }),
  );
});
