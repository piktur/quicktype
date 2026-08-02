// The `typescript-effect-schema` target used to call `emitDescription` only for
// enums, so JSON Schema `description`s were dropped from classes and their
// properties.  They are now emitted as Effect `.annotations({ description })`,
// which is what carries them back out through `JSONSchema.make`.

import {
    FetchingJSONSchemaStore,
    InputData,
    JSONSchemaInput,
    quicktype,
} from "quicktype-core";
import { describe, expect, test } from "vitest";

async function generateEffectSchema(schema: object): Promise<string> {
    const schemaInput = new JSONSchemaInput(new FetchingJSONSchemaStore());
    await schemaInput.addSource({
        name: "Foo",
        schema: JSON.stringify(schema),
    });
    const inputData = new InputData();
    inputData.addInput(schemaInput);

    const result = await quicktype({
        inputData,
        lang: "typescript-effect-schema",
    });
    return result.lines.join("\n");
}

describe("typescript-effect-schema descriptions", () => {
    test("emits class and property descriptions as annotations", async () => {
        const output = await generateEffectSchema({
            type: "object",
            description: "A foo.",
            properties: {
                bar: { type: "string", description: "The bar." },
                baz: { type: "integer", description: "The baz." },
            },
            required: ["bar"],
        });

        expect(output).toContain(
            '"bar": S.String.annotations({ description: "The bar." }),',
        );
        expect(output).toContain(
            '"baz": S.optional(S.NullOr(S.Number)).annotations({ description: "The baz." }),',
        );
        expect(output).toContain('}, { description: "A foo." }) {}');
    });

    test("emits enum descriptions as annotations", async () => {
        const output = await generateEffectSchema({
            type: "object",
            properties: {
                mode: {
                    type: "string",
                    enum: ["fast", "slow"],
                    description: "How fast.",
                },
            },
            required: ["mode"],
        });

        expect(output).toContain(
            ').annotations({ description: "How fast." });',
        );
    });

    test("escapes quotes and newlines in descriptions", async () => {
        const output = await generateEffectSchema({
            type: "object",
            properties: {
                bar: {
                    type: "string",
                    description: 'A "quoted" \\ backslash.',
                },
            },
            required: ["bar"],
        });

        expect(output).toContain(
            '.annotations({ description: "A \\"quoted\\" \\\\ backslash." })',
        );
    });

    test("renders nothing extra when there are no descriptions", async () => {
        const output = await generateEffectSchema({
            type: "object",
            properties: {
                bar: { type: "string" },
                baz: { type: "integer" },
            },
            required: ["bar"],
        });

        expect(output).not.toContain("annotations");
        expect(output).toContain('"bar": S.String,');
        expect(output).toContain("}) {}");
    });
});
