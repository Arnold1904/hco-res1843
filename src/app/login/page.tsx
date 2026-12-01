"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { Stethoscope, Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const rawNext = searchParams.get("next");
  const safeNext =
    rawNext && rawNext.startsWith("/dashboard")
      ? rawNext
      : "/dashboard/historias";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const supabase = createClient();
      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
        toast.success("Sesión iniciada correctamente");
        router.push(safeNext);
        router.refresh();
      } else {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
        });
        if (error) throw error;
        if (data.session) {
          toast.success("Cuenta creada. Completa tu perfil profesional.");
          router.push("/dashboard/perfil");
          router.refresh();
        } else {
          toast.success(
            "Cuenta creada. Revisa tu correo para confirmar o inicia sesión."
          );
          setMode("login");
        }
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Error de autenticación";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-md shadow-md">
      <CardHeader className="space-y-3 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground">
          <Stethoscope className="h-6 w-6" />
        </div>
        <div>
          <CardTitle className="text-2xl">HCO Colombia</CardTitle>
          <CardDescription className="mt-1">
            Historia Clínica Ocupacional · Resolución 1843 de 2025
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="email">Correo electrónico profesional</Label>
            <Input
              id="email"
              type="email"
              required
              placeholder="medico@ips-sst.co"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="password">Contraseña</Label>
            <Input
              id="password"
              type="password"
              required
              minLength={6}
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <Button type="submit" className="w-full" disabled={loading}>
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {mode === "login" ? "Iniciar sesión" : "Crear cuenta de médico"}
          </Button>
        </form>

        <div className="mt-4 text-center text-sm">
          {mode === "login" ? (
            <button
              type="button"
              onClick={() => setMode("signup")}
              className="text-primary hover:underline cursor-pointer"
            >
              ¿Primera vez? Registrar cuenta de médico
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setMode("login")}
              className="text-primary hover:underline cursor-pointer"
            >
              ¿Ya tienes cuenta? Inicia sesión
            </button>
          )}
        </div>

        <div className="mt-6 flex items-center justify-center gap-2 rounded-lg bg-muted/70 p-2.5 text-xs text-muted-foreground">
          <ShieldCheck className="h-4 w-4 text-primary shrink-0" />
          <span>Acceso restringido a profesionales de SST autenticados</span>
        </div>
      </CardContent>
    </Card>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-teal-50 via-slate-50 to-sky-50 p-4">
      <Suspense fallback={null}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
