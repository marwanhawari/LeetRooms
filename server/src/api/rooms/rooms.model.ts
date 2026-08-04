import { SubmissionStatus } from "@prisma/client";

export interface RoomsPathParameter {
    id: string;
}

export interface Player {
    id: number;
    username: string;
    updatedAt: Date;
    roomId: string;
}

export interface PlayerSubmissionAttempt {
    id?: string;
    status: SubmissionStatus;
    updatedAt: Date | string;
    url: string;
    code?: string | null;
    lang?: string | null;
    points: number;
}

export interface PlayerSubmission {
    questionId?: number | string;
    title: string;
    titleSlug: string;
    difficulty: string;
    status?: SubmissionStatus | null;
    updatedAt?: Date | string | null;
    url?: string | null;
    code?: string | null;
    lang?: string | null;
    attempts?: PlayerSubmissionAttempt[];
    score?: number;
}

export interface PlayerWithSubmissions extends Player {
    submissions: PlayerSubmission[];
    totalScore?: number;
    acceptedCount?: number;
    failedAttemptsCount?: number;
}
