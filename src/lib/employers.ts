import { companySlug } from "@/lib/jobs";

/**
 * Short profiles Akazi writes about employers, shown on their company pages. A company page is offered to search
 * engines only when it has a profile here, since a bare list of another employer's openings adds nothing of ours.
 * Keep each one factual and checkable, and update `reviewed` whenever someone checks it again.
 */
export type EmployerProfile = {
  /** Every name the employer appears under in listings. The first is the main one. */
  names: string[];
  about: string;
  /** What kind of roles they post and how to apply. */
  hiring: string;
  reviewed: string;
};

const PROFILES: EmployerProfile[] = [
  {
    names: ["Canonical"],
    about:
      "Canonical is the software company behind Ubuntu, one of the most widely used Linux operating systems, and sells support and services around it to businesses. It has worked mostly remotely since its early days, with staff in many countries.",
    hiring:
      "Most of its roles are remote and open to people in many countries, in engineering, support, sales and operations. Applications go through Canonical's own careers site, and its selection is known for written questions early on, so set aside time for them.",
    reviewed: "2026-12-15",
  },
  {
    names: ["micro1"],
    about:
      "micro1 recruits engineers and subject experts for contract work with technology companies, much of it on projects that build and test AI systems.",
    hiring:
      "Its openings are remote contract roles, often paid by the hour and open to people in many countries. Read each one for the hours, the expected length of the contract, and how payment works before you apply.",
    reviewed: "2026-12-15",
  },
  {
    names: ["Supabase"],
    about:
      "Supabase builds an open-source backend platform for developers, based on the Postgres database, and works as a fully remote company.",
    hiring:
      "Its roles are remote, mostly in engineering, developer relations and support, and many are open across regions. Applications go through its jobs board.",
    reviewed: "2026-12-15",
  },
  {
    names: ["PostHog"],
    about: "PostHog makes open-source product analytics tools that help software teams see how people use their products. It is a fully remote company.",
    hiring: "Its roles are remote, mostly engineering and product, and its handbook explains in detail how it hires.",
    reviewed: "2026-12-15",
  },
  {
    names: ["GitLab"],
    about: "GitLab makes a platform that software teams use to store code, test it and ship it. It has been an all-remote company from the start.",
    hiring: "Its roles are remote. Check each advert's location line, since some are limited to certain countries.",
    reviewed: "2026-12-15",
  },
  {
    names: ["WASAC", "Water and Sanitation Corporations Group Ltd (Wasac)", "Water and Sanitation Corporation (WASAC)"],
    about:
      "WASAC, the Water and Sanitation Corporation, is Rwanda's public utility for water supply and sanitation, serving towns and districts across the country.",
    hiring:
      "It recruits engineers, technicians, finance and customer-service staff, often several posts at once. Read each advert for where the post is based, since many are outside Kigali.",
    reviewed: "2026-12-15",
  },
  {
    names: ["African Leadership University"],
    about:
      "African Leadership University (ALU) is a university with a campus in Kigali, offering degrees built around leadership and real-world projects.",
    hiring: "It hires faculty, learning and student-support staff and operations roles, many based at the Kigali campus. Applications go through its careers board.",
    reviewed: "2026-12-15",
  },
  {
    names: ["ALX Africa"],
    about: "ALX runs technology and professional training programmes for young people across Africa, and is linked to African Leadership University.",
    hiring: "It hires programme, learning, community and operations staff, some remote across Africa and some in its hubs.",
    reviewed: "2026-12-15",
  },
  {
    names: ["Zipline"],
    about:
      "Zipline delivers medical supplies such as blood and vaccines by drone. Rwanda was the first country where it began national deliveries, in 2016.",
    hiring: "In Rwanda it hires flight operations, engineering, logistics and health partnership roles at its distribution centres. Applications go through its careers board.",
    reviewed: "2026-12-15",
  },
  {
    names: ["One Acre Fund", "One Acre Fund Rwanda"],
    about:
      "One Acre Fund is a non-profit that supplies smallholder farmers with seed and fertiliser on credit, plus training. In Rwanda it works under the name Tubura and is one of the country's larger employers in agriculture.",
    hiring:
      "It hires field officers, agronomists, data, finance and operations staff, many outside Kigali. It also runs fellowships for graduates. Applications go through its careers board.",
    reviewed: "2026-12-15",
  },
  {
    names: ["M-KOPA"],
    about: "M-KOPA sells phones, solar systems and other products to customers who pay in small instalments, and offers related financial services, in several African countries.",
    hiring: "It posts engineering, data, credit, sales and operations roles. Check each advert's location, since many are based in Kenya or other markets.",
    reviewed: "2026-12-15",
  },
  {
    names: ["IDinsight"],
    about: "IDinsight is a research and advisory organisation that helps governments and development groups use data and evidence to decide what works.",
    hiring: "It hires economists, researchers, data scientists and field managers. Roles may be tied to an office or region, so read the location line.",
    reviewed: "2026-12-15",
  },
  {
    names: ["Laterite"],
    about:
      "Laterite is a data, research and analytics firm working on development and social-impact projects. It was founded in Kigali in 2010, where it is still headquartered, and now has offices across East and West Africa.",
    hiring: "It hires researchers, data analysts and field staff for survey projects.",
    reviewed: "2026-12-16",
  },
  {
    names: ["RSSB"],
    about:
      "RSSB, the Rwanda Social Security Board, runs the country's pension and occupational hazards schemes and its public medical insurance, including community-based health insurance (Mutuelle de santé).",
    hiring: "It recruits finance, actuarial, IT, legal and customer-service staff. Vacancies are published on its own careers page.",
    reviewed: "2026-12-15",
  },
  {
    names: ["RwandAir", "RwandAir Limited"],
    about: "RwandAir is Rwanda's national airline, flying from Kigali International Airport to destinations in Africa, Europe, the Middle East and Asia.",
    hiring: "It recruits cabin crew, engineers, pilots, and commercial and ground staff through its own recruitment portal.",
    reviewed: "2026-12-15",
  },
  {
    names: ["MTN Rwanda"],
    about: "MTN Rwanda is one of the country's mobile networks, offering calls, data and the MoMo mobile money service.",
    hiring: "It hires in technology, sales, finance, customer service and mobile money. Vacancies appear on MTN's careers site.",
    reviewed: "2026-12-15",
  },
  {
    names: ["Airtel Rwanda"],
    about: "Airtel Rwanda is a mobile network operator offering calls, data and Airtel Money, part of Airtel Africa.",
    hiring: "It posts technology, sales and customer-service roles on Airtel Africa's careers board.",
    reviewed: "2026-12-15",
  },
  {
    names: ["Irembo"],
    about: "Irembo builds and runs IremboGov, the platform people in Rwanda use to apply for and pay for government services online.",
    hiring: "It hires software engineers, product, customer-support and operations staff, mostly in Kigali.",
    reviewed: "2026-12-15",
  },
  {
    names: ["Directorate General of Immigration and Emigration"],
    about: "The Directorate General of Immigration and Emigration issues Rwandan passports and visas and manages the country's borders.",
    hiring: "It publishes its own vacancies on its careers site, often several posts with one deadline.",
    reviewed: "2026-12-15",
  },
  {
    names: ["Partners In Health/Inshuti Mu Buzima (PIH)"],
    about:
      "Partners In Health, known in Rwanda as Inshuti Mu Buzima, is a health organisation that works with the Ministry of Health to support hospitals and health centres, especially in rural districts.",
    hiring: "It hires clinical, programme, finance and support staff, often at district level.",
    reviewed: "2026-12-15",
  },
  {
    names: ["Ministry of Education"],
    about: "The Ministry of Education sets policy for schools, technical training and higher education in Rwanda.",
    hiring: "Its vacancies, like other public service posts, go through the MIFOTRA e-recruitment portal.",
    reviewed: "2026-12-15",
  },
  {
    names: ["University Teaching Hospital of Butare"],
    about: "The University Teaching Hospital of Butare (CHUB) in Huye is one of Rwanda's referral hospitals and trains medical students.",
    hiring: "Its vacancies, like other public service posts, go through the MIFOTRA e-recruitment portal.",
    reviewed: "2026-12-15",
  },
  {
    names: ["Equity Bank Rwanda"],
    about: "Equity Bank Rwanda is a commercial bank, part of the Kenya-based Equity Group, serving individuals and businesses across the country.",
    hiring: "It hires in branches, credit, operations and technology.",
    reviewed: "2026-12-15",
  },
  {
    names: ["Access Bank", "Access Bank Rwanda"],
    about: "Access Bank Rwanda is a commercial bank and part of the Nigeria-based Access Bank group.",
    hiring: "It hires in branches, credit, operations and technology.",
    reviewed: "2026-12-15",
  },
  {
    names: ["GIZ Rwanda"],
    about: "GIZ is Germany's development cooperation agency, running programmes in Rwanda with the government on areas such as skills, energy and governance.",
    hiring: "It hires programme, technical and administrative staff, usually tied to a specific project.",
    reviewed: "2026-12-15",
  },
  {
    names: ["Save the Children International"],
    about: "Save the Children is an international organisation working on children's health, education and protection, with programmes in Rwanda.",
    hiring: "It hires programme, finance and operations staff, often for project-based contracts.",
    reviewed: "2026-12-15",
  },
  {
    names: ["Four Points by Sheraton"],
    about: "Four Points by Sheraton is a Marriott hotel brand, with a hotel in Kigali.",
    hiring: "It hires front-office, food and beverage, kitchen, housekeeping and sales staff.",
    reviewed: "2026-12-15",
  },
  {
    names: ["Marriott International"],
    about: "Marriott International is a global hotel company, with hotels in Kigali.",
    hiring: "It hires across hotel operations, from front desk and kitchens to sales and finance.",
    reviewed: "2026-12-15",
  },
  {
    names: ["DP World"],
    about: "DP World is a global ports and logistics company. In Rwanda it runs the Kigali Logistics Platform, a dry port and warehouse hub.",
    hiring: "It hires logistics, warehouse, customs and commercial staff.",
    reviewed: "2026-12-15",
  },
  {
    names: ["SPIRO"],
    about: "Spiro makes electric motorcycles and runs battery-swap stations for moto drivers in several African countries, including Rwanda.",
    hiring: "It hires operations, sales, technicians and station staff.",
    reviewed: "2026-12-15",
  },
  {
    names: ["Ampersand"],
    about: "Ampersand makes electric motorcycles and runs battery-swap stations for moto drivers, starting in Kigali.",
    hiring: "It hires engineers, technicians, operations and sales staff.",
    reviewed: "2026-12-15",
  },
  {
    names: ["ICPAR Rwanda"],
    about: "ICPAR, the Institute of Certified Public Accountants of Rwanda, is the professional body for accountants in Rwanda and runs the CPA qualification.",
    hiring: "It hires a small number of education, membership and administrative staff.",
    reviewed: "2026-12-15",
  },
];

const BY_SLUG = new Map<string, EmployerProfile>();
for (const profile of PROFILES) for (const name of profile.names) BY_SLUG.set(companySlug(name), profile);

export function employerProfile(slugOrName: string) {
  return BY_SLUG.get(slugOrName) ?? BY_SLUG.get(companySlug(slugOrName)) ?? null;
}

/** Whether this page is the employer's main one. Pages under its other names show the profile but stay out of search. */
export function isMainProfilePage(slug: string) {
  const profile = employerProfile(slug);
  return Boolean(profile && companySlug(profile.names[0]) === slug);
}
