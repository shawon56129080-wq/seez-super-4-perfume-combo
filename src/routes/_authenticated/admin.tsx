import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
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
  Pencil,
  Trash2,
  Star,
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
  updateOrdersStatus,
  deleteOrders,
  editOrder,
  updateOrderNote,
  getStorageUsage,
  saveCourierKeys,
  sendOrderToCourier,
  setSiteImage,
  setGalleryImage,
  saveProduct,
  saveCategory,
  saveVideo,
  toggleVideo,
  deleteVideo,
  setVideoThumbnail,
  saveReview,
  updateReview,
  deleteReview,
} from "@/lib/admin.functions";
import { reviewEmbedUrl } from "@/lib/reviews";
import { captureVideoThumbnail } from "@/lib/video-thumbnail";
import { mp4FastStart } from "@/lib/mp4-faststart";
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
import { MAX_ORDER_TOTAL, normalizePhone, toBnDigits } from "@/lib/order";
import { courierTrackingUrl } from "@/lib/courier";
import {
  BULK_PICK_SIZES,
  canSendToCourier,
  ORDER_KEEP_DAYS,
  ORDER_STATUS_EDGES,
  ORDER_STATUS_TONES,
  pickForCourier,
  filterOrders,
  selectVisibleOrders,
  isCancelledStatus,
} from "@/lib/order-admin";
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
  const [orderSearch, setOrderSearch] = useState("");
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
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Input
              aria-label="অর্ডার খুঁজুন"
              className="w-full sm:w-64"
              placeholder="নাম, ফোন, অর্ডার বা ট্র্যাকিং আইডি"
              value={orderSearch}
              onChange={(e) => setOrderSearch(e.target.value)}
            />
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
                ["reviews", "Reviews", Star],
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
            <StorageUsage />
            <Orders data={data} search={orderSearch} />
            <SettingsForm data={data} />
            <Images data={data} />
            <Products data={data} />
            <Videos data={data} />
            <Reviews data={data} />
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

function StorageUsage() {
  const loadUsage = useServerFn(getStorageUsage);
  const usage = useQuery({
    queryKey: ["storage-usage"],
    queryFn: () => loadUsage(),
  });
  const shownUsage =
    usage.data?.usedBytes === undefined
      ? null
      : usage.data.usedBytes >= 1024 ** 3
        ? `${(usage.data.usedBytes / 1024 ** 3).toFixed(2)} GB`
        : `${(usage.data.usedBytes / 1024 ** 2).toFixed(2)} MB`;

  return (
    <section
      aria-labelledby="storage-usage-title"
      className="rounded-2xl border border-border bg-card p-5 sm:p-7"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="storage-usage-title" className="font-display text-2xl font-bold">
            Storage Usage
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            site-images ও site-videos bucket-এর ফাইল তালিকা থেকে হিসাব।
          </p>
        </div>
        <Button
          variant="outline"
          disabled={usage.isFetching}
          aria-busy={usage.isFetching}
          onClick={() => void usage.refetch()}
        >
          <RefreshCw className={usage.isFetching ? "animate-spin" : undefined} />
          {usage.isFetching ? "রিফ্রেশ হচ্ছে…" : "Refresh"}
        </Button>
      </div>
      <div className="mt-5">
        {usage.isPending ? (
          <p className="text-sm text-muted-foreground" role="status">
            স্টোরেজের ব্যবহার লোড হচ্ছে…
          </p>
        ) : usage.isError ? (
          <p className="text-sm text-destructive" role="alert">
            {usage.error instanceof Error
              ? usage.error.message
              : "স্টোরেজের ব্যবহার পাওয়া যায়নি।"}
          </p>
        ) : (
          <>
            <p className="text-lg font-semibold">
              Used: {shownUsage}{" "}
              <span className="text-sm font-normal text-muted-foreground">
                ({toBnDigits(usage.data.fileCount)}টি ফাইল)
              </span>
            </p>
            <div
              role="progressbar"
              aria-label="Quota API not connected"
              className="mt-3 h-2 overflow-hidden rounded-full bg-primary/20"
            >
              <div className="h-full w-1/3 animate-pulse rounded-full bg-primary" />
            </div>
          </>
        )}
        <p className="mt-3 text-sm text-muted-foreground">Quota API not connected</p>
      </div>
    </section>
  );
}

