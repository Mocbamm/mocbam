import { revalidatePath } from "next/cache";

// These public pages share the cart catalog, sale rules and store settings.
export function revalidateStorefront() {
  revalidatePath("/");
  revalidatePath("/blog");
  revalidatePath("/chung-toi");
}
