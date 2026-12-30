export interface RoomSettings {
    questionFilter: QuestionFilter;
    duration?: number | null;
    difficulty: RoomDifficulty;
    isPublic?: boolean;
    name?: string | null;
}

export const ROOM_NAME_MAX_LENGTH = 32;
// Letters and digits in any language, spaces, and - _ ' ! .
const ROOM_NAME_PATTERN = /^[\p{L}\p{N} _'!.-]+$/u;

export class InvalidRoomNameError extends Error {}

// Returns the cleaned name, null for no name, or throws InvalidRoomNameError.
export function normalizeRoomName(name: unknown): string | null {
    if (name === undefined || name === null) {
        return null;
    }
    if (typeof name !== "string") {
        throw new InvalidRoomNameError("Room name must be text");
    }
    const cleaned = name.trim().replace(/\s+/g, " ");
    if (cleaned === "") {
        return null;
    }
    if ([...cleaned].length > ROOM_NAME_MAX_LENGTH) {
        throw new InvalidRoomNameError(
            `Room name must be at most ${ROOM_NAME_MAX_LENGTH} characters`
        );
    }
    if (!ROOM_NAME_PATTERN.test(cleaned)) {
        throw new InvalidRoomNameError(
            "Room name can only use letters, numbers, spaces and - _ ' ! ."
        );
    }
    return cleaned;
}

export interface RoomDifficulty {
    Easy: boolean;
    Medium: boolean;
    Hard: boolean;
}

export interface RoomDifficultyNumberOfQuestions {
    Easy: number;
    Medium: number;
    Hard: number;
}

export interface QuestionFilter {
    kind: QuestionFilterKind;
    selections: string[];
    questionSelections: string[];
}

export enum QuestionFilterKind {
    Topics = "topics",
    Questions = "questions",
}

export const topics = [
    "Array",
    "Backtracking",
    "Biconnected Component",
    "Binary Indexed Tree",
    "Binary Search",
    "Binary Search Tree",
    "Binary Tree",
    "Bit Manipulation",
    "Bitmask",
    "Brainteaser",
    "Breadth-First Search",
    "Bucket Sort",
    "Combinatorics",
    "Concurrency",
    "Counting",
    "Counting Sort",
    "Data Stream",
    "Database",
    "Depth-First Search",
    "Design",
    "Divide and Conquer",
    "Doubly-Linked List",
    "Dynamic Programming",
    "Enumeration",
    "Eulerian Circuit",
    "Game Theory",
    "Geometry",
    "Graph",
    "Greedy",
    "Hash Function",
    "Hash Table",
    "Heap (Priority Queue)",
    "Interactive",
    "Iterator",
    "Line Sweep",
    "Linked List",
    "Math",
    "Matrix",
    "Memoization",
    "Merge Sort",
    "Minimum Spanning Tree",
    "Monotonic Queue",
    "Monotonic Stack",
    "Number Theory",
    "Ordered Set",
    "Prefix Sum",
    "Probability and Statistics",
    "Queue",
    "Quickselect",
    "Radix Sort",
    "Randomized",
    "Recursion",
    "Rejection Sampling",
    "Reservoir Sampling",
    "Rolling Hash",
    "Segment Tree",
    "Shell",
    "Shortest Path",
    "Simulation",
    "Sliding Window",
    "Sorting",
    "Stack",
    "String",
    "String Matching",
    "Strongly Connected Component",
    "Suffix Array",
    "Topological Sort",
    "Tree",
    "Trie",
    "Two Pointers",
    "Union Find",
];

export const defaultRoomSettings: RoomSettings = {
    questionFilter: {
        kind: QuestionFilterKind.Topics,
        selections: topics,
        questionSelections: [],
    },
    duration: null,
    isPublic: false,
    difficulty: {
        Easy: true,
        Medium: true,
        Hard: true,
    },
};