function Orders({ data, search }: { data: AdminData; search: string }) {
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
  const [selected, setSelected] = useState<string[]>([]);
  const [progress, setProgress] = useState(0);
  const [bulkStatus, setBulkStatus] = useState("shipped");
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const orders = data.orders;
  const picked = selected.filter((id) => orders.some((o) => o.id === id));
  const chosen = picked.filter((id) => orders.some((o) => o.id === id && canSendToCourier(o)));
  const visibleOrders = filterOrders(orders, search, statusFilter);
  const visibleIds = visibleOrders.map((order) => order.id);
  const callMany = useServerFn(updateOrdersStatus);
  const changeMany = useMutation({
    mutationFn: callMany,
    onSuccess: () => {
      setSelected([]);
      return qc.invalidateQueries({ queryKey: ["admin"] });
    },
  });
  const removeMany = useServerFn(deleteOrders);
  const deleteSelected = useMutation({
    mutationFn: removeMany,
    onSuccess: () => {
      setSelected([]);
      return qc.invalidateQueries({ queryKey: ["admin"] });
    },
  });
  const bulk = useMutation({
    mutationFn: async (ids: string[]) => {
      if (!data.courierReady)
        throw new Error(
          "Steadfast-এর API কী এখনো যুক্ত হয়নি, তাই অর্ডার পাঠানো যাচ্ছে না। কী যুক্ত করার পর আবার চেষ্টা করুন।",
        );
      const failed: { id: string; message: string }[] = [];
      let sent = 0;
      // One at a time: each order is claimed on the server before Steadfast is called.
      for (const id of ids) {
        try {
          const result = await book({ data: { id } });
          if (result.ok) sent += 1;
          else failed.push({ id, message: result.message });
        } catch {
          failed.push({ id, message: "পাঠানো যায়নি। আবার চেষ্টা করুন।" });
        }
        setProgress(sent + failed.length);
      }
      return { sent, failed };
    },
    onMutate: () => setProgress(0),
    onSuccess: (result) => setSelected(result.failed.map((f) => f.id)),
    onSettled: () => qc.invalidateQueries({ queryKey: ["admin"] }),
  });
  // Keep the icon turning for at least one full turn so a fast reload is still noticeable.
  const reload = useMutation({
    mutationFn: () =>
      Promise.all([
        qc.refetchQueries({ queryKey: ["admin"], exact: true, type: "active" }),
        new Promise((resolve) => setTimeout(resolve, 1000)),
      ]),
  });
  const busy = send.isPending || bulk.isPending || changeMany.isPending || deleteSelected.isPending;
  const newCount = orders.filter((o) => o.status === "new").length;
  return (
    <Section id="orders" title="অর্ডার" subtitle="সর্বশেষ ২০০টি অর্ডার — ক্যাশ অন ডেলিভারি">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm">
          দেখানো হচ্ছে <strong className="text-brand">{toBnDigits(orders.length)}</strong> · নতুন{" "}
          <strong className="text-brand">{toBnDigits(newCount)}</strong>
        </p>
        <Button
          variant="outline"
          disabled={reload.isPending}
          aria-busy={reload.isPending}
          onClick={() => reload.mutate()}
        >
          <RefreshCw className={reload.isPending ? "animate-spin" : undefined} />
          {reload.isPending ? "রিফ্রেশ হচ্ছে…" : "রিফ্রেশ"}
        </Button>
      </div>
      <CourierConnect ready={data.courierReady} />
      <div
        className="mb-5 space-y-3 rounded-xl border border-border bg-background p-4 text-sm"
        data-testid="bulk-bar"
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-muted-foreground">অর্ডার বাছাই:</span>
          {BULK_PICK_SIZES.map((size) => (
            <Button
              key={`first-${size}`}
              variant="outline"
              size="sm"
              disabled={busy || !visibleIds.length}
              onClick={() =>
                setSelected((ids) => selectVisibleOrders(visibleIds, ids, "first", size))
              }
            >
              প্রথম {toBnDigits(size)}টি
            </Button>
          ))}
          <Button
            variant="outline"
            size="sm"
            disabled={busy || !visibleIds.length}
            onClick={() => setSelected((ids) => selectVisibleOrders(visibleIds, ids, "all"))}
          >
            সব দেখানো বাছাই
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={busy || !visibleIds.length}
            onClick={() => setSelected((ids) => selectVisibleOrders(visibleIds, ids, "invert"))}
          >
            বাছাই উল্টান
          </Button>
          <span className="text-muted-foreground">কুরিয়ারে পাঠানোর জন্য:</span>
          {BULK_PICK_SIZES.map((size) => (
            <Button
              key={`courier-${size}`}
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={() => setSelected(pickForCourier(orders, size))}
            >
              {toBnDigits(size)}টি
            </Button>
          ))}
          <Button
            variant="ghost"
            size="sm"
            disabled={busy || !picked.length}
            onClick={() => setSelected([])}
          >
            বাছাই মুছুন
          </Button>
          <Button
            variant="destructive"
            size="sm"
            disabled={busy || !picked.length}
            onClick={() => {
              if (
                window.confirm(
                  `বাছাই করা ${picked.length}টি অর্ডার স্থায়ীভাবে মুছে ফেলবেন? ফেরত আনা যাবে না। এতে Steadfast-এর পার্সেল বাতিল হবে না।`,
                )
              )
                deleteSelected.mutate({ data: { ids: picked } });
            }}
          >
            <Trash2 />
            বাছাই করা মুছে ফেলুন
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button
            disabled={busy || !chosen.length}
            onClick={() => {
              if (
                !data.courierReady ||
                window.confirm(`বাছাই করা ${chosen.length}টি অর্ডার Steadfast-এ পাঠাবেন?`)
              )
                bulk.mutate(chosen);
            }}
          >
            <Truck />
            {bulk.isPending
              ? `পাঠানো হচ্ছে… ${toBnDigits(progress)}/${toBnDigits(bulk.variables?.length ?? 0)}`
              : `বাছাই করা ${toBnDigits(chosen.length)}টি Steadfast-এ পাঠান`}
          </Button>
          <span className="text-muted-foreground">
            বাতিল ও আগে পাঠানো অর্ডার Steadfast-এ যায় না।
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-3 border-t border-border pt-3">
          <Label htmlFor="bulk-status">বাছাই করা {toBnDigits(picked.length)}টির অবস্থা</Label>
          <select
            id="bulk-status"
            className={`h-11 rounded-md border px-3 text-sm font-semibold ${ORDER_STATUS_TONES[ORDER_STATUSES.includes(bulkStatus as (typeof ORDER_STATUSES)[number]) ? (bulkStatus as (typeof ORDER_STATUSES)[number]) : "new"]}`}
            value={
              ORDER_STATUSES.includes(bulkStatus as (typeof ORDER_STATUSES)[number])
                ? bulkStatus
                : "custom"
            }
            disabled={busy}
            onChange={(e) => {
              setBulkStatus(e.target.value === "custom" ? "" : e.target.value);
            }}
          >
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s} className="bg-background text-foreground">
                {ORDER_STATUS_LABELS[s]}
              </option>
            ))}
            <option value="custom" className="bg-background text-foreground">
              নিজস্ব অবস্থা লিখুন
            </option>
          </select>
          {!ORDER_STATUSES.includes(bulkStatus as (typeof ORDER_STATUSES)[number]) && (
            <Input
              aria-label="নিজস্ব অবস্থা"
              className="w-48"
              maxLength={80}
              placeholder="অবস্থা লিখুন"
              value={bulkStatus}
              onChange={(e) => setBulkStatus(e.target.value)}
            />
          )}
          <Button
            variant="outline"
            disabled={busy || !picked.length || !bulkStatus.trim()}
            onClick={() => changeMany.mutate({ data: { ids: picked, status: bulkStatus } })}
          >
            {changeMany.isPending ? "বদলানো হচ্ছে…" : "একসাথে বদলান"}
          </Button>
        </div>
        {changeMany.isError && (
          <p className="text-destructive" role="alert">
            অবস্থা বদলানো যায়নি। আবার চেষ্টা করুন।
          </p>
        )}
        {changeMany.isSuccess && (
          <p className="text-status-delivered" role="status">
            {toBnDigits(changeMany.data.changed)}টি অর্ডারের অবস্থা বদলানো হয়েছে।
          </p>
        )}
        {deleteSelected.isError && (
          <p className="text-destructive" role="alert">
            {deleteSelected.error instanceof Error
              ? deleteSelected.error.message
              : "অর্ডার মুছে ফেলা যায়নি।"}
          </p>
        )}
        {deleteSelected.isSuccess && (
          <p className="text-status-delivered" role="status">
            {toBnDigits(deleteSelected.data.deleted)}টি অর্ডার মুছে ফেলা হয়েছে। কুরিয়ারে পাঠানো
            চলছে এমন অর্ডার মুছে ফেলা হয়নি। এতে Steadfast-এর পার্সেল বাতিল হয় না।
          </p>
        )}
        {bulk.isError && (
          <p className="text-destructive" role="alert">
            {bulk.error instanceof Error ? bulk.error.message : "পাঠানো যায়নি।"}
          </p>
        )}
        {bulk.isSuccess && (
          <div role="status">
            <p className="text-status-delivered">
              {toBnDigits(bulk.data.sent)}টি অর্ডার Steadfast-এ পাঠানো হয়েছে।
            </p>
            {bulk.data.failed.length > 0 && (
              <>
                <p className="mt-1 text-destructive">
                  {toBnDigits(bulk.data.failed.length)}টি পাঠানো যায়নি (বাছাই করা অবস্থায় রাখা
                  হয়েছে):
                </p>
                <ul className="mt-1 list-disc pl-5 text-destructive">
                  {bulk.data.failed.map((f) => (
                    <li key={f.id}>
                      #{f.id.slice(0, 8)} — {f.message}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        )}
      </div>
      <div className="mb-5 flex flex-wrap items-center gap-2" aria-label="অবস্থা অনুযায়ী ফিল্টার">
        <Button
          size="sm"
          variant={statusFilter === null ? "default" : "outline"}
          onClick={() => setStatusFilter(null)}
        >
          সব অর্ডার
        </Button>
        {ORDER_STATUSES.map((s) => (
          <Button
            key={s}
            size="sm"
            variant="outline"
            aria-pressed={statusFilter === s}
            className={statusFilter === s ? ORDER_STATUS_TONES[s] : ""}
            onClick={() => setStatusFilter(s)}
          >
            {ORDER_STATUS_LABELS[s]}
          </Button>
        ))}
      </div>
      <p className="mb-5 text-sm text-muted-foreground">
        {toBnDigits(ORDER_KEEP_DAYS)} দিনের বেশি পুরোনো অর্ডার প্রতি রাতে নিজে থেকে স্থায়ীভাবে মুছে
        যায়।
      </p>
      {!orders.length && (
        <p className="py-8 text-center text-muted-foreground">
          এখনো অর্ডার আসেনি। অর্ডার হলে এখানে দেখা যাবে।
        </p>
      )}
      <div className="space-y-3">
        {visibleOrders.map((o) => {
          const status = ORDER_STATUSES.find((s) => s === o.status) ?? "new";
          const orderNumber = orders.findIndex((order) => order.id === o.id) + 1;
          return (
            <article
              key={o.id}
              className={`rounded-xl border border-l-4 border-border bg-background p-4 ${ORDER_STATUS_EDGES[status]}`}
            >
              <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
                <Button
                  variant="destructive"
                  size="sm"
                  disabled={busy || o.courier_status === "sending"}
                  onClick={() => {
                    if (
                      window.confirm(
                        `${o.customer_name}-এর অর্ডারটি স্থায়ীভাবে মুছে ফেলবেন? ফেরত আনা যাবে না। এতে Steadfast-এর পার্সেল বাতিল হবে না।`,
                      )
                    )
                      deleteSelected.mutate({ data: { ids: [o.id] } });
                  }}
                >
                  <Trash2 />
                  মুছে ফেলুন
                </Button>
                {o.courier_status !== "sending" && <OrderEdit order={o} />}
              </div>
              <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_180px]">
                <div className="min-w-0">
                  <p className="font-semibold">
                    {
                      <input
                        type="checkbox"
                        className="mr-3 size-5 align-middle accent-brand"
                        aria-label={`${o.customer_name}-এর অর্ডার বাছাই করুন`}
                        checked={selected.includes(o.id)}
                        disabled={busy}
                        onChange={(e) =>
                          setSelected((ids) =>
                            e.target.checked ? [...ids, o.id] : ids.filter((id) => id !== o.id),
                          )
                        }
                      />
                    }
                    {o.customer_name || "নাম দেওয়া হয়নি"}{" "}
                    <span className="ml-2 text-xs font-normal text-muted-foreground">
                      #{toBnDigits(orderNumber)} · {o.id.slice(0, 8)}
                    </span>
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <a className="text-brand" href={`tel:${o.phone}`}>
                      {o.phone}
                    </a>
                    <CopyPhoneButton phone={o.phone} />
                  </div>
                  <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">
                    {o.address || "ঠিকানা দেওয়া হয়নি — ফোন করে সংগ্রহ করুন।"}
                  </p>
                  <OrderNoteEditor order={o} />
                  <p className="mt-2 text-xs text-muted-foreground">
                    {new Date(o.created_at).toLocaleString("bn-BD", { timeZone: "Asia/Dhaka" })}
                  </p>
                  <p className="mt-2 text-sm">
                    {toBnDigits(o.quantity)} বক্স · Total = {o.total_taka}
                  </p>
                </div>
                <div>
                  <OrderStatusControl
                    key={`${o.id}-${o.status}`}
                    id={o.id}
                    status={o.status}
                    disabled={change.isPending}
                    onSave={(nextStatus) =>
                      change.mutate({ data: { id: o.id, status: nextStatus } })
                    }
                  />
                </div>
              </div>
              <div
                className="mt-4 border-t border-border pt-4 text-sm"
                data-testid={`courier-${o.id}`}
              >
                {o.courier_consignment_id ? (
                  <div className="rounded-lg border border-brand/40 bg-brand/10 p-4">
                    <p className="flex items-center gap-2 text-xs uppercase tracking-wide text-muted-foreground">
                      <Truck className="size-4 text-brand" aria-hidden />
                      Steadfast অর্ডার আইডি
                    </p>
                    <p className="mt-1 select-all break-all text-3xl font-bold tracking-wide text-brand">
                      {o.courier_consignment_id}
                    </p>
                    {o.courier_tracking_code && (
                      <p className="mt-3 border-t border-brand/20 pt-3 text-muted-foreground">
                        ট্র্যাকিং কোড:{" "}
                        <a
                          className="break-all font-medium text-foreground underline"
                          href={courierTrackingUrl(o.courier_tracking_code)}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {o.courier_tracking_code}
                        </a>
                      </p>
                    )}
                  </div>
                ) : isCancelledStatus(o.status) ? (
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
                      disabled={busy}
                      onClick={() => {
                        if (
                          !data.courierReady ||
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
          );
        })}
      </div>
      {visibleOrders.length === 0 && orders.length > 0 && (
        <p className="py-8 text-center text-muted-foreground">
          এই খোঁজ বা অবস্থার সঙ্গে কোনো অর্ডার মেলেনি।
        </p>
      )}
      <Feedback error={change.error} success={change.isSuccess} />
    </Section>
  );
}

function OrderNoteEditor({ order }: { order: AdminData["orders"][number] }) {
  const qc = useQueryClient();
  const saveNote = useServerFn(updateOrderNote);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(order.customer_note);
  const [displayedNote, setDisplayedNote] = useState(order.customer_note);
  const [saved, setSaved] = useState(false);
  useEffect(() => setDisplayedNote(order.customer_note), [order.customer_note]);
  const change = useMutation({
    mutationFn: (note: string) => saveNote({ data: { id: order.id, note } }),
    onMutate: (note) => {
      const previous = displayedNote;
      setDisplayedNote(note);
      return { previous };
    },
    onError: (_error, _note, context) => {
      if (context) setDisplayedNote(context.previous);
      setSaved(false);
    },
    onSuccess: () => {
      setEditing(false);
      setSaved(true);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: adminQuery.queryKey }),
  });

  return (
    <div className="mt-3 rounded-md border border-brand/20 bg-brand/5 px-3 py-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-medium text-brand">গ্রাহকের নোট</p>
        {!editing && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              change.reset();
              setSaved(false);
              setDraft(order.customer_note);
              setEditing(true);
            }}
          >
            <Pencil />
            সম্পাদনা
          </Button>
        )}
      </div>
      {editing ? (
        <form
          className="mt-2 space-y-2"
          onSubmit={(event) => {
            event.preventDefault();
            change.mutate(draft);
          }}
        >
          <Label htmlFor={`order-note-${order.id}`}>নোট (সর্বোচ্চ ৩০০ অক্ষর)</Label>
          <Textarea
            id={`order-note-${order.id}`}
            maxLength={300}
            value={draft}
            disabled={change.isPending}
            onChange={(event) => setDraft(event.target.value)}
          />
          <div className="flex flex-wrap gap-2">
            <Button type="submit" size="sm" disabled={change.isPending}>
              {change.isPending ? "সেভ হচ্ছে…" : "Save"}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={change.isPending}
              onClick={() => {
                setDraft(order.customer_note);
                setEditing(false);
              }}
            >
              Cancel
            </Button>
          </div>
          {change.isError && (
            <p className="text-sm text-destructive" role="alert">
              {change.error instanceof Error ? change.error.message : "গ্রাহকের নোট সেভ হয়নি।"}
            </p>
          )}
        </form>
      ) : (
        <>
          <p className="mt-1 whitespace-pre-wrap break-words text-sm">
            {displayedNote || "কোনো নোট নেই।"}
          </p>
          {saved && (
            <p className="mt-2 text-sm text-brand" role="status">
              নোট সেভ হয়েছে।
            </p>
          )}
        </>
      )}
    </div>
  );
}

function OrderStatusControl({
  id,
  status,
  disabled,
  onSave,
}: {
  id: string;
  status: string;
  disabled: boolean;
  onSave: (status: string) => void;
}) {
  const isKnownStatus = ORDER_STATUSES.some((item) => item === status);
  const [customMode, setCustomMode] = useState(!isKnownStatus);
  const [customStatus, setCustomStatus] = useState(isKnownStatus ? "" : status);
  return (
    <div>
      <Label htmlFor={`status-${id}`}>অর্ডারের অবস্থা</Label>
      <select
        id={`status-${id}`}
        className={`${selectClass} mt-2 font-semibold ${ORDER_STATUS_TONES[isKnownStatus ? (status as (typeof ORDER_STATUSES)[number]) : "new"]}`}
        value={customMode ? "custom" : status}
        disabled={disabled}
        onChange={(e) => {
          if (e.target.value === "custom") {
            setCustomMode(true);
            setCustomStatus("");
          } else {
            setCustomMode(false);
            setCustomStatus("");
            onSave(e.target.value);
          }
        }}
      >
        {ORDER_STATUSES.map((item) => (
          <option key={item} value={item} className="bg-background text-foreground">
            {ORDER_STATUS_LABELS[item]}
          </option>
        ))}
        <option value="custom" className="bg-background text-foreground">
          নিজস্ব অবস্থা লিখুন
        </option>
      </select>
      {customMode && (
        <div className="mt-2 space-y-2">
          <Input
            aria-label="নিজস্ব অবস্থা"
            maxLength={80}
            placeholder="অবস্থা লিখুন"
            value={customStatus}
            disabled={disabled}
            onChange={(e) => setCustomStatus(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                if (customStatus.trim()) onSave(customStatus.trim());
              }
            }}
          />
          <Button
            variant="outline"
            size="sm"
            disabled={disabled || !customStatus.trim()}
            onClick={() => onSave(customStatus.trim())}
          >
            অবস্থা সেভ করুন
          </Button>
        </div>
      )}
    </div>
  );
}

function CopyPhoneButton({ phone }: { phone: string }) {
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);
  return (
    <span className="inline-flex items-center gap-2">
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(phone);
            setFailed(false);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1500);
          } catch {
            setCopied(false);
            setFailed(true);
          }
        }}
      >
        {copied ? "Copied" : "Copy"}
      </Button>
      {failed && (
        <span className="text-xs text-destructive" role="alert">
          কপি করা যায়নি
        </span>
      )}
    </span>
  );
}

