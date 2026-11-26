"use client";

import { useEffect, useState } from "react";
import { getSiteData, type SiteData } from "@/lib/data";

const EMPTY_SITE_DATA: SiteData = {
  shrines: [],
  deities: [],
  figures: [],
  lineages: [],
  benefits: [],
  discoveryGroups: [],
  source: "fallback",
  deitiesUnavailable: true,
  figuresUnavailable: true,
};

export function useClientSiteData() {
  const [siteData, setSiteData] = useState<SiteData>(EMPTY_SITE_DATA);
  const [isLoading, setIsLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    const timeout = window.setTimeout(() => {
      if (active) {
        active = false;
        setSiteData(EMPTY_SITE_DATA);
        setIsLoading(false);
      }
    }, 30000);
    getSiteData()
      .then((data) => {
        if (active) setSiteData(data);
      })
      .catch(() => {
        if (active) setSiteData(EMPTY_SITE_DATA);
      })
      .finally(() => {
        window.clearTimeout(timeout);
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
      window.clearTimeout(timeout);
    };
  }, [attempt]);

  return { ...siteData, isLoading, retry: () => { setIsLoading(true); setAttempt((value) => value + 1); } };
}
