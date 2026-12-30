import { useEffect, useState } from "react";
import {
    useIsMutating,
    useMutation,
    useQuery,
    useQueryClient,
} from "@tanstack/react-query";
import { Tooltip } from "react-tooltip";
import { SERVER_URL } from "../config";
import { DiscoverableRoom } from "../types/DiscoverableRoom";
import { joinRoomById } from "./buttons/JoinRoomByIdButton";
import PlayerIcon from "../icons/PlayerIcon";
import CopyIcon from "../icons/CopyIcon";
import CheckMarkIcon from "../icons/CheckMarkIcon";

const REFRESH_INTERVAL = 10_000; // 10 seconds (in ms)
const CLOCK_INTERVAL = 30_000; // 30 seconds (in ms)
const TOOLTIP_ID = "discover-room-tooltip";

async function fetchDiscoverableRooms(
    signal?: AbortSignal
): Promise<DiscoverableRoom[]> {
    const response = await fetch(`${SERVER_URL}/rooms/discover`, {
        credentials: "include",
        method: "GET",
        headers: {
            "Content-Type": "application/json",
        },
        signal,
    });
    if (!response.ok) {
        throw new Error("Failed to fetch discoverable rooms");
    }
    return response.json();
}

export function formatUptime(milliseconds: number): string {
    const totalMinutes = Math.floor(Math.max(milliseconds, 0) / 60_000);
    if (totalMinutes < 1) {
        return "less than a minute";
    }
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    if (hours === 0) {
        return `${minutes}m`;
    }
    return minutes === 0 ? `${hours}h` : `${hours}h ${minutes}m`;
}

export function getRoomTooltip(room: DiscoverableRoom, now: number): string {
    const players = `${room.playerCount} ${
        room.playerCount === 1 ? "player" : "players"
    }`;
    const uptime = formatUptime(now - new Date(room.createdAt).getTime());
    return `${players} · Active for ${uptime}`;
}

export default function DiscoverRooms() {
    const queryClient = useQueryClient();
    const isLoadingGlobal = useIsMutating();
    const [now, setNow] = useState(() => Date.now());
    const [copiedRoomId, setCopiedRoomId] = useState<string | null>(null);

    const {
        data: rooms = [],
        isLoading,
        isError,
        refetch,
    } = useQuery<DiscoverableRoom[]>({
        queryKey: ["discoverRooms"],
        queryFn: ({ signal }) => fetchDiscoverableRooms(signal),
        refetchInterval: REFRESH_INTERVAL,
    });

    const {
        mutate: mutateSessionJoinRoom,
        isLoading: isJoining,
        variables: joiningRoomId,
    } = useMutation({
        mutationFn: joinRoomById,
        onSuccess: (data) => {
            queryClient.setQueryData(["session"], data);
        },
        onError: () => {
            // The room may have closed since the list was fetched
            refetch();
        },
    });

    // Keep the uptime in the tooltip fresh between refetches
    useEffect(() => {
        const clock = setInterval(() => setNow(Date.now()), CLOCK_INTERVAL);
        return () => clearInterval(clock);
    }, []);
    useEffect(() => {
        setNow(Date.now());
    }, [rooms]);

    useEffect(() => {
        if (!copiedRoomId) return;
        const timer = setTimeout(() => setCopiedRoomId(null), 2000);
        return () => clearTimeout(timer);
    }, [copiedRoomId]);

    function handleJoin(roomId: string) {
        if (isLoadingGlobal) return;
        mutateSessionJoinRoom(roomId);
    }

    async function handleCopy(roomId: string) {
        try {
            await navigator.clipboard.writeText(roomId);
            setCopiedRoomId(roomId);
        } catch (error) {
            console.error("Failed to copy room code");
        }
    }

    let content;
    if (isLoading) {
        content = (
            <div className="py-3 text-center text-gray-500">
                Loading rooms...
            </div>
        );
    } else if (isError) {
        content = (
            <div className="flex flex-col items-center gap-2 py-3 text-gray-500">
                <div>Could not load rooms.</div>
                <button
                    onClick={() => refetch()}
                    className="rounded-lg bg-lc-fg-light px-3 py-1 text-lc-text-light transition-all hover:bg-lc-fg-hover-light dark:bg-lc-fg dark:text-white dark:hover:bg-lc-fg-hover"
                >
                    Retry
                </button>
            </div>
        );
    } else if (rooms.length === 0) {
        content = (
            <div className="py-3 text-center text-gray-500">
                No public rooms right now. Turn on "Public" in room settings to
                list yours here.
            </div>
        );
    } else {
        content = (
            <ul
                id="discover-rooms-list"
                className="flex max-h-60 flex-col gap-y-2 overflow-y-auto"
            >
                {rooms.map((room) => (
                    <li
                        key={room.roomId}
                        data-room-id={room.roomId}
                        data-tooltip-id={TOOLTIP_ID}
                        data-tooltip-content={getRoomTooltip(room, now)}
                        className="flex flex-row items-center justify-between gap-x-2 rounded-lg border border-transparent bg-lc-fg-light py-1 pl-3 pr-1 text-lc-text-light hover:border-blue-500 dark:bg-lc-fg dark:text-white"
                    >
                        <div className="flex min-w-0 flex-row items-center gap-x-3">
                            {room.name ? (
                                <span className="flex min-w-0 flex-col">
                                    <span className="room-name truncate font-semibold">
                                        {room.name}
                                    </span>
                                    <span className="truncate font-mono text-xs text-gray-500">
                                        {room.roomId}
                                    </span>
                                </span>
                            ) : (
                                <span className="truncate font-mono">
                                    {room.roomId}
                                </span>
                            )}
                            <span className="flex flex-row items-center gap-x-1 text-xs text-gray-500">
                                <PlayerIcon />
                                {room.playerCount}
                            </span>
                        </div>
                        <div className="flex flex-row items-center gap-x-1">
                            <button
                                aria-label={`Copy room code ${room.roomId}`}
                                onClick={() => handleCopy(room.roomId)}
                                className="rounded-md p-1 transition-all hover:bg-lc-fg-hover-light dark:hover:bg-lc-fg-hover"
                            >
                                {copiedRoomId === room.roomId ? (
                                    <CheckMarkIcon />
                                ) : (
                                    <CopyIcon />
                                )}
                            </button>
                            <button
                                aria-label={`Join room ${room.roomId}`}
                                onClick={() => handleJoin(room.roomId)}
                                className={`${
                                    isLoadingGlobal && "cursor-default"
                                } flex h-[28px] w-[52px] flex-col items-center justify-center rounded-lg bg-lc-green-button text-xs font-medium text-white transition-all hover:bg-lc-green-button-hover-light dark:hover:bg-lc-green-button-hover`}
                            >
                                {isJoining && joiningRoomId === room.roomId ? (
                                    <div className="dot-flashing"></div>
                                ) : (
                                    "Join"
                                )}
                            </button>
                        </div>
                    </li>
                ))}
            </ul>
        );
    }

    return (
        <div id="discover-rooms" className="mt-6 flex w-full flex-col gap-y-2">
            <div className="text-sm font-semibold text-lc-text-light dark:text-white">
                Discover rooms
            </div>
            {content}
            <Tooltip id={TOOLTIP_ID} className="z-10" />
        </div>
    );
}
