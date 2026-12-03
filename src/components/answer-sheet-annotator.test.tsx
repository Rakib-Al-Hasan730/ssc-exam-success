import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AnswerSheetAnnotator } from "./answer-sheet-annotator";

class TestPointerEvent extends MouseEvent {
  readonly pointerId: number;
  constructor(type: string, init: PointerEventInit = {}) {
    super(type, init);
    this.pointerId = init.pointerId ?? 1;
  }
}

const context = {
  clearRect: vi.fn(),
  save: vi.fn(),
  restore: vi.fn(),
  fillText: vi.fn(),
  strokeRect: vi.fn(),
  beginPath: vi.fn(),
  moveTo: vi.fn(),
  lineTo: vi.fn(),
  stroke: vi.fn(),
};

function mockCanvas(canvas: HTMLCanvasElement) {
  Object.defineProperty(canvas, "getBoundingClientRect", {
    configurable: true,
    value: () => ({
      x: 0, y: 0, top: 0, left: 0, right: 600, bottom: 800,
      width: 600, height: 800, toJSON: () => ({}),
    }),
  });
  Object.defineProperty(canvas, "setPointerCapture", {
    configurable: true,
    value: vi.fn(),
  });
}

async function flushDraftSave() {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(700);
  });
}

describe("answer sheet annotation tools", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("PointerEvent", TestPointerEvent);
    vi.clearAllMocks();
    vi.spyOn(HTMLCanvasElement.prototype, "getContext")
      .mockReturnValue(context as unknown as CanvasRenderingContext2D);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("places keyboard-entered text on the answer sheet and autosaves the text stroke", async () => {
    const onDraftChange = vi.fn().mockResolvedValue(undefined);
    const { container } = render(
      <AnswerSheetAnnotator
        src="https://example.test/answer.png"
        fileName="answer.png"
        onDraftChange={onDraftChange}
        onSave={vi.fn()}
      />,
    );
    const canvas = container.querySelector("canvas");
    expect(canvas).not.toBeNull();
    mockCanvas(canvas!);

    fireEvent.click(screen.getByRole("button", { name: /T Text/ }));
    fireEvent.change(screen.getByPlaceholderText(/কীবোর্ড দিয়ে মন্তব্য লিখুন/), {
      target: { value: "ভালো নম্বর" },
    });
    fireEvent.pointerDown(canvas!, { clientX: 120, clientY: 160, pointerId: 1 });
    await flushDraftSave();

    expect(context.fillText).toHaveBeenCalledWith("ভালো নম্বর", 240, 320);
    expect(onDraftChange).toHaveBeenLastCalledWith([
      expect.objectContaining({ tool: "text", text: "ভালো নম্বর" }),
    ]);
  });

  it("draws and autosaves a rectangle/box stroke", async () => {
    const onDraftChange = vi.fn().mockResolvedValue(undefined);
    const { container } = render(
      <AnswerSheetAnnotator
        src="https://example.test/answer.png"
        fileName="answer.png"
        onDraftChange={onDraftChange}
        onSave={vi.fn()}
      />,
    );
    const canvas = container.querySelector("canvas");
    expect(canvas).not.toBeNull();
    mockCanvas(canvas!);

    fireEvent.click(screen.getByRole("button", { name: /□ Box/ }));
    fireEvent.pointerDown(canvas!, { clientX: 100, clientY: 120, pointerId: 1 });
    fireEvent.pointerMove(canvas!, { clientX: 300, clientY: 320, pointerId: 1 });
    fireEvent.pointerUp(canvas!, { clientX: 300, clientY: 320, pointerId: 1 });
    await flushDraftSave();

    expect(context.strokeRect).toHaveBeenCalledWith(200, 240, 400, 400);
    expect(onDraftChange).toHaveBeenLastCalledWith([
      expect.objectContaining({
        tool: "rectangle",
        points: [{ x: 200, y: 240 }, { x: 600, y: 640 }],
      }),
    ]);
  });

  it("shows an autosave error when the persistence callback rejects", async () => {
    const onDraftChange = vi.fn().mockRejectedValue(new Error("offline"));
    render(
      <AnswerSheetAnnotator
        src="https://example.test/answer.png"
        fileName="answer.png"
        onDraftChange={onDraftChange}
        onSave={vi.fn()}
      />,
    );

    await flushDraftSave();

    expect(screen.getByText(/আবার Save চেষ্টা করো/)).toBeInTheDocument();
  });
});
