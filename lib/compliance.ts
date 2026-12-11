// Registration, licence and compliance checklist (Administration >
// Compliance checklist). Nothing here says the company HOLDS a licence:
// management records the real status, reference number and expiry of each
// item after checking it. Requirements change - confirm each one with the
// authority or a lawyer / accountant.

export type ComplianceItem = {
  id: string;
  title: string;
  authority: string;
  when: string; // when it applies
  steps: string[];
};

export type ComplianceGroup = { title: string; items: ComplianceItem[] };

export const COMPLIANCE_GROUPS: ComplianceGroup[] = [
  {
    title: "Company",
    items: [
      {
        id: "company-registration",
        title: "Company registration (Gazellekey International (Pvt) Ltd)",
        authority: "Department of the Registrar of Companies (eROC)",
        when: "Always",
        steps: [
          "Keep the certificate of incorporation (PV number), Form 1 / Form 20 (directors) and articles on file.",
          "File the annual return every year and keep directors' and shareholders' details up to date.",
          "Once verified, the registration number may be shown in the website footer and on invoices.",
        ],
      },
      {
        id: "trade-licence",
        title: "Local trade licence for the office",
        authority: "Municipal Council / Pradeshiya Sabha of the office area",
        when: "For each office / branch",
        steps: ["Obtain and renew the yearly trade licence for each business address.", "Display it at the office."],
      },
      {
        id: "business-insurance",
        title: "Business insurance (professional indemnity / errors and omissions, public liability)",
        authority: "Insurance company",
        when: "Recommended",
        steps: ["Cover claims from booking errors and advice; some airlines, IATA and SLTDA may ask for proof of insurance or a bank guarantee."],
      },
    ],
  },
  {
    title: "Travel agency",
    items: [
      {
        id: "sltda",
        title: "SLTDA registration as a travel agent / tour operator",
        authority: "Sri Lanka Tourism Development Authority (Tourism Act No. 38 of 2005)",
        when: "Where applicable - required for travel agents and tour operators serving tourists in Sri Lanka (inbound tours, local packages)",
        steps: [
          "Check with SLTDA which category applies to Gazellekey's services (travel agent, tour operator / DMC).",
          "Apply with company documents, office details, staff qualifications and any required bank guarantee.",
          "Renew every year. Show the SLTDA registration number on the website only after it is issued.",
          "Check whether the Tourism Development Levy applies.",
        ],
      },
      {
        id: "iata",
        title: "IATA accreditation (to issue air tickets directly)",
        authority: "International Air Transport Association (BSP Sri Lanka)",
        when: "Where applicable - only if Gazellekey issues tickets in its own name. Otherwise tickets are issued through an IATA-accredited consolidator",
        steps: [
          "Decide: own IATA accreditation (financial criteria, bank guarantee, qualified ticketing staff) or a consolidator agreement.",
          "If using a consolidator, keep the signed agreement and its credit / payment terms on file.",
          "Never display the IATA logo or say 'IATA accredited' unless accreditation is granted.",
        ],
      },
      {
        id: "airline-agreements",
        title: "Airline, GSA and consolidator agreements",
        authority: "Airlines / General Sales Agents / consolidators",
        when: "For air ticketing",
        steps: ["Keep signed agreements, commission and service-fee terms, and refund / ADM (debit memo) procedures."],
      },
      {
        id: "hotel-agreements",
        title: "Hotel, DMC and tour supplier agreements",
        authority: "Hotels, destination management companies, transport and guide providers",
        when: "For hotel bookings and tour packages",
        steps: [
          "Keep contracts with rates, cancellation deadlines, no-show and payment terms.",
          "Make sure customer-facing cancellation terms are never more generous than the supplier's terms.",
        ],
      },
      {
        id: "slbfe",
        title: "SLBFE licence for foreign employment (overseas jobs)",
        authority: "Sri Lanka Bureau of Foreign Employment (Act No. 21 of 1985)",
        when: "Where applicable - required to recruit or place Sri Lankan workers in jobs abroad",
        steps: [
          "Confirm with SLBFE whether the job application service needs a foreign employment agency licence.",
          "If licensed, show the licence number on job adverts as SLBFE requires; if not, work only with licensed agencies and say so.",
          "Make sure workers register with SLBFE before departure.",
        ],
      },
      {
        id: "insurance-agent",
        title: "Authorisation to sell travel insurance",
        authority: "Insurance Regulatory Commission of Sri Lanka (IRCSL) / the insurer",
        when: "Where applicable - if Gazellekey sells or arranges insurance policies",
        steps: ["Sell only as an appointed agent / broker of a licensed insurer, with the insurer's written agreement."],
      },
    ],
  },
  {
    title: "Payments and tax",
    items: [
      {
        id: "payment-gateway",
        title: "Payment gateway approval (PayHere, Stripe)",
        authority: "PayHere / Stripe / the acquiring bank",
        when: "For card payments on the website",
        steps: [
          "Submit business registration, bank details and website review. Gateways check that Terms, Privacy, Refund and Cancellation policies are published (done: /policies).",
          "Switch from test (sandbox) to live keys only after approval.",
          "Keep the merchant agreement and settlement bank details on file.",
        ],
      },
      {
        id: "tax-registration",
        title: "Tax registration (TIN), VAT and SSCL",
        authority: "Inland Revenue Department (IRD)",
        when: "Always (TIN); VAT / SSCL above the turnover thresholds",
        steps: [
          "Register for a Taxpayer Identification Number.",
          "Check with the accountant whether VAT and Social Security Contribution Levy registration is needed, and how service fees and commissions are taxed.",
          "Issue proper invoices / receipts and keep records for at least 7 years.",
        ],
      },
      {
        id: "exchange-control",
        title: "Foreign currency payments",
        authority: "Central Bank of Sri Lanka - Department of Foreign Exchange / the company's bank",
        when: "When customers pay, or suppliers are paid, in foreign currency",
        steps: ["Follow the bank's and Foreign Exchange Act rules for receiving and remitting foreign currency."],
      },
    ],
  },
  {
    title: "Data protection and consumers",
    items: [
      {
        id: "pdpa",
        title: "Personal Data Protection Act No. 9 of 2022",
        authority: "Data Protection Authority of Sri Lanka",
        when: "Always (provisions come into force in stages)",
        steps: [
          "Privacy Policy, Cookie Policy and Customer Data Protection Policy published (done: /policies).",
          "Appoint a Data Protection Officer if the Act requires it, and publish the contact.",
          "Keep a record of the personal data held, the retention periods, and a breach response plan.",
          "Have contracts with service providers that process customer data (hosting, email, SMS).",
        ],
      },
      {
        id: "consumer-affairs",
        title: "Consumer protection",
        authority: "Consumer Affairs Authority (Act No. 9 of 2003)",
        when: "Always",
        steps: ["Show prices clearly, honour advertised offers, and handle complaints as in the Complaints and Dispute Resolution Policy."],
      },
      {
        id: "legal-review",
        title: "Professional legal review of the website policies",
        authority: "Sri Lankan Attorney-at-Law",
        when: "Before relying on the policies",
        steps: [
          "Send the 14 policies (Website > Policies & terms; print / save each as PDF) to a lawyer.",
          "Apply the lawyer's changes, publish them as a new version, and tick 'Reviewed by a lawyer'.",
        ],
      },
    ],
  },
  {
    title: "Other divisions",
    items: [
      {
        id: "ngja",
        title: "Gem and jewellery dealer licence",
        authority: "National Gem and Jewellery Authority",
        when: "Where applicable - for buying, selling, mining or exporting gems and jewellery",
        steps: ["Obtain the licence for each activity (dealing, mining, export) and renew it on time."],
      },
      {
        id: "import-export",
        title: "Import / export registration",
        authority: "Sri Lanka Customs, Department of Imports and Exports Control, Export Development Board",
        when: "Where applicable - for import, export and vehicle import business",
        steps: ["Register with Customs (TIN-based), obtain import / export licences for controlled goods, and register with EDB as an exporter if needed."],
      },
      {
        id: "fertilizer",
        title: "Fertilizer registration",
        authority: "National Fertilizer Secretariat",
        when: "Where applicable - for importing or selling fertilizer",
        steps: ["Register each fertilizer product and the business as a dealer / importer as required."],
      },
    ],
  },
];

export const COMPLIANCE_STATUSES = [
  { value: "NOT_STARTED", label: "Not started", tone: "bg-slate-100 text-slate-700" },
  { value: "IN_PROGRESS", label: "In progress", tone: "bg-amber-100 text-amber-800" },
  { value: "DONE", label: "Done / held", tone: "bg-green-100 text-green-800" },
  { value: "NOT_APPLICABLE", label: "Not applicable", tone: "bg-slate-200 text-slate-600" },
] as const;

export type ComplianceRecord = { status: string; reference?: string; expiry?: string; notes?: string; updatedAt?: string };
export const COMPLIANCE_KEY = "admin.compliance-checklist";
