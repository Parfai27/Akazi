/**
 * Akazi's own guides for job seekers in Rwanda. Each one is original writing, reviewed by the Akazi team before it
 * goes live; `reviewed` is the date someone last checked it still holds. Keep advice practical and say where a
 * reader should confirm details with the employer or the official body.
 */

export type GuideBlock =
  | { kind: "p"; text: string }
  | { kind: "h2"; text: string }
  | { kind: "ul"; items: string[] }
  | { kind: "ol"; items: string[] }
  | { kind: "tip"; text: string };

export type Guide = {
  slug: string;
  title: string;
  /** One sentence for the guides list and for search results. */
  summary: string;
  /** ISO date the guide was last checked. */
  reviewed: string;
  minutes: number;
  /** Pages on Akazi that help with what the guide covers. */
  related: { label: string; href: string }[];
  /** Official pages the guide's facts were checked against. */
  sources?: { label: string; href: string }[];
  body: GuideBlock[];
};

export const GUIDES: Guide[] = [
  {
    slug: "public-service-jobs-mifotra",
    title: "How to apply for public service jobs in Rwanda",
    summary:
      "Government vacancies go through the MIFOTRA e-recruitment portal. What to prepare, how the application and the online exam work, and what happens after you apply.",
    reviewed: "2026-12-16",
    minutes: 7,
    related: [
      { label: "Preparing for interviews and written tests", href: "/guides/interviews-and-written-tests" },
      { label: "Get alerts for roles that match your studies", href: "/alerts" },
    ],
    sources: [
      { label: "MIFOTRA e-recruitment portal: application guidelines", href: "https://recruitment.mifotra.gov.rw" },
      {
        label: "MIFOTRA: frequently asked questions on online examination in public service",
        href: "https://www.mifotra.gov.rw/news-detail/frequently-asked-questions-on-online-examination-in-public-service",
      },
      { label: "Higher Education Council: equivalence of foreign qualifications", href: "https://www.hec.gov.rw" },
    ],
    body: [
      {
        kind: "p",
        text: "Most jobs in ministries, districts and other public institutions in Rwanda are advertised and applied for online, on the e-recruitment portal run by the Ministry of Public Service and Labour (MIFOTRA) at recruitment.mifotra.gov.rw. Akazi lists the open adverts from that portal, but you always apply on the portal itself.",
      },
      { kind: "h2", text: "Before you apply: set up your profile" },
      {
        kind: "p",
        text: "Create an account on the portal with an email address and phone number you check every day: once shortlisting is done, the portal emails you your application status. Then fill in your profile once, carefully, since every application you send uses it. The portal requires higher education, languages and references before it will let you apply.",
      },
      {
        kind: "ul",
        items: [
          "Your national ID details, exactly as they appear on the card.",
          "Your qualifications, with the degree or diploma and the transcript scanned clearly. If your degree is from a university outside Rwanda, you may need an equivalence certificate from the Higher Education Council (HEC). You apply for it online through IremboGov, and it can take weeks because HEC checks with your university, so start early.",
          "Your work experience, with dates. Many adverts ask for a set number of years in a related field, and the portal compares your dates with that requirement.",
          "Any certificates the advert names, such as professional registration or a language certificate.",
          "Your references, with phone numbers and email addresses that work.",
        ],
      },
      {
        kind: "tip",
        text: "Scan documents as clear PDFs and name them plainly, such as “Degree - Bachelor of Accounting.pdf”. A blurred or cut-off scan is one of the easiest ways to be left off a shortlist.",
      },
      { kind: "h2", text: "Reading an advert" },
      {
        kind: "p",
        text: "Each advert lists the institution, the job title and grade, the number of posts, the qualifications and experience required, and the deadline. Read the qualifications line closely: public service recruitment usually checks them strictly, so a degree in a field that is not listed may not be accepted even if you have done similar work.",
      },
      {
        kind: "p",
        text: "If one institution advertises several posts at once, apply only for those you meet the requirements for. Applying for everything does not raise your chances and can make your profile look unfocused.",
      },
      { kind: "h2", text: "Applying" },
      {
        kind: "ol",
        items: [
          "Sign in, open the advert, and read the job description, job profile and skills required before you click Apply Now.",
          "Submit before the deadline. The portal closes the advert at the stated time, and late applications are not accepted.",
          "Keep a note of what you applied for and when, so you recognise the messages that follow.",
        ],
      },
      { kind: "h2", text: "What happens next" },
      {
        kind: "p",
        text: "After the deadline, applications are checked against the requirements and the portal emails each candidate their status. Shortlisted candidates sit a written exam, and those who do well in it are invited to an oral interview. The advert and the portal give the dates for each recruitment, so watch both, and your email.",
      },
      { kind: "h2", text: "The written exam" },
      {
        kind: "p",
        text: "The written part is an online, multiple-choice exam taken on a computer in a room the hiring institution prepares. Bring your national ID or passport: you show it before you sit. According to MIFOTRA it lasts two and a half hours, in three parts:",
      },
      {
        kind: "ul",
        items: [
          "30 short-answer questions in 30 minutes, on general knowledge of the public service, the institution's mandate and the job.",
          "10 analytical questions in 30 minutes, testing the technical skills the job needs.",
          "Two case studies or calculations with five questions each, in 90 minutes.",
        ],
      },
      {
        kind: "p",
        text: "You choose English, French or Kinyarwanda before you start. A timer counts down on screen, every question has one best answer, and the system marks the exam when you submit, so you see your result straight away.",
      },
      {
        kind: "tip",
        text: "Read the hiring institution's mandate and recent work before the exam: the first part asks about it. For help with the portal, MIFOTRA's support line is 9997.",
      },
      {
        kind: "p",
        text: "If you are not shortlisted, the portal usually gives the reason. Read it: a missing document or a qualification that did not match is something you can fix before the next advert.",
      },
      { kind: "h2", text: "Avoiding scams" },
      {
        kind: "p",
        text: "No one can sell you a place in a public service recruitment. Genuine adverts are on the portal and on the institution's own site, and applying is free. If someone asks for money to pass you through a test or interview, do not pay, and report it to the institution.",
      },
    ],
  },
  {
    slug: "cv-and-cover-letter",
    title: "Writing a CV and cover letter for employers in Rwanda",
    summary:
      "What employers here look for in a CV, how long it should be, and how to write a short cover letter that gets read.",
    reviewed: "2026-12-15",
    minutes: 7,
    related: [
      { label: "Internships and graduate programmes", href: "/internships" },
      { label: "Share your CV to get matching alerts", href: "/alerts" },
    ],
    body: [
      {
        kind: "p",
        text: "A recruiter often has many applications for one post and spends little time on each at first. Your CV's job is to show, quickly, that you meet the requirements in the advert. Everything below serves that.",
      },
      { kind: "h2", text: "Length and layout" },
      {
        kind: "ul",
        items: [
          "Two pages is enough for most people, and one page is fine early in your career. Senior roles may need a little more.",
          "Use a plain layout with clear headings, one font, and no photo unless the advert asks for one.",
          "Save it as a PDF named with your name, such as “Uwase Aline - CV.pdf”, so it opens the same everywhere.",
        ],
      },
      { kind: "h2", text: "What to put in, in this order" },
      {
        kind: "ol",
        items: [
          "Your name, phone number, email address and town. A date of birth, marital status or ID number is not needed.",
          "Two or three lines saying what you do and what you are looking for, written for this kind of role.",
          "Work experience, newest first: the employer, your title, the dates, and two to four lines on what you did and what came of it. Numbers help: “served about 40 clients a day”, “cut stock losses by a third”.",
          "Education: the qualification, the institution, and the year. Add your final grade if it is strong.",
          "Skills the advert asks for, such as languages, software, or a driving licence, stated plainly.",
          "Referees, or the line “available on request”. Ask your referees first, and give their current phone numbers.",
        ],
      },
      {
        kind: "tip",
        text: "Read the advert's requirements and make sure each one is easy to find in your CV, using the same words where they are true. Many employers check applications against that list.",
      },
      { kind: "h2", text: "If you have little work experience" },
      {
        kind: "p",
        text: "Put education first, then the things that show how you work: internships, a final-year project, volunteering, student clubs, or work in a family business. Write about them the way you would about a job, with what you did and what came of it.",
      },
      { kind: "h2", text: "The cover letter" },
      {
        kind: "p",
        text: "Keep it to one page, and usually less. Write it for this job: a letter that could be sent to any employer is easy to spot.",
      },
      {
        kind: "ol",
        items: [
          "Say which post you are applying for, using the title in the advert.",
          "In one or two short paragraphs, pick the two or three requirements you meet best and show how, with an example each.",
          "Say why this employer: something real about their work, not praise.",
          "Close by saying you are available for an interview, and sign with your name and phone number.",
        ],
      },
      { kind: "h2", text: "Before you send" },
      {
        kind: "ul",
        items: [
          "Check spelling and dates, and that the employer's name is right in the letter.",
          "Send only the documents the advert asks for, in the format it asks for.",
          "If the advert says to apply by email, write a short message in the body and attach the CV and letter, instead of sending attachments with no message.",
        ],
      },
    ],
  },
  {
    slug: "internships-and-graduate-programmes",
    title: "Finding an internship or graduate programme in Rwanda",
    summary:
      "Where internships are advertised, when to apply, what to ask about pay and length, and how to turn one into a job.",
    reviewed: "2026-12-16",
    minutes: 5,
    related: [
      { label: "Open internships on Akazi", href: "/internships" },
      { label: "Writing a CV with little experience", href: "/guides/cv-and-cover-letter" },
    ],
    sources: [{ label: "MIFOTRA e-recruitment portal", href: "https://recruitment.mifotra.gov.rw" }],
    body: [
      {
        kind: "p",
        text: "An internship is often the first step from study to work, and many employers in Rwanda fill entry-level jobs with people they first met as interns. Graduate and trainee programmes are similar but usually longer, with a fixed group starting together.",
      },
      { kind: "h2", text: "Where they are advertised" },
      {
        kind: "ul",
        items: [
          "On employers' own career pages, like any other vacancy. Akazi gathers those on its internships page.",
          "In the public service: graduates apply for professional internships through the same MIFOTRA e-recruitment portal used for government jobs.",
          "Through your university or college: career offices and department notice boards often hear of placements first, and some courses arrange them.",
          "Through people you know. Ask lecturers, former interns, and people already working where you want to be. A short, polite message asking how they started is usually welcome.",
        ],
      },
      { kind: "h2", text: "When to apply" },
      {
        kind: "p",
        text: "Many programmes take one group a year and close weeks before they start, and they fill quickly. Apply as soon as you see one that fits, and set up an alert so new ones reach you the day they appear.",
      },
      { kind: "h2", text: "What to check before you accept" },
      {
        kind: "ul",
        items: [
          "How long it lasts and the hours.",
          "Whether it is paid, and if not, whether transport or lunch is covered.",
          "Who will supervise you and what you will work on.",
          "Whether it can lead to a job, and whether past interns were hired.",
          "Whether you get a letter or certificate at the end, which helps on your next application.",
        ],
      },
      {
        kind: "tip",
        text: "A real internship never asks you to pay a fee to take part. If an offer asks for money for training, a uniform or registration, treat it as a scam.",
      },
      { kind: "h2", text: "Making the most of it" },
      {
        kind: "p",
        text: "Keep a short weekly note of what you did and learned: it becomes the lines on your CV. Ask for feedback before the end, and ask your supervisor whether they would be a referee. If you would like to stay, say so, and ask what it would take.",
      },
    ],
  },
  {
    slug: "spotting-fake-job-adverts",
    title: "How to spot a fake job advert",
    summary:
      "The signs of a recruitment scam, how to check that an employer and a vacancy are real, and what to do if you are targeted.",
    reviewed: "2026-12-16",
    minutes: 5,
    related: [
      { label: "Report a suspicious listing", href: "/contact" },
      { label: "Applying for public service jobs", href: "/guides/public-service-jobs-mifotra" },
    ],
    sources: [
      { label: "Rwanda Investigation Bureau: contact and toll-free numbers", href: "https://www.rib.gov.rw" },
      { label: "MIFOTRA e-recruitment portal", href: "https://recruitment.mifotra.gov.rw" },
    ],
    body: [
      {
        kind: "p",
        text: "Fake vacancies spread fast on WhatsApp groups and social media, and they target people who most need work. Most of them want one of two things: your money, or your personal details. A few checks catch nearly all of them.",
      },
      { kind: "h2", text: "Warning signs" },
      {
        kind: "ul",
        items: [
          "You are asked to pay: an application fee, a training fee, a medical test arranged by the “employer”, or money for a uniform or a visa. Genuine employers do not charge you to apply or to start.",
          "The offer comes without an interview, or after a short chat on WhatsApp.",
          "The pay is far above what similar jobs offer, for little experience.",
          "The contact is a personal phone number or a free email address, not the employer's own domain.",
          "You are rushed: “only today”, “send now or lose the place”.",
          "You are asked for your ID, bank details or mobile money PIN before any formal offer. No one needs your PIN, ever.",
          "Jobs abroad promised with travel arranged, especially if you are asked to hand over your passport.",
        ],
      },
      { kind: "h2", text: "How to check a vacancy" },
      {
        kind: "ol",
        items: [
          "Find the advert on the employer's own website or official account. Akazi links every listing to the employer's own page for this reason.",
          "Look the employer up: a real business has a physical address, a website and a history you can check.",
          "Call the employer's official number, from their website and not from the advert, and ask whether the vacancy exists.",
          "For public service jobs, check that the advert is on the MIFOTRA e-recruitment portal.",
        ],
      },
      {
        kind: "tip",
        text: "If something feels wrong, stop and ask someone you trust before you send money or documents. A real employer will still be there tomorrow.",
      },
      { kind: "h2", text: "If you have been targeted" },
      {
        kind: "p",
        text: "Stop replying and do not send anything more, and keep the messages, numbers and receipts as evidence. If you paid through mobile money, contact your provider straight away. Report the scam to Rwanda Investigation Bureau (RIB) on its free line, 166, or at the nearest RIB station, and warn the group where you saw it. If you saw it on Akazi, tell us through the contact page and we will remove it.",
      },
    ],
  },
  {
    slug: "interviews-and-written-tests",
    title: "Preparing for interviews and written tests",
    summary:
      "How to prepare for the written tests and interviews common in Rwanda, what to bring, and how to follow up.",
    reviewed: "2026-12-16",
    minutes: 6,
    related: [
      { label: "Applying for public service jobs", href: "/guides/public-service-jobs-mifotra" },
      { label: "Browse open roles", href: "/" },
    ],
    sources: [
      {
        label: "MIFOTRA: frequently asked questions on online examination in public service",
        href: "https://www.mifotra.gov.rw/news-detail/frequently-asked-questions-on-online-examination-in-public-service",
      },
    ],
    body: [
      {
        kind: "p",
        text: "Many employers here, and the public service in particular, select candidates in two rounds: a written test, then an interview for those who do best. Some add a practical task. Preparing for each makes a real difference.",
      },
      { kind: "h2", text: "The written test" },
      {
        kind: "ul",
        items: [
          "Start from the job description: the test usually covers the duties and knowledge it lists.",
          "Review the laws, policies or standards that govern the work, if it is a regulated field such as finance, procurement, health or education.",
          "For public service posts, expect a timed multiple-choice exam on a computer, with case studies or calculations at the end. Practise reading a scenario quickly and picking the best answer, and learn what the hiring institution is responsible for.",
          "Private employers set their own tests, from a written task to a practical exercise. Ask what to expect if the invitation does not say.",
          "Arrive early with your ID or passport and the invitation. Late arrivals may not be let in.",
        ],
      },
      { kind: "h2", text: "The interview" },
      {
        kind: "p",
        text: "Expect questions about your experience, about how you would handle situations in the role, and about the employer. Prepare short stories from your work or studies that show what you did and what came of it: a problem you solved, a deadline you met, a mistake you fixed.",
      },
      {
        kind: "ul",
        items: [
          "Learn what the employer does, its main work this year, and where the role fits.",
          "Prepare two or three questions of your own, about the team, the first months, or how success is judged.",
          "Answer in the language you are asked in. If you are more comfortable in another of the country's languages, it is fine to ask whether you may use it.",
          "Dress neatly and simply, as you would on a good day at work.",
          "For a video interview, test the link, camera and sound the day before, and find a quiet place with a steady connection.",
        ],
      },
      {
        kind: "tip",
        text: "Bring the original documents you listed in your application, such as degrees and certificates. Some employers check them at the interview.",
      },
      { kind: "h2", text: "After the interview" },
      {
        kind: "p",
        text: "A short thank-you email the same day is a good habit with private employers. Then wait for the result the employer said it would publish or send. If you are not chosen, it is fine to ask politely for feedback: the answer helps with the next one.",
      },
    ],
  },
  {
    slug: "remote-work-from-rwanda",
    title: "Working remotely for a company abroad",
    summary:
      "What to check before you take a remote job with a foreign employer: who can apply, hours, contracts, getting paid and tax.",
    reviewed: "2026-12-15",
    minutes: 6,
    related: [
      { label: "Remote roles open to people in Rwanda", href: "/remote" },
      { label: "Preparing for interviews", href: "/guides/interviews-and-written-tests" },
    ],
    body: [
      {
        kind: "p",
        text: "More companies abroad now hire people who live in Rwanda to work for them remotely, in software, design, customer support, writing, data and other work done on a computer. It can be a good way to build experience and earn in foreign currency, but it works differently from a local job.",
      },
      { kind: "h2", text: "Can you apply from Rwanda?" },
      {
        kind: "p",
        text: "Read the location line, not just the word “remote”. Some roles are open worldwide; others only to people in certain regions, time zones, or countries where the company can employ people. If the advert says “Remote, EMEA” or “Remote, Africa”, Rwanda is usually included; if it names one country, it usually is not.",
      },
      { kind: "h2", text: "Hours and time zones" },
      {
        kind: "p",
        text: "Rwanda is on Central Africa Time, two hours ahead of UTC all year, with no daylight saving. A team in Europe overlaps with most of your working day. A team in the Americas may need you for calls in the late afternoon or evening. Ask about expected hours in the interview.",
      },
      { kind: "h2", text: "Contractor or employee" },
      {
        kind: "p",
        text: "A company without an office in Rwanda usually hires you in one of two ways: as an independent contractor, invoicing them for your work, or as an employee through an employer-of-record service that employs you locally on their behalf. The difference matters:",
      },
      {
        kind: "ul",
        items: [
          "As a contractor you are usually responsible for your own tax, social security and equipment, and paid leave depends on your contract.",
          "Through an employer of record, tax and social security are usually handled for you, and local employment rules apply.",
        ],
      },
      { kind: "h2", text: "Getting paid" },
      {
        kind: "p",
        text: "Ask which currency you will be paid in and how: a bank transfer, or a payment service. Before you sign, check that the method works for Rwanda, how long a payment takes to arrive, and what your bank or the service charges to receive and convert it. Those fees add up over a year.",
      },
      { kind: "h2", text: "Tax" },
      {
        kind: "p",
        text: "Living in Rwanda, you may need to declare income from abroad. Rules depend on how you are hired, so ask the Rwanda Revenue Authority or an accountant before your first payment rather than after.",
      },
      { kind: "h2", text: "Your setup" },
      {
        kind: "ul",
        items: [
          "A steady internet connection, with mobile data as a backup.",
          "A way to keep working through a power cut, such as a charged laptop and a power bank for your router.",
          "A quiet place for calls, and a headset.",
        ],
      },
      {
        kind: "tip",
        text: "Be careful with remote offers that ask you to pay for training or equipment, or to receive and forward money or parcels. Those are common scams.",
      },
    ],
  },
  {
    slug: "employment-contract-and-probation",
    title: "Your employment contract and probation period",
    summary:
      "What Rwanda's labour law says a written contract must contain, how probation works, and what to check before you sign.",
    reviewed: "2026-12-16",
    minutes: 7,
    related: [
      { label: "Preparing for interviews and written tests", href: "/guides/interviews-and-written-tests" },
      { label: "Browse open roles", href: "/" },
    ],
    sources: [
      {
        label: "MIFOTRA: Law nº 66/2018 of 30/08/2018 regulating labour in Rwanda",
        href: "https://www.mifotra.gov.rw/fileadmin/user_upload/Mifotra/Publication/3.LAWS/New_Labour_Law_2018.pdf",
      },
      {
        label: "MIFOTRA: Law nº 027/2023 of 18/05/2023 amending the labour law",
        href: "https://www.mifotra.gov.rw/fileadmin/user_upload/Mifotra/Publication/3.LAWS/OG_n___Special_of_30.05.2023_Itegeko_rigenga_umurimo_mu_Rwanda___Abayobozi_RIB_RLRC.pdf",
      },
      {
        label: "MIFOTRA: Ministerial Order nº 007/19.20 determining core elements of a written employment contract",
        href: "https://www.mifotra.gov.rw/fileadmin/user_upload/Mifotra/Publication/6.MINISTERIAL_ORDERS/Iteka_rya_Minisitiri_rigena_iby_ingenzi_bikubiye_mu_masezerano_y_umurimo_yanditse.pdf",
      },
      {
        label: "MIFOTRA: Ministerial Order nº 01/MIFOTRA/23 on working hours",
        href: "https://www.mifotra.gov.rw/fileadmin/user_upload/Mifotra/Publication/6.MINISTERIAL_ORDERS/Ministerial_Order_on_employment_contracts_in_P._Service_and_working_hours_in_P_P_sectors_2023.pdf",
      },
      {
        label: "MIFOTRA: Law nº 017/2020 of 07/10/2020 establishing the general statute governing public servants",
        href: "https://www.mifotra.gov.rw/fileadmin/user_upload/Mifotra/Publication/3.LAWS/ITEGEKO__RISHYIRHO_SITATI_RUSANGE_IGENGA_ABAKOZI_BA_LETA_2020.pdf",
      },
      { label: "Rwanda Social Security Board (RSSB): services for employers", href: "https://www.rssb.rw" },
    ],
    body: [
      {
        kind: "p",
        text: "A job offer is good news, but the contract is what you can rely on later, when there is a question about pay, leave or the end of the job. This guide explains what Rwanda's labour law, Law nº 66/2018 and its 2023 amendment, says about contracts and probation for jobs with private employers, including companies and NGOs. Public servants employed on a permanent basis are covered by the general statute for public servants instead, though contract staff in public institutions follow the labour law unless that statute says otherwise. International organisations often have their own staff rules: United Nations staff, for example, are employed under the UN's Staff Regulations and Rules.",
      },
      { kind: "h2", text: "Ask for a written contract" },
      {
        kind: "p",
        text: "The law allows a contract to be written or unwritten, for a fixed term or with no end date. But an unwritten contract cannot last more than 90 consecutive days, so any job meant to last longer needs one in writing. Giving you a contract and a copy of it is one of the employer's duties under the law. Ask for it before your first day, read it, and keep your signed copy somewhere safe.",
      },
      {
        kind: "p",
        text: "The contract must be in one of Rwanda's official languages that you and the employer both understand. If you do not share a language, it is written in two: one you understand and one the employer understands.",
      },
      { kind: "h2", text: "What the contract must say" },
      {
        kind: "p",
        text: "A ministerial order lists the core elements every written employment contract must contain. Check that yours covers each of them:",
      },
      {
        kind: "ul",
        items: [
          "Who the employer and the employee are, the purpose of the contract, and what each side must do.",
          "How long the contract lasts, and the date it starts.",
          "The kind of job, its category or level, and where you will work.",
          "The probation period.",
          "Working hours, and how overtime is paid.",
          "Your salary and benefits, any deductions from it, and the date and place it is paid.",
          "How a transfer to another post or place would work.",
          "How disputes are settled, and how the contract can be ended.",
        ],
      },
      {
        kind: "p",
        text: "If you are asked to work abroad, the contract must also say for how long, in which currency you are paid while there, the terms of your return home, and where and how your social security contributions are paid.",
      },
      {
        kind: "tip",
        text: "Compare the contract with the offer you accepted. If the salary, title or place of work is different, ask about it before you sign, not after.",
      },
      { kind: "h2", text: "How probation works" },
      {
        kind: "ul",
        items: [
          "Probation cannot be longer than three months.",
          "The employer may ask you to repeat it once, for up to three more months, but only for valid reasons linked to the work, your performance or your conduct, and only after a written evaluation of your performance that you have been given.",
          "If probation goes well, the employer must confirm your employment in writing.",
          "If a written evaluation shows you are not suited to the job, the employer can end the contract without notice. You are paid for the days you worked, but no terminal benefits.",
          "If the same employer takes you back for the same job, you do not do probation again.",
        ],
      },
      {
        kind: "p",
        text: "Probation still counts as service. Annual leave is one and a half working days for each month worked, and a new employee can take it after twelve months of service, probation included.",
      },
      {
        kind: "tip",
        text: "During probation, ask your supervisor early what a good result looks like and how you will be evaluated. Keep any written feedback you receive.",
      },
      { kind: "h2", text: "Pay, hours and social security" },
      {
        kind: "ul",
        items: [
          "Your salary is paid in full into a bank or other recognised financial institution account you give the employer in writing.",
          "The employer must register you with the social security body, the Rwanda Social Security Board (RSSB), and pay contributions for you.",
          "A 2023 ministerial order sets the working week for private sector employees at 40 hours, with overtime allowed as the order provides. Your contract should state your hours.",
        ],
      },
      { kind: "h2", text: "When the job ends" },
      {
        kind: "p",
        text: "After probation, unless a collective agreement, the employer's rules or your contract give more, either side must give notice in writing, with the reasons: at least 15 days if you have worked less than a year, and at least 30 days if you have worked more than a year. While serving notice given by the employer, you may take one day a week off to look for a new job. A fixed-term contract simply ends on the date it states, though both sides can agree to end it earlier.",
      },
      {
        kind: "p",
        text: "When a contract ends, the employer pays what you are owed and gives you a certificate of service showing the dates you worked and the posts you held. Ask for it in writing: an employer who does not give it within 15 days of a written request must pay you one month's salary in damages. Keep it with your CV papers, as future employers may ask for it.",
      },
      { kind: "h2", text: "If something goes wrong" },
      {
        kind: "p",
        text: "Raise the problem first with your employer and, if your workplace has them, the employees' representatives. If that does not settle it, take it to the labour inspector for the area where the employer is based, and only then to court. A claim about work lapses two years after the dispute began, so do not wait too long, and keep your contract, payslips and letters.",
      },
      {
        kind: "p",
        text: "This guide summarises the law as published on the Ministry of Public Service and Labour (MIFOTRA) website. Labour rules are reviewed from time to time, so check the current texts there, or ask a labour inspector, before you rely on a detail.",
      },
    ],
  },
  {
    slug: "reading-your-payslip",
    title: "Reading your payslip: PAYE and RSSB deductions",
    summary:
      "What comes off a salary in Rwanda before it reaches your account: income tax (PAYE), pension, maternity leave, medical and CBHI contributions, and how to check your employer has paid them.",
    reviewed: "2026-12-17",
    minutes: 6,
    related: [
      { label: "Your employment contract and probation period", href: "/guides/employment-contract-and-probation" },
      { label: "Browse open roles", href: "/" },
    ],
    sources: [
      {
        label: "Rwanda Revenue Authority: calculate PAYE (tax bands)",
        href: "https://www.rra.gov.rw/en/domestic-tax-services/employment-tax-paye/calculate-paye",
      },
      {
        label: "Rwanda Revenue Authority: declaring PAYE and RSSB contributions",
        href: "https://www.rra.gov.rw/en/domestic-tax-services/employment-tax-paye/declare-paye",
      },
      {
        label: "Rwanda Revenue Authority: pension scheme contribution",
        href: "https://www.rra.gov.rw/en/domestic-tax-services/rssb-contributions/pension-scheme-contribution",
      },
      {
        label: "Rwanda Revenue Authority: maternity leave contribution",
        href: "https://www.rra.gov.rw/en/domestic-tax-services/rssb-contributions/maternity-leave-contribution",
      },
      {
        label: "Rwanda Revenue Authority: medical scheme contribution",
        href: "https://www.rra.gov.rw/en/domestic-tax-services/rssb-contributions/medical-scheme-contribution",
      },
      {
        label: "Rwanda Revenue Authority: CBHI contribution",
        href: "https://www.rra.gov.rw/en/domestic-tax-services/rssb-contributions/cbhi-contribution",
      },
      {
        label:
          "RSSB publications: communiqué on separate declaration of pension and occupational hazards contributions (November 2026) and pension reform FAQs",
        href: "https://www.rssb.rw/publications",
      },
      { label: "RSSB: pension scheme", href: "https://www.rssb.rw/schemes/pension-scheme" },
      { label: "RSSB: medical scheme (RAMA)", href: "https://www.rssb.rw/schemes/medical-scheme" },
    ],
    body: [
      {
        kind: "p",
        text: "Your contract states a salary, but the amount that reaches your bank account is smaller. The difference is made up of income tax and social security contributions that your employer must deduct, declare and pay on your behalf. Knowing what each line on your payslip means helps you check that you are paid correctly, and that the money taken for your pension actually reaches it.",
      },
      { kind: "h2", text: "Gross pay and net pay" },
      {
        kind: "p",
        text: "Gross pay is everything your employer pays you for the month: basic salary plus allowances such as transport or housing. Net pay is what is left after deductions. A good payslip shows both, lists each deduction separately, and names the month it covers. If yours only shows one figure, ask for a full breakdown.",
      },
      { kind: "h2", text: "Income tax (PAYE)" },
      {
        kind: "p",
        text: "PAYE (pay as you earn) is the tax on employment income, collected by the Rwanda Revenue Authority (RRA). It covers everything your employer pays you for your work, in cash or in kind, not only the basic salary. RRA sets these monthly bands:",
      },
      {
        kind: "ul",
        items: [
          "The first 60,000 Frw of taxable pay a month: 0%.",
          "From 60,001 to 100,000 Frw: 10%.",
          "From 100,001 to 200,000 Frw: 20%.",
          "Above 200,000 Frw: 30%.",
        ],
      },
      {
        kind: "p",
        text: "Each rate applies only to the part of your pay inside that band. On taxable pay of 300,000 Frw a month, the tax is nothing on the first 60,000, 4,000 on the next 40,000, 20,000 on the next 100,000 and 30,000 on the last 100,000: 54,000 Frw in total. RRA has a tax calculator on its website if you want to check your own figure.",
      },
      { kind: "h2", text: "Pension" },
      {
        kind: "p",
        text: "Every employee in formal employment contributes to the pension scheme run by the Rwanda Social Security Board (RSSB). Since January 2025 the rate has been 12% of pay: 6% deducted from your salary and 6% paid by your employer. The same reform widened the pay it is calculated on, so it now follows your gross pay, including transport allowance, rather than only basic salary and housing allowance.",
      },
      {
        kind: "p",
        text: "The rate is rising. RSSB has told employers that the total pension contribution goes up from 12% to 14% on 1 January 2027, under a presidential order of December 2024, and its reform FAQs say further yearly increases are planned. Check your January 2027 payslip to see how the new rate is shared between you and your employer. RSSB has said employers may choose to cover the increase for their staff, so ask yours.",
      },
      { kind: "h2", text: "Maternity leave" },
      {
        kind: "p",
        text: "All workers under the labour law or the public service statutes pay into the maternity leave scheme, men and women alike. The rate is 0.6% of gross salary: 0.3% from you and 0.3% from your employer. The scheme lets a mother receive her full salary during 14 weeks of maternity leave.",
      },
      { kind: "h2", text: "Medical insurance (RAMA)" },
      {
        kind: "p",
        text: "If your employer belongs to the RSSB medical scheme, often called RAMA, 15% of your basic salary goes to it: 7.5% from you and 7.5% from your employer. Civil servants are members automatically; private employers can join if they meet RSSB's conditions. RSSB then pays 85% of the cost of covered treatment and prescribed medicines, and you pay the other 15%. Many private employers use another insurer or none, so this line will not be on every payslip.",
      },
      { kind: "h2", text: "Community-based health insurance (CBHI)" },
      {
        kind: "p",
        text: "Employees also pay a CBHI (Mutuelle de santé) contribution of 0.5% of their net salary, which the employer deducts and pays. It helps fund health cover for people on low incomes.",
      },
      { kind: "h2", text: "Contributions your employer pays" },
      {
        kind: "p",
        text: "Your employer pays its own share of the pension, maternity leave and medical contributions on top of your salary, so those shares should not reduce your net pay. Employers also declare an occupational hazards contribution of 2% of pay to RSSB, which covers you for accidents at work, on the way to and from work, and for work-related illness. Some payslips list the employer's contributions so you can see the full cost of your job. If you cannot tell which lines are taken from you and which are your employer's, ask HR to go through the payslip with you.",
      },
      {
        kind: "tip",
        text: "Keep every payslip, on paper or as a PDF. They are your proof of income for a bank loan or a rental, and your evidence if there is ever a dispute about pay or unpaid contributions.",
      },
      { kind: "h2", text: "Check that your contributions were paid" },
      {
        kind: "p",
        text: "A deduction on your payslip shows that money was taken from your salary. It does not prove your employer passed it on. You can see what was paid for you on RSSB's member portal, Imisanzu (imisanzu.rssb.rw), using your RSSB number. If you do not have an RSSB number yet, you can request one on the RSSB website.",
      },
      {
        kind: "ol",
        items: [
          "Every few months, open your contribution history on Imisanzu and compare it with your payslips.",
          "If months are missing or the amounts look wrong, ask your employer's HR or finance team first, in writing, and keep their answer.",
          "If it is not put right, contact RSSB on its toll-free line, 4044, or at an RSSB branch. For PAYE questions, RRA's call centre is 3004.",
        ],
      },
      {
        kind: "p",
        text: "Your pension contributions stay on your RSSB number when you change jobs, so the record follows you through your whole career. Gaps are easier to fix soon after they happen than years later at retirement.",
      },
      {
        kind: "p",
        text: "Rates and tax bands change from time to time. This guide reflects what RRA and RSSB published as of the date above; check their websites for the current figures before you rely on one.",
      },
    ],
  },
];

export function getGuide(slug: string) {
  return GUIDES.find((guide) => guide.slug === slug) ?? null;
}

export function reviewedLabel(iso: string) {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Kigali" }).format(
    new Date(`${iso}T12:00:00Z`),
  );
}
