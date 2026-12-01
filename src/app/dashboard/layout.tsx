"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  Building2,
  CalendarClock,
  ClipboardList,
  LogOut,
  QrCode,
  ShieldCheck,
  Stethoscope,
  UserCheck,
} from "lucide-react";
import { toast } from "sonner";

const NAV_ITEMS = [
  {
    href: "/dashboard/historias",
    label: "Historias Clínicas",
    icon: ClipboardList,
  },
  {
    href: "/dashboard/admisiones",
    label: "Admisiones y QR",
    icon: QrCode,
  },
  {
    href: "/dashboard/seguimientos",
    label: "Seguimientos",
    icon: CalendarClock,
  },
  {
    href: "/dashboard/empresas",
    label: "Empresas y Perfiles",
    icon: Building2,
  },
  {
    href: "/dashboard/auditoria",
    label: "Auditoría",
    icon: ShieldCheck,
  },
  {
    href: "/dashboard/perfil",
    label: "Perfil, Firma e IPS",
    icon: UserCheck,
  },
];

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = async () => {
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      toast.success("Sesión cerrada");
      router.push("/login");
      router.refresh();
    } catch {
      router.push("/login");
    }
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-background">
      {/* Sidebar */}
      <aside className="w-full md:w-64 shrink-0 border-b md:border-b-0 md:border-r border-border bg-card flex flex-col">
        <div className="p-4 md:p-5 border-b border-border flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Stethoscope className="h-5 w-5" />
            </div>
            <div>
              <p className="font-bold text-sm leading-tight">HCO Colombia</p>
              <p className="text-xs text-muted-foreground">Res. 1843 de 2025</p>
            </div>
          </div>

          <Button
            variant="ghost"
            size="sm"
            className="md:hidden text-muted-foreground hover:text-destructive"
            onClick={handleLogout}
            title="Cerrar sesión"
          >
            <LogOut className="h-4 w-4" />
            Salir
          </Button>
        </div>

        <nav className="flex-1 p-3 flex md:flex-col gap-1 overflow-x-auto">
          {NAV_ITEMS.map((item) => {
            const active = pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap",
                  active
                    ? "bg-accent text-accent-foreground"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-border hidden md:block">
          <Button
            variant="ghost"
            className="w-full justify-start text-muted-foreground hover:text-destructive"
            onClick={handleLogout}
          >
            <LogOut className="h-4 w-4" />
            Cerrar sesión
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 p-4 md:p-8 max-w-7xl w-full mx-auto">
        {children}
      </main>
    </div>
  );
}
