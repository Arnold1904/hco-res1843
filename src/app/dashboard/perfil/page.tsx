"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { getErrorMessage } from "@/lib/utils";
import type { IpsSede, RolProfesional } from "@/types/hco";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input, Label, Select } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Building,
  CheckCircle2,
  Edit3,
  Loader2,
  Plus,
  Save,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";

export default function PerfilMedicoPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [userId, setUserId] = useState<string | null>(null);
  const [nombreCompleto, setNombreCompleto] = useState("");
  const [documento, setDocumento] = useState("");
  const [registroMedico, setRegistroMedico] = useState("");
  const [licenciaSst, setLicenciaSst] = useState("");
  const [firmaUrl, setFirmaUrl] = useState("");
  const [rol, setRol] = useState<RolProfesional>("medico");
  const [ipsPredeterminadaId, setIpsPredeterminadaId] = useState("");

  // Multi-IPS / Sedes SST
  const [sedes, setSedes] = useState<IpsSede[]>([]);
  const [ipsTableAvailable, setIpsTableAvailable] = useState(true);
  const [ipsErrorDetail, setIpsErrorDetail] = useState<string | null>(null);
  const [showSedeModal, setShowSedeModal] = useState(false);
  const [editingSede, setEditingSede] = useState<IpsSede | null>(null);
  const [sedeNit, setSedeNit] = useState("");
  const [sedeRazon, setSedeRazon] = useState("");
  const [sedeLicencia, setSedeLicencia] = useState("");
  const [sedeDepartamento, setSedeDepartamento] = useState("Cundinamarca");
  const [sedeCiudad, setSedeCiudad] = useState("Bogotá D.C.");
  const [sedeDireccion, setSedeDireccion] = useState("");
  const [sedeTelefono, setSedeTelefono] = useState("");
  const [savingSede, setSavingSede] = useState(false);

  const loadData = async () => {
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setLoading(false);
        return;
      }
      setUserId(user.id);

      const { data: prof, error: profErr } = await supabase
        .from("profesionales")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();

      if (profErr) throw profErr;
      if (prof) {
        setNombreCompleto(prof.nombre_completo ?? "");
        setDocumento(prof.documento ?? "");
        setRegistroMedico(prof.registro_medico ?? "");
        setLicenciaSst(prof.licencia_sst ?? "");
        setFirmaUrl(prof.firma_url ?? "");
        if (prof.rol) setRol(prof.rol as RolProfesional);
        setIpsPredeterminadaId(prof.ips_predeterminada_id ?? "");
      }

      const { data: sedesData, error: sedesErr } = await supabase
        .from("ips_sedes")
        .select("*")
        .order("razon_social", { ascending: true });

      if (sedesErr) {
        setIpsTableAvailable(false);
        setIpsErrorDetail(`${sedesErr.code ?? "ERR"}: ${sedesErr.message}`);
      } else {
        setIpsTableAvailable(true);
        setIpsErrorDetail(null);
        setSedes((sedesData as IpsSede[]) ?? []);
      }
    } catch (err) {
      toast.error(getErrorMessage(err, "Error cargando perfil"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleUploadFirma = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !userId) return;

    if (!["image/png", "image/jpeg", "image/jpg"].includes(file.type)) {
      toast.error("Solo se permiten imágenes PNG o JPG.");
      return;
    }

    setUploading(true);
    try {
      const supabase = createClient();
      const ext = file.name.split(".").pop()?.toLowerCase() || "png";
      const filePath = `${userId}/firma-${Date.now()}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from("firmas")
        .upload(filePath, file, { upsert: true, contentType: file.type });

      if (uploadError) throw uploadError;

      const {
        data: { publicUrl },
      } = supabase.storage.from("firmas").getPublicUrl(filePath);

      setFirmaUrl(publicUrl);
      toast.success("Firma cargada. Recuerda guardar el perfil.");
    } catch (err) {
      toast.error(getErrorMessage(err, "Error subiendo la firma"));
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) {
      toast.error("Debes iniciar sesión para guardar tu perfil.");
      return;
    }

    setSaving(true);
    try {
      const supabase = createClient();
      const basePayload: Record<string, unknown> = {
        id: userId,
        nombre_completo: nombreCompleto.trim(),
        documento: documento.trim(),
        registro_medico: registroMedico.trim(),
        licencia_sst: licenciaSst.trim(),
        firma_url: firmaUrl || null,
      };
      if (ipsTableAvailable) {
        basePayload.ips_predeterminada_id = ipsPredeterminadaId || null;
      }

      const { error } = await supabase
        .from("profesionales")
        .upsert({ ...basePayload, rol });
      if (error) {
        // Fallback si la columna rol aún no existe
        const { error: fbErr } = await supabase
          .from("profesionales")
          .upsert(basePayload);
        if (fbErr) throw fbErr;
      }
      toast.success("Perfil profesional guardado correctamente.");
    } catch (err) {
      toast.error(getErrorMessage(err, "Error guardando perfil"));
    } finally {
      setSaving(false);
    }
  };

  const openNewSedeModal = () => {
    setEditingSede(null);
    setSedeNit("");
    setSedeRazon("");
    setSedeLicencia("");
    setSedeDepartamento("Cundinamarca");
    setSedeCiudad("Bogotá D.C.");
    setSedeDireccion("");
    setSedeTelefono("");
    setShowSedeModal(true);
  };

  const openEditSedeModal = (s: IpsSede) => {
    setEditingSede(s);
    setSedeNit(s.nit);
    setSedeRazon(s.razon_social);
    setSedeLicencia(s.licencia_sst_ips ?? "");
    setSedeDepartamento(s.departamento ?? "");
    setSedeCiudad(s.ciudad ?? "");
    setSedeDireccion(s.direccion ?? "");
    setSedeTelefono(s.telefono ?? "");
    setShowSedeModal(true);
  };

  const handleSaveSede = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSede(true);
    try {
      const supabase = createClient();
      const payload = {
        nit: sedeNit.trim(),
        razon_social: sedeRazon.trim(),
        licencia_sst_ips: sedeLicencia.trim() || null,
        departamento: sedeDepartamento.trim() || null,
        ciudad: sedeCiudad.trim() || null,
        direccion: sedeDireccion.trim() || null,
        telefono: sedeTelefono.trim() || null,
        activa: true,
      };

      if (editingSede) {
        const { data, error } = await supabase
          .from("ips_sedes")
          .update(payload)
          .eq("id", editingSede.id)
          .select()
          .single();
        if (error) throw error;
        setSedes((prev) =>
          prev.map((x) => (x.id === editingSede.id ? (data as IpsSede) : x))
        );
        toast.success("Sede / IPS actualizada.");
      } else {
        const { data, error } = await supabase
          .from("ips_sedes")
          .insert(payload)
          .select()
          .single();
        if (error) throw error;
        const created = data as IpsSede;
        setSedes((prev) =>
          [...prev, created].sort((a, b) =>
            a.razon_social.localeCompare(b.razon_social)
          )
        );
        if (!ipsPredeterminadaId) setIpsPredeterminadaId(created.id);
        toast.success("Sede / IPS registrada.");
      }
      setShowSedeModal(false);
    } catch (err) {
      toast.error(getErrorMessage(err, "Error guardando sede IPS"));
    } finally {
      setSavingSede(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin mr-2" />
        Cargando perfil profesional y sedes IPS...
      </div>
    );
  }

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Perfil Profesional, Firma y Sedes IPS SST
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Configura tus credenciales de especialista en SST, tu firma y las IPS
          o sedes habilitadas que encabezan los Certificados e Historias Clínicas.
        </p>
      </div>

      {/* 1. Datos del médico y firma */}
      <Card>
        <CardHeader>
          <CardTitle>Datos del Médico Especialista en SST</CardTitle>
          <CardDescription>
            Resolución 1843 de 2025 · Identificación obligatoria del profesional evaluador.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5 md:col-span-2">
                <Label htmlFor="nombre">Nombre completo</Label>
                <Input
                  id="nombre"
                  required
                  placeholder="Dra. María Fernanda Gómez"
                  value={nombreCompleto}
                  onChange={(e) => setNombreCompleto(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="documento">Documento de identidad (CC)</Label>
                <Input
                  id="documento"
                  required
                  placeholder="1020304050"
                  value={documento}
                  onChange={(e) => setDocumento(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="registro">Registro Médico (RM / ReTHUS)</Label>
                <Input
                  id="registro"
                  required
                  placeholder="RM 123456"
                  value={registroMedico}
                  onChange={(e) => setRegistroMedico(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="licencia">Licencia en SST (N° y fecha)</Label>
                <Input
                  id="licencia"
                  required
                  placeholder="Licencia SST N° 9876 del 15/03/2023"
                  value={licenciaSst}
                  onChange={(e) => setLicenciaSst(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="rol">Rol de acceso (Art. 31 Res. 1843)</Label>
                <Select
                  id="rol"
                  value={rol}
                  onChange={(e) => setRol(e.target.value as RolProfesional)}
                >
                  <option value="medico">
                    Médico Especialista SST (Acceso clínico completo)
                  </option>
                  <option value="admin">
                    Administrador / Médico SST (Gestión y auditoría)
                  </option>
                  <option value="admisiones">
                    Admisiones / Recepción (Sin acceso a datos clínicos)
                  </option>
                </Select>
              </div>

              {ipsTableAvailable && (
                <div className="space-y-1.5 md:col-span-2">
                  <Label htmlFor="ipsPred">IPS / Sede SST predeterminada</Label>
                  <Select
                    id="ipsPred"
                    value={ipsPredeterminadaId}
                    onChange={(e) => setIpsPredeterminadaId(e.target.value)}
                  >
                    <option value="">Sin sede predeterminada (seleccionar en admisión)</option>
                    {sedes.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.razon_social} (NIT {s.nit}) — {s.ciudad || "Colombia"}
                      </option>
                    ))}
                  </Select>
                </div>
              )}
            </div>

            <div className="space-y-2 pt-2 border-t border-border">
              <Label htmlFor="firma">Imagen de firma (PNG o JPG)</Label>
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                <label className="inline-flex items-center gap-2 rounded-md border border-dashed border-input bg-secondary/40 px-4 py-2.5 text-sm font-medium hover:bg-secondary cursor-pointer transition-colors">
                  {uploading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Upload className="h-4 w-4 text-primary" />
                  )}
                  <span>{uploading ? "Subiendo..." : "Seleccionar firma"}</span>
                  <input
                    id="firma"
                    type="file"
                    accept="image/png,image/jpeg,image/jpg"
                    className="hidden"
                    onChange={handleUploadFirma}
                    disabled={uploading}
                  />
                </label>
                {firmaUrl && (
                  <span className="inline-flex items-center gap-1.5 text-xs text-emerald-700 font-medium">
                    <CheckCircle2 className="h-4 w-4" />
                    Firma lista en Supabase Storage
                  </span>
                )}
              </div>

              {firmaUrl && (
                <div className="mt-3 rounded-lg border border-border bg-white p-4 flex flex-col items-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={firmaUrl}
                    alt="Vista previa de firma del médico"
                    className="max-h-28 object-contain"
                  />
                  <p className="text-xs text-muted-foreground mt-2">
                    Vista previa de la firma que se incrustará en los 3 PDFs oficiales
                  </p>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-2">
              <Button type="submit" disabled={saving || uploading}>
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                Guardar perfil
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* 2. Directorio Multi-IPS / Multi-Sede */}
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Building className="h-4 w-4 text-primary" />
              Prestadores / Sedes IPS SST (Multi-IPS)
            </CardTitle>
            <CardDescription>
              Administra una o múltiples IPS/sedes SST. Aparecen en el encabezado del
              Certificado, Historia Clínica y Orden de Remisión.
            </CardDescription>
          </div>
          {ipsTableAvailable && (
            <Button type="button" variant="outline" onClick={openNewSedeModal}>
              <Plus className="h-4 w-4" />
              Nueva IPS / Sede
            </Button>
          )}
        </CardHeader>
        <CardContent>
          {!ipsTableAvailable ? (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 space-y-1.5">
              <p>
                No fue posible consultar <code className="font-mono font-semibold">public.ips_sedes</code>.
                {ipsErrorDetail?.startsWith("42501")
                  ? " Falta otorgar permisos GRANT al rol authenticated en el SQL Editor de Supabase."
                  : " Verifica que se haya ejecutado supabase/migrations/001_res1843_complete.sql."}
              </p>
              {ipsErrorDetail && (
                <p className="font-mono text-[11px] opacity-85">
                  Detalle Supabase: {ipsErrorDetail}
                </p>
              )}
            </div>
          ) : sedes.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4 text-center">
              Aún no hay IPS o sedes registradas. Crea la primera para mostrar sus
              datos en el encabezado oficial de los certificados.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {sedes.map((s) => (
                <div
                  key={s.id}
                  className="rounded-lg border border-border p-3.5 flex items-start justify-between gap-3"
                >
                  <div className="space-y-1 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-foreground">
                        {s.razon_social}
                      </span>
                      {ipsPredeterminadaId === s.id && (
                        <Badge variant="success">Predeterminada</Badge>
                      )}
                    </div>
                    <p className="text-muted-foreground">
                      NIT: {s.nit}
                      {s.licencia_sst_ips ? ` · Lic. SST: ${s.licencia_sst_ips}` : ""}
                    </p>
                    <p className="text-muted-foreground">
                      {[s.ciudad, s.departamento, s.direccion, s.telefono]
                        .filter(Boolean)
                        .join(" · ") || "Sin dirección registrada"}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => openEditSedeModal(s)}
                  >
                    <Edit3 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modal Crear/Editar IPS Sede */}
      {showSedeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <Card className="w-full max-w-lg shadow-xl">
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle>
                  {editingSede ? "Editar IPS / Sede SST" : "Nueva IPS / Sede SST"}
                </CardTitle>
                <CardDescription>
                  Datos del prestador de servicios de Seguridad y Salud en el Trabajo.
                </CardDescription>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setShowSedeModal(false)}
              >
                <X className="h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveSede} className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1 sm:col-span-2">
                    <Label>Razón social de la IPS / Consultorio SST</Label>
                    <Input
                      required
                      placeholder="IPS Salud Ocupacional Integral S.A.S. - Sede Norte"
                      value={sedeRazon}
                      onChange={(e) => setSedeRazon(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>NIT</Label>
                    <Input
                      required
                      placeholder="900555111-2"
                      value={sedeNit}
                      onChange={(e) => setSedeNit(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Licencia SST IPS (opcional)</Label>
                    <Input
                      placeholder="Res. 4521 de 2024"
                      value={sedeLicencia}
                      onChange={(e) => setSedeLicencia(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Departamento</Label>
                    <Input
                      placeholder="Cundinamarca"
                      value={sedeDepartamento}
                      onChange={(e) => setSedeDepartamento(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Ciudad</Label>
                    <Input
                      placeholder="Bogotá D.C."
                      value={sedeCiudad}
                      onChange={(e) => setSedeCiudad(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Dirección</Label>
                    <Input
                      placeholder="Calle 100 # 15-20"
                      value={sedeDireccion}
                      onChange={(e) => setSedeDireccion(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Teléfono</Label>
                    <Input
                      placeholder="601 555 1234"
                      value={sedeTelefono}
                      onChange={(e) => setSedeTelefono(e.target.value)}
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowSedeModal(false)}
                  >
                    Cancelar
                  </Button>
                  <Button type="submit" disabled={savingSede}>
                    {savingSede && <Loader2 className="h-4 w-4 animate-spin" />}
                    Guardar sede
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
