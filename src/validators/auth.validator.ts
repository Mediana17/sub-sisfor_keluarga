import { z } from "zod";

export const loginSchema = z.object({
  username: z
    .string({ required_error: "Username wajib diisi." })
    .trim()
    .min(1, "Username wajib diisi.")
    .max(64, "Username maksimal 64 karakter."),
  password: z
    .string({ required_error: "Kata sandi wajib diisi." })
    .min(1, "Kata sandi wajib diisi.")
    .max(128, "Kata sandi maksimal 128 karakter."),
});

export type LoginInput = z.infer<typeof loginSchema>;
