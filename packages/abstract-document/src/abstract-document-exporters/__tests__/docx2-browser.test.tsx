import * as AI from "abstract-image";
import jszip from "jszip";
import { afterEach, describe, expect, test, vi } from "vitest";
import { AbstractDoc, Image, Paragraph, Section, render } from "../../abstract-document-jsx/index.js";
import type * as AD from "../../abstract-document/index.js";
import { exportToHTML5Blob } from "../docx2/render.js";

// The browser has no Node Buffer, which a docx's images were made with
describe("docx export without Node's Buffer", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  test("a png image is embedded as it is", async () => {
    vi.stubGlobal("Buffer", undefined);
    const media = await mediaOf(docOf(AI.createBinaryImage({ x: 0, y: 0 }, { x: 1, y: 1 }, "png", { type: "bytes", bytes: png }), AI.white));
    expect(media.filter((m) => m.name.endsWith(".png")).map((m) => m.bytes)).toContainEqual(png);
  });

  test("a drawn image is embedded as an svg, its png image in it as a data url", async () => {
    vi.stubGlobal("Buffer", undefined);
    const media = await mediaOf(
      docOf(
        AI.createGroup("g", [
          AI.createRectangle({ x: 0, y: 0 }, { x: 1, y: 1 }, AI.black, 1, AI.white),
          AI.createBinaryImage({ x: 0, y: 0 }, { x: 1, y: 1 }, "png", { type: "bytes", bytes: png }),
        ]),
        AI.white
      )
    );
    const svg = media.find((m) => m.name.endsWith(".svg"));
    expect(svg && new TextDecoder().decode(svg.bytes)).toContain(`href="data:image/png;base64,${pngBase64}"`);
  });
});

const pngBase64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO6pH7sAAAAASUVORK5CYII=";
const png = Uint8Array.from(atob(pngBase64), (c) => c.charCodeAt(0));

function docOf(component: AI.Component, background: AI.Color): AD.AbstractDoc.AbstractDoc {
  const imageResource = {
    id: "image",
    renderScale: 1,
    abstractImage: AI.createAbstractImage({ x: 0, y: 0 }, { width: 1, height: 1 }, background, [component]),
  };
  return render(
    <AbstractDoc>
      <Section>
        <Paragraph>
          <Image width={1} height={1} imageResource={imageResource} />
        </Paragraph>
      </Section>
    </AbstractDoc>
  ) as AD.AbstractDoc.AbstractDoc;
}

async function mediaOf(doc: AD.AbstractDoc.AbstractDoc): Promise<ReadonlyArray<{ readonly name: string; readonly bytes: Uint8Array }>> {
  const docx = await (await exportToHTML5Blob(doc)).arrayBuffer();
  // Read back with Node's jszip, which needs it
  vi.unstubAllGlobals();
  const zip = await jszip.loadAsync(docx);
  return Promise.all(
    Object.values(zip.files)
      .filter((f) => f.name.startsWith("word/media/"))
      .map(async (f) => ({ name: f.name, bytes: await f.async("uint8array") }))
  );
}
