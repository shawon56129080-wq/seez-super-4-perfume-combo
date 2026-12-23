import { queryOptions } from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";
import { createPublicClient } from "./site.server";
export const getCatalog = createServerFn({ method: "GET" }).handler(async () => {
  const client = createPublicClient();
  const [products, categories, videos, reviews] = await Promise.all([
    client
      .from("products")
      .select("id,name,description,price_taka,image_path,category_id")
      .eq("published", true)
      .order("created_at", { ascending: false })
      .limit(100),
    client.from("categories").select("id,name").limit(100),
    client
      .from("site_videos")
      .select("id,title,file_path,thumbnail_path")
      .eq("published", true)
      .order("created_at", { ascending: false })
      .limit(50),
    client
      .from("reviews")
      .select("id,kind,media_path,thumbnail_path,video_url,customer_name,caption")
      .order("created_at", { ascending: false })
      .limit(60),
  ]);
  if (products.error || categories.error || videos.error || reviews.error)
    throw new Error("পণ্যের তালিকা লোড হয়নি।");
  return {
    products: products.data,
    categories: categories.data,
    videos: videos.data,
    reviews: reviews.data,
  };
});
export const catalogQuery = queryOptions({ queryKey: ["catalog"], queryFn: () => getCatalog() });
