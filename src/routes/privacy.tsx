import { createFileRoute, Link } from "@tanstack/react-router";
export const Route = createFileRoute("/privacy")({
  staticData: { sitemap: true },
  head: () => ({
    meta: [
      { title: "SEEZ — গোপনীয়তার নীতি" },
      { name: "description", content: "অর্ডারের তথ্য ও বিজ্ঞাপন ট্র্যাকিংয়ের ব্যবহার।" },
      { property: "og:title", content: "SEEZ গোপনীয়তার নীতি" },
      { property: "og:description", content: "আপনার তথ্য কীভাবে ব্যবহৃত হয়" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Privacy,
});
function Privacy() {
  return (
    <div className="mx-auto max-w-2xl px-5 py-16">
      <Link to="/" className="text-brand">
        ← পেজে ফিরে যান
      </Link>
      <h1 className="mt-6 text-3xl font-bold">গোপনীয়তার নীতি</h1>
      <div className="mt-8 space-y-6 leading-relaxed">
        <p>
          SEEZ আপনার নাম, মোবাইল নম্বর, ঠিকানা ও অর্ডারের তথ্য অর্ডার গ্রহণ, যোগাযোগ এবং ডেলিভারির
          জন্য সংরক্ষণ করে। অনুমোদিত অ্যাডমিন এই তথ্য দেখতে পারেন।
        </p>
        <p>
          Lovable ভিজিটের সংখ্যা ও অনুমতি অনুযায়ী ক্লিকের তথ্য মাপে। সাইট চালানোর জন্য প্রয়োজনীয়
          কুকিও থাকতে পারে।
        </p>
        <p>
          Meta ও TikTok Pixel এবং Google Tag Manager চালু থাকলে আপনার অনুমতি ও অঞ্চল অনুযায়ী
          পেজ ভিজিট সংশ্লিষ্ট প্ল্যাটফর্মে পাঠানো হয়। Tag Manager-এর মাধ্যমে চালু করা Google ট্যাগও
          একই অনুমতি মেনে চলে। সফল অর্ডারের মূল্য ও মুদ্রা শুধু Meta-কে পাঠানো হয়। এগুলো বিজ্ঞাপনের
          ফল মাপা, বিজ্ঞাপন উন্নত করা ও প্রাসঙ্গিক দর্শক চিহ্নিত করতে ব্যবহৃত হতে পারে। নাম, ফোন বা
          ঠিকানা কোনো Pixel বা Tag Manager ইভেন্টে পাঠানো হয় না।
        </p>
        <p>
          অনুমতি-প্রয়োজনীয় অঞ্চল বা অজানা অঞ্চলে বিজ্ঞাপন ট্র্যাকিং বন্ধ থাকে, যদি আপনি নিজে
          অনুমতি না দেন। ব্রাউজারের গোপনীয়তার সংকেত ও আপনার প্রত্যাখ্যান মানা হয়।
        </p>
        <p>
          প্রতিটি পেজের নিচের “কুকি সেটিংস” থেকে পছন্দ বদলাতে বা অনুমতি তুলে নিতে পারেন। সেভ করার পর
          নতুন ট্র্যাকিং বন্ধ হবে; আগে পাঠানো তথ্য ফিরিয়ে আনা হয় না।
        </p>
        <p>
          Conversions API এখনো সংযুক্ত নয়; চালু করার আগে এই নীতিতে সংশ্লিষ্ট তথ্য যোগ করা হবে।
          আপনার অর্ডারের তথ্য সম্পর্কে কোনো অনুরোধ থাকলে অর্ডার নিশ্চিত করার সময় SEEZ-কে জানান।
        </p>
      </div>
    </div>
  );
}
