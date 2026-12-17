import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { createAbundanceThought } from "./abundance-coach.server";

export const getAbundanceThought = createServerFn({ method: "POST" })
  .inputValidator((input) => z.object({ worry: z.string().trim().min(3).max(500) }).parse(input))
  .handler(async ({ data }) => createAbundanceThought(data.worry));