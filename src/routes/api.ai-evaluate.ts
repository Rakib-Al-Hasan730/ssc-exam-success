import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";

type ImageInput = { mimeType: string; data: string };
type GeminiResponse = {
  error?: { message?: string };
  candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
};
type GeminiEvaluation = {
  suggestedMarks?: number;
  confidence?: string;
  strengths?: unknown;
  improvements?: unknown;
  examinerNote?: string;
  unreadable?: boolean;
};
type EvaluationInput = {
  section: "cq" | "short" | "topic";
  questionText: string;
  modelAnswer: string;
  maxMarks: number;
  files: ImageInput[];
};

const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export const Route = createFileRoute("/api/ai-evaluate")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const apiKey = process.env['GEMINI_API_KEY'];
          const supabaseUrl = process.env['SUPABASE_URL'];
          const supabaseKey = process.env['SUPABASE_PUBLISHABLE_KEY'];
          if (!apiKey) return json({ error: "Gemini API Key server-এ পাওয়া যায়নি। Vercel Production Environment যাচাই করো।" }, 503);
          if (!supabaseUrl || !supabaseKey) return json({ error: "Supabase server configuration পাওয়া যায়নি।" }, 503);

          const authHeader = request.headers.get("authorization") ?? "";
          const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
          if (!token) return json({ error: "লগইন সেশন পাওয়া যায়নি। আবার লগইন করো।" }, 401);

          const supabase = createClient(supabaseUrl, supabaseKey, {
            global: { headers: { Authorization: `Bearer ${token}` } },
            auth: { persistSession: false, autoRefreshToken: false },
          });
          const { data: authData, error: authError } = await supabase.auth.getUser(token);
          if (authError || !authData.user) return json({ error: "লগইন সেশন বৈধ নয়। আবার লগইন করো।" }, 401);
          const { data: roleRows, error: roleError } = await supabase.from("user_roles").select("role").eq("user_id", authData.user.id);
          if (roleError || !roleRows?.some((row) => row.role === "admin")) return json({ error: "শুধু Admin এই AI মূল্যায়ন চালাতে পারবেন।" }, 403);

          const body = await request.json() as EvaluationInput;
          if (!body || !["cq", "short", "topic"].includes(body.section) || typeof body.questionText !== "string" ||
              typeof body.modelAnswer !== "string" || !Number.isFinite(body.maxMarks) || body.maxMarks <= 0 ||
              !Array.isArray(body.files) || body.files.length < 1 || body.files.length > 8) {
            return json({ error: "প্রশ্ন, আদর্শ উত্তর, পূর্ণমান ও ১–৮টি খাতা ফাইল প্রয়োজন।" }, 400);
          }
          const files = body.files.filter((file) =>
            file && ["image/jpeg", "image/png", "image/webp", "application/pdf"].includes(file.mimeType) &&
            typeof file.data === "string" && file.data.length > 0 && file.data.length <= 3_600_000
          );
          if (files.length !== body.files.length || files.reduce((sum, file) => sum + file.data.length, 0) > 4_000_000) {
            return json({ error: "ফাইলের আকার বেশি। সর্বোচ্চ ৮টি ফাইল এবং মোট ৩ MB-এর মধ্যে রাখো।" }, 413);
          }

          const prompt = [
            "You are a careful Bangladesh SSC board-exam examiner. Evaluate only the student's handwritten answer in the attached answer-sheet files.",
            "Use the supplied question and model answer as the marking reference. Award fair partial credit for correct concepts, steps, formulas and relevant explanations. Do not reward irrelevant writing. Do not assume unreadable content is correct.",
            "If handwriting or a page is unreadable, explicitly say so and lower confidence; never invent what the student wrote. If no answer is visible, award 0.",
            "Respect the maximum marks exactly. Do not award more than the maximum.",
            "Return ONLY valid JSON with keys: suggestedMarks (number), maxMarks (number), confidence ('high'|'medium'|'low'), strengths (array of short strings), improvements (array of short strings), examinerNote (string), unreadable (boolean).",
            "Write feedback in simple Bengali. Never include student identity.",
            "",
            `SECTION: ${body.section.toUpperCase()}`,
            `MAXIMUM MARKS: ${body.maxMarks}`,
            `QUESTION:\n${body.questionText.slice(0, 12000)}`,
            `MODEL ANSWER:\n${body.modelAnswer.slice(0, 18000) || "No model answer supplied. Evaluate only against the question and standard SSC syllabus; use low confidence."}`,
          ].join("\n");

          const geminiResponse = await fetch(
            "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent",
            {
              method: "POST",
              headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
              body: JSON.stringify({
                contents: [{ role: "user", parts: [
                  { text: prompt },
                  ...files.map((file) => ({ inlineData: { mimeType: file.mimeType, data: file.data } })),
                ] }],
                generationConfig: { temperature: 0.1, responseMimeType: "application/json" },
              }),
            },
          );
          const result = await geminiResponse.json() as GeminiResponse;
          if (!geminiResponse.ok) {
            const message = result?.error?.message || "Gemini API অনুরোধ ব্যর্থ হয়েছে।";
            return json({ error: message.slice(0, 500) }, geminiResponse.status === 429 ? 429 : 502);
          }
          const text = result?.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("") ?? "";
          let parsed: GeminiEvaluation;
          try { parsed = JSON.parse(text) as GeminiEvaluation; } catch { return json({ error: "Gemini-এর উত্তর সঠিক JSON হয়নি। আবার চেষ্টা করো।" }, 502); }
          const marks = Number(parsed.suggestedMarks);
          if (!Number.isFinite(marks)) return json({ error: "Gemini বৈধ নম্বর দেয়নি।" }, 502);
          return json({
            suggestedMarks: Math.max(0, Math.min(body.maxMarks, marks)),
            maxMarks: body.maxMarks,
            confidence: typeof parsed.confidence === "string" && ["high", "medium", "low"].includes(parsed.confidence) ? parsed.confidence : "low",
            strengths: Array.isArray(parsed.strengths) ? parsed.strengths.slice(0, 5) : [],
            improvements: Array.isArray(parsed.improvements) ? parsed.improvements.slice(0, 5) : [],
            examinerNote: String(parsed.examinerNote ?? "").slice(0, 2000),
            unreadable: Boolean(parsed.unreadable),
          });
        } catch (error) {
          console.error("[AI written evaluation]", error);
          return json({ error: error instanceof Error ? error.message.slice(0, 400) : "AI মূল্যায়ন ব্যর্থ হয়েছে।" }, 500);
        }
      },
    },
  },
});
