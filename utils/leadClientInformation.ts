type Question = { key?: string; label?: string; answer?: unknown };
type Submission = { enquiryId?: string; submittedAt?: string; createdAt?: string; projectName?: string; questions?: Question[] | Record<string, unknown> };
type Enquiry = { _id?: string; createdAt?: string; projectName?: string; source?: string };
type Lead = {
  name?: string; source?: string; createdAt?: string; isDuplicate?: boolean;
  originalEnquiry?: Enquiry; enquiries?: Enquiry[];
  additionalQuestionsV2?: Submission[]; additionalQuestions?: unknown;
};
export type LeadClientRecord = {
  key: string; enquiryId?: string; project: string; source: string; date?: string;
  questions: Question[]; unlinked?: boolean;
};

const text = (value: unknown) => typeof value === "string" ? value.trim() : "";
const timestamp = (value?: string) => Date.parse(value || "");
const idOf = (value: unknown) => value == null ? "" : String(value);

function submissionQuestions(questions: Submission['questions']): Question[] {
  if (Array.isArray(questions)) return questions.filter(Boolean);
  return Object.entries(questions || {})
    .filter(([key]) => key !== "_at")
    .map(([key, answer]) => ({ key, label: key.replace(/_/g, " "), answer }));
}

function submissionsFor(lead: Lead): (Submission & { questions: Question[] })[] {
  const current = (Array.isArray(lead.additionalQuestionsV2) ? lead.additionalQuestionsV2 : [])
    .filter(Boolean)
    .map((submission) => ({ ...submission, questions: submissionQuestions(submission.questions) }))
    .filter((submission) => submission.questions.length);
  if (current.length) return current;

  let legacy: unknown;
  try {
    legacy = typeof lead.additionalQuestions === "string"
      ? JSON.parse(lead.additionalQuestions)
      : lead.additionalQuestions;
  } catch {
    return [];
  }
  const items = Array.isArray(legacy) ? legacy : [legacy];
  return items.filter((item) => item && typeof item === "object" && !Array.isArray(item))
    .map((item) => {
      const data = item as Record<string, unknown>;
      return {
        submittedAt: text(data._at) || (items.length === 1 ? lead.createdAt : undefined),
        questions: submissionQuestions(data),
      };
    })
    .filter((item) => item.questions.length);
}

export function getLeadClientInformation(lead?: Lead | null): LeadClientRecord[] {
  if (!lead) return [];

  const enquiries = [
    lead.originalEnquiry,
    ...(Array.isArray(lead.enquiries) ? lead.enquiries : []),
  ].filter((entry): entry is Enquiry => Boolean(entry));
  if (!enquiries.length && lead.isDuplicate) {
    enquiries.push({ projectName: lead.name, source: lead.source, createdAt: lead.createdAt });
  }

  const seen = new Set();
  const records = enquiries.flatMap<LeadClientRecord>((enquiry, index) => {
    const enquiryId = idOf(enquiry._id);
    if (enquiryId && seen.has(enquiryId)) return [];
    if (enquiryId) seen.add(enquiryId);
    return [{
      key: `enquiry-${enquiryId || index}`,
      enquiryId,
      project: text(enquiry.projectName),
      source: text(enquiry.source),
      date: enquiry.createdAt,
      questions: [],
    }];
  });
  const byId = new Map(records.filter((record) => record.enquiryId).map((record) => [record.enquiryId, record]));
  const unmatched: LeadClientRecord[] = [];

  submissionsFor(lead).forEach((submission, index) => {
    const date = submission.submittedAt || submission.createdAt;
    const submittedAt = timestamp(date);
    let record = byId.get(idOf(submission.enquiryId));

    // Older responses lack an enquiry ID. Prefer a unique exact match, then a
    // unique match within a minute. Never guess between several enquiries.
    if (!submission.enquiryId && Number.isFinite(submittedAt)) {
      const matches = records.filter((entry) => Math.abs(timestamp(entry.date) - submittedAt) <= 60_000);
      const exact = matches.filter((entry) => timestamp(entry.date) === submittedAt);
      if (exact.length === 1) record = exact[0];
      else if (!exact.length && matches.length === 1) record = matches[0];
    }

    if (record) {
      record.questions.push(...submission.questions);
    } else {
      const useLeadDetails = !enquiries.length && !lead.isDuplicate && !submission.enquiryId;
      unmatched.push({
        key: `response-${index}`,
        project: text(submission.projectName) || (useLeadDetails ? text(lead.name) : ""),
        source: useLeadDetails ? text(lead.source) : "",
        date,
        questions: submission.questions,
        unlinked: Boolean(enquiries.length || submission.enquiryId),
      });
    }
  });

  return [...records, ...unmatched].sort((a, b) => (timestamp(b.date) || 0) - (timestamp(a.date) || 0));
}