function OrderEdit({
  order,
}: {
  order: {
    id: string;
    customer_name: string;
    phone: string;
    address: string;
    total_taka: number;
    courier_consignment_id: string | null;
  };
}) {
  const qc = useQueryClient();
  const call = useServerFn(editOrder);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(order.customer_name);
  const [phone, setPhone] = useState(order.phone);
  const [address, setAddress] = useState(order.address);
  const [total, setTotal] = useState(String(order.total_taka));
  const save = useMutation({
    mutationFn: async () => {
      if (normalizePhone(phone) === null) throw new Error("সঠিক ১১ সংখ্যার মোবাইল নম্বর দিন।");
      const totalTaka = Number(total);
      if (!Number.isInteger(totalTaka) || totalTaka < 0 || totalTaka > MAX_ORDER_TOTAL)
        throw new Error("টাকার পরিমাণ সঠিকভাবে লিখুন।");
      const result = await call({ data: { id: order.id, name, phone, address, totalTaka } });
      if (!result.ok) throw new Error(result.message);
      return result;
    },
    onSuccess: () => {
      setOpen(false);
      return qc.invalidateQueries({ queryKey: ["admin"] });
    },
  });
  if (!open)
    return (
      <Button
        variant="outline"
        size="sm"
        className="mb-3 ml-auto flex border-brand/50 text-brand"
        onClick={() => {
          setName(order.customer_name);
          setPhone(order.phone);
          setAddress(order.address);
          setTotal(String(order.total_taka));
          save.reset();
          setOpen(true);
        }}
      >
        <Pencil />
        তথ্য বদলান
      </Button>
    );
  const field = `edit-${order.id}`;
  return (
    <form
      className="mb-4 space-y-3 rounded-lg border border-brand/40 p-4 text-sm"
      data-testid={field}
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate();
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor={`${field}-name`}>নাম</Label>
          <Input
            id={`${field}-name`}
            required
            minLength={2}
            maxLength={80}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`${field}-phone`}>মোবাইল নম্বর</Label>
          <Input
            id={`${field}-phone`}
            type="tel"
            inputMode="tel"
            required
            maxLength={25}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor={`${field}-address`}>ঠিকানা</Label>
        <Textarea
          id={`${field}-address`}
          required
          minLength={8}
          maxLength={300}
          rows={3}
          value={address}
          onChange={(e) => setAddress(e.target.value)}
        />
      </div>
      <div className="space-y-2 sm:max-w-48">
        <Label htmlFor={`${field}-total`}>মোট টাকা (৳)</Label>
        <Input
          id={`${field}-total`}
          type="number"
          inputMode="numeric"
          required
          min={0}
          max={MAX_ORDER_TOTAL}
          step={1}
          value={total}
          onChange={(e) => setTotal(e.target.value)}
        />
      </div>
      {order.courier_consignment_id ? (
        <p className="text-status-new">
          এই অর্ডারটি আগেই Steadfast-এ পাঠানো হয়েছে। এখানে বদলালে শুধু আপনার প্যানেলে বদলাবে;
          পার্সেলের তথ্য ও টাকা বদলাতে Steadfast প্যানেলেও ঠিক করুন।
        </p>
      ) : (
        <p className="text-muted-foreground">
          Steadfast-এ পাঠালে এই টাকাই ক্যাশ অন ডেলিভারি হিসেবে যাবে।
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={save.isPending}>
          {save.isPending ? "সেভ হচ্ছে…" : "সেভ করুন"}
        </Button>
        <Button
          type="button"
          variant="ghost"
          disabled={save.isPending}
          onClick={() => setOpen(false)}
        >
          বাতিল
        </Button>
      </div>
      {save.isError && (
        <p className="text-destructive" role="alert">
          {save.error instanceof Error ? save.error.message : "সেভ হয়নি।"}
        </p>
      )}
    </form>
  );
}

function CourierConnect({ ready }: { ready: boolean }) {
  const qc = useQueryClient();
  const call = useServerFn(saveCourierKeys);
  const [open, setOpen] = useState(!ready);
  const [apiKey, setApiKey] = useState("");
  const [secretKey, setSecretKey] = useState("");
  const save = useMutation({
    mutationFn: async () => {
      const result = await call({ data: { apiKey: apiKey.trim(), secretKey: secretKey.trim() } });
      if (!result.ok) throw new Error(result.message);
      return result;
    },
    onSuccess: () => {
      setApiKey("");
      setSecretKey("");
      setOpen(false);
      return qc.invalidateQueries({ queryKey: ["admin"] });
    },
  });
  return (
    <div
      className="mb-5 rounded-xl border border-border bg-background p-4 text-sm"
      data-testid="courier-connect"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p
          className={
            ready ? "font-semibold text-status-delivered" : "font-semibold text-status-new"
          }
        >
          <Truck className="mr-2 inline size-4" aria-hidden />
          {ready ? "Steadfast Courier যুক্ত আছে" : "Steadfast Courier এখনো যুক্ত হয়নি"}
        </p>
        {ready && (
          <Button variant="outline" size="sm" onClick={() => setOpen((v) => !v)}>
            {open ? "বন্ধ করুন" : "কী বদলান"}
          </Button>
        )}
      </div>
      {open && (
        <form
          className="mt-4 space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate();
          }}
        >
          <ol className="list-decimal space-y-1 pl-5 text-muted-foreground">
            <li>steadfast.com.bd-এ আপনার মার্চেন্ট অ্যাকাউন্টে লগইন করুন।</li>
            <li>মেনু থেকে “API” অংশে যান।</li>
            <li>সেখানকার API Key ও Secret Key কপি করে নিচে বসান।</li>
            <li>“Steadfast-এর সাথে যুক্ত করুন” চাপুন—কী ঠিক থাকলে সাথে সাথে যুক্ত হবে।</li>
          </ol>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="steadfast-api-key">API Key</Label>
              <Input
                id="steadfast-api-key"
                type="password"
                autoComplete="off"
                required
                minLength={8}
                maxLength={200}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="steadfast-secret-key">Secret Key</Label>
              <Input
                id="steadfast-secret-key"
                type="password"
                autoComplete="off"
                required
                minLength={8}
                maxLength={200}
                value={secretKey}
                onChange={(e) => setSecretKey(e.target.value)}
              />
            </div>
          </div>
          <Button type="submit" disabled={save.isPending}>
            {save.isPending ? "যাচাই করা হচ্ছে…" : "Steadfast-এর সাথে যুক্ত করুন"}
          </Button>
          {save.isError && (
            <p className="text-destructive" role="alert">
              {save.error instanceof Error ? save.error.message : "যুক্ত করা যায়নি।"}
            </p>
          )}
        </form>
      )}
      {save.isSuccess && !open && (
        <p className="mt-2 text-status-delivered" role="status">
          Steadfast যুক্ত হয়েছে। এখন অর্ডার পাঠাতে পারবেন।
        </p>
      )}
    </div>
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
  // Phone MP4s keep their index at the end; moving it first lets visitors start playback at once.
  const fast = ext === "mp4" ? mp4FastStart(new Uint8Array(await file.arrayBuffer())) : null;
  const { error } = await supabase.storage
    .from(video ? "site-videos" : "site-images")
    .upload(path, fast ? new Blob([fast], { type: file.type }) : file, { contentType: file.type });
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
      const thumbnail = await captureVideoThumbnail(file);
      const thumbnail_path = await upload(thumbnail, "video");
      const path = await upload(file, "video", true);
      return call({ data: { title, file_path: path, thumbnail_path, published: true } });
    },
    onSuccess: async () => {
      setTitle("");
      setFile(null);
      await refresh();
    },
  });
  const change = useMutation({ mutationFn: toggle, onSuccess: refresh });
  const removeVideo = useServerFn(deleteVideo);
  const remove = useMutation({ mutationFn: removeVideo, onSuccess: refresh });
  const setThumbnail = useServerFn(setVideoThumbnail);
  const makeThumbnail = useMutation({
    mutationFn: async (v: AdminData["videos"][number]) => {
      const { data: blob, error } = await supabase.storage
        .from("site-videos")
        .download(v.file_path);
      if (error || !blob) throw new Error("ভিডিও লোড হয়নি।");
      const thumbnail_path = await upload(await captureVideoThumbnail(blob), "video");
      return setThumbnail({ data: { id: v.id, thumbnail_path } });
    },
    onSuccess: refresh,
  });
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
            {!v.thumbnail_path && (
              <Button
                variant="outline"
                disabled={makeThumbnail.isPending}
                onClick={() => makeThumbnail.mutate(v)}
              >
                থাম্বনেইল তৈরি করুন
              </Button>
            )}
            <Button
              variant="outline"
              disabled={change.isPending}
              onClick={() => change.mutate({ data: { id: v.id, published: !v.published } })}
            >
              {v.published ? "লুকান" : "প্রকাশ করুন"}
            </Button>
            <Button
              variant="outline"
              className="border-destructive/60 text-destructive"
              disabled={remove.isPending}
              onClick={() => {
                if (window.confirm(`"${v.title}" ভিডিওটি স্থায়ীভাবে মুছে ফেলবেন?`))
                  remove.mutate({ data: { id: v.id } });
              }}
            >
              <Trash2 />
              মুছে ফেলুন
            </Button>
          </div>
        ))}
      </div>
      <Feedback error={change.error} success={change.isSuccess} />
      <Feedback error={remove.error} success={remove.isSuccess} />
      <Feedback error={makeThumbnail.error} success={makeThumbnail.isSuccess} />
    </Section>
  );
}

