import { z } from 'zod';
import { emailSchema } from '../../lib/common-schemas';

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password wajib diisi').max(200),
});

export type LoginInput = z.output<typeof loginSchema>;
