/**
 * Fields of study, and the exact ways people and employers write them. Alerts use this instead of guessing: a role fits
 * someone only when its title names their profession, or when the advert's own requirements name what they studied.
 * Names in one entry are the same field under different words, such as Computer Science and Software Engineering.
 */
export type StudyField = {
  label: string;
  /** How the field is written, in someone's studies, in a CV or in an advert's requirements. */
  names: RegExp;
  /** A short name that only counts in capitals. */
  exact?: RegExp;
  /** How an advert must name it, when `names` alone is an everyday word. The first group is the field itself. */
  advert?: RegExp;
  /** Job titles that name the profession itself. Left out where no title belongs to one field only. */
  titles?: RegExp;
};

const FIELDS: StudyField[] = [
  {
    label: "Computer Science and IT",
    names:
      /\b(computer (science|sciences|engineering|studies|applications?)|computing|software (engineering|development)|information (technology|technologies|systems?|and communication technolog(y|ies))|business information technology|informatics|ict|cyber ?security|information security|computer networks?|network(ing)? engineering|web development|artificial intelligence|machine learning)\b/i,
    exact: /\bIT\b/,
    titles:
      /\b(software (engineers?|developers?)|(web|mobile|android|ios|java|python|golang|back[- ]?end|front[- ]?end|full[- ]?stack|application) (engineers?|developers?|programmers?)|developers?|programmers?|devops|(systems?|network|database) (administrators?|engineers?)|ICT|IT (officers?|managers?|support|specialists?|technicians?|assistants?|administrators?|engineers?)|cyber ?security|information security)\b/i,
  },
  { label: "Data Science and Statistics", names: /\b(statistics|applied statistics|biostatistics|data (science|analytics|analysis)|actuarial sciences?|applied mathematics|mathematics)\b/i, titles: /\b(statisticians?|biostatisticians?|data (scientists?|analysts?)|actuar(y|ies))\b/i },
  { label: "Civil Engineering", names: /\b(civil (and \w+ )?engineering|structural engineering|road engineering)\b/i, titles: /\b(civil engineers?|structural engineers?|site engineers?|road engineers?)\b/i },
  { label: "Construction", names: /\b(construction (management|engineering|technology)|building (construction|technology|engineering))\b/i, titles: /\bconstruction (engineers?|managers?|supervisors?)\b/i },
  { label: "Water Engineering", names: /\b(water (and \w+ |resources? )?engineering|hydraulic engineering|water resources? management|hydrology)\b/i, titles: /\b(water (engineers?|treatment (engineers?|operators?|technicians?))|hydrologists?|hydraulic engineers?)\b/i },
  { label: "Quantity Surveying", names: /\bquantity survey(ing|or)\b/i, titles: /\bquantity surveyors?\b/i },
  { label: "Architecture", names: /\b((?<!(?:software|systems?|cloud|data|solutions?|technical|information|enterprise|security|network|platform) )architecture|architectural (design|engineering|technology))\b(?! manager)/i, titles: /\barchitects?\b(?<!(solutions?|software|cloud|data|enterprise|systems?|security|technical) architects?)/i },
  { label: "Surveying and Geography", names: /\b(land survey(ing)?|survey(ing)? (and|engineering)|geomatics?|geograph(y|ic information systems?)|gis|urban planning|land (administration|management))\b/i, titles: /\b(land surveyors?|surveyors?|gis (officers?|specialists?|analysts?)|urban planners?)\b(?<!quantity surveyors?)/i },
  { label: "Mechanical Engineering", names: /\b(mechanical (and \w+ )?engineering|mechatronics?( engineering)?|automotive (engineering|technology|mechanics)|electro-?mechanical( engineering)?|automobile (engineering|technology))\b/i, titles: /\b(mechanical (engineers?|technicians?)|mechatronics?|auto(motive)? (mechanics?|technicians?|electricians?)|mechanics?)\b/i },
  { label: "Electrical Engineering", names: /\b(electrical|electronics?|electro-?mechanical|electromechanics|electricity)( (and|&) \w+)?( engineering| technology)?\b(?! (equipment|appliances|signature|mail|payment|money))/i, titles: /\b(electrical (engineers?|technicians?)|electricians?|electronics? (engineers?|technicians?)|scada)\b/i },
  { label: "Telecommunications", names: /\btelecommunications?( engineering)?\b/i, titles: /\btelecom(munications?)? (engineers?|technicians?|officers?)\b/i },
  { label: "Renewable Energy", names: /\b(renewable energ(y|ies)|energy engineering|solar energy)\b/i, titles: /\b(energy (engineers?|officers?)|solar (engineers?|technicians?))\b/i },
  { label: "Industrial Engineering", names: /\b(industrial engineering|manufacturing engineering|production engineering|industrial (and \w+ )?technology)\b/i, titles: /\b(industrial engineers?|manufacturing engineers?|production engineers?)\b/i },
  { label: "Chemical Engineering", names: /\bchemical (and \w+ )?engineering\b/i, titles: /\bchemical engineers?\b/i },
  { label: "Mining and Geology", names: /\b(mining( engineering)?|geology|geological (sciences?|engineering)|metallurg(y|ical engineering)|mineral processing)\b/i, titles: /\b(mining engineers?|mine (managers?|engineers?)|geologists?|metallurgists?)\b/i },
  { label: "Accounting", names: /\b(accounting|accountancy|acca|cpa|certified public accountant)\b/i, titles: /\b(accountants?|accounting (officers?|managers?|assistants?)|accounts (payable|receivables?|officers?|assistants?)|bookkeepers?|(?<!it )auditors?)\b/i },
  { label: "Finance and Banking", names: /\b(finance|banking|financial (management|engineering))\b/i, titles: /\b(financ(e|ial) (officers?|managers?|analysts?|associates?|assistants?|controllers?|directors?|specialists?)|treasury|tellers?|credit (officers?|analysts?)|loan officers?|(?<!it )auditors?)\b/i },
  { label: "Economics", names: /\b(economics|econometrics|applied economics)\b/i, titles: /\beconomists?\b/i },
  { label: "Business Administration", names: /\b(business (administration|management|studies)|bba|mba|entrepreneurship)\b(?! (programmes?|programs?|students?|fairs?|\(emba))/i },
  { label: "Marketing", names: /\b(marketing|sales management)\b/i, titles: /\b(marketing (officers?|managers?|assistants?|specialists?|associates?|executives?|directors?|coordinators?)|brand managers?|digital marketers?)\b/i },
  { label: "Human Resources", names: /\b(human resources?( management)?|hrm|labou?r (relations|studies))\b/i, titles: /\b(human resources?|hr) (officers?|managers?|assistants?|specialists?|business partners?|associates?|directors?|generalists?|interns?)\b/i },
  { label: "Law", names: /\b(law|laws|llb|ll\.b|ll\.m|legal studies)\b(?! (enforcement|firms?))/i, titles: /\b(legal (officers?|advis[eo]rs?|counsel|assistants?|managers?|associates?|specialists?)|lawyers?|attorneys?|general counsel|paralegals?)\b/i },
  { label: "Nursing and Midwifery", names: /\b(nursing|midwifery|midwives|registered nurse|general nurse)\b/i, titles: /\b(nurses?|midwi(fe|ves))\b/i },
  { label: "Medicine", names: /\b(medicine|medical doctor|mbbs|mbchb|general practitioner|surgery)\b(?<!veterinary medicine)/i, titles: /\b(medical (doctors?|officers?)|doctors?|physicians?|general practitioners?|surgeons?)\b/i },
  { label: "Clinical Medicine", names: /\b(clinical (medicine|officer)|community health)\b/i, titles: /\bclinical officers?\b/i },
  { label: "Public Health", names: /\b(public health|epidemiology|global health|environmental health|health (promotion|management|sciences?))\b/i, titles: /\b(public health|epidemiologists?|health promotion)\b/i },
  { label: "Pharmacy", names: /\b(pharmacy|pharmaceutical sciences?|pharmacology)\b/i, titles: /\b(pharmacists?|pharmacy (technicians?|assistants?|managers?))\b/i },
  { label: "Biomedical Laboratory", names: /\b(biomedical (laboratory )?sciences?|(medical )?laboratory (sciences?|technology)|biomedical engineering)\b/i, titles: /\b(laboratory (technicians?|technologists?|scientists?|managers?)|lab (technicians?|technologists?)|biomedical (engineers?|technicians?))\b/i },
  { label: "Dentistry", names: /\b(dentistry|dental (surgery|therapy))\b/i, titles: /\b(dentists?|dental (surgeons?|therapists?|assistants?))\b/i },
  { label: "Physiotherapy", names: /\b(physiotherapy|physical therapy)\b/i, titles: /\b(physiotherapists?|physical therapists?)\b/i },
  { label: "Nutrition", names: /\b(nutrition|dietetics)\b/i, titles: /\b(nutritionists?|dieti(c|t)ians?|nutrition (officers?|specialists?))\b/i },
  { label: "Agriculture", names: /\b(agricultur(e|al (sciences?|engineering|economics|extension))|agronomy|crop (sciences?|production)|horticulture|soil sciences?|agribusiness|rural development|irrigation)\b/i, titles: /\b(agronomists?|agricultur(e|al) (officers?|specialists?|engineers?)|horticulturists?)\b/i },
  { label: "Veterinary and Animal Science", names: /\b(veterinary( medicine| sciences?)?|animal (sciences?|production|health|husbandry)|livestock)\b/i, titles: /\b(veterinar(y|ians?)|animal health|livestock (officers?|specialists?))\b/i },
  { label: "Food Science", names: /\bfood (sciences?|technology|processing)\b/i, titles: /\bfood (technologists?|scientists?|safety officers?)\b/i },
  { label: "Environment and Forestry", names: /\b(environmental (sciences?|management|studies|engineering)|forestry|climate (change|science)|natural resources?( management)?|conservation biology|ecology)\b/i, titles: /\b(environmental (officers?|specialists?|managers?)|foresters?|forestry (officers?|technicians?)|climate (officers?|specialists?))\b/i },
  { label: "Education", names: /\b(education|pedagogy|teaching|tvet)\b(?!\s*[:&-])(?<!(higher|continuing|physical|formal|secondary|relevant|your|university|minimum) education)(?! (level|and\/or experience|required|requirements?|background))/i, advert: /\b(?:degrees?|bachelor\S*|master\S*|diploma|certificate|a[0-2]|ph\.?d|background|qualifications?)\b[^.;\n]{0,160}?\b(?:in|of)\b[^.;\n]{0,160}?\b((?<!(?:higher|of) )education|pedagogy|teaching|tvet)\b(?! (?:and (?:training|practical|experience)|or experience|level|sector|systems?|institutions?|programmes?|programs?|certificates?))/i, titles: /\b(teachers?|school (principals?|leaders?)|head ?teachers?)\b/i },
  { label: "Communication and Journalism", names: /\b(communications?( studies)?|journalism|mass media|media studies|public relations)\b(?<!(information and|strong|excellent|good|effective|written|verbal|oral) communications?)(?! (skills?|technolog(y|ies)|abilit(y|ies)))/i, titles: /\b(communications? (officers?|managers?|specialists?|assistants?|associates?|interns?|coordinators?)|journalists?|reporters?|public relations|editors?)\b/i },
  { label: "Sociology and Social Work", names: /\b(sociology|social (work|sciences?|studies|protection)|anthropology)\b/i, titles: /\bsocial workers?\b/i },
  { label: "Development Studies", names: /\b(development studies|international development|community development|humanitarian (studies|action))\b/i },
  { label: "Psychology", names: /\b((clinical |organi[sz]ational |counsel+ing )?psychology|mental health|counsel+ing)\b/i, titles: /\b(psychologists?|counsel+ors?)\b/i },
  { label: "Political Science and International Relations", names: /\b(political sciences?|international (relations|affairs)|diplomacy)\b/i },
  { label: "Public Administration", names: /\b(public (administration|management|policy)|administrative sciences?)\b/i },
  { label: "Procurement and Logistics", names: /\b(procurement|logistics|supply chain|purchasing|transport management)\b/i, titles: /\b(procurement|logistics|supply chain|warehouse) (officers?|managers?|assistants?|specialists?|coordinators?|associates?)\b/i },
  { label: "Project Management", names: /\bproject management\b/i, titles: /\bproject (managers?|officers?|coordinators?)\b/i },
  { label: "Hospitality and Tourism", names: /\b(hospitality|hotel( and \w+)? management|hotel management|tourism|culinary arts?|travel management)\b/i, titles: /\b(chefs?|cooks?|waiters?|waitress(es)?|baristas?|housekeep(ers?|ing)|front office|tour guides?|food (&|and) beverage)\b/i },
  { label: "Design and Creative Arts", names: /\b(graphic design|fine arts?|multimedia|creative arts?|animation|interior design|film making|filmmaking|photography)\b/i, titles: /\b(graphic designers?|designers?|illustrators?|photographers?|videographers?|animators?)\b/i },
  { label: "Languages and Translation", names: /\b(translation|interpret(ing|ation)|linguistics|literature|modern languages?)\b/i, titles: /\b(translators?|interpreters?|linguists?)\b/i },
  { label: "Biology and Biotechnology", names: /\b(biology|biotechnology|microbiology|biochemistry|molecular biology)\b/i, titles: /\b(biologists?|microbiologists?|biochemists?)\b/i },
  { label: "Chemistry and Physics", names: /\b(chemistry|physics)\b/i, titles: /\b(chemists?|physicists?)\b/i },
  { label: "Secretarial and Office Management", names: /\b(secretarial( studies)?|office (management|administration))\b/i, titles: /\b(secretar(y|ies)|receptionists?|office (managers?|assistants?|administrators?))\b/i },
  { label: "Library and Records", names: /\b(library( and information)? (sciences?|studies)|archives?|records management)\b/i, titles: /\b(librarians?|archivists?|records (officers?|managers?))\b/i },
];

/** Course names to suggest while someone types. */
export const STUDY_SUGGESTIONS = [
  "Accounting", "Agriculture", "Architecture", "Banking", "Biomedical Laboratory Science", "Biotechnology", "Business Administration",
  "Civil Engineering", "Communication", "Computer Science", "Development Studies", "Economics", "Education", "Electrical Engineering",
  "Environmental Science", "Finance", "Food Science", "Graphic Design", "Hospitality Management", "Human Resource Management",
  "Information Technology", "International Relations", "Journalism", "Law", "Logistics", "Marketing", "Mechanical Engineering", "Medicine",
  "Midwifery", "Mining Engineering", "Nursing", "Nutrition", "Pharmacy", "Procurement", "Project Management", "Psychology",
  "Public Administration", "Public Health", "Quantity Surveying", "Social Work", "Sociology", "Software Engineering", "Statistics",
  "Telecommunications Engineering", "Tourism", "Veterinary Medicine", "Water Engineering",
];

export function fieldsIn(text: string): StudyField[] {
  if (!text.trim()) return [];
  // Someone may type just "it" or "IT" as their studies.
  const read = text.trim().toLowerCase() === "it" ? "IT" : text;
  return FIELDS.filter((field) => isNamed(field, read));
}

function isNamed(field: StudyField, text: string) {
  return field.names.test(text) || Boolean(field.exact?.test(text));
}

const DEGREE =
  "(?:degrees?|bachelor\\S{0,2}|master\\S{0,2}|licen[cs]e in|b\\.?\\s?sc|m\\.?\\s?sc|b\\.?a|bba|mba|ll\\.?b|ll\\.m|ph\\.?d|doctorate|diploma|a[0-2]|graduated?|graduates? (?:in|of)|majored?|major in|studied|qualified in|qualifications? in|(?:academic|educational) (?:background|qualifications?)|background in|certificate in|field of study)";
const DEGREE_LINE = new RegExp(`(?:^|[^a-z0-9])${DEGREE}(?:$|[^a-z0-9])`, "i");

/**
 * The parts of an advert that say what someone must have studied: lines that mention a degree or diploma, and the list
 * under a line such as "Bachelor's degree in one of:". Everything else is left out, so a field mentioned in passing,
 * or in a paragraph about the employer, does not count.
 */
export function requirementsIn(description: string): string {
  const lines = description.split(/\n+|(?<=[.;•])\s+/).map((line) => line.trim()).filter(Boolean);
  const kept: string[] = [];
  lines.forEach((line, index) => {
    // An employer describing its own courses is not a requirement.
    if (/\b(we offer|our (degree|programmes?|programs?|students|graduates|curriculum)|offers? (degrees?|programmes?|courses?)|degree (programmes?|programs?|courses?))\b/i.test(line)) return;
    // Papers to send with an application, such as "copies of education certificates and degrees", name no field.
    if (/\b(photo)?cop(y|ies) of\b|\b(attach|submit|upload|enclose)/i.test(line)) return;
    if (DEGREE_LINE.test(line)) kept.push(line.slice(0, 600));
    else if (index > 0 && lines[index - 1].endsWith(":") && DEGREE_LINE.test(lines[index - 1])) kept.push(line.slice(0, 300));
  });
  return kept.join("\n").slice(0, 3000);
}

/** The fields a CV says its owner studied, read only right after a degree or diploma is named. */
export function fieldsInCv(cvText: string): StudyField[] {
  const near = cvText.replace(/\s+/g, " ").match(new RegExp(`(?<![a-z0-9])${DEGREE}(?![a-z0-9]).{0,80}`, "gi")) ?? [];
  return fieldsIn(near.join("\n"));
}

/** Studies in the person's own words, for courses the list above does not have. Matched only as a whole. */
export function ownWords(studies: string): string[] {
  return studies
    .split(/[,;/|\n]|\band\b|&/i)
    .map((part) => part.replace(/\b(bachelor\S*|master\S*|degree|diploma|bsc|msc|phd|a[0-2]|in|of|the)\b/gi, " ").replace(/\s+/g, " ").trim())
    .filter((part) => part.length >= 5);
}

export type Studied = { fields: StudyField[]; words: string[] };

/** What someone studied, from what they typed and from the education in their CV. */
export function studiedBy(person: { studies: string; cvText: string }): Studied {
  const typed = fieldsIn(person.studies);
  const fields = [...new Set([...typed, ...fieldsInCv(person.cvText)])];
  return { fields, words: typed.length > 0 ? [] : ownWords(person.studies) };
}

export function studiedLabels({ fields, words }: Studied) {
  return [...fields.map((field) => field.label), ...words];
}

function names(text: string, words: string) {
  return new RegExp(`(?<![\\p{L}\\p{N}])${words.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{N}])`, "iu").test(text);
}

/** Why a role fits what someone studied, or null when neither its title nor its requirements name it. */
export function studyFit(job: { title: string; requirements: string }, studied: Studied): { by: "title" | "advert"; label: string } | null {
  for (const field of studied.fields) if (field.titles?.test(job.title)) return { by: "title", label: field.label };
  for (const field of studied.fields) {
    // The employer's own words, so the email never claims more than the advert says.
    const asked = field.advert
      ? field.advert.exec(job.requirements)?.[1]
      : (field.names.exec(job.requirements)?.[0] ?? field.exact?.exec(job.requirements)?.[0]);
    if (asked) return { by: "advert", label: asked.replace(/\s+/g, " ").replace(/^[a-z]/, (letter) => letter.toUpperCase()) };
  }
  for (const words of studied.words) {
    if (names(job.title, words)) return { by: "title", label: words };
    if (names(job.requirements, words)) return { by: "advert", label: words };
  }
  return null;
}
