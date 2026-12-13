import "server-only";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { propertyProfile } from "@/lib/property";
import { createPublicSupabaseClient } from "@/lib/supabase/public-server";

export type LivePropertySettings = {
  phoneDisplay: string;
  phoneHref: string;
  email: string;
  facebookUrl: string;
  messengerUrl: string;
  depositBankName: string;
  depositAccountName: string;
  depositAccountEnding: string;
  depositQrReady: boolean;
};

const fallbackSettings: LivePropertySettings = {
  phoneDisplay: propertyProfile.phoneDisplay,
  phoneHref: propertyProfile.phoneHref,
  email: propertyProfile.email,
  facebookUrl: propertyProfile.facebookUrl,
  messengerUrl: propertyProfile.messengerUrl,
  depositBankName: propertyProfile.depositAccount.bankName,
  depositAccountName: propertyProfile.depositAccount.accountName,
  depositAccountEnding: propertyProfile.depositAccount.accountEnding,
  depositQrReady: propertyProfile.depositAccount.qrReady,
};

const fetchPropertySettingsCached = unstable_cache(
  async (): Promise<LivePropertySettings> => {
    try {
      const supabase = createPublicSupabaseClient();
      if (!supabase) return fallbackSettings;
      const { data, error } = await supabase.rpc("get_golden_bloom_property_settings");
      if (error || !Array.isArray(data) || !data[0]) return fallbackSettings;
      const row = data[0];
      return {
        phoneDisplay: (row.phone_display as string) || fallbackSettings.phoneDisplay,
        phoneHref: (row.phone_href as string) ?? fallbackSettings.phoneHref,
        email: (row.email as string) || fallbackSettings.email,
        facebookUrl: (row.facebook_url as string) ?? fallbackSettings.facebookUrl,
        messengerUrl: (row.messenger_url as string) ?? fallbackSettings.messengerUrl,
        depositBankName: (row.deposit_bank_name as string) || fallbackSettings.depositBankName,
        depositAccountName:
          (row.deposit_account_name as string) || fallbackSettings.depositAccountName,
        depositAccountEnding:
          (row.deposit_account_ending as string) || fallbackSettings.depositAccountEnding,
        depositQrReady: Boolean(row.deposit_qr_ready),
      };
    } catch {
      return fallbackSettings;
    }
  },
  ["golden-bloom-property-settings"],
  { revalidate: 60, tags: ["property-settings"] },
);

export const getLivePropertySettings = cache(async (): Promise<LivePropertySettings> => {
  return fetchPropertySettingsCached();
});
