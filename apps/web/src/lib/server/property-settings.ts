import "server-only";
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

export async function getLivePropertySettings(): Promise<LivePropertySettings> {
  const fallback: LivePropertySettings = {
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

  try {
    const supabase = createPublicSupabaseClient();
    if (!supabase) return fallback;
    const { data, error } = await supabase.rpc("get_golden_bloom_property_settings");
    if (error || !Array.isArray(data) || !data[0]) return fallback;
    const row = data[0];
    return {
      phoneDisplay: (row.phone_display as string) || fallback.phoneDisplay,
      phoneHref: (row.phone_href as string) ?? fallback.phoneHref,
      email: (row.email as string) || fallback.email,
      facebookUrl: (row.facebook_url as string) ?? fallback.facebookUrl,
      messengerUrl: (row.messenger_url as string) ?? fallback.messengerUrl,
      depositBankName: (row.deposit_bank_name as string) || fallback.depositBankName,
      depositAccountName: (row.deposit_account_name as string) || fallback.depositAccountName,
      depositAccountEnding: (row.deposit_account_ending as string) || fallback.depositAccountEnding,
      depositQrReady: Boolean(row.deposit_qr_ready),
    };
  } catch {
    return fallback;
  }
}
