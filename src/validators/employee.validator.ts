import { z } from "zod";

export const nipSearchSchema = z.object({
  nip: z
    .string({ required_error: "NIP wajib diisi." })
    .trim()
    .min(1, "NIP wajib diisi.")
    .max(32, "NIP maksimal 32 karakter.")
    .regex(
      /^[A-Za-z0-9-]+$/,
      "Format NIP tidak valid. Gunakan huruf, angka, atau tanda hubung (-)."
    ),
});

export type NipSearchInput = z.infer<typeof nipSearchSchema>;
