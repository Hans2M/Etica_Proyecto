import { useState } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  PlusCircle, ShieldCheck, AlertTriangle, CheckCircle2, Info, Lock
} from "lucide-react";
import { Link } from "wouter";

const CATEGORIAS = [
  "Ejercicio Profesional",
  "Ética Profesional",
  "Responsabilidad Técnica",
  "Confidencialidad",
  "Conflicto de Intereses",
  "Integridad Técnica",
  "Responsabilidad Profesional",
];

const RESPUESTAS = [
  { value: "ilegal", label: "Sí es falta ética" },
  { value: "legal", label: "No es falta ética" },
  { value: "depende", label: "Depende del contexto" },
];

interface FormData {
  titulo: string;
  descripcion: string;
  categoria: string;
  respuestaCorrecta: string;
  explicacion: string;
  baseLegal: string;
  consecuencia: string;
}

export default function Proponer() {
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const [form, setForm] = useState<FormData>({
    titulo: "", descripcion: "", categoria: "", respuestaCorrecta: "",
    explicacion: "", baseLegal: "", consecuencia: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const set = (field: keyof FormData) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [field]: e.target.value }));

  if (!user) {
    return (
      <div className="flex-1 flex items-center justify-center p-8">
        <Card className="max-w-md w-full p-8 text-center space-y-5">
          <div className="w-16 h-16 bg-muted rounded-2xl flex items-center justify-center mx-auto">
            <Lock className="w-8 h-8 text-muted-foreground" />
          </div>
          <div className="space-y-2">
            <h2 className="text-2xl font-display font-bold">Acceso restringido</h2>
            <p className="text-muted-foreground">Debes iniciar sesión para proponer un caso ético.</p>
          </div>
          <div className="flex gap-3">
            <Button asChild className="flex-1"><Link href="/login">Iniciar sesión</Link></Button>
            <Button asChild variant="outline" className="flex-1"><Link href="/registro">Registrarse</Link></Button>
          </div>
        </Card>
      </div>
    );
  }

  if (success) {
    return (
      <div className="flex-1 flex items-center justify-center p-8">
        <Card className="max-w-md w-full p-8 text-center space-y-5 animate-in zoom-in-95">
          <div className="w-16 h-16 bg-success/20 rounded-2xl flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8 text-success" />
          </div>
          <div className="space-y-2">
            <h2 className="text-2xl font-display font-bold">¡Caso enviado!</h2>
            <p className="text-muted-foreground">
              Tu propuesta fue recibida y está en revisión. Aparecerá en la sección Comunidad.
            </p>
          </div>
          <div className="flex gap-3">
            <Button onClick={() => { setSuccess(false); setForm({ titulo: "", descripcion: "", categoria: "", respuestaCorrecta: "", explicacion: "", baseLegal: "", consecuencia: "" }); }} variant="outline" className="flex-1">
              Proponer otro
            </Button>
            <Button asChild className="flex-1"><Link href="/comunidad">Ver comunidad</Link></Button>
          </div>
        </Card>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/propuestas", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Error al enviar el caso");
      setSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error inesperado");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 py-8 px-4 max-w-3xl w-full mx-auto space-y-8">
      <div className="space-y-3">
        <h1 className="text-4xl font-display font-bold flex items-center gap-3">
          <PlusCircle className="w-8 h-8 text-primary" />
          Proponer un Caso
        </h1>
        <p className="text-muted-foreground text-lg">
          Contribuye a la plataforma con un dilema ético real de ingeniería o tecnología.
        </p>
        <div className="flex items-start gap-3 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 rounded-xl p-4">
          <Info className="w-5 h-5 text-blue-500 shrink-0 mt-0.5" />
          <p className="text-sm text-blue-700 dark:text-blue-300">
            <strong>Filtro de contenido:</strong> el caso debe estar relacionado con ingeniería o tecnología y plantear un dilema ético claro. Casos irrelevantes o incorrectos serán rechazados automáticamente.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card className="p-6 space-y-5">
          <h2 className="font-display font-bold text-lg flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-primary" /> Descripción del caso
          </h2>

          <div className="space-y-1.5">
            <Label htmlFor="titulo">Título <span className="text-destructive">*</span></Label>
            <Input
              id="titulo"
              placeholder="Ej: Uso de software sin licencia en proyecto de ingeniería"
              value={form.titulo}
              onChange={set("titulo")}
              required
              maxLength={120}
              className="h-11"
            />
            <p className="text-xs text-muted-foreground">{form.titulo.length}/120 caracteres</p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="descripcion">
              Descripción del escenario <span className="text-destructive">*</span>
            </Label>
            <Textarea
              id="descripcion"
              placeholder="Describe en detalle la situación real. Incluye al ingeniero, la empresa, la acción que realiza y el contexto. Mínimo 80 caracteres."
              value={form.descripcion}
              onChange={set("descripcion")}
              required
              rows={5}
              maxLength={800}
              className="resize-none"
            />
            <p className={`text-xs ${form.descripcion.length < 80 ? "text-destructive" : "text-muted-foreground"}`}>
              {form.descripcion.length}/800 · mínimo 80
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Categoría <span className="text-destructive">*</span></Label>
              <Select value={form.categoria} onValueChange={(v) => setForm((f) => ({ ...f, categoria: v }))}>
                <SelectTrigger className="h-11">
                  <SelectValue placeholder="Selecciona una categoría" />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIAS.map((cat) => (
                    <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>¿Cuál es la respuesta correcta? <span className="text-destructive">*</span></Label>
              <Select value={form.respuestaCorrecta} onValueChange={(v) => setForm((f) => ({ ...f, respuestaCorrecta: v }))}>
                <SelectTrigger className="h-11">
                  <SelectValue placeholder="Selecciona la respuesta" />
                </SelectTrigger>
                <SelectContent>
                  {RESPUESTAS.map((r) => (
                    <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </Card>

        <Card className="p-6 space-y-5">
          <h2 className="font-display font-bold text-lg">Retroalimentación educativa</h2>

          <div className="space-y-1.5">
            <Label htmlFor="explicacion">Explicación de la respuesta <span className="text-destructive">*</span></Label>
            <Textarea
              id="explicacion"
              placeholder="Explica por qué la situación es o no una falta ética, citando principios del Reglamento CIP."
              value={form.explicacion}
              onChange={set("explicacion")}
              required
              rows={4}
              maxLength={600}
              className="resize-none"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="baseLegal">Base legal / Artículo CIP <span className="text-destructive">*</span></Label>
            <Input
              id="baseLegal"
              placeholder="Ej: Art. 15 del Reglamento de Ética Profesional del CIP – Honestidad e integridad"
              value={form.baseLegal}
              onChange={set("baseLegal")}
              required
              maxLength={300}
              className="h-11"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="consecuencia">Sanción y consecuencias <span className="text-muted-foreground text-xs">(opcional)</span></Label>
            <Textarea
              id="consecuencia"
              placeholder="Posibles sanciones del CIP o consecuencias legales/profesionales."
              value={form.consecuencia}
              onChange={set("consecuencia")}
              rows={3}
              maxLength={400}
              className="resize-none"
            />
          </div>
        </Card>

        {error && (
          <div className="flex items-start gap-3 bg-destructive/10 border border-destructive/30 rounded-xl p-4">
            <AlertTriangle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
            <p className="text-destructive text-sm font-medium">{error}</p>
          </div>
        )}

        <Button type="submit" size="lg" className="w-full h-13 text-base font-bold" disabled={loading || !form.categoria || !form.respuestaCorrecta}>
          {loading ? (
            <span className="flex items-center gap-2">
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Enviando...
            </span>
          ) : (
            <span className="flex items-center gap-2">
              <PlusCircle className="w-5 h-5" /> Enviar propuesta
            </span>
          )}
        </Button>
      </form>
    </div>
  );
}
