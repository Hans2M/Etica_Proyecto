import { useState, useRef, useEffect } from "react";
import { X, Send, Loader2, Bot, Sparkles, MessageSquare } from "lucide-react";
import { cn } from "@/lib/utils";

interface Mensaje {
  role: "user" | "assistant";
  content: string;
}

const SUGERENCIAS = [
  "¿Qué es la habilitación CIP?",
  "¿Qué significa prestanombre?",
  "¿Cuáles son las sanciones?",
  "¿Qué es el arancel de honorarios?",
];

export function AsistenteIA() {
  const [abierto, setAbierto] = useState(false);
  const [input, setInput] = useState("");
  const [mensajes, setMensajes] = useState<Mensaje[]>([
    {
      role: "assistant",
      content:
        "¡Hola! Soy **Lex**, tu asistente de ética del CIP. Pregúntame sobre términos del Reglamento de Ética Profesional, sanciones, o cualquier concepto de los casos.",
    },
  ]);
  const [cargando, setCargando] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (abierto) bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [mensajes, abierto]);

  useEffect(() => {
    if (abierto) setTimeout(() => textareaRef.current?.focus(), 350);
  }, [abierto]);

  async function enviarMensaje(texto?: string) {
    const msg = (texto ?? input).trim();
    if (!msg || cargando) return;

    const nuevosMensajes: Mensaje[] = [...mensajes, { role: "user", content: msg }];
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

      if (!res.ok || !res.body) throw new Error("Error de red");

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
                const u = [...prev];
                u[u.length - 1] = { role: "assistant", content: "Lo siento, ocurrió un error. Intenta de nuevo." };
                return u;
              });
              break;
            }
            if (data.content) {
              setMensajes((prev) => {
                const u = [...prev];
                u[u.length - 1] = { role: "assistant", content: u[u.length - 1].content + data.content };
                return u;
              });
            }
          } catch { /* ignore parse errors */ }
        }
      }
    } catch {
      setCargando(false);
      setMensajes((prev) => [...prev, { role: "assistant", content: "No pude conectarme. Intenta de nuevo." }]);
    }
  }

  function renderContenido(texto: string) {
    return texto.split(/(\*\*[^*]+\*\*)/g).map((p, i) =>
      p.startsWith("**") && p.endsWith("**")
        ? <strong key={i} className="font-semibold">{p.slice(2, -2)}</strong>
        : <span key={i}>{p}</span>
    );
  }

  return (
    <>
      {/* Panel deslizante */}
      <div
        className={cn(
          "fixed right-0 top-0 h-full z-50 flex flex-col transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)]",
          "w-[340px] md:w-[380px]",
          abierto ? "translate-x-0" : "translate-x-full"
        )}
        style={{
          background: "linear-gradient(160deg, rgba(15,15,20,0.97) 0%, rgba(20,10,30,0.98) 100%)",
          backdropFilter: "blur(24px)",
          borderLeft: "1px solid rgba(200,16,46,0.25)",
          boxShadow: "-8px 0 40px rgba(0,0,0,0.5), inset 1px 0 0 rgba(255,255,255,0.04)",
        }}
      >
        {/* Header con gradiente */}
        <div
          className="shrink-0 px-5 py-4 relative overflow-hidden"
          style={{
            background: "linear-gradient(135deg, #C8102E 0%, #8B0A1F 60%, #4a0010 100%)",
            borderBottom: "1px solid rgba(255,255,255,0.08)",
          }}
        >
          {/* Efecto decorativo */}
          <div className="absolute -top-6 -right-6 w-24 h-24 rounded-full opacity-20"
            style={{ background: "radial-gradient(circle, #fff 0%, transparent 70%)" }} />
          <div className="absolute top-0 left-0 right-0 h-px"
            style={{ background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent)" }} />

          <div className="flex items-center gap-3 relative z-10">
            <div className="w-9 h-9 rounded-2xl flex items-center justify-center shrink-0"
              style={{
                background: "rgba(255,255,255,0.15)",
                border: "1px solid rgba(255,255,255,0.2)",
                backdropFilter: "blur(8px)",
              }}
            >
              <Bot className="w-5 h-5 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5">
                <p className="font-bold text-white text-sm tracking-wide">Lex</p>
                <Sparkles className="w-3 h-3 text-yellow-300 opacity-80" />
              </div>
              <p className="text-[11px] text-white/60 mt-0.5">Asistente de Ética CIP · Perú</p>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold text-green-300"
                style={{ background: "rgba(74,222,128,0.1)", border: "1px solid rgba(74,222,128,0.2)" }}>
                <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse inline-block" />
                EN LÍNEA
              </div>
              <button
                onClick={() => setAbierto(false)}
                className="w-7 h-7 rounded-xl flex items-center justify-center text-white/60 hover:text-white hover:bg-white/10 transition-all"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Área de mensajes */}
        <div className="flex-1 overflow-y-auto px-4 py-5 space-y-4 scrollbar-thin"
          style={{ scrollbarColor: "rgba(200,16,46,0.3) transparent" }}
        >
          {mensajes.map((msg, i) => (
            <div key={i} className={cn("flex gap-2.5", msg.role === "user" ? "justify-end" : "justify-start")}>
              {msg.role === "assistant" && (
                <div className="w-7 h-7 rounded-xl flex items-center justify-center shrink-0 mt-0.5"
                  style={{
                    background: "linear-gradient(135deg, rgba(200,16,46,0.3), rgba(200,16,46,0.1))",
                    border: "1px solid rgba(200,16,46,0.3)",
                  }}
                >
                  <Bot className="w-3.5 h-3.5 text-red-400" />
                </div>
              )}

              <div
                className={cn("max-w-[82%] text-sm leading-relaxed", msg.role === "user" ? "rounded-3xl rounded-br-md" : "rounded-3xl rounded-bl-md")}
                style={msg.role === "user" ? {
                  background: "linear-gradient(135deg, #C8102E, #8B0A1F)",
                  color: "white",
                  padding: "10px 16px",
                  boxShadow: "0 4px 20px rgba(200,16,46,0.3)",
                } : {
                  background: "rgba(255,255,255,0.05)",
                  border: "1px solid rgba(255,255,255,0.08)",
                  color: "rgba(255,255,255,0.87)",
                  padding: "10px 16px",
                }}
              >
                {msg.content === "" && cargando ? (
                  <span className="flex gap-1 items-center py-0.5">
                    {[0, 150, 300].map((delay) => (
                      <span key={delay} className="w-1.5 h-1.5 rounded-full bg-red-400 animate-bounce"
                        style={{ animationDelay: `${delay}ms` }} />
                    ))}
                  </span>
                ) : (
                  renderContenido(msg.content)
                )}
              </div>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>

        {/* Sugerencias rápidas */}
        {mensajes.length <= 1 && (
          <div className="px-4 pb-3 flex flex-wrap gap-2">
            {SUGERENCIAS.map((s) => (
              <button
                key={s}
                onClick={() => enviarMensaje(s)}
                className="text-[11px] px-3 py-1.5 rounded-full font-medium transition-all hover:scale-105 active:scale-95"
                style={{
                  background: "rgba(200,16,46,0.1)",
                  border: "1px solid rgba(200,16,46,0.3)",
                  color: "rgba(255,100,100,0.9)",
                }}
              >
                {s}
              </button>
            ))}
          </div>
        )}

        {/* Input */}
        <div className="shrink-0 px-4 pb-5 pt-3"
          style={{ borderTop: "1px solid rgba(255,255,255,0.06)" }}
        >
          <div className="flex gap-2 items-end"
            style={{
              background: "rgba(255,255,255,0.04)",
              border: "1px solid rgba(255,255,255,0.1)",
              borderRadius: "18px",
              padding: "8px 8px 8px 14px",
            }}
          >
            <textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                e.target.style.height = "auto";
                e.target.style.height = Math.min(e.target.scrollHeight, 100) + "px";
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  enviarMensaje();
                }
              }}
              placeholder="Pregunta sobre el Reglamento CIP..."
              rows={1}
              className="flex-1 bg-transparent resize-none text-sm outline-none text-white/80 placeholder-white/25 leading-relaxed"
              style={{ maxHeight: "100px", minHeight: "22px" }}
            />
            <button
              onClick={() => enviarMensaje()}
              disabled={!input.trim() || cargando}
              className="w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 transition-all hover:scale-110 active:scale-95 disabled:opacity-30 disabled:hover:scale-100"
              style={{
                background: input.trim() && !cargando
                  ? "linear-gradient(135deg, #C8102E, #8B0A1F)"
                  : "rgba(255,255,255,0.08)",
                boxShadow: input.trim() && !cargando ? "0 4px 15px rgba(200,16,46,0.4)" : "none",
              }}
            >
              {cargando
                ? <Loader2 className="w-4 h-4 text-white animate-spin" />
                : <Send className="w-3.5 h-3.5 text-white" />
              }
            </button>
          </div>
          <p className="text-[10px] text-center mt-2.5" style={{ color: "rgba(255,255,255,0.2)" }}>
            Especializado en Reglamento de Ética CIP · Perú
          </p>
        </div>
      </div>

      {/* Overlay móvil */}
      {abierto && (
        <div
          className="fixed inset-0 z-40 md:hidden"
          style={{ background: "rgba(0,0,0,0.6)", backdropFilter: "blur(4px)" }}
          onClick={() => setAbierto(false)}
        />
      )}

      {/* Botón flotante con glow */}
      <button
        onClick={() => setAbierto((v) => !v)}
        className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-2xl flex items-center justify-center transition-all duration-300 hover:scale-110 active:scale-95"
        style={{
          background: abierto
            ? "rgba(30,10,20,0.9)"
            : "linear-gradient(135deg, #C8102E 0%, #8B0A1F 100%)",
          boxShadow: abierto
            ? "0 4px 20px rgba(0,0,0,0.4)"
            : "0 4px 24px rgba(200,16,46,0.5), 0 0 0 1px rgba(200,16,46,0.3)",
          border: "1px solid rgba(255,255,255,0.12)",
        }}
        title="Asistente IA – Ética CIP"
      >
        {abierto
          ? <X className="w-5 h-5 text-white/70" />
          : <MessageSquare className="w-5 h-5 text-white" />
        }
        {!abierto && (
          <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-green-400 border-2 border-background animate-pulse" />
        )}
      </button>
    </>
  );
}
