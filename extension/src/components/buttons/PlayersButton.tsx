import { Dialog, Transition } from "@headlessui/react";
import { Fragment, useState } from "react";
import GraphIcon from "../../icons/GraphIcon";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { SERVER_URL } from "../../config";
import Spinner from "../Spinner";
import { Question, SubmissionStatus } from "../../types/Question";
import XIcon from "../../icons/XIcon";
import NoSubmissionIcon from "../../icons/NoSubmissionIcon";
import AcceptedSubmissionIcon from "../../icons/AcceptedSubmissionIcon";
import AttemptedSubmissionIcon from "../../icons/AttemptedSubmissionIcon";
import { Tooltip } from "react-tooltip";

interface Player {
    id: number;
    username: string;
    updatedAt: Date;
    roomId: string;
}

interface PlayerSubmissionAttempt {
    id?: string;
    status: SubmissionStatus;
    updatedAt: Date | string;
    url: string;
    code?: string | null;
    lang?: string | null;
    points: number;
}

interface PlayerSubmission {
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

interface PlayerWithSubmissions extends Player {
    submissions: PlayerSubmission[];
    totalScore?: number;
    acceptedCount?: number;
    failedAttemptsCount?: number;
}

function calculateTimeDifference(
    playerEnteredAt: Date | string,
    submittedAt: Date | string
) {
    const dateConvertedSubmissionTime = new Date(submittedAt);
    const dateConvertedPlayerEnteredAt = new Date(playerEnteredAt);

    return (
        dateConvertedSubmissionTime.getTime() -
        dateConvertedPlayerEnteredAt.getTime()
    );
}

let cancelQueryTimer: number;

export default function PlayersButton({
    questions,
    roomId,
}: {
    questions: Question[];
    roomId: string;
}) {
    let [isOpen, setIsOpen] = useState(false);
    const queryClient = useQueryClient();
    let {
        data: players,
        isFetching,
        refetch,
    } = useQuery<PlayerWithSubmissions[]>({
        queryKey: ["players"],
        queryFn: async ({ signal }) => {
            let response = await fetch(`${SERVER_URL}/rooms/`, {
                credentials: "include",
                method: "GET",
                headers: {
                    "Content-Type": "application/json",
                },
                signal,
            });
            if (!response.ok) {
                throw new Error("Failed to fetch current players");
            }
            return response.json();
        },
        refetchOnWindowFocus: false,
        enabled: isOpen,
        keepPreviousData: false,
    });

    let numberOfPlayersOnline = players
        ? players.filter((player) => player.roomId == roomId).length
        : 0;

    function getPlayersWithSortedSubmissions(
        players: PlayerWithSubmissions[] | undefined,
        questions: Question[]
    ) {
        if (!players) {
            return undefined;
        }
        let playersWithSortedSubmissions: PlayerWithSubmissions[] = [];
        for (let player of players) {
            let submissions = player.submissions || [];
            let sortedSubmissions = sortSubmissionsByQuestionOrder(
                submissions,
                questions
            );
            playersWithSortedSubmissions.push({
                ...player,
                submissions: sortedSubmissions,
            });
        }
        return playersWithSortedSubmissions;
    }

    function sortSubmissionsByQuestionOrder(
        submissions: PlayerSubmission[],
        questions: Question[]
    ) {
        let sortedSubmissions = [];
        for (let question of questions) {
            let foundSubmission = submissions.find(
                (submission) =>
                    submission &&
                    (submission.titleSlug === question.titleSlug ||
                        String(submission.questionId) === String(question.id))
            );
            if (foundSubmission) {
                sortedSubmissions.push(foundSubmission);
            } else {
                sortedSubmissions.push({
                    questionId: question.id,
                    title: question.title,
                    titleSlug: question.titleSlug,
                    difficulty: question.difficulty,
                    status: null,
                    updatedAt: null,
                    url: null,
                    code: null,
                    lang: null,
                });
            }
        }
        return sortedSubmissions;
    }

    let playersWithSortedSubmissions = getPlayersWithSortedSubmissions(
        players,
        questions
    );

    let rankedPlayers = rankPlayers(playersWithSortedSubmissions);

    const [selectedReportPlayer, setSelectedReportPlayer] = useState<PlayerWithSubmissions | null>(null);

    function rankPlayers(players: PlayerWithSubmissions[] | undefined) {
        if (!players) {
            return undefined;
        }
        let ranked = [...players].sort((a, b) => {
            const scoreA = a.totalScore ?? 0;
            const scoreB = b.totalScore ?? 0;
            if (scoreA !== scoreB) {
                return scoreB - scoreA;
            }
            let aAccepted = a.submissions.filter(
                (submission) =>
                    submission.status === SubmissionStatus.Accepted &&
                    submission.updatedAt
            );
            let bAccepted = b.submissions.filter(
                (submission) =>
                    submission.status === SubmissionStatus.Accepted &&
                    submission.updatedAt
            );

            if (aAccepted.length !== bAccepted.length) {
                return bAccepted.length - aAccepted.length;
            }

            let aSubmissions = a.submissions.filter(
                (submission) => submission.status
            );
            let bSubmissions = b.submissions.filter(
                (submission) => submission.status
            );

            if (aSubmissions.length !== bSubmissions.length) {
                return bSubmissions.length - aSubmissions.length;
            }

            let aTotalSubmissionTime = aAccepted.reduce((total, submission) => {
                return (
                    total +
                    calculateTimeDifference(a.updatedAt, submission.updatedAt!)
                );
            }, 0);
            let bTotalSubmissionTime = bAccepted.reduce((total, submission) => {
                return (
                    total +
                    calculateTimeDifference(b.updatedAt, submission.updatedAt!)
                );
            }, 0);

            return aTotalSubmissionTime - bTotalSubmissionTime;
        });

        return ranked;
    }

    function closeModal() {
        setIsOpen(false);
        cancelQueryTimer = setTimeout(() => {
            queryClient.cancelQueries(["players"]);
        }, 1000);
    }

    function openModal() {
        clearTimeout(cancelQueryTimer);
        setIsOpen(true);
        refetch();
    }

    return (
        <>
            <div
                className="flex cursor-pointer flex-col items-center rounded-lg bg-lc-fg-light px-3 py-[10px] transition-all hover:bg-lc-fg-hover-light dark:bg-lc-fg dark:hover:bg-lc-fg-hover"
                onClick={openModal}
            >
                <div className="flex flex-row items-baseline gap-2">
                    <GraphIcon />
                    <div>Scoreboard</div>
                </div>
            </div>

            <Transition appear show={isOpen} as={Fragment}>
                <Dialog as="div" className="relative z-10" onClose={closeModal}>
                    <Transition.Child
                        as={Fragment}
                        enter="ease-out duration-300"
                        enterFrom="opacity-0"
                        enterTo="opacity-100"
                        leave="ease-in duration-200"
                        leaveFrom="opacity-100"
                        leaveTo="opacity-0"
                    >
                        <div className="fixed inset-0 bg-[hsl(0,0%,52%)] bg-opacity-50 dark:bg-lc-bg dark:bg-opacity-50" />
                    </Transition.Child>
                    <div id="modal" className="fixed inset-0 overflow-y-auto">
                        <div className="flex min-h-full items-center justify-center pl-4 pr-6">
                            <Transition.Child
                                as={Fragment}
                                enter="ease-out duration-300"
                                enterFrom="opacity-0 scale-95"
                                enterTo="opacity-100 scale-100"
                                leave="ease-in duration-200"
                                leaveFrom="opacity-100 scale-100"
                                leaveTo="opacity-0 scale-95"
                            >
                                <Dialog.Panel
                                    className={
                                        isFetching
                                            ? `flex h-[360px] w-full max-w-md transform items-center justify-center overflow-hidden rounded-2xl bg-lc-fg-light shadow-xl transition-all dark:bg-lc-fg`
                                            : `flex h-[360px] w-full max-w-md transform overflow-hidden rounded-2xl bg-lc-fg-light shadow-xl transition-all dark:bg-lc-fg`
                                    }
                                >
                                    {isFetching ? (
                                        <Spinner />
                                    ) : (
                                        <div className="flex w-full flex-col">
                                            <div className="flex items-center justify-between border-b-[0.5px] border-gray-300 px-5 py-3 dark:border-gray-500">
                                                <div className="flex flex-col gap-y-[2px]">
                                                    <Dialog.Title
                                                        as="h3"
                                                        className="text-lg font-medium leading-6 text-lc-text-light dark:text-white"
                                                    >
                                                        Scoreboard
                                                    </Dialog.Title>
                                                    <div className="text-xs text-gray-400">
                                                        {numberOfPlayersOnline}{" "}
                                                        online
                                                    </div>
                                                </div>
                                                <button onClick={closeModal}>
                                                    <XIcon />
                                                </button>
                                            </div>

                                            <Scoreboard
                                                players={rankedPlayers}
                                                roomId={roomId}
                                                onSelectPlayer={(player) => setSelectedReportPlayer(player)}
                                            />
                                        </div>
                                    )}
                                </Dialog.Panel>
                            </Transition.Child>
                        </div>
                    </div>
                </Dialog>
            </Transition>

            {selectedReportPlayer && (
                <UserReportModal
                    player={selectedReportPlayer}
                    onClose={() => setSelectedReportPlayer(null)}
                />
            )}
        </>
    );
}

function Scoreboard({
    players,
    roomId,
    onSelectPlayer,
}: {
    players: PlayerWithSubmissions[] | undefined;
    roomId: string;
    onSelectPlayer: (player: PlayerWithSubmissions) => void;
}) {
    return (
        <div className="mb-3 mt-3 flex flex-col overflow-auto text-sm font-medium text-lc-text-light dark:text-white">
            {players
                ? players.map((player, rankIndex) => {
                      const totalScore = player.totalScore ?? 0;
                      return (
                          <div
                              className="flex flex-row items-center gap-3 px-5 py-2 odd:bg-[hsl(0,0%,85%)] odd:bg-opacity-[45%] dark:odd:bg-lc-bg dark:odd:bg-opacity-[45%]"
                              key={player.id}
                          >
                              <div
                                  onClick={() => onSelectPlayer(player)}
                                  className={`flex w-36 cursor-pointer flex-row items-center gap-1.5 truncate transition-all hover:text-emerald-500 dark:hover:text-emerald-400 ${
                                      player.roomId === roomId
                                          ? ""
                                          : "text-[hsl(0,0%,15%,37%)] dark:text-[hsl(0,0%,100%,30%)]"
                                  }`}
                                  title="Click to view detailed submission report"
                              >
                                  <span className="text-xs font-bold text-gray-400">
                                      {rankIndex === 0 ? "🥇" : rankIndex === 1 ? "🥈" : rankIndex === 2 ? "🥉" : `#${rankIndex + 1}`}
                                  </span>
                                  <span className="truncate underline underline-offset-2">{player.username}</span>
                                  <span className={`ml-1 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                                      totalScore >= 0
                                          ? "bg-emerald-500/20 text-emerald-600 dark:text-emerald-400"
                                          : "bg-rose-500/20 text-rose-600 dark:text-rose-400"
                                  }`}>
                                      {totalScore > 0 ? `+${totalScore}` : totalScore}
                                  </span>
                              </div>
                              <Scores
                                  playerId={player.id}
                                  playerEnteredAt={player.updatedAt}
                                  submissions={player.submissions}
                              />
                          </div>
                      );
                  })
                : null}
        </div>
    );
}

function Scores({
    playerId,
    playerEnteredAt,
    submissions,
}: {
    playerId: number;
    playerEnteredAt: Date | string;
    submissions: PlayerSubmission[];
}) {
    function getSubmissionStatusIcon(status?: SubmissionStatus | null) {
        if (status === SubmissionStatus.Accepted) {
            return <AcceptedSubmissionIcon />;
        } else if (status === SubmissionStatus.Attempted) {
            return <AttemptedSubmissionIcon />;
        } else {
            return <NoSubmissionIcon />;
        }
    }

    function getSubmissionTime(
        playerEnteredAt: Date | string,
        submission: PlayerSubmission
    ) {
        const submissionTime = submission.updatedAt;
        if (
            submission.status !== SubmissionStatus.Accepted ||
            !submissionTime
        ) {
            return undefined;
        }

        const solvedTime = calculateTimeDifference(
            playerEnteredAt,
            submissionTime
        );

        if (solvedTime < 0) return "0s";

        const seconds = Math.floor((solvedTime / 1000) % 60);
        const minutes = Math.floor((solvedTime / (1000 * 60)) % 60);
        const hours = Math.floor(solvedTime / (1000 * 60 * 60));

        let result = "";
        if (hours > 0) {
            result += `${hours}h `;
        }
        if (minutes > 0 || hours > 0) {
            result += `${minutes}m `;
        }
        result += `${seconds}s`;
        return result.trim();
    }

    function handleClickSubmission(submission: PlayerSubmission) {
        if (submission.status !== SubmissionStatus.Accepted || !submission.url) {
            return;
        }
        window.open(submission.url, "_blank");
    }

    return (
        <div className="flex flex-1 flex-row justify-around">
            {submissions.map((submission, index) => {
                const tooltipId = `tooltip-${playerId}-${submission.titleSlug || index}`;
                const solvedTime = getSubmissionTime(playerEnteredAt, submission);
                return (
                    <div
                        onClick={() => handleClickSubmission(submission)}
                        className={
                            submission.status === SubmissionStatus.Accepted
                                ? "cursor-pointer"
                                : ""
                        }
                        key={submission.titleSlug || index}
                    >
                        <div
                            data-tooltip-id={tooltipId}
                            data-tooltip-content={solvedTime}
                        >
                            {getSubmissionStatusIcon(submission.status)}
                        </div>
                        {submission.status === SubmissionStatus.Accepted && (
                            <Tooltip id={tooltipId} />
                        )}
                    </div>
                );
            })}
        </div>
    );
}

let mockPlayers: PlayerWithSubmissions[] = [
    {
        id: 0,
        username: "turing_machine",
        updatedAt: new Date(),
        roomId: "uWOHVqaJc3",
        submissions: [
            {
                title: "Two Sum",
                titleSlug: "two-sum",
                difficulty: "Easy",
                status: SubmissionStatus.Accepted,
                updatedAt: new Date(),
                url: "https://leetcode.com",
            },
            {
                title: "Add Two Numbers",
                titleSlug: "add-two-numbers",
                difficulty: "Medium",
                status: SubmissionStatus.Accepted,
                updatedAt: new Date(),
                url: "https://leetcode.com",
            },
            {
                title: "Longest Substring Without Repeating Characters",
                titleSlug: "longest-substring-without-repeating-characters",
                difficulty: "Medium",
                status: SubmissionStatus.Accepted,
                updatedAt: new Date(),
                url: "https://leetcode.com",
            },
            {
                title: "Median of Two Sorted Arrays",
                titleSlug: "median-of-two-sorted-arrays",
                difficulty: "Hard",
                status: SubmissionStatus.Accepted,
                updatedAt: new Date(),
                url: "https://leetcode.com",
            },
        ],
    },
    {
        id: 1,
        username: "L3tt3r5",
        updatedAt: new Date(),
        roomId: "uWOHVqaJc3",
        submissions: [
            {
                title: "Two Sum",
                titleSlug: "two-sum",
                difficulty: "Easy",
                status: SubmissionStatus.Accepted,
                updatedAt: new Date(),
                url: "https://leetcode.com",
            },
            {
                title: "Add Two Numbers",
                titleSlug: "add-two-numbers",
                difficulty: "Medium",
                status: SubmissionStatus.Accepted,
                updatedAt: new Date(),
                url: "https://leetcode.com",
            },
            {
                title: "Longest Substring Without Repeating Characters",
                titleSlug: "longest-substring-without-repeating-characters",
                difficulty: "Medium",
                status: SubmissionStatus.Attempted,
                updatedAt: new Date(),
                url: "https://leetcode.com",
            },
            {
                title: "Median of Two Sorted Arrays",
                titleSlug: "median-of-two-sorted-arrays",
                difficulty: "Hard",
                status: SubmissionStatus.Accepted,
                updatedAt: new Date(),
                url: "https://leetcode.com",
            },
        ],
    },
    {
        id: 2,
        username: "marwanhawari",
        updatedAt: new Date(),
        roomId: "uWOHVqaJc3",
        submissions: [
            {
                title: "Two Sum",
                titleSlug: "two-sum",
                difficulty: "Easy",
                status: SubmissionStatus.Accepted,
                updatedAt: new Date(),
                url: "https://leetcode.com",
            },
            {
                title: "Add Two Numbers",
                titleSlug: "add-two-numbers",
                difficulty: "Medium",
                status: SubmissionStatus.Accepted,
                updatedAt: new Date(),
                url: "https://leetcode.com",
            },
            {
                title: "Longest Substring Without Repeating Characters",
                titleSlug: "longest-substring-without-repeating-characters",
                difficulty: "Medium",
                status: SubmissionStatus.Attempted,
                updatedAt: new Date(),
                url: "https://leetcode.com",
            },
            {
                title: "Median of Two Sorted Arrays",
                titleSlug: "median-of-two-sorted-arrays",
                difficulty: "Hard",
                status: SubmissionStatus.Attempted,
                updatedAt: new Date(),
                url: "https://leetcode.com",
            },
        ],
    },
    {
        id: 3,
        username: "curly_fries6",
        updatedAt: new Date(),
        roomId: "uWOHVqaJc3",
        submissions: [
            {
                title: "Two Sum",
                titleSlug: "two-sum",
                difficulty: "Easy",
                status: SubmissionStatus.Accepted,
                updatedAt: new Date(),
                url: "https://leetcode.com",
            },
            {
                title: "Add Two Numbers",
                titleSlug: "add-two-numbers",
                difficulty: "Medium",
                status: SubmissionStatus.Attempted,
                updatedAt: new Date(),
                url: "https://leetcode.com",
            },
            {
                title: "Longest Substring Without Repeating Characters",
                titleSlug: "longest-substring-without-repeating-characters",
                difficulty: "Medium",
                status: SubmissionStatus.Accepted,
                updatedAt: new Date(),
                url: "https://leetcode.com",
            },
            {
                title: "Median of Two Sorted Arrays",
                titleSlug: "median-of-two-sorted-arrays",
                difficulty: "Hard",
                status: undefined,
                updatedAt: new Date(),
                url: "https://leetcode.com",
            },
        ],
    },
    {
        id: 4,
        username: "pineflamingo",
        updatedAt: new Date(),
        roomId: "uWOHVqaJc3",
        submissions: [
            {
                title: "Two Sum",
                titleSlug: "two-sum",
                difficulty: "Easy",
                status: SubmissionStatus.Accepted,
                updatedAt: new Date(),
                url: "https://leetcode.com",
            },
            {
                title: "Add Two Numbers",
                titleSlug: "add-two-numbers",
                difficulty: "Medium",
                status: SubmissionStatus.Attempted,
                updatedAt: new Date(),
                url: "https://leetcode.com",
            },
            {
                title: "Longest Substring Without Repeating Characters",
                titleSlug: "longest-substring-without-repeating-characters",
                difficulty: "Medium",
                status: undefined,
                updatedAt: new Date(),
                url: "https://leetcode.com",
            },
            {
                title: "Median of Two Sorted Arrays",
                titleSlug: "median-of-two-sorted-arrays",
                difficulty: "Hard",
                status: SubmissionStatus.Attempted,
                updatedAt: new Date(),
                url: "https://leetcode.com",
            },
        ],
    },
    {
        id: 5,
        username: "rat_code",
        updatedAt: new Date(),
        roomId: "uWOHVqaJc3",
        submissions: [
            {
                title: "Two Sum",
                titleSlug: "two-sum",
                difficulty: "Easy",
                status: SubmissionStatus.Attempted,
                updatedAt: new Date(),
                url: "https://leetcode.com",
            },
            {
                title: "Add Two Numbers",
                titleSlug: "add-two-numbers",
                difficulty: "Medium",
                status: undefined,
                updatedAt: new Date(),
                url: "https://leetcode.com",
            },
            {
                title: "Longest Substring Without Repeating Characters",
                titleSlug: "longest-substring-without-repeating-characters",
                difficulty: "Medium",
                status: undefined,
                updatedAt: new Date(),
                url: "https://leetcode.com",
            },
            {
                title: "Median of Two Sorted Arrays",
                titleSlug: "median-of-two-sorted-arrays",
                difficulty: "Hard",
                status: undefined,
                updatedAt: new Date(),
                url: "https://leetcode.com",
            },
        ],
    },
    {
        id: 6,
        username: "mangotree22",
        updatedAt: new Date(),
        roomId: "uWOHVqaJc3",
        submissions: [
            {
                title: "Two Sum",
                titleSlug: "two-sum",
                difficulty: "Easy",
                status: SubmissionStatus.Attempted,
                updatedAt: new Date(),
                url: "https://leetcode.com",
            },
            {
                title: "Add Two Numbers",
                titleSlug: "add-two-numbers",
                difficulty: "Medium",
                status: undefined,
                updatedAt: new Date(),
                url: "https://leetcode.com",
            },
            {
                title: "Longest Substring Without Repeating Characters",
                titleSlug: "longest-substring-without-repeating-characters",
                difficulty: "Medium",
                status: undefined,
                updatedAt: new Date(),
                url: "https://leetcode.com",
            },
            {
                title: "Median of Two Sorted Arrays",
                titleSlug: "median-of-two-sorted-arrays",
                difficulty: "Hard",
                status: undefined,
                updatedAt: new Date(),
                url: "https://leetcode.com",
            },
        ],
    },
];

function UserReportModal({
    player,
    onClose,
}: {
    player: PlayerWithSubmissions | null;
    onClose: () => void;
}) {
    if (!player) return null;

    const totalScore = player.totalScore ?? 0;
    const acceptedCount =
        player.acceptedCount ??
        player.submissions.filter((s) => s.status === SubmissionStatus.Accepted)
            .length;
    const failedCount = player.failedAttemptsCount ?? 0;

    return (
        <Transition appear show={Boolean(player)} as={Fragment}>
            <Dialog as="div" className="relative z-20" onClose={onClose}>
                <Transition.Child
                    as={Fragment}
                    enter="ease-out duration-300"
                    enterFrom="opacity-0"
                    enterTo="opacity-100"
                    leave="ease-in duration-200"
                    leaveFrom="opacity-100"
                    leaveTo="opacity-0"
                >
                    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" />
                </Transition.Child>
                <div className="fixed inset-0 overflow-y-auto">
                    <div className="flex min-h-full items-center justify-center p-4">
                        <Transition.Child
                            as={Fragment}
                            enter="ease-out duration-300"
                            enterFrom="opacity-0 scale-95"
                            enterTo="opacity-100 scale-100"
                            leave="ease-in duration-200"
                            leaveFrom="opacity-100 scale-100"
                            leaveTo="opacity-0 scale-95"
                        >
                            <Dialog.Panel className="w-full max-w-lg overflow-hidden rounded-2xl bg-lc-fg-light p-5 shadow-2xl transition-all dark:bg-lc-fg dark:text-white">
                                <div className="flex items-center justify-between border-b border-gray-200 pb-3 dark:border-gray-700">
                                    <div>
                                        <Dialog.Title
                                            as="h3"
                                            className="text-xl font-bold text-lc-text-light dark:text-white"
                                        >
                                            📊 {player.username}'s Report
                                        </Dialog.Title>
                                        <p className="text-xs text-gray-500 dark:text-gray-400">
                                            Detailed submission history & scoring breakdown
                                        </p>
                                    </div>
                                    <button
                                        onClick={onClose}
                                        className="rounded-lg p-1.5 hover:bg-gray-200 dark:hover:bg-gray-700 transition-all"
                                    >
                                        <XIcon />
                                    </button>
                                </div>

                                <div className="my-4 grid grid-cols-3 gap-2 text-center">
                                    <div className="rounded-xl bg-gray-100 p-2.5 dark:bg-lc-fg-modal">
                                        <div className="text-[11px] font-medium text-gray-400 uppercase tracking-wider">
                                            Total Score
                                        </div>
                                        <div
                                            className={`text-lg font-extrabold ${
                                                totalScore >= 0
                                                    ? "text-emerald-500 dark:text-emerald-400"
                                                    : "text-rose-500 dark:text-rose-400"
                                            }`}
                                        >
                                            {totalScore > 0
                                                ? `+${totalScore}`
                                                : totalScore}{" "}
                                            pts
                                        </div>
                                    </div>
                                    <div className="rounded-xl bg-gray-100 p-2.5 dark:bg-lc-fg-modal">
                                        <div className="text-[11px] font-medium text-gray-400 uppercase tracking-wider">
                                            Accepted (+100)
                                        </div>
                                        <div className="text-lg font-extrabold text-emerald-500 dark:text-emerald-400">
                                            {acceptedCount}
                                        </div>
                                    </div>
                                    <div className="rounded-xl bg-gray-100 p-2.5 dark:bg-lc-fg-modal">
                                        <div className="text-[11px] font-medium text-gray-400 uppercase tracking-wider">
                                            Failed (-5)
                                        </div>
                                        <div className="text-lg font-extrabold text-rose-500 dark:text-rose-400">
                                            {failedCount}
                                        </div>
                                    </div>
                                </div>

                                <div className="max-h-80 overflow-y-auto pr-1 space-y-3">
                                    {player.submissions.map((sub, idx) => {
                                        const attempts = sub.attempts || [];
                                        return (
                                            <div
                                                key={sub.titleSlug || idx}
                                                className="rounded-xl border border-gray-200 bg-white/60 p-3.5 dark:border-gray-700 dark:bg-lc-fg-modal/50"
                                            >
                                                <div className="flex items-center justify-between mb-2">
                                                    <span className="font-semibold text-sm text-lc-text-light dark:text-white">
                                                        {sub.title}
                                                    </span>
                                                    <span
                                                        className={`text-xs font-bold px-2 py-0.5 rounded-md ${
                                                            (sub.score ?? 0) >= 0
                                                                ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                                                                : "bg-rose-500/15 text-rose-600 dark:text-rose-400"
                                                        }`}
                                                    >
                                                        {sub.score !== undefined
                                                            ? `${
                                                                  sub.score > 0
                                                                      ? "+"
                                                                      : ""
                                                              }${sub.score} pts`
                                                            : "0 pts"}
                                                    </span>
                                                </div>
                                                {attempts.length === 0 ? (
                                                    <div className="text-xs italic text-gray-400">
                                                        No submission attempts recorded
                                                    </div>
                                                ) : (
                                                    <div className="space-y-1.5">
                                                        {attempts.map((att, aIdx) => (
                                                            <div
                                                                key={att.id || aIdx}
                                                                className="flex items-center justify-between text-xs rounded-lg bg-gray-100 px-3 py-1.5 dark:bg-lc-fg-modal"
                                                            >
                                                                <span
                                                                    className={
                                                                        att.status ===
                                                                        SubmissionStatus.Accepted
                                                                            ? "text-emerald-500 font-bold"
                                                                            : "text-rose-400 font-medium"
                                                                    }
                                                                >
                                                                    {att.status ===
                                                                    SubmissionStatus.Accepted
                                                                        ? "✓ Accepted (+100 pts)"
                                                                        : "✗ Failed Attempt (-5 pts)"}
                                                                </span>
                                                                {att.url && (
                                                                    <a
                                                                        href={att.url}
                                                                        target="_blank"
                                                                        rel="noopener noreferrer"
                                                                        className="text-blue-500 hover:text-blue-400 font-medium underline underline-offset-2"
                                                                    >
                                                                        View Submission ↗
                                                                    </a>
                                                                )}
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            </Dialog.Panel>
                        </Transition.Child>
                    </div>
                </div>
            </Dialog>
        </Transition>
    );
}
