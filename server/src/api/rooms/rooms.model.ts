import { SubmissionStatus } from "../submissions/submissions.model";

export interface RoomsPathParameter {
    id: string;
}

export interface Player {
    id: number;
    username: string;
    updatedAt: Date;
    roomId: string;
}

export interface PlayerSubmission {
    title: string;
    titleSlug: string;
    difficulty: string;
    status?: SubmissionStatus;
    updatedAt?: Date;
}

export interface PlayerWithSubmissions extends Player {
    submissions: PlayerSubmission[];
}

export interface DiscoverableRoom {
    roomId: string;
    name: string | null;
    playerCount: number;
    createdAt: Date;
    duration: number | null;
}