type AdminReview = AdminData["reviews"][number];

function Reviews({ data }: { data: AdminData }) {
  const photos = data.reviews.filter((r) => r.kind === "photo");
  const videos = data.reviews.filter((r) => r.kind === "video");
  return (
    <Section
      id="reviews"
      title="Reviews"
      subtitle="গ্রাহকের ছবি ও ভিডিও রিভিউ — যোগ করলেই পেজে অর্ডার ফর্মের উপরে দেখাবে।"
    >
      <div className="grid gap-8 xl:grid-cols-2">
        <div>
          <h3 className="text-lg font-semibold text-brand">Photo Reviews</h3>
          <ReviewForm kind="photo" />
          <div className="mt-5 space-y-3">
            {photos.map((r) => (
              <ReviewRow key={r.id} review={r} />
            ))}
            {photos.length === 0 && (
              <p className="text-sm text-muted-foreground">এখনো কোনো ছবির রিভিউ নেই।</p>
            )}
          </div>
        </div>
        <div>
          <h3 className="text-lg font-semibold text-brand">Video Reviews</h3>
          <ReviewForm kind="video" />
          <div className="mt-5 space-y-3">
            {videos.map((r) => (
              <ReviewRow key={r.id} review={r} />
            ))}
            {videos.length === 0 && (
              <p className="text-sm text-muted-foreground">এখনো কোনো ভিডিও রিভিউ নেই।</p>
            )}
          </div>
        </div>
      </div>
    </Section>
  );
}

