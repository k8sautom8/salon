import { create } from "@bufbuild/protobuf";
import { LoaderIcon, PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { useState } from "react";
import { toast } from "react-hot-toast";
import SettingSection from "@/components/Settings/SettingSection";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  useCreateSalonWorker,
  useDeleteSalonWorker,
  useSalonServices,
  useSalonWorkers,
  useUpdateSalonWorker,
} from "@/hooks/useSalonQueries";
import { handleError } from "@/lib/error";
import { cn } from "@/lib/utils";
import { type SalonWorker, SalonWorkerSchema } from "@/types/proto/api/v1/salon_service_pb";
import { useTranslate } from "@/utils/i18n";

type SpecialistForm = {
  displayName: string;
  imageUrl: string;
  offeredServiceNames: string[];
};

const emptyForm = (): SpecialistForm => ({ displayName: "", imageUrl: "", offeredServiceNames: [] });

const SalonSpecialistsSection = () => {
  const t = useTranslate();
  const { data: workers = [], isLoading } = useSalonWorkers();
  const { data: allServices = [] } = useSalonServices();
  const createWorker = useCreateSalonWorker();
  const updateWorker = useUpdateSalonWorker();
  const deleteWorker = useDeleteSalonWorker();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<SalonWorker | null>(null);
  const [form, setForm] = useState<SpecialistForm>(emptyForm());

  const serviceLabelByName = new Map(allServices.map((service) => [service.name, service.displayName]));

  const toggleService = (serviceName: string) => {
    setForm((prev) => {
      const selected = prev.offeredServiceNames.includes(serviceName);
      return {
        ...prev,
        offeredServiceNames: selected
          ? prev.offeredServiceNames.filter((name) => name !== serviceName)
          : [...prev.offeredServiceNames, serviceName],
      };
    });
  };

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm());
    setDialogOpen(true);
  };

  const openEdit = (worker: SalonWorker) => {
    setEditing(worker);
    setForm({
      displayName: worker.displayName,
      imageUrl: worker.imageUrl,
      offeredServiceNames: [...worker.offeredServiceNames],
    });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!form.displayName.trim()) {
      toast.error(t("setting.salon-specialists.name-required"));
      return;
    }
    if (form.offeredServiceNames.length === 0) {
      toast.error(t("setting.salon-specialists.services-required"));
      return;
    }
    try {
      const payload = create(SalonWorkerSchema, {
        ...(editing?.name ? { name: editing.name } : {}),
        displayName: form.displayName.trim(),
        imageUrl: form.imageUrl.trim(),
        offeredServiceNames: form.offeredServiceNames,
      });
      if (editing?.name) {
        await updateWorker.mutateAsync(payload);
        toast.success(t("setting.salon-specialists.updated"));
      } else {
        await createWorker.mutateAsync(payload);
        toast.success(t("setting.salon-specialists.created"));
      }
      setDialogOpen(false);
    } catch (error) {
      handleError(error, toast.error, { fallbackMessage: t("setting.salon-specialists.save-failed") });
    }
  };

  const handleDelete = async (worker: SalonWorker) => {
    if (!worker.name || !window.confirm(t("setting.salon-specialists.delete-confirm", { name: worker.displayName }))) {
      return;
    }
    try {
      await deleteWorker.mutateAsync(worker.name);
      toast.success(t("setting.salon-specialists.deleted"));
    } catch (error) {
      handleError(error, toast.error);
    }
  };

  const isSaving = createWorker.isPending || updateWorker.isPending;

  return (
    <SettingSection
      title={t("setting.salon-specialists.title")}
      description={t("setting.salon-specialists.description")}
      actions={
        <Button type="button" className="bg-gradient-to-br from-[#721c80] to-[#c467a9] text-white hover:opacity-95" onClick={openCreate}>
          <PlusIcon className="mr-1 size-4" />
          {t("setting.salon-specialists.add")}
        </Button>
      }
    >
      {isLoading ? (
        <div className="flex justify-center py-10">
          <LoaderIcon className="size-8 animate-spin text-[#721c80]" />
        </div>
      ) : workers.length === 0 ? (
        <p className="text-sm text-neutral-500">{t("setting.salon-specialists.empty")}</p>
      ) : (
        <ul className="space-y-3">
          {workers.map((worker) => (
            <li key={worker.name} className="flex items-center gap-3 rounded-xl border border-neutral-200 bg-white p-3">
              <div
                className="size-14 shrink-0 rounded-full bg-neutral-100 bg-cover bg-center"
                style={worker.imageUrl ? { backgroundImage: `url(${worker.imageUrl})` } : undefined}
              />
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-neutral-900">{worker.displayName}</p>
                {worker.offeredServiceNames.length > 0 ? (
                  <p className="mt-1 text-xs text-neutral-600">
                    {worker.offeredServiceNames.map((name) => serviceLabelByName.get(name) ?? name.split("/").pop()).join(" · ")}
                  </p>
                ) : (
                  <p className="mt-1 text-xs text-amber-700">{t("setting.salon-specialists.no-services")}</p>
                )}
              </div>
              <div className="flex shrink-0 gap-2">
                <Button type="button" size="sm" variant="outline" onClick={() => openEdit(worker)}>
                  <PencilIcon className="mr-1 size-3.5" />
                  {t("setting.salon-specialists.edit")}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="text-red-600"
                  disabled={deleteWorker.isPending}
                  onClick={() => void handleDelete(worker)}
                >
                  <Trash2Icon className="size-3.5" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] max-w-md overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? t("setting.salon-specialists.edit-title") : t("setting.salon-specialists.add-title")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="specialist-name">{t("setting.salon-specialists.name")}</Label>
              <Input
                id="specialist-name"
                value={form.displayName}
                onChange={(e) => setForm((prev) => ({ ...prev, displayName: e.target.value }))}
                placeholder="Sarah"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="specialist-image">{t("setting.salon-specialists.image-url")}</Label>
              <Input
                id="specialist-image"
                value={form.imageUrl}
                onChange={(e) => setForm((prev) => ({ ...prev, imageUrl: e.target.value }))}
                placeholder="https://..."
              />
            </div>
            <div className="space-y-2">
              <Label>{t("setting.salon-specialists.services-offered")}</Label>
              <p className="text-xs text-neutral-500">{t("setting.salon-specialists.services-offered-hint")}</p>
              {allServices.length === 0 ? (
                <p className="text-sm text-neutral-500">{t("setting.salon-specialists.no-catalog-services")}</p>
              ) : (
                <div className="max-h-48 space-y-2 overflow-y-auto rounded-lg border border-neutral-200 p-3">
                  {allServices.map((service) => {
                    const checked = form.offeredServiceNames.includes(service.name);
                    return (
                      <label
                        key={service.name}
                        className={cn(
                          "flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-neutral-50",
                          checked && "bg-[#721c80]/5",
                        )}
                      >
                        <input
                          type="checkbox"
                          className="size-4 accent-[#721c80]"
                          checked={checked}
                          onChange={() => toggleService(service.name)}
                        />
                        <span className="flex-1 text-neutral-800">{service.displayName}</span>
                        <span className="text-xs text-neutral-500">₹{service.price}</span>
                      </label>
                    );
                  })}
                </div>
              )}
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
              {isSaving ? t("setting.salon-specialists.saving") : t("setting.salon-specialists.save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </SettingSection>
  );
};

export default SalonSpecialistsSection;
