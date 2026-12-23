import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { GALLERY_NAME_RE, IMAGE_SLOTS, MAX_GALLERY_IMAGES } from "./site";
import { orderEditSchema, orderNoteEditSchema } from "./order";
import { reviewEditSchema, reviewSchema } from "./reviews";
import { mediaNameSchema, productSchema, settingsSchema } from "./site-content";

export const getAdminData = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    setResponseHeader("Cache-Control", "private, no-store");
    const { data: allowed, error: roleError } = await context.supabase.rpc("activate_admin");
    if (roleError) throw new Error("অ্যাডমিন অনুমতি যাচাই করা যায়নি।");
    if (!allowed) return { allowed: false as const };
    const [orders, settings, products, categories, videos, reviews] = await Promise.all([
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
      context.supabase
        .from("reviews")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(60),
    ]);
    if (
      orders.error ||
      settings.error ||
      products.error ||
      categories.error ||
      videos.error ||
      reviews.error
    )
      throw new Error("তথ্য লোড করা যায়নি। আবার চেষ্টা করুন।");
    return {
      allowed: true as const,
      orders: orders.data,
      settings: settings.data,
      products: products.data,
      categories: categories.data,
      videos: videos.data,
      reviews: reviews.data,
      courierReady: await (await import("./courier.server")).courierConfigured(),
    };
  });

export const updateOrderStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ id: z.string().uuid(), status: z.string().trim().min(1).max(80) }).parse(d),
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

export const updateOrdersStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        ids: z.array(z.string().uuid()).min(1).max(200),
        status: z.string().trim().min(1).max(80),
      })
      .parse(d),
  )
  .handler(async ({ context, data }) => {
    const { data: allowed } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!allowed) throw new Error("অনুমতি নেই।");
    const { data: rows, error } = await context.supabase
      .from("orders")
      .update({ status: data.status })
      .in("id", data.ids)
      .select("id");
    if (error) throw new Error("অর্ডার আপডেট হয়নি।");
    return { ok: true, changed: rows.length };
  });

export const deleteOrders = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ ids: z.array(z.string().uuid()).min(1).max(200) }).parse(d))
  .handler(async ({ context, data }) => {
    const { data: allowed } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!allowed) throw new Error("অনুমতি নেই।");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: rows, error } = await supabaseAdmin
      .from("orders")
      .delete()
      .in("id", data.ids)
      .or("courier_status.is.null,courier_status.neq.sending")
      .select("id");
    if (error) throw new Error("অর্ডার মুছে ফেলা যায়নি।");
    return { ok: true as const, deleted: rows.length };
  });

const courierKeySchema = z.string().trim().min(8).max(200).regex(/^\S+$/);

export const saveCourierKeys = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ apiKey: courierKeySchema, secretKey: courierKeySchema }).parse(d),
  )
  .handler(async ({ context, data }) => {
    const { data: allowed } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!allowed) throw new Error("অনুমতি নেই।");
    const { checkSteadfastKeys } = await import("./courier.server");
    const check = await checkSteadfastKeys(data);
    if (check === "refused")
      return {
        ok: false as const,
        message:
          "Steadfast এই কী গ্রহণ করেনি। API Key ও Secret Key ঠিকভাবে কপি হয়েছে কি না দেখে আবার দিন।",
      };
    if (check === "unknown")
      return {
        ok: false as const,
        message: "Steadfast-এর সাথে এখন যোগাযোগ করা যায়নি। একটু পরে আবার চেষ্টা করুন।",
      };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("courier_settings").upsert({
      id: true,
      api_key: data.apiKey,
      secret_key: data.secretKey,
      updated_at: new Date().toISOString(),
    });
    if (error) throw new Error("কী সেভ হয়নি। আবার চেষ্টা করুন।");
    return { ok: true as const };
  });

export const editOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => orderEditSchema.parse(d))
  .handler(async ({ context, data }) => {
    const { data: allowed } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!allowed) throw new Error("অনুমতি নেই।");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // Not while a booking is in flight, so the parcel never differs from what was just read.
    // A booked parcel keeps the details Steadfast was sent; the owner is told so in the form.
    const { data: row, error } = await supabaseAdmin
      .from("orders")
      .update({
        customer_name: data.name,
        phone: data.phone,
        address: data.address,
        total_taka: data.totalTaka,
      })
      .eq("id", data.id)
      .or("courier_status.is.null,courier_status.neq.sending")
      .select("id")
      .maybeSingle();
    if (error) throw new Error("অর্ডারের তথ্য সেভ হয়নি।");
    if (!row)
      return {
        ok: false as const,
        message: "এই অর্ডারটি এখন কুরিয়ারে পাঠানো চলছে। একটু পরে আবার চেষ্টা করুন।",
      };
    return { ok: true as const };
  });

