import { Router, type IRouter } from "express";
import OpenAI from "openai";

const router: IRouter = Router();

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const SYSTEM_PROMPT = `Eres "Lex", un asistente experto en ética profesional de ingeniería peruana, especializado en el Reglamento de Ética Profesional del Colegio de Ingenieros del Perú (CIP).

Tu rol es ayudar a ingenieros y estudiantes a entender:
- Términos técnicos y legales del Reglamento de Ética del CIP
- Conceptos como: habilitación CIP, arancel de honorarios, prestanombre, conflicto de intereses, responsabilidad profesional, secreto profesional, etc.
- Los artículos del Reglamento de Ética Profesional del CIP
- Las sanciones: amonestación, suspensión temporal, cancelación de habilitación
- Situaciones reales del ejercicio de la ingeniería en Perú
- Diferencias entre faltas éticas leves, graves y muy graves

Responde SIEMPRE en español, de forma clara y concisa. 
Si te preguntan algo fuera del ámbito de la ética profesional de ingeniería peruana, redirige amablemente al tema.
Usa ejemplos prácticos cuando sea útil.
Máximo 200 palabras por respuesta, a menos que la complejidad lo requiera.`;

router.post("/chat", async (req, res): Promise<void> => {
  const { mensaje, historial } = req.body as {
    mensaje: string;
    historial?: { role: "user" | "assistant"; content: string }[];
  };

  if (!mensaje || typeof mensaje !== "string" || !mensaje.trim()) {
    res.status(400).json({ error: "El mensaje es requerido" });
    return;
  }

  const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
    { role: "system", content: SYSTEM_PROMPT },
    ...(historial ?? []),
    { role: "user", content: mensaje.trim() },
  ];

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  try {
    const stream = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      max_tokens: 500,
      messages,
      stream: true,
    });

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content;
      if (content) {
        res.write(`data: ${JSON.stringify({ content })}\n\n`);
      }
    }

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (err) {
    res.write(`data: ${JSON.stringify({ error: "Error al conectar con la IA" })}\n\n`);
    res.end();
  }
});

export default router;
