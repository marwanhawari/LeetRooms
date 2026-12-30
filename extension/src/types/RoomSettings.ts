export interface RoomSettings {
    questionFilter: QuestionFilter;
    duration?: number | null;
    difficulty: RoomDifficulty;
    isPublic?: boolean;
    name?: string | null;
}

// Keep in sync with server/src/types/RoomSettings.ts
export const ROOM_NAME_MAX_LENGTH = 32;
const ROOM_NAME_PATTERN = /^[\p{L}\p{N} _'!.-]+$/u;

// Returns an error message for a bad room name, or null if it is fine (blank is fine).
export function getRoomNameError(name?: string | null): string | null {
    const cleaned = (name ?? "").trim().replace(/\s+/g, " ");
    if (cleaned === "") return null;
    if ([...cleaned].length > ROOM_NAME_MAX_LENGTH) {
        return `At most ${ROOM_NAME_MAX_LENGTH} characters`;
    }
    if (!ROOM_NAME_PATTERN.test(cleaned)) {
        return "Only letters, numbers, spaces and - _ ' ! .";
    }
    return null;
}

export interface RoomDifficulty {
    Easy: boolean;
    Medium: boolean;
    Hard: boolean;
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
