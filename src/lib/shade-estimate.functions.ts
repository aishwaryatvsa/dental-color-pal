import { createServerFn } from '@tanstack/react-start';
import { getRequest } from '@tanstack/react-start/server';
import { z } from 'zod';
import { estimateShade } from './shade-estimate.server';

export const analyzeShade = createServerFn({ method: 'POST' })
  .inputValidator((input: unknown) => z.object({
    consent: z.literal(true),
    image: z.string().max(28_000_000).regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/),
  }).parse(input))
  .handler(async ({ data }) => estimateShade(data.image, getRequest()));