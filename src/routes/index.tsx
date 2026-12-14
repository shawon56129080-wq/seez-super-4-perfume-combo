import { useMutation } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Check, Gift, Minus, Package, Plus, Truck, Wallet } from "lucide-react";
import { useState, type FormEvent } from "react";

import comboAsset from "@/assets/combo.jpg.asset.json";
import logoAsset from "@/assets/logo.png.asset.json";
import menAsset from "@/assets/love-you-men.jpg.asset.json";
import womenAsset from "@/assets/love-you-women.jpg.asset.json";
import moonAsset from "@/assets/moon-monster.jpg.asset.json";
import vampireAsset from "@/assets/vampire-blood.jpg.asset.json";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { COMBO_PRICE_TAKA, MAX_QUANTITY, orderSchema, orderTotal, toBnDigits } from "@/lib/order";
import { placeOrder } from "@/lib/order.functions";

const TITLE = "SEEZ Super 4 Combo — ৪টি প্রিমিয়াম পারফিউম মাত্র ৭৯৯ টাকায়";
const DESCRIPTION =
  "এক বক্সে ৪টি ভিন্ন প্রিমিয়াম পারফিউম (প্রতিটি ১০ml), সাথে ফ্রি সারপ্রাইজ গিফট। সারা বাংলাদেশে সম্পূর্ণ ফ্রি ডেলিভারি।";

export const Route = createFileRoute("/")({
  component: Index,
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "product" },
      { property: "og:url", content: "/" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "/" }],
  }),
});

const perfumes = [
  { name: "Vampire Blood", note: "ভ্যাম্পায়ার ব্লাড", src: vampireAsset.url },
  { name: "Moon Monster", note: "মুন মনস্টার", src: moonAsset.url },
  { name: "Love You – Men's", note: "লাভ ইউ – মেন'স", src: menAsset.url },
  { name: "Love You – Women's", note: "লাভ ইউ – উইমেন'স", src: womenAsset.url },
];

const facts = [
  { icon: Package, title: "৪ × ১০ml", text: "মোট ৪০ml" },
  { icon: Gift, title: "ফ্রি গিফট", text: "একটি সারপ্রাইজ গিফট" },
  { icon: Truck, title: "ফ্রি ডেলিভারি", text: "সারা বাংলাদেশে" },
  { icon: Wallet, title: "ক্যাশ অন ডেলিভারি", text: "পণ্য হাতে পেয়ে টাকা দিন" },
];

