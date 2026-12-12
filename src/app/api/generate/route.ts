import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { supabase } from "@/lib/supabase";
import { admin, countUpload, FREE_UPLOADS, isPremium, requestUser, uploadsUsed } from "@/lib/server/admin";

// Turns a PDF or pasted notes into multiple choice / true-false questions.
// Needs ANTHROPIC_API_KEY set in Netlify. Without it, returns a friendly "not switched on" error.

const MAX_PDF_BYTES = 4 * 1024 * 1024; // Netlify functions cap request bodies at about 6 MB
const MAX_TEXT_CHARS = 60_000;

const QuestionSchema = z.object({
  questions: z.array(
    z.object({
      prompt: z.string(),
      options: z.array(z.string()),
      answer: z.number().int(),
      explanation: z.string(),
    }),
  ),
});

export async function POST(req: Request) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return Response.json({ error: "AI question generation isn't switched on yet. Check back soon!" }, { status: 503 });
  }

  // When logins are set up, only signed-in users can spend AI credits,
  // and free users' weekly uploads are counted on the server.
  let countFor: string | null = null;
  if (admin) {
    const user = await requestUser(req);
    if (!user) return Response.json({ error: "Log in to generate questions." }, { status: 401 });
    if (!(await isPremium(user.id))) {
      if ((await uploadsUsed(user.id)) >= FREE_UPLOADS) return Response.json({ error: "limit", limit: true }, { status: 402 });
      countFor = user.id;
    }
  } else if (supabase) {
    const token = req.headers.get("authorization")?.replace(/^Bearer /, "");
    const { data } = token ? await supabase.auth.getUser(token) : { data: { user: null } };
    if (!data.user) return Response.json({ error: "Log in to generate questions." }, { status: 401 });
  }

  const form = await req.formData();
  const file = form.get("file");
  const notes = String(form.get("notes") ?? "").slice(0, MAX_TEXT_CHARS);
  const count = Math.min(25, Math.max(5, Number(form.get("count")) || 10));
  const kind = form.get("kind") === "tf" ? "tf" : form.get("kind") === "mix" ? "mix" : "mc";

  const content: Anthropic.ContentBlockParam[] = [];
  if (file instanceof File && file.size > 0) {
    if (file.type !== "application/pdf") return Response.json({ error: "Only PDF files work for now." }, { status: 400 });
    if (file.size > MAX_PDF_BYTES) return Response.json({ error: "That PDF is over 4 MB. Try splitting it or uploading fewer slides." }, { status: 400 });
    const data = Buffer.from(await file.arrayBuffer()).toString("base64");
    content.push({ type: "document", source: { type: "base64", media_type: "application/pdf", data } });
  } else if (notes.trim().length >= 100) {
    content.push({ type: "text", text: `<notes>\n${notes}\n</notes>` });
  } else {
    return Response.json({ error: "Upload a PDF or paste at least a paragraph of notes." }, { status: 400 });
  }

  const style =
    kind === "tf"
      ? 'Every question is true/false with options exactly ["True", "False"].'
      : kind === "mix"
        ? 'Mix multiple choice (exactly 4 options) and true/false (options exactly ["True", "False"]).'
        : "Every question is multiple choice with exactly 4 options.";

  content.push({
    type: "text",
    text: `Write ${count} exam-style practice questions for a university student, based only on the material above. ${style} Cover the most important ideas across the whole material, not just the start. Make wrong options plausible. "answer" is the 0-based index of the correct option. Vary which position the correct option is in. "explanation" is one or two sentences on why the answer is right.`,
  });

  // Netlify cuts off normal functions after 10 seconds, but streamed replies can run longer.
  // So we stream a space every few seconds while the AI works, then the JSON at the end.
  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const ping = setInterval(() => controller.enqueue(enc.encode(" ")), 3000);
      controller.enqueue(enc.encode(" "));
      const result = await generate(content);
      if (countFor && "questions" in result) await countUpload(countFor).catch((e) => console.error("Couldn't count upload", e));
      clearInterval(ping);
      controller.enqueue(enc.encode(JSON.stringify(result)));
      controller.close();
    },
  });
  return new Response(stream, { headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });
}

async function generate(content: Anthropic.ContentBlockParam[]): Promise<{ questions: unknown[] } | { error: string }> {
  try {
    const client = new Anthropic();
    const res = await client.messages.parse({
      model: "claude-haiku-5-5",
      max_tokens: 8000,
      output_config: { effort: "low", format: zodOutputFormat(QuestionSchema) },
      messages: [{ role: "user", content }],
    });
    if (res.stop_reason === "refusal") return { error: "The AI couldn't make questions from that file." };
    const out = res.parsed_output;
    if (!out) return { error: "The AI reply was cut off. Try fewer questions." };

    const questions = out.questions
      .map((q) => ({ ...q, options: q.options.map((o) => o.trim()).filter(Boolean).slice(0, 4) }))
      .filter((q) => q.prompt.trim() && q.options.length >= 2 && q.answer >= 0 && q.answer < q.options.length);
    return { questions };
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return { error: "Too many requests right now. Try again in a minute." };
    if (e instanceof Anthropic.AuthenticationError) return { error: "AI generation isn't set up properly yet (bad key)." };
    if (e instanceof Anthropic.APIError) {
      const body = e.error as { error?: { message?: string } } | undefined;
      const detail = body?.error?.message ?? e.message;
      console.error("Anthropic API error", e.status, detail);
      if (/credit balance/i.test(detail)) return { error: "AI is out of credit. The site owner needs to top up." };
      return { error: `AI error (${e.status}): ${detail}` };
    }
    console.error(e);
    return { error: "Something went wrong. Try again." };
  }
}
