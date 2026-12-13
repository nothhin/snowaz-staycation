import { formatPhpMinor, type SnowazPrices } from "@casa-marga/shared/pricing";

export function FaqAccordion({ prices }: { prices: SnowazPrices }) {
  const items = [
    {
      q: "How does the refundable security deposit work?",
      a: `A ${formatPhpMinor(prices.refundable_security_deposit)} refundable security deposit holds and confirms your dates. It is separate from the accommodation total and returned after checkout once the unit passes inspection under house rules.`,
    },
    {
      q: "What are the check-in and check-out times?",
      a: `Standard check-in is 2:00 PM and check-out is 11:00 AM. Early check-in (${formatPhpMinor(prices.early_checkin_hourly_rate)}/hr) or late checkout (${formatPhpMinor(prices.late_checkout_hourly_rate)}/hr, up to 3 hours) may be arranged depending on turnover availability.`,
    },
    {
      q: "Is overnight parking available at Urban Deca Homes Banilad?",
      a: `Yes — optional overnight parking can be added during booking at ${formatPhpMinor(prices.car_parking_nightly_rate)}/night for a car or ${formatPhpMinor(prices.motorcycle_parking_nightly_rate)}/night for a motorcycle.`,
    },
    {
      q: "How many guests can stay in the condo?",
      a: `Up to 6 guests maximum. Your booking includes the whole 2-bedroom unit at ${formatPhpMinor(prices.both_bedrooms_nightly_rate)}/night for up to 5 guests, with 1 allowed excess guest (6th pax) at +${formatPhpMinor(prices.additional_guest_nightly_rate)}/night.`,
    },
    {
      q: "When do I pay the remaining accommodation balance?",
      a: "The remaining accommodation balance is settled upon check-in via cash, bank transfer, or e-wallet. You can also pay in advance if you prefer.",
    },
  ];

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a,
      },
    })),
  };

  return (
    <section className="gb-faq-section" id="faq" aria-label="Frequently asked questions">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(faqJsonLd).replaceAll("<", "\\u003c"),
        }}
      />
      <div className="snow-heading">
        <p className="eyebrow">Good to know</p>
        <h2>Frequently asked questions.</h2>
      </div>
      <div className="gb-faq-list">
        {items.map((item) => (
          <details key={item.q} className="gb-faq-item">
            <summary>{item.q}</summary>
            <p>{item.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
