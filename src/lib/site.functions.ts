import { queryOptions } from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";

import { DEFAULT_SETTINGS, type SiteSettings } from "./site";
import { readSiteSettings } from "./site.server";

export const getSiteSettings = createServerFn({ method: "GET" }).handler(
  async (): Promise<SiteSettings> => {
    try {
      return await readSiteSettings();
    } catch (error) {
      console.error(error);
      return DEFAULT_SETTINGS;
    }
  },
);

export const siteSettingsQuery = queryOptions({
  queryKey: ["site-settings"],
  queryFn: () => getSiteSettings(),
});
