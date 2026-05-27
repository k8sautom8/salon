import { create } from "@bufbuild/protobuf";
import { LoaderIcon, PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import SettingSection from "@/components/Settings/SettingSection";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  useCreateSalonRotaEntry,
  useDeleteSalonRotaEntry,
  useSalonRotaEntries,
  useSalonWorkers,
  useUpdateSalonRotaEntry,
} from "@/hooks/useSalonQueries";
import { handleError } from "@/lib/error";
import { type SalonRotaEntry, SalonRotaEntrySchema } from "@/types/proto/api/v1/salon_service_pb";
import { useTranslate } from "@/utils/i18n";

type RotaForm = {
  workerName: string;
  lastBookableDate: string;
  absentStartDate: string;
  absentEndDate: string;
  coverWorkerName: string;
  coverStartDate: string;
  coverEndDate: string;
  note: string;
};

const emptyForm = (): RotaForm => ({
  workerName: "",
  lastBookableDate: "",
  absentStartDate: "",
  absentEndDate: "",
  coverWorkerName: "",
  coverStartDate: "",
  coverEndDate: "",
  note: "",
});

const SalonRotaSection = () => {
  const t = useTranslate();
  const { data: entries = [], isLoading, refetch } = useSalonRotaEntries();
  const { data: workers = [] } = useSalonWorkers();
  const createEntry = useCreateSalonRotaEntry();
  const updateEntry = useUpdateSalonRotaEntry();
  const deleteEntry = useDeleteSalonRotaEntry();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<SalonRotaEntry | null>(null);
  const [form, setForm] = useState<RotaForm>(emptyForm());

  useEffect(() => {
    if (!dialogOpen || editing) {
      return;
    }
    if (form.coverWorkerName && !form.coverStartDate) {
      setForm((prev) => ({ ...prev, coverStartDate: prev.absentStartDate, coverEndDate: prev.coverEndDate || prev.absentEndDate }));
    }
  }, [dialogOpen, editing, form.absentStartDate, form.absentEndDate, form.coverWorkerName, form.coverStartDate]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm());
    setDialogOpen(true);
  };

  const openEdit = (entry: SalonRotaEntry) => {
    setEditing(entry);
    setForm({
      workerName: entry.workerName,
      lastBookableDate: entry.lastBookableDate,
      absentStartDate: entry.absentStartDate,
      absentEndDate: entry.absentEndDate,
      coverWorkerName: entry.coverWorkerName,
      coverStartDate: entry.coverStartDate,
      coverEndDate: entry.coverEndDate,
      note: entry.note,
    });
    setDialogOpen(true);
  };

  const buildEntry = (): SalonRotaEntry =>
    create(SalonRotaEntrySchema, {
      ...(editing?.name ? { name: editing.name } : {}),
      workerName: form.workerName,
      lastBookableDate: form.lastBookableDate,
      absentStartDate: form.absentStartDate,
      absentEndDate: form.absentEndDate,
      coverWorkerName: form.coverWorkerName,
      coverStartDate: form.coverStartDate,
      coverEndDate: form.coverEndDate,
      note: form.note,
    });

  const handleSave = async () => {
    if (!form.workerName || !form.absentStartDate || !form.absentEndDate) {
      toast.error(t("setting.salon-rota.validation"));
      return;
    }
    if (form.coverWorkerName && !form.coverStartDate) {
      toast.error(t("setting.salon-rota.cover-dates-required"));
      return;
    }
    try {
      const entry = buildEntry();
      if (editing?.name) {
        await updateEntry.mutateAsync(entry);
        toast.success(t("setting.salon-rota.updated"));
      } else {
        await createEntry.mutateAsync(entry);
        toast.success(t("setting.salon-rota.created"));
      }
      setDialogOpen(false);
      await refetch();
    } catch (error) {
      handleError(error, toast.error, { fallbackMessage: t("setting.salon-rota.save-failed") });
    }
  };

  const handleDelete = async (entry: SalonRotaEntry) => {
    if (!entry.name || !window.confirm(t("setting.salon-rota.delete-confirm"))) {
      return;
    }
    try {
      await deleteEntry.mutateAsync(entry.name);
      toast.success(t("setting.salon-rota.deleted"));
      await refetch();
    } catch (error) {
      handleError(error, toast.error);
    }
  };

  const sorted = [...entries].sort((a, b) => (b.absentStartDate ?? "").localeCompare(a.absentStartDate ?? ""));

  return (
    <SettingSection title={t("setting.salon-rota.title")} description={t("setting.salon-rota.description")}>
      <div className="mb-4 flex justify-end">
        <Button type="button" className="bg-gradient-to-br from-[#721c80] to-[#c467a9] text-white" onClick={openCreate}>
          <PlusIcon className="mr-1 size-4" />
          {t("setting.salon-rota.add")}
        </Button>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-10">
          <LoaderIcon className="size-8 animate-spin text-[#721c80]" />
        </div>
      ) : sorted.length === 0 ? (
        <p className="text-sm text-neutral-500">{t("setting.salon-rota.empty")}</p>
      ) : (
        <ul className="space-y-3">
          {sorted.map((entry) => (
            <li key={entry.name} className="rounded-xl border border-neutral-200 bg-white p-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-semibold text-neutral-900">{entry.workerName}</p>
                  <p className="text-sm text-neutral-600">
                    {entry.lastBookableDate ? t("setting.salon-rota.last-bookable", { date: entry.lastBookableDate }) : null}
                    {entry.lastBookableDate ? " · " : ""}
                    {t("setting.salon-rota.absent-range", {
                      start: entry.absentStartDate,
                      end: entry.absentEndDate,
                    })}
                  </p>
                  {entry.coverWorkerName ? (
                    <p className="mt-1 text-sm text-[#721c80]">
                      {t("setting.salon-rota.cover-line", {
                        name: entry.coverWorkerName,
                        start: entry.coverStartDate,
                        end: entry.coverEndDate,
                      })}
                    </p>
                  ) : null}
                  {entry.note ? <p className="mt-1 text-xs text-neutral-500">{entry.note}</p> : null}
                </div>
                <div className="flex shrink-0 gap-2">
                  <Button type="button" size="sm" variant="outline" onClick={() => openEdit(entry)}>
                    <PencilIcon className="mr-1 size-3.5" />
                    {t("setting.salon-rota.edit")}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="text-red-600"
                    disabled={deleteEntry.isPending}
                    onClick={() => void handleDelete(entry)}
                  >
                    <Trash2Icon className="mr-1 size-3.5" />
                    {t("setting.salon-rota.delete")}
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] max-w-md overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? t("setting.salon-rota.edit-title") : t("setting.salon-rota.add-title")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>{t("setting.salon-rota.worker")}</Label>
              <Select value={form.workerName} onValueChange={(value) => setForm((prev) => ({ ...prev, workerName: value }))}>
                <SelectTrigger>
                  <SelectValue placeholder={t("setting.salon-rota.worker")} />
                </SelectTrigger>
                <SelectContent>
                  {workers.map((worker) => (
                    <SelectItem key={worker.name} value={worker.displayName}>
                      {worker.displayName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="rota-last-bookable">{t("setting.salon-rota.last-bookable-label")}</Label>
              <Input
                id="rota-last-bookable"
                type="date"
                value={form.lastBookableDate}
                onChange={(e) => setForm((prev) => ({ ...prev, lastBookableDate: e.target.value }))}
              />
              <p className="text-xs text-neutral-500">{t("setting.salon-rota.last-bookable-hint")}</p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="rota-absent-start">{t("setting.salon-rota.absent-start")}</Label>
                <Input
                  id="rota-absent-start"
                  type="date"
                  value={form.absentStartDate}
                  onChange={(e) => setForm((prev) => ({ ...prev, absentStartDate: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="rota-absent-end">{t("setting.salon-rota.absent-end")}</Label>
                <Input
                  id="rota-absent-end"
                  type="date"
                  value={form.absentEndDate}
                  onChange={(e) => setForm((prev) => ({ ...prev, absentEndDate: e.target.value }))}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>{t("setting.salon-rota.cover-worker")}</Label>
              <Select
                value={form.coverWorkerName || "__none__"}
                onValueChange={(value) =>
                  setForm((prev) => ({
                    ...prev,
                    coverWorkerName: value === "__none__" ? "" : value,
                    coverStartDate: value === "__none__" ? "" : prev.coverStartDate || prev.absentStartDate,
                    coverEndDate: value === "__none__" ? "" : prev.coverEndDate || prev.absentEndDate,
                  }))
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder={t("setting.salon-rota.cover-worker-none")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">{t("setting.salon-rota.cover-worker-none")}</SelectItem>
                  {workers
                    .filter((worker) => worker.displayName !== form.workerName)
                    .map((worker) => (
                      <SelectItem key={worker.name} value={worker.displayName}>
                        {worker.displayName}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>

            {form.coverWorkerName ? (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="rota-cover-start">{t("setting.salon-rota.cover-start")}</Label>
                  <Input
                    id="rota-cover-start"
                    type="date"
                    value={form.coverStartDate}
                    onChange={(e) => setForm((prev) => ({ ...prev, coverStartDate: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="rota-cover-end">{t("setting.salon-rota.cover-end")}</Label>
                  <Input
                    id="rota-cover-end"
                    type="date"
                    value={form.coverEndDate}
                    onChange={(e) => setForm((prev) => ({ ...prev, coverEndDate: e.target.value }))}
                  />
                </div>
              </div>
            ) : null}

            <div className="space-y-2">
              <Label htmlFor="rota-note">{t("setting.salon-rota.note")}</Label>
              <Textarea
                id="rota-note"
                rows={2}
                value={form.note}
                onChange={(e) => setForm((prev) => ({ ...prev, note: e.target.value }))}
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
              disabled={createEntry.isPending || updateEntry.isPending}
              onClick={() => void handleSave()}
            >
              {createEntry.isPending || updateEntry.isPending ? t("setting.salon-rota.saving") : t("setting.salon-rota.save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </SettingSection>
  );
};

export default SalonRotaSection;
