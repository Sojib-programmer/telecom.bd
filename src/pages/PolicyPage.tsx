import { PublicLayout } from "@/components/PublicLayout";
import { Seo } from "@/components/Seo";
import { SITE, supportWaLink, SUPPORT_WHATSAPP_IS_PLACEHOLDER } from "@/config/site";

type Section = { h: string; p: string[] };

const PAGES: Record<
  string,
  { title: string; seoTitle: string; description: string; path: string; updated: string; sections: Section[] }
> = {
  returns: {
    title: "Return & Refund Policy",
    seoTitle: "Return & Refund Policy — Telecom.bd",
    description:
      "Warranty, if any, is provided by the seller as stated in the listing. Telecom.bd does not provide warranty.",
    path: "/policies/returns",
    updated: "10 December 2026",
    sections: [
      {
        h: "Check before you pay",
        p: [
          "All orders are cash on delivery. You may open the package and inspect the parts in front of the courier before paying. If the item is visibly wrong, broken or missing, refuse the delivery and pay nothing.",
        ],
      },
      {
        h: "Warranty",
        p: [
          "Warranty, if any, is provided by the seller as stated in the listing. Telecom.bd does not provide warranty.",
          "Before ordering, check the listing description for any warranty the seller offers, including its duration and conditions. If the listing does not state a warranty, do not assume one applies.",
        ],
      },
      {
        h: "Product grades",
        p: [
          "Original: genuine manufacturer part, with evidence where available. OEM: the seller must state the basis for the claim in the listing; OEM is not an unrestricted authenticity guarantee. High Copy: quality aftermarket alternative, not original. Copy: non-original aftermarket alternative. Check the grade on every listing before ordering.",
        ],
      },
      {
        h: "Dispute framework",
        p: [
          "Raise a dispute with your order number and photos/video for: incorrect model compatibility, dead-on-arrival component, wrong product grade, missing accessories, product differing from photographs, or seller non-response. Contact the seller first; if unresolved, email support with the evidence and we mediate with the seller and record the outcome. Installation damage is assessed separately from a part that was faulty before installation — do not install a part you believe is wrong or damaged; report it first.",
          "Telecom.bd does not promise a platform-funded replacement or refund. Resolution follows the seller terms stated in the listing, the inspection-before-payment right above, and mediation outcome. A seller who repeatedly mislabels grade or ignores disputes can be suspended.",
        ],
      },
      {
        h: "Verification labels",
        p: [
          "Identity checked means owner NID was reviewed. Business documents checked means trade licence was reviewed. Product documentation checked and physical inventory inspected are separate labels shown only if that check was actually done. Seller verification does not mean every product was inspected or is genuine.",
        ],
      },
      {
        h: "If there is a problem",
        p: [
          "Contact the seller first with your order number and photos or video of the problem. Any return, replacement or refund depends on the warranty or terms the seller stated in the listing.",
          `If you cannot reach the seller, email ${SITE.supportEmail} with your order number and we will help you contact them. Telecom.bd does not promise a replacement or refund from the platform.`,
        ],
      },
    ],
  },
  shipping: {
    title: "Shipping & Delivery",
    seoTitle: "Shipping & Delivery — Telecom.bd",
    description:
      "Delivery times, shipping charges and courier coverage for mobile phone repair parts ordered on Telecom.bd across Bangladesh.",
    path: "/policies/shipping",
    updated: "6 August 2026",
    sections: [
      {
        h: "Coverage",
        p: ["Live orders are planned for nationwide courier delivery through Pathao, subject to Telecom.bd store approval. The courier and dispatch terms are confirmed before dispatch; sample listings cannot be ordered."],
      },
      {
        h: "Delivery time",
        p: [
          "Inside Dhaka: 1–2 working days. Outside Dhaka: 2–4 working days. Orders confirmed after 5pm are dispatched the next working day. Fridays and public holidays are not counted.",
        ],
      },
      {
        h: "Shipping charge",
        p: [
          "A flat ৳80 shipping charge applies to orders under ৳3,000. Orders of ৳3,000 or more ship free. The charge is shown on the checkout summary before you place the order.",
        ],
      },
      {
        h: "Multiple sellers, one order",
        p: [
          "An order may contain items from more than one seller. Each seller dispatches their own items, so a multi-seller order can arrive in separate parcels on different days. Each parcel shows its own packed, shipped and delivered status on your order page. The ৳3,000 free-shipping threshold applies to the whole cart total at checkout, not per seller or per parcel: one shipping fee per checkout (৳80 under ৳3,000, free at ৳3,000 or more).",
        ],
      },
      {
        h: "Failed delivery",
        p: [
          "If delivery is refused or cannot be completed, the parcel is returned and the order is cancelled. Who bears return courier cost is not decided yet and is confirmed before dispatch. Repeated unjustified refusals may lead to account restrictions.",
        ],
      },
    ],
  },
  terms: {
    title: "Terms of Service",
    seoTitle: "Terms of Service — Telecom.bd",
    description:
      "The terms governing use of the Telecom.bd marketplace for buyers and sellers of mobile phone repair parts in Bangladesh.",
    path: "/policies/terms",
    updated: "6 August 2026",
    sections: [
      {
        h: "Who we are",
        p: [
          "Telecom.bd is operated by Marketsync Global Ltd., a private limited company incorporated under the Companies Act, 1994 (Act XVIII of 1994), Reg. No. RAJC-2483/2025, registered at Kashidanga City Gate, Rajpara, Rajshahi-6201, Bangladesh.",
        ],
      },
      {
        h: "Our role",
        p: [
          "Telecom.bd is a marketplace. Products are listed, priced, stocked and dispatched by independent sellers. The contract of sale for each item is between you and that seller. We operate the platform, check seller identity/business documents before a verified badge (product/inventory labels only if actually checked), mediate disputes and collect a commission on completed sales.",
        ],
      },
      {
        h: "Accounts",
        p: [
          "You must provide accurate contact details and a working Bangladeshi mobile number. You are responsible for activity on your account. Accounts used for fraudulent orders, fake claims or repeated delivery refusals may be suspended.",
        ],
      },
      {
        h: "Seller obligations",
        p: [
          "Sellers must list genuine stock with accurate grades — Original (genuine manufacturer part, evidence where available), OEM (basis stated in listing, not an unrestricted authenticity guarantee), High Copy (quality aftermarket, not original), Copy (non-original aftermarket) — honour listed prices and dispatch within 2 working days of an order. Commission is on completed sales only (normal 10%, urgent 15%, emergency 20%), invoiced monthly. Planned COD model, pending Pathao store approval: Pathao InstaPay remits to Telecom.bd, then Telecom.bd pays the seller minus commission; exact remittance timing, courier charges, refused-order handling and return-cost bearer are not final yet and are confirmed in writing before first dispatch. Misrepresenting grade is grounds for removal.",
        ],
      },
      {
        h: "Pricing and payment",
        p: [
          "Prices are in Bangladeshi Taka and include no VAT surcharge at checkout unless stated on the listing. Payment is cash on delivery only at this time. Prices may change without notice, but the price shown when you place an order is the price you pay.",
        ],
      },
      {
        h: "Liability",
        p: [
          "Our liability for any order is limited to the amount paid for that order. We are not liable for loss of business, device damage caused by incorrect installation, or delays caused by couriers or force majeure.",
        ],
      },
      {
        h: "Governing law",
        p: ["These terms are governed by the laws of Bangladesh, with courts in Rajshahi having jurisdiction."],
      },
    ],
  },
  privacy: {
    title: "Privacy Policy",
    seoTitle: "Privacy Policy — Telecom.bd",
    description:
      "What personal data Telecom.bd collects, why we collect it, who we share it with and how long we keep it.",
    path: "/policies/privacy",
    updated: "6 August 2026",
    sections: [
      {
        h: "What we collect",
        p: [
          "Account data: name, email, mobile number. Order data: shipping address, phone number, items ordered, order notes. Seller data: business name, trade licence and identity documents used for verification. Technical data: device and browser information needed to keep the service secure.",
        ],
      },
      {
        h: "Why we collect it",
        p: [
          "To create your account, process and deliver orders, let sellers and couriers reach you about a delivery, prevent fraud, and meet legal and tax record-keeping obligations.",
        ],
      },
      {
        h: "Who we share it with",
        p: [
          "The seller fulfilling your order receives your name, delivery address and phone number — this is required to ship to you. Couriers receive the same delivery details. We do not sell personal data or share it for third-party advertising.",
        ],
      },
      {
        h: "How long we keep it",
        p: [
          "Order and invoice records are retained for 6 years to satisfy accounting and tax requirements. Account data is deleted on request unless it is attached to those records.",
        ],
      },
      {
        h: "Your rights",
        p: [
          `You can request a copy of your data, correction of wrong data, or deletion of your account by emailing ${SITE.supportEmail}. We respond within 30 days.`,
        ],
      },
      {
        h: "Cookies",
        p: [
          "We use only the storage needed to keep you signed in and to hold your cart. We do not run third-party advertising or cross-site tracking cookies.",
        ],
      },
    ],
  },
};