function Index() {
  return (
    <div className="min-h-screen bg-background pb-24 text-foreground md:pb-0">
      <header className="bg-ink">
        <div className="mx-auto flex max-w-5xl items-center justify-center px-5 py-3">
          <img
            src={logoAsset.url}
            alt="SEEZ — Little is Enough"
            width={615}
            height={330}
            className="h-14 w-auto"
          />
        </div>
      </header>

      <main>
        <section className="mx-auto grid max-w-5xl items-center gap-8 px-5 pt-8 md:grid-cols-2 md:gap-14 md:pt-16">
          <img
            src={comboAsset.url}
            alt="SEEZ Super 4 Combo — চারটি পারফিউমের বোতল ও বক্স"
            width={509}
            height={684}
            fetchPriority="high"
            className="aspect-[3/4] w-full rounded-3xl object-cover shadow-soft"
          />
          <div>
            <p className="text-sm font-semibold tracking-[0.22em] text-muted-foreground uppercase">
              SEEZ Super 4 Combo
            </p>
            <h1 className="mt-3 font-display text-4xl leading-tight font-bold md:text-5xl">
              এক বক্সে ৪টি ভিন্ন প্রিমিয়াম পারফিউম
            </h1>
            <p className="mt-4 text-lg text-muted-foreground">
              প্রতিটি ১০ml, মোট ৪০ml — সাথে একটি ফ্রি সারপ্রাইজ গিফট।
            </p>
            <div className="mt-7 flex items-end gap-3">
              <span className="font-display text-6xl leading-none font-bold">
                ৳{toBnDigits(COMBO_PRICE_TAKA)}
              </span>
              <span className="mb-1 rounded-full bg-brand px-3 py-1 text-sm font-semibold text-brand-foreground">
                ফ্রি ডেলিভারি
              </span>
            </div>
            <Button
              asChild
              size="lg"
              className="mt-8 hidden h-14 rounded-full bg-brand px-10 text-lg font-semibold text-brand-foreground hover:bg-brand/90 md:inline-flex"
            >
              <a href="#order">এখনই অর্ডার করুন</a>
            </Button>
          </div>
        </section>

        <section className="mx-auto max-w-5xl px-5 pt-16 md:pt-24">
          <h2 className="font-display text-2xl font-bold md:text-3xl">বক্সে যা যা পাচ্ছেন</h2>
          <ul className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-5">
            {perfumes.map((p) => (
              <li key={p.name}>
                <img
                  src={p.src}
                  alt={`${p.name} পারফিউম`}
                  loading="lazy"
                  width={508}
                  height={680}
                  className="aspect-[3/4] w-full rounded-2xl object-cover"
                />
                <p className="mt-3 font-semibold">{p.name}</p>
                <p className="text-sm text-muted-foreground">{p.note} · ১০ml</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="mx-auto max-w-5xl px-5 pt-14 md:pt-20">
          <ul className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border md:grid-cols-4">
            {facts.map((f) => (
              <li key={f.title} className="bg-card p-5">
                <f.icon className="size-6" aria-hidden="true" />
                <p className="mt-3 font-semibold">{f.title}</p>
                <p className="text-sm text-muted-foreground">{f.text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section id="order" className="mx-auto max-w-xl scroll-mt-6 px-5 py-16 md:py-24">
          <h2 className="font-display text-3xl font-bold">অর্ডার করুন</h2>
          <p className="mt-2 text-muted-foreground">
            নিচের ফর্মটি পূরণ করুন। আগে কোনো টাকা দিতে হবে না — ক্যাশ অন ডেলিভারি।
          </p>
          <OrderForm />
        </section>
      </main>

      <footer className="border-t border-border py-8 text-center text-sm text-muted-foreground">
        SEEZ · Little is Enough
      </footer>

      <div className="fixed inset-x-0 bottom-0 border-t border-border bg-background/95 p-3 backdrop-blur-sm md:hidden">
        <Button
          asChild
          size="lg"
          className="h-13 w-full rounded-full bg-brand text-base font-semibold text-brand-foreground hover:bg-brand/90"
        >
          <a href="#order">অর্ডার করুন · ৳{toBnDigits(COMBO_PRICE_TAKA)}</a>
        </Button>
      </div>
    </div>
  );
}

type FieldErrors = Partial<Record<"name" | "phone" | "address", string | undefined>>;

function OrderForm() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [trap, setTrap] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [errors, setErrors] = useState<FieldErrors>({});

  const submit = useServerFn(placeOrder);
  const order = useMutation({ mutationFn: submit });
  const total = orderTotal(quantity);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (order.isPending) return;
    const parsed = orderSchema.safeParse({ name, phone, address, quantity, trap });
    if (!parsed.success) {
      const next: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (key === "name" || key === "phone" || key === "address") next[key] ??= issue.message;
      }
      setErrors(next);
      return;
    }
    setErrors({});
    order.mutate({ data: parsed.data });
  }

  if (order.data?.ok) {
    return (
      <div className="mt-8 rounded-3xl border border-border bg-card p-8 text-center" role="status">
        <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-brand text-brand-foreground">
          <Check className="size-7" aria-hidden="true" />
        </span>
        <h3 className="mt-5 font-display text-2xl font-bold">ধন্যবাদ, {name}!</h3>
        <p className="mt-2 text-muted-foreground">
          আপনার অর্ডারটি আমরা পেয়েছি। মোট ৳{toBnDigits(total)} — পণ্য হাতে পেয়ে পরিশোধ করবেন।
        </p>
      </div>
    );
  }

  const failed = order.isError || order.data?.ok === false;

  return (
    <form onSubmit={onSubmit} noValidate className="mt-8 space-y-5">
      <div className="space-y-2">
        <Label htmlFor="name">আপনার নাম</Label>
        <Input
          id="name"
          autoComplete="name"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setErrors((prev) => ({ ...prev, name: undefined }));
          }}
          aria-invalid={Boolean(errors.name)}
          className="h-12 bg-card text-base"
        />
        {errors.name && <p className="text-sm text-destructive">{errors.name}</p>}
      </div>
      <div className="space-y-2">
        <Label htmlFor="phone">মোবাইল নম্বর</Label>
        <Input
          id="phone"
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
          className="h-12 bg-card text-base"
        />
        {errors.phone && <p className="text-sm text-destructive">{errors.phone}</p>}
      </div>
      <div className="space-y-2">
        <Label htmlFor="address">সম্পূর্ণ ঠিকানা</Label>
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
          className="bg-card text-base"
        />
        {errors.address && <p className="text-sm text-destructive">{errors.address}</p>}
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

      <div className="flex items-center justify-between rounded-2xl border border-border bg-card p-4">
        <div>
          <p className="font-semibold">কয়টি বক্স?</p>
          <p className="text-sm text-muted-foreground">
            প্রতি বক্স ৳{toBnDigits(COMBO_PRICE_TAKA)}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="rounded-full"
            aria-label="একটি কমান"
            disabled={quantity <= 1}
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
          >
            <Minus aria-hidden="true" />
          </Button>
          <span className="w-6 text-center text-lg font-semibold" aria-live="polite">
            {toBnDigits(quantity)}
          </span>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="rounded-full"
            aria-label="একটি বাড়ান"
            disabled={quantity >= MAX_QUANTITY}
            onClick={() => setQuantity((q) => Math.min(MAX_QUANTITY, q + 1))}
          >
            <Plus aria-hidden="true" />
          </Button>
        </div>
      </div>

      <dl className="space-y-2 border-t border-border pt-5">
        <div className="flex justify-between text-muted-foreground">
          <dt>ডেলিভারি চার্জ</dt>
          <dd>ফ্রি</dd>
        </div>
        <div className="flex justify-between text-xl font-bold">
          <dt>মোট</dt>
          <dd data-testid="order-total">৳{toBnDigits(total)}</dd>
        </div>
      </dl>

      {failed && (
        <p className="text-sm text-destructive" role="alert">
          অর্ডারটি পাঠানো যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।
        </p>
      )}

      <Button
        type="submit"
        size="lg"
        disabled={order.isPending}
        className="h-14 w-full rounded-full bg-brand text-lg font-semibold text-brand-foreground hover:bg-brand/90"
      >
        {order.isPending ? "পাঠানো হচ্ছে…" : "অর্ডার কনফার্ম করুন"}
      </Button>
    </form>
  );
}
