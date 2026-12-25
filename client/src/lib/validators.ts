import { z } from "zod";

const email = z.email("Enter a valid email address.");

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password."),
});

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Enter your name.")
    .max(80, "Use 80 characters or fewer."),
  email,
  password: z.string().min(8, "Use at least 8 characters."),
  role: z.enum(["supporter", "creator"], "Choose how you want to join."),
  photoFile: z.custom<FileList>().optional(),
  photoUrl: z
    .url({
      protocol: /^https?$/,
      error: "Enter a link that starts with http:// or https://.",
    })
    .or(z.literal("")),
});

export type LoginValues = z.infer<typeof loginSchema>;
export type RegisterValues = z.infer<typeof registerSchema>;
