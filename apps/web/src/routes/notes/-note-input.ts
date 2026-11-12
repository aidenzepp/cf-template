import { NOTE_BODY_MAX_LENGTH, NOTE_TITLE_MAX_LENGTH } from "@workspace/contract/domain/note";
import { Schema } from "effect";
import { required } from "../../components/form/fields.ts";

/**
 * The fields of the note form, create and edit alike. They carry the contract's limits
 * (`NoteCreate`, `NotePatch`) with a line for each, and a title is not empty. What decodes here
 * also decodes as the contract's request.
 */
export const NoteInput = Schema.Struct({
  body: Schema.String.check(
    Schema.isMaxLength(NOTE_BODY_MAX_LENGTH, {
      message: `Use at most ${NOTE_BODY_MAX_LENGTH} characters.`,
    }),
  ),
  title: required("Enter a title.").check(
    Schema.isMaxLength(NOTE_TITLE_MAX_LENGTH, {
      message: `Use at most ${NOTE_TITLE_MAX_LENGTH} characters.`,
    }),
  ),
});
