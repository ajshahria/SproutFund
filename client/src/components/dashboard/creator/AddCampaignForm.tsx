"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useRef } from "react";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { z } from "zod";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { CATEGORIES } from "@/constants/categories";
import { useAuth } from "@/hooks/useAuth";
import { uploadImage } from "@/lib/imgbb";
import { campaignTextShape } from "./UpdateCampaignModal";
import { useAddCampaign, useSubmitOnce } from "./useCreator";

const wholeCredits = z
  .int("Enter a whole number of credits.")
  .min(1, "Enter at least 1 credit.");

/** The campaign runs until the end of the chosen day, where the creator lives. */
const endOfDay = (date: string) => new Date(`${date}T23:59:59`);

const campaignSchema = z
  .object({
    ...campaignTextShape,
    category: z.enum(CATEGORIES, "Choose a category."),
    funding_goal: wholeCredits,
    minimum_contribution: wholeCredits,
    deadline: z
      .string()
      .min(1, "Choose a deadline.")
      .refine((date) => endOfDay(date) > new Date(), {
        error: "Choose today or a later date.",
      }),
    image: z.custom<FileList>(
      (files) => (files as FileList | undefined)?.length === 1,
      "Choose an image.",
    ),
  })
  .refine((values) => values.minimum_contribution <= values.funding_goal, {
    path: ["minimum_contribution"],
    error: "This cannot be more than the funding goal.",
  });

type CampaignValues = z.infer<typeof campaignSchema>;

export function AddCampaignForm() {
  const { user } = useAuth();
  const router = useRouter();
  const addCampaign = useAddCampaign();
  // Kept for a second try, so the same image does not get a new link.
  const uploaded = useRef<{ file: File; url: string } | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CampaignValues>({ resolver: zodResolver(campaignSchema) });

  async function submit({ image, deadline, ...campaign }: CampaignValues) {
    const file = image[0];
    if (uploaded.current?.file !== file) {
      try {
        uploaded.current = { file, url: await uploadImage(file) };
      } catch (error) {
        setError("image", { message: (error as Error).message });
        return;
      }
    }
    try {
      await addCampaign.mutateAsync({
        ...campaign,
        deadline: endOfDay(deadline).toISOString(),
        campaign_image_url: uploaded.current.url,
      });
      toast.success("Campaign added. An admin will review it soon.");
      router.push("/dashboard/my-campaigns");
    } catch {
      // The form shows addCampaign.error.
    }
  }
  const submitOnce = useSubmitOnce((event) => handleSubmit(submit)(event));

  if (user?.status === "suspended") {
    return (
      <EmptyState
        title="Your account is suspended"
        message="You cannot add campaigns while it is suspended."
      />
    );
  }

  return (
    <Card>
      <form onSubmit={submitOnce} noValidate className="space-y-5">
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
        <div className="grid items-start gap-5 sm:grid-cols-2">
          <Select
            label="Category"
            defaultValue=""
            error={errors.category?.message}
            {...register("category")}
          >
            <option value="" disabled>
              Choose a category
            </option>
            {CATEGORIES.map((category) => (
              <option key={category}>{category}</option>
            ))}
          </Select>
          <Input
            label="Deadline (last day)"
            type="date"
            error={errors.deadline?.message}
            {...register("deadline")}
          />
          <Input
            label="Funding goal (credits)"
            type="number"
            inputMode="numeric"
            min={1}
            error={errors.funding_goal?.message}
            {...register("funding_goal", { valueAsNumber: true })}
          />
          <Input
            label="Minimum contribution (credits)"
            type="number"
            inputMode="numeric"
            min={1}
            error={errors.minimum_contribution?.message}
            {...register("minimum_contribution", { valueAsNumber: true })}
          />
        </div>
        <Textarea
          label="Reward for supporters"
          error={errors.reward_info?.message}
          {...register("reward_info")}
        />
        <Input
          label="Image"
          type="file"
          accept="image/*"
          className="py-2"
          error={errors.image?.message}
          {...register("image")}
        />
        {addCampaign.error && (
          <p role="alert" className="text-sm text-red-700">
            {addCampaign.error.message}
          </p>
        )}
        <Button type="submit" loading={isSubmitting}>
          Add campaign
        </Button>
      </form>
    </Card>
  );
}