export default function PolicyPage({ slug }: { slug: keyof typeof PAGES }) {
  const page = PAGES[slug];

  return (
    <PublicLayout>
      <Seo title={page.seoTitle} description={page.description} path={page.path} />
      <section className="container max-w-3xl py-12 md:py-16">
        <h1 className="font-display text-3xl font-bold md:text-4xl">{page.title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">Last updated {page.updated}</p>

        <div className="mt-10 space-y-8">
          {page.sections.map((s) => (
            <div key={s.h}>
              <h2 className="font-display text-xl font-semibold">{s.h}</h2>
              {s.p.map((para, i) => (
                <p key={i} className="mt-3 text-sm leading-relaxed text-muted-foreground">
                  {para}
                </p>
              ))}
            </div>
          ))}
        </div>

        <div className="mt-12 rounded-lg border border-border bg-secondary/20 p-5 text-sm">
          <p className="font-medium">Questions about this policy?</p>
          <p className="mt-1 text-muted-foreground">
            Email{" "}
            <a href={`mailto:${SITE.supportEmail}`} className="text-primary underline">
              {SITE.supportEmail}
            </a>
            {!SUPPORT_WHATSAPP_IS_PLACEHOLDER && (
              <>
                {" "}or{" "}
                <a
                  href={supportWaLink(`Hi Telecom.bd, I have a question about your ${page.title}.`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary underline"
                >
                  message us on WhatsApp
                </a>
              </>
            )}
            .
          </p>
        </div>
      </section>
    </PublicLayout>
  );
}
