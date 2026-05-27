import { create } from "@bufbuild/protobuf";
import { LoaderIcon, PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { useState } from "react";
import { toast } from "react-hot-toast";
import SettingSection from "@/components/Settings/SettingSection";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCreateSalonService, useDeleteSalonService, useSalonServices, useUpdateSalonService } from "@/hooks/useSalonQueries";
import { handleError } from "@/lib/error";
import { formatSalonDuration, SALON_SERVICE_DURATIONS } from "@/lib/salon-slots";
import { type SalonServiceItem, SalonServiceItemSchema } from "@/types/proto/api/v1/salon_service_pb";
import { useTranslate } from "@/utils/i18n";

type ServiceForm = {
  displayName: string;
  price: string;
  imageUrl: string;
  durationMinutes: number;
};

const emptyForm = (): ServiceForm => ({ displayName: "", price: "", imageUrl: "", durationMinutes: 60 });

const SalonServicesSection = () => {
  const t = useTranslate();
  const { data: services = [], isLoading } = useSalonServices();
  const createService = useCreateSalonService();
  const updateService = useUpdateSalonService();
  const deleteService = useDeleteSalonService();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<SalonServiceItem | null>(null);
  const [form, setForm] = useState<ServiceForm>(emptyForm);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm());
    setDialogOpen(true);
  };

  const openEdit = (service: SalonServiceItem) => {
    setEditing(service);
    setForm({
      displayName: service.displayName,
      price: service.price,
      imageUrl: service.imageUrl,
      durationMinutes: service.durationMinutes || 60,
    });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!form.displayName.trim()) {
      toast.error(t("setting.salon-services.name-required"));
      return;
    }
    try {
      if (editing?.name) {
        await updateService.mutateAsync(
          create(SalonServiceItemSchema, {
            name: editing.name,
            displayName: form.displayName.trim(),
            price: form.price.trim(),
            imageUrl: form.imageUrl.trim(),
            durationMinutes: form.durationMinutes,
          }),
        );
        toast.success(t("setting.salon-services.updated"));
      } else {
        await createService.mutateAsync(
          create(SalonServiceItemSchema, {
            displayName: form.displayName.trim(),
            price: form.price.trim(),
            imageUrl: form.imageUrl.trim(),
            durationMinutes: form.durationMinutes,
          }),
        );
        toast.success(t("setting.salon-services.created"));
      }
      setDialogOpen(false);
    } catch (error) {
      handleError(error, toast.error, { fallbackMessage: t("setting.salon-services.save-failed") });
    }
  };

  const handleDelete = async (service: SalonServiceItem) => {
    if (!service.name || !window.confirm(t("setting.salon-services.delete-confirm", { name: service.displayName }))) {
      return;
    }
    try {
      await deleteService.mutateAsync(service.name);
      toast.success(t("setting.salon-services.deleted"));
    } catch (error) {
      handleError(error, toast.error);
    }
  };

  const isSaving = createService.isPending || updateService.isPending;

  return (
    <SettingSection
      title={t("setting.salon-services.title")}
      description={t("setting.salon-services.description")}
      actions={
        <Button type="button" className="bg-gradient-to-br from-[#721c80] to-[#c467a9] text-white hover:opacity-95" onClick={openCreate}>
          <PlusIcon className="mr-1 size-4" />
          {t("setting.salon-services.add")}
        </Button>
      }
    >
      {isLoading ? (
        <div className="flex justify-center py-10">
          <LoaderIcon className="size-8 animate-spin text-[#721c80]" />
        </div>
      ) : services.length === 0 ? (
        <p className="text-sm text-neutral-500">{t("setting.salon-services.empty")}</p>
      ) : (
        <ul className="space-y-3">
          {services.map((service) => (
            <li key={service.name} className="flex items-center gap-3 rounded-xl border border-neutral-200 bg-white p-3">
              <div
                className="size-14 shrink-0 rounded-lg bg-neutral-100 bg-cover bg-center"
                style={service.imageUrl ? { backgroundImage: `url(${service.imageUrl})` } : undefined}
              />
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-neutral-900">{service.displayName}</p>
                <p className="text-sm text-neutral-600">
                  ₹{service.price || "0"} · {formatSalonDuration(service.durationMinutes || 60)}
                </p>
              </div>
              <div className="flex shrink-0 gap-2">
                <Button type="button" size="sm" variant="outline" onClick={() => openEdit(service)}>
                  <PencilIcon className="mr-1 size-3.5" />
                  {t("setting.salon-services.edit")}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="text-red-600"
                  disabled={deleteService.isPending}
                  onClick={() => void handleDelete(service)}
                >
                  <Trash2Icon className="size-3.5" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? t("setting.salon-services.edit-title") : t("setting.salon-services.add-title")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="service-name">{t("setting.salon-services.name")}</Label>
              <Input
                id="service-name"
                value={form.displayName}
                onChange={(e) => setForm((prev) => ({ ...prev, displayName: e.target.value }))}
                placeholder="Haircut"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="service-price">{t("setting.salon-services.price")}</Label>
              <Input
                id="service-price"
                value={form.price}
                onChange={(e) => setForm((prev) => ({ ...prev, price: e.target.value }))}
                placeholder="499"
              />
            </div>
            <div className="space-y-2">
              <Label>{t("setting.salon-services.duration")}</Label>
              <Select
                value={String(form.durationMinutes)}
                onValueChange={(value) => setForm((prev) => ({ ...prev, durationMinutes: Number(value) }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SALON_SERVICE_DURATIONS.map((minutes) => (
                    <SelectItem key={minutes} value={String(minutes)}>
                      {formatSalonDuration(minutes)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="service-image">{t("setting.salon-services.image-url")}</Label>
              <Input
                id="service-image"
                value={form.imageUrl}
                onChange={(e) => setForm((prev) => ({ ...prev, imageUrl: e.target.value }))}
                placeholder="https://..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
              {t("common.cancel")}
            </Button>
            <Button
              type="button"
              className="bg-gradient-to-br from-[#721c80] to-[#c467a9] text-white"
              disabled={isSaving}
              onClick={() => void handleSave()}
            >
              {isSaving ? t("setting.salon-services.saving") : t("setting.salon-services.save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </SettingSection>
  );
};

export default SalonServicesSection;
