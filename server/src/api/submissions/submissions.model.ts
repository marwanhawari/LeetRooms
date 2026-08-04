export interface SubmissionRequestBody {
    submissionStatus: SubmissionStatus;
    questionTitleSlug: string;
    url: string;
    code?: string;
    lang?: string;
}

export enum SubmissionStatus {
    Attempted = "Attempted",
    Accepted = "Accepted",
}
