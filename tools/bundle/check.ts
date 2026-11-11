import { BunRuntime, BunServices } from "@effect/platform-bun";
import { Console, Effect, FileSystem, Path, Schema } from "effect";

/**
 * The initial-JavaScript budget for `web`, in bytes. A kilobyte here is 1000 bytes.
 */
export const BUDGET = 450_000;

/**
 * The part of Vite's client manifest this check reads: each chunk's file, whether it is an entry,
 * and the manifest keys of its static imports. `dynamicImports` is left out on purpose: a chunk
 * loaded on demand is not initial.
 */
export const Manifest = Schema.Record(
  Schema.String,
  Schema.Struct({
    file: Schema.String,
    imports: Schema.optional(Schema.Array(Schema.String)),
    isEntry: Schema.optional(Schema.Boolean),
  }),
);

/**
 * The files of the entry chunks and their static `imports` closure, each once, JavaScript only.
 */
export const initialFiles = (manifest: typeof Manifest.Type): ReadonlyArray<string> => {
  const seen = new Set<string>();

  const visit = (key: string): void => {
    if (!seen.has(key) && manifest[key] !== undefined) {
      seen.add(key);

      for (const imported of manifest[key].imports ?? []) {
        visit(imported);
      }
    }
  };

  for (const [key, chunk] of Object.entries(manifest)) {
    if (chunk.isEntry === true) {
      visit(key);
    }
  }

  return [...seen].flatMap((key) => {
    const { file } = manifest[key] ?? { file: "" };

    return file.endsWith(".js") ? [file] : [];
  });
};

/**
 * The line printed on every run: the measured bytes beside the budget.
 */
export const report = (bytes: number): string =>
  `web initial JavaScript: ${bytes} B (budget ${BUDGET} B)`;

/**
 * Sums the byte size of the manifest's initial JavaScript, reading each file under `clientDir`.
 */
export const initialBytes = Effect.fn("bundle.initialBytes")(function* initialBytes(
  clientDir: string,
) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;

  const manifest = yield* fs
    .readFileString(path.join(clientDir, ".vite", "manifest.json"))
    .pipe(Effect.flatMap(Schema.decodeUnknownEffect(Schema.fromJsonString(Manifest))));

  const sizes = yield* Effect.all(
    initialFiles(manifest).map((file) =>
      fs.stat(path.join(clientDir, file)).pipe(Effect.map((info) => Number(info.size))),
    ),
  );

  return sizes.reduce((sum, size) => sum + size, 0);
});

if (import.meta.main) {
  BunRuntime.runMain(
    Effect.gen(function* main() {
      const path = yield* Path.Path;

      const clientDir = yield* path.fromFileUrl(
        new URL("../../apps/web/dist/client", import.meta.url),
      );

      const bytes = yield* initialBytes(clientDir);

      yield* Console.log(report(bytes));

      if (bytes > BUDGET) {
        yield* Effect.sync(() => {
          process.exitCode = 1;
        });
      }
    }).pipe(Effect.provide(BunServices.layer)),
  );
}
