"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { z } from "zod";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Textarea } from "@/components/ui/Textarea";
import type { Campaign } from "@/types";
import { useUpdateCampaign, type CampaignText } from "./useCreator";

/** The fields a creator can also change later. */
export const campaignTextShape = {
  campaign_title: z
    .string()
    .trim()
    .min(1, "Enter a title.")
    .max(120, "Use 120 characters or fewer."),
  campaign_story: z.string().trim().min(1, "Tell the story."),
  reward_info: z.string().trim().min(1, "Describe the reward."),
};

interface UpdateFormProps {
  campaign: Campaign;
  onClose: () => void;
}

function UpdateForm({ campaign, onClose }: UpdateFormProps) {
  const update = useUpdateCampaign(campaign._id);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CampaignText>({
    resolver: zodResolver(z.object(campaignTextShape)),
    defaultValues: {
      campaign_title: campaign.campaign_title,
      campaign_story: campaign.campaign_story,
      reward_info: campaign.reward_info,
    },
  });

  async function submit(text: CampaignText) {
    try {
      await update.mutateAsync(text);
      onClose();
      toast.success("Campaign updated.");
    } catch {
      // The form shows update.error.
    }
  }

  return (
    <form onSubmit={handleSubmit(submit)} noValidate className="space-y-4">
      <Input
        label="Title"
        maxLength={120}
        error={errors.campaign_title?.message}
        {...register("campaign_title")}
      />
      <Textarea
        label="Story"
        error={errors.campaign_story?.message}
        {...register("campaign_story")}
      />
      <Textarea
        label="Reward for supporters"
        error={errors.reward_info?.message}
        {...register("reward_info")}
      />
      {update.error && (
        <p role="alert" className="text-sm text-red-700">
          {update.error.message}
        </p>
      )}
      <div className="flex justify-end gap-3">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" loading={isSubmitting}>
          Save changes
        </Button>
      </div>
    </form>
  );
}

interface UpdateCampaignModalProps {
  /** The campaign to edit, or null while closed. */
  campaign: Campaign | null;
  onClose: () => void;
}

export function UpdateCampaignModal({
  campaign,
  onClose,
}: UpdateCampaignModalProps) {
  return (
    <Modal open={campaign !== null} onClose={onClose} title="Update campaign">
      {campaign && <UpdateForm campaign={campaign} onClose={onClose} />}
    </Modal>
  );
}
