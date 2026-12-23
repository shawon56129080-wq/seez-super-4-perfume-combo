import { useMutation, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, redirect, useHydrated } from "@tanstack/react-router";
import { createIsomorphicFn, useServerFn } from "@tanstack/react-start";
import { ArrowRight, Check } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";

import logoAsset from "@/assets/logo.png.asset.json";
import { ChatButtons } from "@/components/chat-buttons";
import { CustomerReviews } from "@/components/customer-reviews";
import { HeroGallery } from "@/components/hero-gallery";
import { VideoGallery } from "@/components/video-gallery";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { MAX_ORDER_TOTAL, MAX_QUANTITY, orderSchema, orderTotal, toBnDigits } from "@/lib/order";
import { catalogQuery } from "@/lib/catalog.functions";
import { startPixel, trackPurchase } from "@/lib/pixel";
import { startTikTokPixel } from "@/lib/tiktok-pixel";
import { placeOrder } from "@/lib/order.functions";
import { DEFAULT_PRICE_TAKA } from "@/lib/site";
import { siteSettingsQuery } from "@/lib/site.functions";
import { heroImageUrls, resolveImageUrls } from "@/lib/site-images";
import { adminLandingPath } from "@/lib/site-domains";

const browserAdminLanding = createIsomorphicFn()
  .server(() => null)
  .client(() => adminLandingPath(new URL(window.location.href)));

const title = (priceTaka: number) =>
  `SEEZ Super 4 Combo — ৪টি প্রিমিয়াম পারফিউম মাত্র ${toBnDigits(priceTaka)} টাকায়`;
const DESCRIPTION =
  "এক বক্সে ৪টি ভিন্ন প্রিমিয়াম পারফিউম (প্রতিটি ১০ml), সাথে ফ্রি সারপ্রাইজ গিফট। সারা বাংলাদেশে সম্পূর্ণ ফ্রি ডেলিভারি।";
const OG_DESCRIPTION = "৪টি প্রিমিয়াম পারফিউম মাত্র ৭৯৯ টাকায়। Cash on Delivery ও ফ্রি ডেলিভারি।";
const SITE_URL = "https://seezperfume.shop/";
const OG_IMAGE_URL = "https://seezperfume.shop/og-image.jpg";

export const Route = createFileRoute("/")({
  staticData: { sitemap: true },
  beforeLoad: () => {
    if (browserAdminLanding()) throw redirect({ to: "/admin", replace: true });
  },
  loader: async ({ context }) => {
    const [settings] = await Promise.all([
      context.queryClient.ensureQueryData(siteSettingsQuery),
      context.queryClient.ensureQueryData(catalogQuery),
    ]);
    return settings;
  },
  component: Index,
  errorComponent: PageError,
  notFoundComponent: () => null,
  head: ({ loaderData }) => {
    const TITLE = title(loaderData?.priceTaka ?? DEFAULT_PRICE_TAKA);
    return {
      meta: [
        { title: TITLE },
        { name: "description", content: DESCRIPTION },
        { property: "og:title", content: TITLE },
        { property: "og:description", content: OG_DESCRIPTION },
        { property: "og:type", content: "website" },
        { property: "og:url", content: SITE_URL },
        { property: "og:image", content: OG_IMAGE_URL },
        { property: "og:image:width", content: "1200" },
        { property: "og:image:height", content: "630" },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:image", content: OG_IMAGE_URL },
      ],
      links: [{ rel: "canonical", href: SITE_URL }],
    };
  },
});

function PageError() {
  return (
    <div className="dark flex min-h-screen items-center justify-center bg-background px-5 text-center text-foreground">
      <p>পেজটি লোড হয়নি। অনুগ্রহ করে রিফ্রেশ করুন।</p>
    </div>
  );
}

const perfumeList = [
  { no: "০১", name: "Vampire Blood", note: "ভ্যাম্পায়ার ব্লাড", slot: "vampire" },
  { no: "০২", name: "Moon Monster", note: "মুন মনস্টার", slot: "moon" },
  { no: "০৩", name: "Love You — Men's", note: "লাভ ইউ — মেন'স", slot: "men" },
  { no: "০৪", name: "Love You — Women's", note: "লাভ ইউ — উইমেন'স", slot: "women" },
] as const;

const promises = [
  "সম্পূর্ণ ক্যাশ অন ডেলিভারি",
  "সারা বাংলাদেশে ফ্রি ডেলিভারি",
  "সাথে একটি ফ্রি সারপ্রাইজ গিফট",
];