export const updateOrderNote = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => orderNoteEditSchema.parse(d))
  .handler(async ({ context, data }) => {
    const { data: allowed } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!allowed) throw new Error("অনুমতি নেই।");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row, error } = await supabaseAdmin
      .from("orders")
      .update({ customer_note: data.note })
      .eq("id", data.id)
      .select("id")
      .maybeSingle();
    if (error) throw new Error("গ্রাহকের নোট সেভ হয়নি।");
    if (!row) throw new Error("অর্ডারটি পাওয়া যায়নি।");
    return { ok: true as const };
  });

export const getStorageUsage = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: allowed } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!allowed) throw new Error("অনুমতি নেই।");

    const bucketUsage = async (bucket: "site-images" | "site-videos") => {
      const pending = [""];
      let usedBytes = 0;
      let fileCount = 0;
      while (pending.length) {
        const path = pending.pop()!;
        let offset = 0;
        while (true) {
          const { data, error } = await context.supabase.storage.from(bucket).list(path, {
            limit: 1000,
            offset,
            sortBy: { column: "name", order: "asc" },
          });
          if (error) throw new Error("স্টোরেজ ফাইলের তালিকা পাওয়া যায়নি।");
          for (const entry of data) {
            if (entry.id === null) {
              pending.push(path ? `${path}/${entry.name}` : entry.name);
            } else {
              const size = entry.metadata?.size;
              if (typeof size !== "number" || !Number.isFinite(size) || size < 0)
                throw new Error("স্টোরেজ ফাইলের আকার পাওয়া যায়নি।");
              usedBytes += size;
              fileCount += 1;
            }
          }
          if (data.length < 1000) break;
          offset += data.length;
        }
      }
      return { usedBytes, fileCount };
    };
    const [images, videos] = await Promise.all([
      bucketUsage("site-images"),
      bucketUsage("site-videos"),
    ]);
    return {
      usedBytes: images.usedBytes + videos.usedBytes,
      fileCount: images.fileCount + videos.fileCount,
    };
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
        thumbnail_path: mediaNameSchema.refine((p) => p.startsWith("video-") && /\.jpg$/.test(p)),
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

export const deleteVideo = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ context, data }) => {
    const { data: allowed } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!allowed) throw new Error("অনুমতি নেই।");
    const { data: row, error } = await context.supabase
      .from("site_videos")
      .delete()
      .eq("id", data.id)
      .select("file_path, thumbnail_path")
      .maybeSingle();
    if (error) throw new Error("ভিডিও মুছে ফেলা যায়নি।");
    if (row) {
      // The video is already off the page; leftover files are unreachable without its row.
      await context.supabase.storage.from("site-videos").remove([row.file_path]);
      if (row.thumbnail_path)
        await context.supabase.storage.from("site-images").remove([row.thumbnail_path]);
    }
    return { ok: true };
  });

export const setVideoThumbnail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        id: z.string().uuid(),
        thumbnail_path: mediaNameSchema.refine((p) => p.startsWith("video-") && /\.jpg$/.test(p)),
      })
      .parse(d),
  )
  .handler(async ({ context, data }) => {
    const { data: allowed } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!allowed) throw new Error("অনুমতি নেই।");
    const { error } = await context.supabase
      .from("site_videos")
      .update({ thumbnail_path: data.thumbnail_path })
      .eq("id", data.id);
    if (error) throw new Error("ভিডিওর ছবি সেভ হয়নি।");
    return { ok: true };
  });

