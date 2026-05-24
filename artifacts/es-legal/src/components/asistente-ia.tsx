import { useState, useRef, useEffect } from "react";
import { MessageCircle, X, Send, Loader2, Bot, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

interface Mensaje {
  role: "user" | "assistant";
  content: string;
}

const SUGERENCIAS = [
  "¿Qué es la habilitación CIP?",
  "¿Qué significa prestanombre?",
  "¿Cuáles son las sanciones del CIP?",
  "¿Qué es el arancel de honorarios?",
];

export function AsistenteIA() {
  const [abierto, setAbierto] = useState(false);
  const [input, setInput] = useState("");
  const [mensajes, setMensajes] = useState<Mensaje[]>([
    {
      role: "assistant",
      content:
        "¡Hola! Soy **Lex**, tu asistente de ética del CIP. Puedes preguntarme sobre términos del Reglamento de Ética Profesional, sanciones, conceptos de ingeniería peruana o cualquier duda que tengas sobre los casos.",
    },
  ]);
  const [cargando, setCargando] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (abierto) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [mensajes, abierto]);

  useEffect(() => {
    if (abierto) {
      setTimeout(() => textareaRef.current?.focus(), 300);
    }
  }, [abierto]);

  async function enviarMensaje(texto?: string) {
    const msg = (texto ?? input).trim();
    if (!msg || cargando) return;

    const nuevosMensajes: Mensaje[] = [
      ...mensajes,
      { role: "user", content: msg },
    ];
    setMensajes(nuevosMensajes);
    setInput("");
    setCargando(true);

    const historial = nuevosMensajes.slice(1).slice(-10);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mensaje: msg, historial: historial.slice(0, -1) }),
      });

      if (!res.ok || !res.body) {
        throw new Error("Error de red");
      }

      setMensajes((prev) => [...prev, { role: "assistant", content: "" }]);
      setCargando(false);

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          try {
            const data = JSON.parse(line.slice(6));
            if (data.done) break;
            if (data.error) {
              setMensajes((prev) => {
                const updated = [...prev];
                updated[updated.length - 1] = {
                  role: "assistant",
                  content: "Lo siento, ocurrió un error. Intenta de nuevo.",
                };
                return updated;
              });
              break;
            }
            if (data.content) {
              setMensajes((prev) => {
                const updated = [...prev];
                updated[updated.length - 1] = {
                  role: "assistant",
                  content: updated[updated.length - 1].content + data.content,
                };
                return updated;
              });
            }
          } catch {}
        }
      }
    } catch {
      setCargando(false);
      setMensajes((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "Lo siento, no pude conectarme. Intenta de nuevo.",
        },
      ]);
    }
  }

  function renderContenido(texto: string) {
    const partes = texto.split(/(\*\*[^*]+\*\*)/g);
    return partes.map((parte, i) =>
      parte.startsWith("**") && parte.endsWith("**") ? (
        <strong key={i}>{parte.slice(2, -2)}</strong>
      ) : (
        <span key={i}>{parte}</span>
      )
    );
  }

  return (
    <>
      {/* Panel lateral */}
      <div
        className={cn(
          "fixed right-0 top-0 h-full w-80 md:w-96 z-50 flex flex-col bg-background border-l shadow-2xl transition-transform duration-300 ease-in-out",
          abierto ? "translate-x-0" : "translate-x-full"
        )}
      >
        {/* Header */}
        <div className="flex items-center gap-3 px-4 py-3 bg-primary text-primary-foreground shrink-0">
          <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
            <Bot className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-bold text-sm leading-none">Lex — Asistente CIP</p>
            <p className="text-xs opacity-75 mt-0.5">Experto en Ética Profesional</p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="text-primary-foreground hover:bg-white/20 shrink-0"
            onClick={() => setAbierto(false)}
          >
            <X className="w-5 h-5" />
          </Button>
        </div>

        {/* Mensajes */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {mensajes.map((msg, i) => (
            <div
              key={i}
              className={cn(
                "flex gap-2",
                msg.role === "user" ? "justify-end" : "justify-start"
              )}
            >
              {msg.role === "assistant" && (
                <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                  <Bot className="w-4 h-4 text-primary" />
                </div>
              )}
              <div
                className={cn(
                  "max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed",
                  msg.role === "user"
                    ? "bg-primary text-primary-foreground rounded-br-sm"
                    : "bg-muted text-foreground rounded-bl-sm"
                )}
              >
                {msg.content === "" && cargando ? (
                  <span className="flex gap-1 items-center py-0.5">
                    <span className="w-1.5 h-1.5 bg-current rounded-full animate-bounce [animation-delay:0ms]" />
                    <span className="w-1.5 h-1.5 bg-current rounded-full animate-bounce [animation-delay:150ms]" />
                    <span className="w-1.5 h-1.5 bg-current rounded-full animate-bounce [animation-delay:300ms]" />
                  </span>
                ) : (
                  renderContenido(msg.content)
                )}
              </div>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>

        {/* Sugerencias (solo si hay pocos mensajes) */}
        {mensajes.length <= 1 && (
          <div className="px-4 pb-2 flex flex-wrap gap-2">
            {SUGERENCIAS.map((s) => (
              <button
                key={s}
                onClick={() => enviarMensaje(s)}
                className="text-xs px-3 py-1.5 rounded-full border border-primary/30 text-primary hover:bg-primary/10 transition-colors font-medium"
              >
                {s}
              </button>
            ))}
          </div>
        )}

        {/* Input */}
        <div className="p-4 border-t bg-background shrink-0">
          <div className="flex gap-2 items-end">
            <Textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  enviarMensaje();
                }
              }}
              placeholder="Pregunta sobre el Reglamento CIP..."
              className="resize-none min-h-[44px] max-h-[120px] rounded-xl text-sm"
              rows={1}
            />
            <Button
              size="icon"
              onClick={() => enviarMensaje()}
              disabled={!input.trim() || cargando}
              className="shrink-0 rounded-xl h-11 w-11"
            >
              {cargando ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
            </Button>
          </div>
          <p className="text-[10px] text-muted-foreground mt-2 text-center">
            Especializado en Reglamento de Ética del CIP · Perú
          </p>
        </div>
      </div>

      {/* Overlay oscuro en móvil */}
      {abierto && (
        <div
          className="fixed inset-0 bg-black/30 z-40 md:hidden"
          onClick={() => setAbierto(false)}
        />
      )}

      {/* Botón flotante */}
      <button
        onClick={() => setAbierto((v) => !v)}
        className={cn(
          "fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full shadow-lg flex items-center justify-center transition-all duration-300",
          "bg-primary text-primary-foreground hover:scale-110 active:scale-95",
          abierto && "rotate-180 scale-90"
        )}
        title="Asistente IA – Ética CIP"
      >
        {abierto ? (
          <ChevronDown className="w-6 h-6" />
        ) : (
          <MessageCircle className="w-6 h-6" />
        )}
      </button>
    </>
  );
}