function ReviewForm({ kind }: { kind: "photo" | "video" }) {
  const video = kind === "video";
  const [name, setName] = useState("");
  const [caption, setCaption] = useState("");
  const [link, setLink] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [formKey, setFormKey] = useState(0);
  const refresh = useRefresh();
  const call = useServerFn(saveReview);
  const save = useMutation({
    mutationFn: async () => {
      const text = { customer_name: name, caption };
      if (!video) {
        if (!file) throw new Error("রিভিউর ছবি বেছে নিন।");
        return call({
          data: { source: "photo", media_path: await upload(file, "review"), ...text },
        });
      }
      if (file) {
        const thumbnail_path = await upload(await captureVideoThumbnail(file), "review");
        const media_path = await upload(file, "review", true);
        return call({ data: { source: "video-file", media_path, thumbnail_path, ...text } });
      }
      if (!reviewEmbedUrl(link))
        throw new Error("ভিডিও ফাইল বেছে নিন, অথবা YouTube বা Facebook ভিডিওর লিংক দিন।");
      return call({ data: { source: "video-link", video_url: link, ...text } });
    },
    onSuccess: async () => {
      setName("");
      setCaption("");
      setLink("");
      setFile(null);
      setFormKey((k) => k + 1);
      await refresh();
    },
  });
  return (
    <form
      key={formKey}
      className="mt-4 space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate();
      }}
    >
      <div>
        <Label htmlFor={`review-${kind}-file`}>
          {video ? "ভিডিও ফাইল (MP4/WebM, সর্বোচ্চ ৫০ MB)" : "রিভিউর ছবি (সর্বোচ্চ ৫ MB)"}
        </Label>
        <Input
          id={`review-${kind}-file`}
          type="file"
          accept={video ? "video/mp4,video/webm" : "image/jpeg,image/png,image/webp"}
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        />
      </div>
      {video && (
        <div>
          <Label htmlFor="review-video-link">অথবা ভিডিওর লিংক (YouTube / Facebook)</Label>
          <Input
            id="review-video-link"
            type="url"
            placeholder="https://"
            value={link}
            disabled={Boolean(file)}
            onChange={(e) => setLink(e.target.value)}
          />
        </div>
      )}
      <div>
        <Label htmlFor={`review-${kind}-caption`}>
          {video ? "শিরোনাম (ঐচ্ছিক)" : "রিভিউর লেখা (ঐচ্ছিক)"}
        </Label>
        <Textarea
          id={`review-${kind}-caption`}
          rows={2}
          maxLength={300}
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
        />
      </div>
      <div>
        <Label htmlFor={`review-${kind}-name`}>গ্রাহকের নাম (ঐচ্ছিক)</Label>
        <Input
          id={`review-${kind}-name`}
          maxLength={80}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>
      <Button disabled={save.isPending}>
        {save.isPending ? "আপলোড হচ্ছে…" : video ? "ভিডিও রিভিউ যোগ করুন" : "ছবির রিভিউ যোগ করুন"}
      </Button>
      <Feedback error={save.error} success={save.isSuccess} />
    </form>
  );
}

