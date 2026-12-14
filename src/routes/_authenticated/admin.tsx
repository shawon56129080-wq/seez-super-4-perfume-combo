import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import {
  Package,
  Settings,
  Image as ImageIcon,
  Film,
  LogOut,
  RefreshCw,
  ExternalLink,
  ShoppingBag,
  Truck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import {
  getAdminData,
  saveSiteSettings,
  updateOrderStatus,
  sendOrderToCourier,
  setSiteImage,
  setGalleryImage,
  saveProduct,
  saveCategory,
  saveVideo,
  toggleVideo,
} from "@/lib/admin.functions";
import {
  IMAGE_EXTENSIONS,
  IMAGE_SLOTS,
  MAX_GALLERY_IMAGES,
  ORDER_STATUSES,
  ORDER_STATUS_LABELS,
  parseImages,
  type ImageSlot,
} from "@/lib/site";
import { parseContent, SLOT_LABELS } from "@/lib/site-content";
import { resolveImageUrls } from "@/lib/site-images";
import { uploadedImageUrl } from "@/lib/site";
import { toBnDigits } from "@/lib/order";
import { courierTrackingUrl } from "@/lib/courier";
import { STOREFRONT_ORIGIN } from "@/lib/site-domains";

const adminQuery = queryOptions({ queryKey: ["admin"], queryFn: () => getAdminData() });
export const Route = createFileRoute("/_authenticated/admin")({
  staticData: { sitemap: false },
  loader: ({ context }) => context.queryClient.ensureQueryData(adminQuery),
  head: () => ({
    meta: [
      { title: "SEEZ — অ্যাডমিন প্যানেল" },
      { name: "description", content: "অর্ডার, পণ্য, ছবি ও পেজের তথ্য পরিচালনা করুন।" },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "SEEZ অ্যাডমিন" },
      { property: "og:description", content: "অর্ডার ও পেজ ব্যবস্থাপনা" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Admin,
  errorComponent: ({ reset }) => (
    <div className="p-8">
      <p>অ্যাডমিন তথ্য লোড হয়নি।</p>
      <Button
        onClick={() => {
          void window.location.reload();
          reset();
        }}
      >
        আবার চেষ্টা করুন
      </Button>
      <Link to="/auth">সাইন-ইন</Link>
    </div>
  ),
  notFoundComponent: () => <p>পাওয়া যায়নি।</p>,
});
type AdminData = Extract<Awaited<ReturnType<typeof getAdminData>>, { allowed: true }>;
const selectClass = "h-11 w-full rounded-md border border-input bg-background px-3 text-sm";

function Admin() {
  const { data } = useSuspenseQuery(adminQuery);
  const navigate = useNavigate();
  const qc = useQueryClient();
  async function logout() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  }
  return (
    <div className="dark min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-20 border-b border-border bg-background/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-4">
          <div>
            <p className="text-xs tracking-[0.3em] text-brand">SEEZ / CONTROL ROOM</p>
            <h1 className="mt-1 font-display text-2xl font-bold">অ্যাডমিন প্যানেল</h1>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" asChild>
              <a href={`${STOREFRONT_ORIGIN}/`}>
                <ExternalLink />
                পেজ দেখুন
              </a>
            </Button>
            <Button variant="outline" onClick={logout}>
              <LogOut />
              লগ আউট
            </Button>
          </div>
        </div>
      </header>
      {!data.allowed ? (
        <div className="mx-auto max-w-lg p-10 text-center">
          <h2 className="text-2xl">এই অ্যাকাউন্টে অনুমতি নেই</h2>
          <p className="mt-4 text-muted-foreground">
            আপনার নির্ধারিত Google অ্যাকাউন্ট দিয়ে সাইন-ইন করুন।
          </p>
          <Button onClick={logout} className="mt-5">
            অ্যাকাউন্ট বদলান
          </Button>
        </div>
      ) : (
        <div className="mx-auto grid max-w-7xl gap-8 px-5 py-8 lg:grid-cols-[210px_minmax(0,1fr)]">
          <aside>
            <nav className="sticky top-28 grid gap-2 text-sm">
              {[
                ["orders", "অর্ডার", ShoppingBag],
                ["settings", "দাম ও লেখা", Settings],
                ["images", "ছবি", ImageIcon],
                ["products", "পণ্য ও ক্যাটাগরি", Package],
                ["videos", "ভিডিও", Film],
              ].map(([id, label, Icon]) => {
                const I = Icon as typeof Package;
                return (
                  <a
                    key={String(id)}
                    href={`#${id}`}
                    className="flex items-center gap-3 rounded-lg border border-border px-4 py-3 hover:bg-card"
                  >
                    <I className="size-4 text-brand" />
                    {String(label)}
                  </a>
                );
              })}
              <p className="mt-5 text-xs leading-relaxed text-muted-foreground">
                সেভ করা পরিবর্তন পেজে দেখা যাবে। অর্ডার দেখতে রিফ্রেশ করুন।
              </p>
            </nav>
          </aside>
          <div className="min-w-0 space-y-8">
            <Orders data={data} />
            <SettingsForm data={data} />
            <Images data={data} />
            <Products data={data} />
            <Videos data={data} />
          </div>
        </div>
      )}
    </div>
  );
}
function Section({
  id,
  title,
  subtitle,
  children,
}: {
  id: string;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-28 rounded-2xl border border-border bg-card p-5 sm:p-7">
      <h2 className="font-display text-2xl font-bold">{title}</h2>
      {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
      <div className="mt-6">{children}</div>
    </section>
  );
}
function Feedback({ error, success }: { error: unknown; success: boolean }) {
  return error ? (
    <p className="mt-3 text-sm text-destructive" role="alert">
      {error instanceof Error ? error.message : "সেভ হয়নি। আবার চেষ্টা করুন।"}
    </p>
  ) : success ? (
    <p className="mt-3 text-sm text-brand" role="status">
      সেভ হয়েছে।
    </p>
  ) : null;
}
function useRefresh() {
  const qc = useQueryClient();
  return async () => {
    await Promise.all([
      qc.invalidateQueries({ queryKey: ["admin"] }),
      qc.invalidateQueries({ queryKey: ["site-settings"] }),
      qc.invalidateQueries({ queryKey: ["catalog"] }),
    ]);
  };
}

function Orders({ data }: { data: AdminData }) {
  const qc = useQueryClient();
  const call = useServerFn(updateOrderStatus);
  const change = useMutation({
    mutationFn: call,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin"] }),
  });
  const book = useServerFn(sendOrderToCourier);
  const send = useMutation({
    mutationFn: async (id: string) => {
      const result = await book({ data: { id } });
      if (!result.ok) throw new Error(result.message);
      return result;
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ["admin"] }),
  });
  const newCount = data.orders.filter((o) => o.status === "new").length;
  return (
    <Section id="orders" title="অর্ডার" subtitle="সর্বশেষ ২০০টি অর্ডার — ক্যাশ অন ডেলিভারি">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm">
          দেখানো হচ্ছে <strong className="text-brand">{toBnDigits(data.orders.length)}</strong> ·
          নতুন <strong className="text-brand">{toBnDigits(newCount)}</strong>
        </p>
        <Button variant="outline" onClick={() => qc.invalidateQueries({ queryKey: ["admin"] })}>
          <RefreshCw />
          রিফ্রেশ
        </Button>
      </div>
      {!data.courierReady && (
        <p className="mb-5 rounded-lg border border-border p-3 text-sm text-muted-foreground">
          Steadfast Courier-এর API কী এখনো যুক্ত হয়নি, তাই অর্ডার কুরিয়ারে পাঠানো বন্ধ আছে।
        </p>
      )}
      {!data.orders.length && (
        <p className="py-8 text-center text-muted-foreground">
          এখনো অর্ডার আসেনি। অর্ডার হলে এখানে দেখা যাবে।
        </p>
      )}
      <div className="space-y-3">
        {data.orders.map((o) => (
          <article key={o.id} className="rounded-xl border border-border bg-background p-4">
            <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_180px]">
              <div className="min-w-0">
                <p className="font-semibold">
                  {o.customer_name}{" "}
                  <span className="ml-2 text-xs font-normal text-muted-foreground">
                    #{o.id.slice(0, 8)}
                  </span>
                </p>
                <a className="mt-1 inline-block text-brand" href={`tel:${o.phone}`}>
                  {o.phone}
                </a>
                <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">
                  {o.address}
                </p>
                <p className="mt-3 text-sm">
                  {toBnDigits(o.quantity)} বক্স · ৳{toBnDigits(o.total_taka)} ·{" "}
                  {new Date(o.created_at).toLocaleString("bn-BD", { timeZone: "Asia/Dhaka" })}
                </p>
              </div>
              <div>
                <Label htmlFor={`status-${o.id}`}>অর্ডারের অবস্থা</Label>
                <select
                  id={`status-${o.id}`}
                  className={`${selectClass} mt-2`}
                  value={o.status}
                  disabled={change.isPending}
                  onChange={(e) => {
                    const status = ORDER_STATUSES.find((s) => s === e.target.value);
                    if (status) change.mutate({ data: { id: o.id, status } });
                  }}
                >
                  {ORDER_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {ORDER_STATUS_LABELS[s]}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div
              className="mt-4 border-t border-border pt-4 text-sm"
              data-testid={`courier-${o.id}`}
            >
              {o.courier_consignment_id ? (
                <p>
                  <Truck className="mr-2 inline size-4 text-brand" aria-hidden />
                  Steadfast অর্ডার আইডি:{" "}
                  <strong className="text-brand">{o.courier_consignment_id}</strong>
                  {o.courier_tracking_code && (
                    <>
                      {" · "}ট্র্যাকিং:{" "}
                      <a
                        className="text-brand underline"
                        href={courierTrackingUrl(o.courier_tracking_code)}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {o.courier_tracking_code}
                      </a>
                    </>
                  )}
                </p>
              ) : o.status === "cancelled" ? (
                <p className="text-muted-foreground">বাতিল অর্ডার কুরিয়ারে পাঠানো যায় না।</p>
              ) : (
                <>
                  {o.courier_status === "unconfirmed" && (
                    <p className="mb-2 text-destructive">
                      আগের চেষ্টায় Steadfast থেকে স্পষ্ট উত্তর আসেনি। আবার পাঠানোর আগে Steadfast
                      প্যানেলে দেখে নিন।
                    </p>
                  )}
                  <Button
                    variant="outline"
                    disabled={!data.courierReady || send.isPending}
                    onClick={() => {
                      if (
                        window.confirm(
                          `${o.customer_name}-এর অর্ডারটি Steadfast-এ পাঠাবেন? ক্যাশ অন ডেলিভারি ৳${o.total_taka}`,
                        )
                      )
                        send.mutate(o.id);
                    }}
                  >
                    <Truck />
                    {send.isPending && send.variables === o.id
                      ? "পাঠানো হচ্ছে…"
                      : "Steadfast-এ পাঠান"}
                  </Button>
                  {send.isError && send.variables === o.id && (
                    <p className="mt-2 text-destructive" role="alert">
                      {send.error instanceof Error ? send.error.message : "পাঠানো যায়নি।"}
                    </p>
                  )}
                </>
              )}
            </div>
          </article>
        ))}
      </div>
      <Feedback error={change.error} success={change.isSuccess} />
    </Section>
  );
}
function SettingsForm({ data }: { data: AdminData }) {
  const [price, setPrice] = useState(data.settings.price_taka);
  const [content, setContent] = useState(parseContent(data.settings.content));
  const [pixel, setPixel] = useState(data.settings.pixel_id);
  const call = useServerFn(saveSiteSettings);
  const refresh = useRefresh();
  const save = useMutation({ mutationFn: call, onSuccess: refresh });
  return (
    <Section
      id="settings"
      title="দাম ও পেজের লেখা"
      subtitle="নতুন দাম শুধু পরবর্তী অর্ডারে প্রযোজ্য; আগের অর্ডারের টাকা বদলাবে না।"
    >
      <form
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate({ data: { priceTaka: price, content, pixelId: pixel } });
        }}
      >
        <div>
          <Label htmlFor="combo-price">কম্বোর দাম (টাকা)</Label>
          <Input
            id="combo-price"
            type="number"
            min="1"
            max="1000000"
            required
            value={price}
            onChange={(e) => setPrice(Number(e.target.value))}
          />
        </div>
        {(
          [
            ["headline", "প্রধান শিরোনাম"],
            ["description", "পেজের বর্ণনা"],
            ["collectionTitle", "কালেকশনের শিরোনাম"],
            ["orderTitle", "অর্ডার অংশের শিরোনাম"],
          ] as const
        ).map(([key, label]) => (
          <div key={key}>
            <Label htmlFor={key}>{label}</Label>
            <Textarea
              id={key}
              required
              value={content[key]}
              onChange={(e) => setContent({ ...content, [key]: e.target.value })}
            />
          </div>
        ))}
        <div className="grid gap-4 sm:grid-cols-2">
          {IMAGE_SLOTS.filter((s): s is Exclude<ImageSlot, "combo"> => s !== "combo").map(
            (slot) => (
              <div key={slot} className="space-y-2 rounded-xl border border-border p-4">
                <Label htmlFor={`${slot}-name`}>{SLOT_LABELS[slot]} — নাম</Label>
                <Input
                  id={`${slot}-name`}
                  required
                  value={content.perfumeNames[slot]}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      perfumeNames: { ...content.perfumeNames, [slot]: e.target.value },
                    })
                  }
                />
                <Label htmlFor={`${slot}-note`}>বাংলা লেখা</Label>
                <Input
                  id={`${slot}-note`}
                  value={content.perfumeNotes[slot]}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      perfumeNotes: { ...content.perfumeNotes, [slot]: e.target.value },
                    })
                  }
                />
              </div>
            ),
          )}
        </div>
        <div className="rounded-xl border border-brand/30 p-4">
          <Label htmlFor="pixel-id">Meta Pixel ID</Label>
          <Input
            id="pixel-id"
            inputMode="numeric"
            placeholder="আপনার Pixel ID"
            value={pixel}
            onChange={(e) => setPixel(e.target.value.trim())}
          />
          <p className="mt-2 text-sm text-muted-foreground">
            খালি রাখলে Pixel বন্ধ। অনুমতি অনুযায়ী PageView ও সফল কম্বো অর্ডারের Purchase পাঠানোর
            ব্যবস্থা থাকবে।
          </p>
          <p className="mt-3 text-sm text-muted-foreground">
            Conversions API: Meta সংযোগের অপেক্ষায়। গোপন Access Token এখানে লিখবেন না; এটি পেজে
            কখনো প্রকাশ করা হবে না।
          </p>
        </div>
        <Button
          type="submit"
          disabled={save.isPending}
          className="bg-brand text-brand-foreground hover:bg-brand/90"
        >
          {save.isPending ? "সেভ হচ্ছে…" : "দাম ও লেখা সেভ করুন"}
        </Button>
        <Feedback error={save.error} success={save.isSuccess} />
      </form>
    </Section>
  );
}
async function upload(file: File, prefix: string, video = false) {
  const ext = video
    ? ({ "video/mp4": "mp4", "video/webm": "webm" } as Record<string, string>)[file.type]
    : IMAGE_EXTENSIONS[file.type];
  if (!ext) throw new Error(video ? "MP4 বা WebM ভিডিও দিন।" : "JPG, PNG বা WebP ছবি দিন।");
  if (file.size > (video ? 50 : 5) * 1024 * 1024)
    throw new Error(video ? "ভিডিও সর্বোচ্চ ৫০ MB হতে পারবে।" : "ছবি সর্বোচ্চ ৫ MB হতে পারবে।");
  const path = `${prefix}-${Date.now()}.${ext}`;
  const { error } = await supabase.storage
    .from(video ? "site-videos" : "site-images")
    .upload(path, file, { contentType: file.type });
  if (error) throw new Error("আপলোড হয়নি। আবার চেষ্টা করুন।");
  return path;
}
function Images({ data }: { data: AdminData }) {
  return (
    <Section
      id="images"
      title="পণ্যের ছবি"
      subtitle="ছবি বেছে নিলে আপলোড ও সেভ হবে। JPG, PNG, WebP · সর্বোচ্চ ৫ MB।"
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {IMAGE_SLOTS.map((slot) => (
          <ImageEditor key={slot} slot={slot} data={data} />
        ))}
      </div>
      <GalleryEditor data={data} />
    </Section>
  );
}
function GalleryEditor({ data }: { data: AdminData }) {
  const call = useServerFn(setGalleryImage);
  const refresh = useRefresh();
  const gallery = parseImages(data.settings.images).gallery ?? [];
  const change = useMutation({
    mutationFn: async (input: { file: File } | { remove: string }) => {
      if ("remove" in input) return call({ data: { action: "remove", path: input.remove } });
      const path = await upload(input.file, "combo");
      return call({ data: { action: "add", path } });
    },
    onSuccess: refresh,
  });
  const full = gallery.length >= MAX_GALLERY_IMAGES;
  return (
    <div className="mt-6 rounded-xl border border-border bg-background p-4">
      <h3 className="font-semibold">উপরের অংশের বাড়তি ছবি</h3>
      <p className="mt-1 text-sm text-muted-foreground">
        কম্বোর ছবির পরে এগুলো দেখাবে; ক্রেতা সোয়াইপ করে একটির পর একটি দেখবে। সর্বোচ্চ{" "}
        {toBnDigits(MAX_GALLERY_IMAGES)}টি।
      </p>
      {gallery.length > 0 && (
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {gallery.map((name, i) => (
            <li key={name} className="rounded-lg border border-border p-2">
              <img
                src={uploadedImageUrl(name)}
                alt={`বাড়তি ছবি ${toBnDigits(i + 1)}`}
                width="200"
                height="250"
                loading="lazy"
                className="aspect-[4/5] w-full rounded-md object-cover"
              />
              <Button
                variant="ghost"
                size="sm"
                className="mt-2 w-full"
                disabled={change.isPending}
                onClick={() => change.mutate({ remove: name })}
              >
                সরিয়ে দিন
              </Button>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-4">
        <Label htmlFor="upload-gallery">বাড়তি ছবি যোগ করুন</Label>
        <Input
          id="upload-gallery"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={change.isPending || full}
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) change.mutate({ file });
          }}
        />
      </div>
      <Feedback error={change.error} success={change.isSuccess} />
      {change.isPending && <p role="status">আপলোড হচ্ছে…</p>}
    </div>
  );
}
function ImageEditor({ slot, data }: { slot: ImageSlot; data: AdminData }) {
  const call = useServerFn(setSiteImage);
  const refresh = useRefresh();
  const change = useMutation({
    mutationFn: async (file: File | null) => {
      const path = file ? await upload(file, slot) : "";
      return call({ data: { slot, path } });
    },
    onSuccess: refresh,
  });
  const images = parseImages(data.settings.images);
  return (
    <div className="rounded-xl border border-border bg-background p-3">
      <img
        src={resolveImageUrls(images)[slot]}
        alt={SLOT_LABELS[slot]}
        width="300"
        height="360"
        loading="lazy"
        className="mb-3 aspect-[4/5] w-full rounded-lg object-cover"
      />
      <Label htmlFor={`upload-${slot}`}>{SLOT_LABELS[slot]}</Label>
      <Input
        id={`upload-${slot}`}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        disabled={change.isPending}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) change.mutate(file);
        }}
      />
      {images[slot] && (
        <Button
          variant="ghost"
          className="mt-2"
          disabled={change.isPending}
          onClick={() => change.mutate(null)}
        >
          আসল ছবি ফিরিয়ে আনুন
        </Button>
      )}
      <Feedback error={change.error} success={change.isSuccess} />
      {change.isPending && <p role="status">আপলোড হচ্ছে…</p>}
    </div>
  );
}
function Products({ data }: { data: AdminData }) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState(0);
  const [category, setCategory] = useState("");
  const [categoryName, setCategoryName] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [imagePath, setImagePath] = useState("");
  const [published, setPublished] = useState(true);
  const refresh = useRefresh();
  const productCall = useServerFn(saveProduct);
  const categoryCall = useServerFn(saveCategory);
  const cat = useMutation({
    mutationFn: categoryCall,
    onSuccess: async () => {
      setCategoryName("");
      await refresh();
    },
  });
  const save = useMutation({
    mutationFn: async () => {
      const path = file ? await upload(file, "product") : imagePath;
      return productCall({
        data: {
          ...(editing ? { id: editing } : {}),
          name,
          description,
          price_taka: price,
          category_id: category || null,
          image_path: path,
          published,
        },
      });
    },
    onSuccess: async () => {
      setName("");
      setDescription("");
      setFile(null);
      setEditing(null);
      setImagePath("");
      await refresh();
    },
  });
  return (
    <Section
      id="products"
      title="পণ্য ও ক্যাটাগরি"
      subtitle="অতিরিক্ত পণ্যের তালিকা পেজে দেখানো হবে। কম্বো অর্ডার ফর্ম আগের মতো থাকবে।"
    >
      <form
        className="mb-6 flex flex-wrap items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          cat.mutate({ data: { name: categoryName } });
        }}
      >
        <div className="flex-1">
          <Label htmlFor="category-name">নতুন ক্যাটাগরি</Label>
          <Input
            id="category-name"
            required
            value={categoryName}
            onChange={(e) => setCategoryName(e.target.value)}
          />
        </div>
        <Button disabled={cat.isPending}>ক্যাটাগরি যোগ করুন</Button>
        <Feedback error={cat.error} success={cat.isSuccess} />
      </form>
      <div className="mb-5 flex flex-wrap gap-2">
        {data.categories.map((c) => (
          <span key={c.id} className="rounded-full border border-border px-3 py-1 text-sm">
            {c.name}
          </span>
        ))}
      </div>
      <form
        className="space-y-4 rounded-xl border border-border bg-background p-4"
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate();
        }}
      >
        <h3 className="font-semibold">{editing ? "পণ্য সম্পাদনা" : "নতুন পণ্য"}</h3>
        <div>
          <Label htmlFor="product-name">পণ্যের নাম</Label>
          <Input
            id="product-name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <div>
          <Label htmlFor="product-description">পণ্যের বর্ণনা</Label>
          <Textarea
            id="product-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="product-price">পণ্যের দাম (টাকা)</Label>
            <Input
              id="product-price"
              type="number"
              min="0"
              required
              value={price}
              onChange={(e) => setPrice(Number(e.target.value))}
            />
          </div>
          <div>
            <Label htmlFor="product-category">ক্যাটাগরি</Label>
            <select
              id="product-category"
              className={selectClass}
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="">ক্যাটাগরি নেই</option>
              {data.categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <Label htmlFor="product-image">পণ্যের নতুন ছবি</Label>
          <Input
            id="product-image"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
        </div>
        <label className="flex gap-2 text-sm">
          <input
            type="checkbox"
            checked={published}
            onChange={(e) => setPublished(e.target.checked)}
          />
          পেজে প্রকাশ করুন
        </label>
        <Button disabled={save.isPending}>{save.isPending ? "সেভ হচ্ছে…" : "পণ্য সেভ করুন"}</Button>
        <Feedback error={save.error} success={save.isSuccess} />
      </form>
      <div className="mt-5 space-y-2">
        {data.products.map((p) => (
          <div
            key={p.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-3"
          >
            <div>
              <p>
                {p.name} · ৳{toBnDigits(p.price_taka)}
              </p>
              <p className="text-xs text-muted-foreground">{p.published ? "প্রকাশিত" : "লুকানো"}</p>
            </div>
            <Button
              variant="outline"
              onClick={() => {
                setEditing(p.id);
                setName(p.name);
                setDescription(p.description);
                setPrice(p.price_taka);
                setCategory(p.category_id ?? "");
                setImagePath(p.image_path);
                setPublished(p.published);
                setFile(null);
              }}
            >
              সম্পাদনা
            </Button>
          </div>
        ))}
      </div>
    </Section>
  );
}
function Videos({ data }: { data: AdminData }) {
  const [title, setTitle] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const refresh = useRefresh();
  const call = useServerFn(saveVideo);
  const toggle = useServerFn(toggleVideo);
  const save = useMutation({
    mutationFn: async () => {
      if (!file) throw new Error("ভিডিও বেছে নিন।");
      const path = await upload(file, "video", true);
      return call({ data: { title, file_path: path, published: true } });
    },
    onSuccess: async () => {
      setTitle("");
      setFile(null);
      await refresh();
    },
  });
  const change = useMutation({ mutationFn: toggle, onSuccess: refresh });
  return (
    <Section
      id="videos"
      title="ভিডিও"
      subtitle="MP4 বা WebM · সর্বোচ্চ ৫০ MB · নিজে থেকে চালু হবে না।"
    >
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate();
        }}
      >
        <div>
          <Label htmlFor="video-title">ভিডিওর শিরোনাম</Label>
          <Input
            id="video-title"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>
        <div>
          <Label htmlFor="video-file">ভিডিও বেছে নিন</Label>
          <Input
            id="video-file"
            type="file"
            accept="video/mp4,video/webm"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
        </div>
        <Button disabled={save.isPending}>
          {save.isPending ? "আপলোড হচ্ছে…" : "ভিডিও যোগ করুন"}
        </Button>
        <Feedback error={save.error} success={save.isSuccess} />
      </form>
      <div className="mt-6 space-y-3">
        {data.videos.map((v) => (
          <div
            key={v.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-3"
          >
            <p>
              {v.title}{" "}
              <span className="text-xs text-muted-foreground">
                {v.published ? "প্রকাশিত" : "লুকানো"}
              </span>
            </p>
            <Button
              variant="outline"
              disabled={change.isPending}
              onClick={() => change.mutate({ data: { id: v.id, published: !v.published } })}
            >
              {v.published ? "লুকান" : "প্রকাশ করুন"}
            </Button>
          </div>
        ))}
      </div>
      <Feedback error={change.error} success={change.isSuccess} />
    </Section>
  );
}