export const sendOrderToCourier = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ context, data }) => {
    const { data: allowed } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!allowed) throw new Error("অনুমতি নেই।");
    const { bookSteadfastParcel, courierConfigured } = await import("./courier.server");
    if (!(await courierConfigured()))
      return {
        ok: false as const,
        message:
          "Steadfast-এর API কী এখনো যুক্ত হয়নি, তাই অর্ডার পাঠানো যাচ্ছে না। কী যুক্ত করার পর আবার চেষ্টা করুন।",
      };

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // Claim the order first so two clicks can never book two parcels for it.
    const staleBefore = new Date(Date.now() - 2 * 60 * 1000).toISOString();
    const { data: order, error: claimError } = await supabaseAdmin
      .from("orders")
      .update({ courier_status: "sending", courier_sent_at: new Date().toISOString() })
      .eq("id", data.id)
      .neq("status", "cancelled")
      .is("courier_consignment_id", null)
      .or(
        `courier_status.is.null,courier_status.eq.unconfirmed,and(courier_status.eq.sending,courier_sent_at.lt."${staleBefore}")`,
      )
      .select("id, customer_name, phone, address, quantity, total_taka")
      .maybeSingle();
    if (claimError) throw new Error("অর্ডারটি কুরিয়ারে পাঠানো যায়নি।");
    if (!order)
      return {
        ok: false as const,
        message: "এই অর্ডারটি আগেই কুরিয়ারে পাঠানো হয়েছে, পাঠানো চলছে, অথবা বাতিল করা।",
      };

    const result = await bookSteadfastParcel(order);
    if (result.ok) {
      const { error } = await supabaseAdmin
        .from("orders")
        .update({
          courier_consignment_id: result.consignmentId,
          courier_tracking_code: result.trackingCode,
          courier_status: "sent",
          courier_sent_at: new Date().toISOString(),
        })
        .eq("id", order.id);
      if (error) {
        console.error("courier id not saved", order.id, result.consignmentId, error.message);
        return {
          ok: false as const,
          message: `Steadfast অর্ডারটি নিয়েছে (আইডি ${result.consignmentId}), কিন্তু প্যানেলে সেভ হয়নি। আবার পাঠাবেন না।`,
        };
      }
      return {
        ok: true as const,
        consignmentId: result.consignmentId,
        trackingCode: result.trackingCode,
      };
    }
    const unclear = result.reason === "unknown";
    await supabaseAdmin
      .from("orders")
      .update({ courier_status: unclear ? "unconfirmed" : null, courier_sent_at: null })
      .eq("id", order.id);
    return {
      ok: false as const,
      message: unclear
        ? "Steadfast থেকে স্পষ্ট উত্তর আসেনি। আবার পাঠানোর আগে Steadfast প্যানেলে পার্সেলটি আছে কি না দেখে নিন।"
        : "Steadfast অর্ডারটি গ্রহণ করেনি। API কী, ফোন নম্বর ও ঠিকানা ঠিক আছে কি না দেখুন।",
    };
  });

export const saveReview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => reviewSchema.parse(d))
  .handler(async ({ context, data }) => {
    const { data: allowed } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!allowed) throw new Error("অনুমতি নেই।");
    const row = {
      kind: data.source === "photo" ? "photo" : "video",
      media_path: data.source === "video-link" ? "" : data.media_path,
      thumbnail_path: data.source === "video-file" ? data.thumbnail_path : "",
      video_url: data.source === "video-link" ? data.video_url : "",
      customer_name: data.customer_name,
      caption: data.caption,
    };
    const { error } = await context.supabase.from("reviews").insert(row);
    if (error) throw new Error("রিভিউ সেভ হয়নি।");
    return { ok: true };
  });

export const updateReview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => reviewEditSchema.parse(d))
  .handler(async ({ context, data }) => {
    const { data: allowed } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!allowed) throw new Error("অনুমতি নেই।");
    const { error } = await context.supabase
      .from("reviews")
      .update({ customer_name: data.customer_name, caption: data.caption })
      .eq("id", data.id);
    if (error) throw new Error("রিভিউ সেভ হয়নি।");
    return { ok: true };
  });

export const deleteReview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ context, data }) => {
    const { data: allowed } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!allowed) throw new Error("অনুমতি নেই।");
    const { data: row, error } = await context.supabase
      .from("reviews")
      .delete()
      .eq("id", data.id)
      .select("kind, media_path, thumbnail_path")
      .maybeSingle();
    if (error) throw new Error("রিভিউ মুছে ফেলা যায়নি।");
    if (row) {
      // The review is already gone from the page; leftover files are unreachable without its row.
      const images = [row.kind === "photo" ? row.media_path : "", row.thumbnail_path].filter(
        Boolean,
      );
      if (images.length) await context.supabase.storage.from("site-images").remove(images);
      if (row.kind === "video" && row.media_path)
        await context.supabase.storage.from("site-videos").remove([row.media_path]);
    }
    return { ok: true };
  });
