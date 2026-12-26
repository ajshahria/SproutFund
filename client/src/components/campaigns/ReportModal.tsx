"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { z } from "zod";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Textarea } from "@/components/ui/Textarea";
import { useReportCampaign } from "@/hooks/useCampaigns";

const reportSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(1, "Tell us what is wrong.")
    .max(500, "Use 500 characters or fewer."),
});

type ReportValues = z.infer<typeof reportSchema>;

interface ReportModalProps {
  campaignId: string;
  open: boolean;
  onClose: () => void;
}

function ReportForm({ campaignId, onClose }: Omit<ReportModalProps, "open">) {
  const report = useReportCampaign(campaignId);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ReportValues>({
    resolver: zodResolver(reportSchema),
    defaultValues: { reason: "" },
  });

  async function submit({ reason }: ReportValues) {
    try {
      await report.mutateAsync(reason);
      onClose();
      toast.success("Thank you. An admin will look at your report.");
    } catch {
      // The form shows report.error.
    }
  }

  return (
    <form onSubmit={handleSubmit(submit)} noValidate className="space-y-4">
      <Textarea
        label="What is wrong with this campaign?"
        error={errors.reason?.message}
        {...register("reason")}
      />
      {report.error && (
        <p role="alert" className="text-sm text-red-700">
          {report.error.message}
        </p>
      )}
      <div className="flex justify-end gap-3">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" variant="danger" loading={isSubmitting}>
          Send report
        </Button>
      </div>
    </form>
  );
}

export function ReportModal({ campaignId, open, onClose }: ReportModalProps) {
  return (
    <Modal open={open} onClose={onClose} title="Report campaign">
      <ReportForm campaignId={campaignId} onClose={onClose} />
    </Modal>
  );
}
