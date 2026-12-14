import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { GALLERY_NAME_RE, IMAGE_SLOTS, MAX_GALLERY_IMAGES, ORDER_STATUSES } from "./site";
import { mediaNameSchema, productSchema, settingsSchema } from "./site-content";

export const getAdminData = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    setResponseHeader("Cache-Control", "private, no-store");
    const { data: allowed, error: roleError } = await context.supabase.rpc("activate_admin");
    if (roleError) throw new Error("অ্যাডমিন অনুমতি যাচাই করা যায়নি।");
    if (!allowed) return { allowed: false as const };
    const [orders, settings, products, categories, videos] = await Promise.all([
      context.supabase
        .from("orders")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(200),
      context.supabase.from("site_settings").select("*").eq("id", true).single(),
      context.supabase
        .from("products")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100),
      context.supabase.from("categories").select("*").order("name").limit(100),
      context.supabase
        .from("site_videos")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(50),
    ]);
    if (orders.error || settings.error || products.error || categories.error || videos.error)
      throw new Error("তথ্য লোড করা যায়নি। আবার চেষ্টা করুন।");
    return {
      allowed: true as const,
      orders: orders.data,
      settings: settings.data,
      products: products.data,
      categories: categories.data,
      videos: videos.data,
    };
  });

export const updateOrderStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ id: z.string().uuid(), status: z.enum(ORDER_STATUSES) }).parse(d),
  )
  .handler(async ({ context, data }) => {
    const { data: allowed } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!allowed) throw new Error("অনুমতি নেই।");
    const { error } = await context.supabase
      .from("orders")
      .update({ status: data.status })
      .eq("id", data.id);
    if (error) throw new Error("অর্ডার আপডেট হয়নি।");
    return { ok: true };
  });

export const saveSiteSettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => settingsSchema.parse(d))
  .handler(async ({ context, data }) => {
    const { data: allowed } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!allowed) throw new Error("অনুমতি নেই।");
    const { error } = await context.supabase
      .from("site_settings")
      .update({
        price_taka: data.priceTaka,
        content: data.content,
        pixel_id: data.pixelId,
        updated_at: new Date().toISOString(),
      })
      .eq("id", true);
    if (error) throw new Error("সেটিংস সেভ হয়নি।");
    return { ok: true };
  });

export const setSiteImage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({ slot: z.enum(IMAGE_SLOTS), path: z.union([mediaNameSchema, z.literal("")]) })
      .parse(d),
  )
  .handler(async ({ context, data }) => {
    const { data: allowed } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!allowed) throw new Error("অনুমতি নেই।");
    if (data.path && !data.path.startsWith(`${data.slot}-`)) throw new Error("ভুল ছবি।");
    const { data: row, error: readError } = await context.supabase
      .from("site_settings")
      .select("images")
      .eq("id", true)
      .single();
    if (readError) throw new Error("ছবি লোড হয়নি।");
    const { parseImages } = await import("./site");
    const images = parseImages(row.images);
    if (data.path) images[data.slot] = data.path;
    else delete images[data.slot];
    const { error } = await context.supabase
      .from("site_settings")
      .update({ images, updated_at: new Date().toISOString() })
      .eq("id", true);
    if (error) throw new Error("ছবি সেভ হয়নি।");
    return { ok: true };
  });

export const setGalleryImage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({ action: z.enum(["add", "remove"]), path: z.string().regex(GALLERY_NAME_RE) })
      .parse(d),
  )
  .handler(async ({ context, data }) => {
    const { data: allowed } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!allowed) throw new Error("অনুমতি নেই।");
    const { data: row, error: readError } = await context.supabase
      .from("site_settings")
      .select("images")
      .eq("id", true)
      .single();
    if (readError) throw new Error("ছবি লোড হয়নি।");
    const { parseImages } = await import("./site");
    const images = parseImages(row.images);
    const gallery = (images.gallery ?? []).filter((name) => name !== data.path);
    if (data.action === "add") {
      if (gallery.length >= MAX_GALLERY_IMAGES)
        throw new Error("গ্যালারিতে আর ছবি যোগ করা যাবে না।");
      gallery.push(data.path);
    }
    if (gallery.length > 0) images.gallery = gallery;
    else delete images.gallery;
    const { error } = await context.supabase
      .from("site_settings")
      .update({ images, updated_at: new Date().toISOString() })
      .eq("id", true);
    if (error) throw new Error("ছবি সেভ হয়নি।");
    return { ok: true };
  });

export const saveProduct = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => productSchema.parse(d))
  .handler(async ({ context, data }) => {
    const { data: allowed } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!allowed) throw new Error("অনুমতি নেই।");
    const { id, ...values } = data;
    const result = id
      ? await context.supabase.from("products").update(values).eq("id", id)
      : await context.supabase.from("products").insert(values);
    if (result.error) throw new Error("পণ্য সেভ হয়নি।");
    return { ok: true };
  });
export const saveCategory = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ name: z.string().trim().min(1).max(80) }).parse(d))
  .handler(async ({ context, data }) => {
    const { data: allowed } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!allowed) throw new Error("অনুমতি নেই।");
    const { error } = await context.supabase.from("categories").insert(data);
    if (error) throw new Error("ক্যাটাগরি সেভ হয়নি।");
    return { ok: true };
  });
export const saveVideo = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        title: z.string().trim().min(1).max(120),
        file_path: mediaNameSchema.refine((p) => p.startsWith("video-") && /\.(mp4|webm)$/.test(p)),
        published: z.boolean(),
      })
      .parse(d),
  )
  .handler(async ({ context, data }) => {
    const { data: allowed } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!allowed) throw new Error("অনুমতি নেই।");
    const { error } = await context.supabase.from("site_videos").insert(data);
    if (error) throw new Error("ভিডিও সেভ হয়নি।");
    return { ok: true };
  });
export const toggleVideo = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid(), published: z.boolean() }).parse(d))
  .handler(async ({ context, data }) => {
    const { data: allowed } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!allowed) throw new Error("অনুমতি নেই।");
    const { error } = await context.supabase
      .from("site_videos")
      .update({ published: data.published })
      .eq("id", data.id);
    if (error) throw new Error("ভিডিও আপডেট হয়নি।");
    return { ok: true };
  });