function ReviewRow({ review }: { review: AdminReview }) {
  const [name, setName] = useState(review.customer_name);
  const [caption, setCaption] = useState(review.caption);
  const refresh = useRefresh();
  const update = useServerFn(updateReview);
  const remove = useServerFn(deleteReview);
  const save = useMutation({
    mutationFn: () => update({ data: { id: review.id, customer_name: name, caption } }),
    onSuccess: refresh,
  });
  const del = useMutation({
    mutationFn: () => remove({ data: { id: review.id } }),
    onSuccess: refresh,
  });
  const image = review.kind === "photo" ? review.media_path : review.thumbnail_path;
  return (
    <div
      data-testid="review-row"
      className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 rounded-lg border border-border p-3"
    >
      {image ? (
        <img
          src={`/api/site-image/${image}`}
          alt=""
          loading="lazy"
          width={64}
          height={80}
          className="h-20 w-16 rounded-md object-cover"
        />
      ) : (
        <span className="flex h-20 w-16 items-center justify-center rounded-md bg-background text-brand">
          <Film className="size-5" />
        </span>
      )}
      <div className="min-w-0 space-y-2">
        {review.video_url && (
          <p className="truncate text-xs text-muted-foreground">{review.video_url}</p>
        )}
        <Input
          aria-label={review.kind === "video" ? "শিরোনাম" : "রিভিউর লেখা"}
          placeholder={review.kind === "video" ? "শিরোনাম" : "রিভিউর লেখা"}
          maxLength={300}
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
        />
        <Input
          aria-label="গ্রাহকের নাম"
          placeholder="গ্রাহকের নাম"
          maxLength={80}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={save.isPending}
            onClick={() => save.mutate()}
          >
            <Pencil />
            সেভ করুন
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="border-destructive/60 text-destructive"
            disabled={del.isPending}
            onClick={() => {
              if (window.confirm("এই রিভিউটি স্থায়ীভাবে মুছে ফেলবেন?")) del.mutate();
            }}
          >
            <Trash2 />
            মুছে ফেলুন
          </Button>
        </div>
        <Feedback error={save.error ?? del.error} success={save.isSuccess} />
      </div>
    </div>
  );
}
