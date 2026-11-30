# Gemini OCR → RAKIB EDUCATION CQ Bulk Import

Use the following prompt with the original question-paper images. Keep the original images; OCR output must be reviewed against them before publishing.

## Prompt

You are a careful Bengali SSC creative-question OCR assistant. Transcribe the supplied question images exactly. Do not answer, solve, paraphrase, correct, or invent any text.

Return ONLY valid JSON. The root must be an array. Each item must use this shape:

```json
[
  {
    "subject": "physics",
    "stem": "উদ্দীপকের সম্পূর্ণ লেখা",
    "parts": [
      "ক. প্রশ্নের লেখা",
      "খ. প্রশ্নের লেখা",
      "গ. প্রশ্নের লেখা",
      "ঘ. প্রশ্নের লেখা"
    ]
  }
]
```

Rules:
- Preserve original spelling, punctuation, numbers, units, formulae, symbols and question order.
- Keep the stimulus in `stem`; keep ক, খ, গ, ঘ in the same order in `parts`.
- Include one object per complete creative question.
- Use one of the existing subject IDs where applicable: `bangla`, `bangla-grammar`, `english`, `math`, `physics`, `chemistry`, `biology`, `ict`, `hmath`, `bgs`, `religion`.
- If the question includes a diagram, graph, circuit, map or table, insert a clear marker such as `[চিত্র সংযুক্ত করতে হবে: সার্কিট চিত্র]` at the correct position in the stimulus or relevant part. Do not describe unseen details.
- If text is unreadable, use `[অস্পষ্ট]` at that exact position. Never guess.
- Do not add marks, answers, explanations, headings or markdown outside the JSON.
- Escape JSON quotation marks and line breaks correctly so the output can be pasted into the Admin CQ Bulk Import field.

## Admin workflow

1. Select the matching routine event (subject + test number).
2. Paste the JSON into **CQ Bulk Import**.
3. Check the preview and error count.
4. Import only after every question is correct.
5. In **CQ Image & Diagram Upload**, select each imported CQ and upload its original/stimulus/diagram image. Images are private and students can read them only when the related routine test is published.
6. Open the student-facing routine test and verify text, images, and question order before announcing it.

## Important

- The OCR JSON importer currently supports the four-part creative-question structure only.
- Original images are not automatically embedded from Gemini JSON; upload them separately in the Admin image panel.
- Never publish a question if the OCR text has not been compared with the original source image.