function Eyebrow({ children }: { children: string }) {
  return (
    <p className="flex items-center gap-3 text-xs font-semibold tracking-[0.28em] text-brand uppercase">
      <span className="h-px w-8 bg-brand" aria-hidden="true" />
      {children}
    </p>
  );
}

function Index() {
  const { data: settings } = useSuspenseQuery(siteSettingsQuery);
  const price = settings.priceTaka;
  const { data: catalog } = useSuspenseQuery(catalogQuery);
  const content = settings.content;
  useEffect(() => startPixel(settings.pixelId), [settings.pixelId]);
  useEffect(() => startTikTokPixel(), []);
  const imageUrls = resolveImageUrls(settings.images);
  const perfumes = perfumeList.map((p) => ({
    ...p,
    name: content.perfumeNames[p.slot],
    note: content.perfumeNotes[p.slot],
    src: imageUrls[p.slot],
  }));
  const stats = [
    { value: "৪টি", label: "ভিন্ন পারফিউম" },
    { value: "১০ml", label: "প্রতি পারফিউম" },
    { value: "৪০ml", label: "মোট পরিমাণ" },
    { value: `${toBnDigits(price)}৳`, label: "কম্বো প্রাইস" },
  ];

  return (
    <div className="min-h-screen">
      <div className="dark bg-background text-foreground">
        <header className="mx-auto flex max-w-5xl items-center justify-between px-4 py-1.5 md:px-5 md:py-4">
          <img
            src={logoAsset.url}
            alt="SEEZ — Little is Enough"
            width={615}
            height={330}
            className="h-9 w-auto md:h-11"
          />
        </header>

        <main className="mx-auto grid max-w-5xl gap-4 px-4 pt-2 pb-6 md:grid-cols-2 md:items-center md:gap-14 md:px-5 md:pt-14 md:pb-20">
          <div>
            <Eyebrow>Super 4 Combo Offer</Eyebrow>
            <h1 className="mt-1 font-display text-[1.875rem] leading-[1.1] font-bold md:mt-5 md:text-6xl">
              {content.headline === "৪টি ভিন্ন প্রিমিয়াম পারফিউম" ? (
                <>
                  ৪টি ভিন্ন <span className="text-brand">প্রিমিয়াম</span> পারফিউম
                </>
              ) : (
                content.headline
              )}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground md:mt-5 md:text-lg">
              {content.description}
            </p>
            <div className="mt-2 flex items-baseline gap-2 md:mt-8">
              <p className="text-xs tracking-widest text-muted-foreground uppercase">মাত্র</p>
              <p className="font-display text-2xl leading-none font-bold md:text-3xl">
                ৳{toBnDigits(price)}
              </p>
            </div>
            <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted-foreground md:mt-6 md:gap-x-5 md:gap-y-2 md:text-sm">
              {["Cash on Delivery", "Free Delivery", "Surprise Gift"].map((t) => (
                <li key={t} className="flex items-center gap-1.5">
                  <Check className="size-4 text-brand" aria-hidden="true" />
                  {t}
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-3 md:space-y-4">
            <div className="relative">
              <HeroGallery
                urls={heroImageUrls(settings.images)}
                alt="SEEZ Super 4 Combo — চারটি পারফিউমের বোতল ও বক্স"
              />
              <div className="absolute -top-4 right-4 flex size-20 flex-col items-center justify-center rounded-full bg-brand text-brand-foreground shadow-soft">
                <span className="text-[0.65rem] font-semibold">একসাথে</span>
                <span className="font-display text-3xl leading-none font-bold">৪</span>
              </div>
              <span className="absolute bottom-4 left-4 flex items-center gap-2 rounded-full bg-background/85 px-3 py-1.5 text-xs backdrop-blur-sm">
                <span className="rounded-full bg-brand px-2 py-0.5 font-semibold text-brand-foreground">
                  FREE
                </span>
                Surprise Gift
              </span>
            </div>
            <Button
              asChild
              size="lg"
              className="h-12 w-full rounded-xl bg-brand text-lg font-bold text-brand-foreground hover:bg-brand/90 md:h-16 md:text-xl"
            >
              <a href="#order">
                অর্ডার করুন <ArrowRight className="size-5" aria-hidden="true" />
              </a>
            </Button>
          </div>

          <ul className="grid grid-cols-2 gap-2 border-t border-border pt-4 md:col-span-2 md:grid-cols-4 md:gap-3 md:pt-6">
            {perfumes.map((p) => (
              <li
                key={p.name}
                className="flex items-center gap-2 rounded-xl border border-border bg-card p-2.5 md:gap-3 md:p-3"
              >
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-brand/50 text-xs text-brand">
                  {p.no}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{p.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{p.note}</p>
                </div>
              </li>
            ))}
          </ul>

          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border md:col-span-2 md:grid-cols-4">
            {stats.map((s) => (
              <div
                key={s.label}
                className="flex flex-col-reverse bg-card px-3 py-4 text-center md:px-4 md:py-6"
              >
                <dt className="mt-1 text-sm text-muted-foreground">{s.label}</dt>
                <dd className="font-display text-3xl font-bold text-brand">{s.value}</dd>
              </div>
            ))}
          </dl>
        </main>
      </div>

      <div className="dark border-y border-border bg-background text-foreground">
        <section className="px-5 py-16 md:py-24">
          <div className="mx-auto max-w-5xl">
            <p className="text-center text-xs font-semibold tracking-[0.28em] text-muted-foreground uppercase">
              The Collection
            </p>
            <h2 className="mt-3 text-center font-display text-4xl font-bold md:text-5xl">
              {content.collectionTitle === "চারটি ভিন্ন মুড" ? (
                <>
                  চারটি ভিন্ন <span className="text-brand">মুড</span>
                </>
              ) : (
                content.collectionTitle
              )}
            </h2>
            <ul className="dark mt-10 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">
              {perfumes.map((p) => (
                <li
                  key={p.name}
                  className="overflow-hidden rounded-2xl border border-border bg-card p-3 text-card-foreground md:p-4"
                >
                  <div className="flex items-center justify-between text-[0.65rem] tracking-widest text-muted-foreground uppercase">
                    <span className="flex items-center gap-1.5">
                      <span className="size-1.5 rounded-full bg-brand" aria-hidden="true" />
                      10 ml · Fragrance
                    </span>
                    <span className="font-display text-base text-foreground/40">{p.no}</span>
                  </div>
                  <img
                    src={p.src}
                    alt={`${p.name} পারফিউম`}
                    loading="lazy"
                    width={508}
                    height={680}
                    className="mt-3 aspect-[3/4] w-full rounded-xl object-cover"
                  />
                  <p className="mt-4 text-center font-semibold">{p.name}</p>
                  <p className="pb-1 text-center text-xs text-muted-foreground">{p.note}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {(catalog.products.length > 0 || catalog.videos.length > 0) && (
          <section className="mx-auto max-w-5xl space-y-14 px-5 pb-16 md:pb-24">
            {catalog.products.length > 0 && (
              <div>
                <h2 className="font-display text-3xl font-bold">আরও পণ্য</h2>
                <div className="dark mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
                  {catalog.products.map((p) => (
                    <article
                      key={p.id}
                      className="overflow-hidden rounded-2xl border border-border bg-card p-3 text-card-foreground"
                    >
                      {p.image_path && (
                        <img
                          src={`/api/site-image/${p.image_path}`}
                          alt={p.name}
                          width={300}
                          height={400}
                          loading="lazy"
                          className="aspect-[3/4] w-full rounded-lg object-cover"
                        />
                      )}
                      <p className="mt-3 text-xs text-muted-foreground">
                        {catalog.categories.find((c) => c.id === p.category_id)?.name}
                      </p>
                      <h3 className="mt-1 font-semibold">{p.name}</h3>
                      <p className="mt-2 text-sm text-muted-foreground">{p.description}</p>
                      <p className="mt-3 font-semibold">৳{toBnDigits(p.price_taka)}</p>
                    </article>
                  ))}
                </div>
              </div>
            )}
            {catalog.videos.length > 0 && <VideoGallery videos={catalog.videos} />}
          </section>
        )}
        {catalog.reviews.length > 0 && (
          <section className="mx-auto max-w-5xl px-5 pb-16 md:pb-24">
            <CustomerReviews reviews={catalog.reviews} />
          </section>
        )}
      </div>
      <div className="dark bg-background text-foreground">
        <section className="mx-auto flex max-w-xl flex-col gap-10 px-5 py-16 md:gap-14 md:py-24">
          <div id="order" className="scroll-mt-6">
            <OrderForm price={price} pixelId={settings.pixelId} />
          </div>
          <div>
            <Eyebrow>Order Now</Eyebrow>
            <h2 className="mt-5 font-display text-4xl leading-tight font-bold md:text-5xl">
              {content.orderTitle === "আপনার কম্বো বক্সটি বুক করুন" ? (
                <>
                  আপনার কম্বো <span className="text-brand">বক্সটি</span> বুক করুন
                </>
              ) : (
                content.orderTitle
              )}
            </h2>
            <ol className="mt-8 divide-y divide-border border-y border-border">
              {promises.map((text, i) => (
                <li key={text} className="flex items-center gap-4 py-4">
                  <span className="text-xs text-brand">{toBnDigits(`0${i + 1}`)}</span>
                  {text}
                </li>
              ))}
            </ol>
          </div>
        </section>

        <footer className="border-t border-border px-5 py-10 text-center">
          <img
            src={logoAsset.url}
            alt=""
            loading="lazy"
            width={615}
            height={330}
            className="mx-auto h-12 w-auto"
          />
          <Link to="/admin" className="mt-5 inline-block text-xs text-muted-foreground">
            অ্যাডমিন প্যানেল
          </Link>
        </footer>
      </div>
      <ChatButtons />
    </div>
  );
}

type FieldErrors = Partial<
  Record<"name" | "phone" | "address" | "note" | "customTotalTaka", string | undefined>
>;

function OrderForm({ price, pixelId }: { price: number; pixelId: string }) {
  const hydrated = useHydrated();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [note, setNote] = useState("");
  const [trap, setTrap] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [custom, setCustom] = useState(false);
  const [customTotal, setCustomTotal] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});

  const submit = useServerFn(placeOrder);
  const order = useMutation({
    mutationFn: submit,
    onSuccess: (result) => {
      if (result.ok && result.eventId) void trackPurchase(pixelId, result.eventId, result.total);
    },
  });
  const enteredTotal = Number(customTotal);
  const total = orderTotal(
    quantity,
    price,
    custom ? (Number.isFinite(enteredTotal) ? enteredTotal : 0) : null,
  );

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (order.isPending) return;
    const parsed = orderSchema.safeParse({
      name,
      phone,
      address,
      note,
      quantity,
      customTotalTaka: custom ? Number(customTotal) : null,
      trap,
    });
    if (!parsed.success) {
      const next: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (
          key === "name" ||
          key === "phone" ||
          key === "address" ||
          key === "note" ||
          key === "customTotalTaka"
        ) {
          next[key] ??= issue.message;
        }
      }
      setErrors(next);
      return;
    }
    setErrors({});
    order.mutate({ data: parsed.data });
  }

  if (order.data?.ok) {
    return (
      <div
        className="self-start rounded-2xl border border-border bg-card p-8 text-center"
        role="status"
      >
        <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-brand text-brand-foreground">
          <Check className="size-7" aria-hidden="true" />
        </span>
        <h3 className="mt-5 font-display text-2xl font-bold">
          {name.trim() ? `ধন্যবাদ, ${name.trim()}!` : "ধন্যবাদ!"}
        </h3>
        <p className="mt-2 text-muted-foreground">
          আপনার অর্ডারটি আমরা পেয়েছি। মোট ৳{toBnDigits(order.data.total)} — পণ্য হাতে পেয়ে পরিশোধ
          করবেন।
        </p>
      </div>
    );
  }

  const failed = order.isError || order.data?.ok === false;

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="space-y-5 self-start rounded-2xl border border-border bg-card p-5 md:p-7"
    >
      <div className="flex items-start justify-between border-b border-border pb-5">
        <div>
          <p className="text-[0.65rem] tracking-[0.25em] text-muted-foreground uppercase">
            SEEZ Super 4 Combo
          </p>
          <p className="mt-1 font-display text-4xl font-bold text-brand" data-testid="order-total">
            ৳{toBnDigits(total)}
          </p>
        </div>
        <span className="rounded-sm bg-brand px-2.5 py-1 text-[0.65rem] font-bold tracking-widest text-brand-foreground uppercase">
          Free Delivery
        </span>
      </div>
      <div className="space-y-2">
        <Label htmlFor="name" className="font-classic text-sm leading-6 font-medium">
          আপনার নাম
        </Label>
        <Input
          id="name"
          autoComplete="name"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setErrors((prev) => ({ ...prev, name: undefined }));
          }}
          aria-invalid={Boolean(errors.name)}
          className="h-12 bg-background text-base"
        />
        {errors.name && <p className="text-sm text-destructive">{errors.name}</p>}
      </div>
      <div className="space-y-2">
        <Label htmlFor="phone" className="font-classic text-sm leading-6 font-medium">
          মোবাইল নম্বর
        </Label>
        <Input
          id="phone"
          required
          type="tel"
          inputMode="numeric"
          autoComplete="tel"
          placeholder="01XXXXXXXXX"
          value={phone}
          onChange={(e) => {
            setPhone(e.target.value);
            setErrors((prev) => ({ ...prev, phone: undefined }));
          }}
          aria-invalid={Boolean(errors.phone)}
          className="h-12 bg-background text-base"
        />
        {errors.phone && <p className="text-sm text-destructive">{errors.phone}</p>}
        <p className="text-xs text-muted-foreground">
          শুধু মোবাইল নম্বর দিয়েও অর্ডার করতে পারবেন।
        </p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="address" className="font-classic text-sm leading-6 font-medium">
          সম্পূর্ণ ঠিকানা
        </Label>
        <Textarea
          id="address"
          autoComplete="street-address"
          placeholder="বাসা/রোড, এলাকা, থানা, জেলা"
          rows={3}
          value={address}
          onChange={(e) => {
            setAddress(e.target.value);
            setErrors((prev) => ({ ...prev, address: undefined }));
          }}
          aria-invalid={Boolean(errors.address)}
          className="bg-background text-base"
        />
        {errors.address && <p className="text-sm text-destructive">{errors.address}</p>}
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="note" className="font-classic text-sm leading-6 font-medium">
          নোট (ঐচ্ছিক)
        </Label>
        <Textarea
          id="note"
          placeholder="অর্ডার সম্পর্কে কিছু জানাতে চাইলে লিখুন"
          rows={2}
          maxLength={300}
          value={note}
          onChange={(e) => {
            setNote(e.target.value);
            setErrors((prev) => ({ ...prev, note: undefined }));
          }}
          aria-invalid={Boolean(errors.note)}
          className="min-h-16 bg-background text-base"
        />
        {errors.note && <p className="text-sm text-destructive">{errors.note}</p>}
      </div>
      <div className="hidden" aria-hidden="true">
        <label htmlFor="website">Website</label>
        <input
          id="website"
          tabIndex={-1}
          autoComplete="off"
          value={trap}
          onChange={(e) => setTrap(e.target.value)}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="quantity" className="font-classic text-sm leading-6 font-medium">
          অর্ডারের পরিমাণ
        </Label>
        <select
          id="quantity"
          value={custom ? "custom" : quantity}
          onChange={(e) => {
            if (e.target.value === "custom") {
              setCustom(true);
              return;
            }
            setCustom(false);
            setQuantity(Number(e.target.value));
          }}
          className="h-14 w-full rounded-md border border-input bg-background px-4 font-classic text-base leading-relaxed font-medium outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40"
        >
          <option value="custom">Custom — নিজে টাকা লিখুন</option>
          {Array.from({ length: MAX_QUANTITY }, (_, i) => i + 1).map((q) => (
            <option key={q} value={q}>
              {toBnDigits(q)} বক্স — ৳{toBnDigits(orderTotal(q, price))}
            </option>
          ))}
        </select>
      </div>

      {custom && (
        <div className="space-y-2">
          <Label htmlFor="custom-total" className="font-classic text-sm leading-6 font-medium">
            কাস্টম মোট টাকা
          </Label>
          <Input
            id="custom-total"
            type="number"
            inputMode="numeric"
            min={1}
            max={MAX_ORDER_TOTAL}
            step={1}
            required
            placeholder="যেমন ১৫০০"
            value={customTotal}
            onChange={(e) => {
              setCustomTotal(e.target.value);
              setErrors((prev) => ({ ...prev, customTotalTaka: undefined }));
            }}
            aria-invalid={Boolean(errors.customTotalTaka)}
            className="h-12 bg-background text-base"
          />
          {errors.customTotalTaka && (
            <p className="text-sm text-destructive">{errors.customTotalTaka}</p>
          )}
        </div>
      )}

      {failed && (
        <p className="text-sm text-destructive" role="alert">
          অর্ডারটি পাঠানো যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।
        </p>
      )}

      <Button
        type="submit"
        size="lg"
        disabled={!hydrated || order.isPending}
        className="h-14 w-full rounded-md bg-brand font-classic text-lg leading-relaxed font-semibold text-brand-foreground hover:bg-brand/90"
      >
        {order.isPending ? "পাঠানো হচ্ছে…" : "অর্ডার কনফার্ম করুন"}
      </Button>
      <p className="font-classic text-center text-xs leading-6 text-muted-foreground">
        আগে কোনো টাকা দিতে হবে না — ক্যাশ অন ডেলিভারি
      </p>
    </form>
  );
}
