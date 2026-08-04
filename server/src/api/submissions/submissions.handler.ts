import { SubmissionStatus } from "@prisma/client";
import { Request, Response, NextFunction } from "express";
import prisma from "../../index";
import { getUserRoomSession, io } from "../app";
import { SubmissionRequestBody } from "./submissions.model";
import { MessageInterface, ChatEvent } from "../../types/Message";
import { RoomSession } from "../../types/Session";
import { PlayerSubmission, PlayerWithSubmissions } from "../rooms/rooms.model";

export async function createSubmission(
    req: Request,
    res: Response,
    next: NextFunction
) {
    try {
        await prisma.$transaction(async (prisma) => {
            let room = await getUserRoomSession(req.session.passport.user.id);
            if (!room?.roomId) {
                throw new Error("Could not find a room for the current user");
            }
            let userId = req.session.passport.user.id;
            let roomId = room.roomId;

            let submissionRequestBody: SubmissionRequestBody = req.body;
            let {
                submissionStatus,
                questionTitleSlug,
                url: submissionUrl,
                code: submissionCode,
                lang: submissionLang,
            } = submissionRequestBody;

            if (
                submissionStatus !== SubmissionStatus.Accepted &&
                submissionStatus !== SubmissionStatus.Attempted
            ) {
                throw new Error("Invalid submission status");
            }

            if (!submissionUrl.includes(questionTitleSlug)) {
                throw new Error("Invalid questionTitleSlug");
            }

            if (
                !submissionUrl.startsWith(
                    `https://leetcode.com/problems/${questionTitleSlug}/submissions/`
                )
            ) {
                throw new Error("Invalid submission URL");
            }

            let question = await prisma.question.findUnique({
                where: {
                    titleSlug: questionTitleSlug,
                },
            });
            if (!question) {
                throw new Error(
                    "Could not find a question with the given titleSlug"
                );
            }
            let questionId = question.id;

            await prisma.submission.create({
                data: {
                    userId: userId,
                    roomId: roomId,
                    questionId: questionId,
                    status: submissionStatus,
                    url: submissionUrl,
                    code: submissionCode,
                    lang: submissionLang,
                },
            });

            // Notify all room members to refresh the scorecard
            io.to(roomId).emit("submission-update");

            if (submissionStatus !== SubmissionStatus.Accepted) {
                return res.json(200);
            }

            let response: PlayerWithSubmissions[] =
                await prisma.$queryRaw`SELECT u.id, u.username, ru."joinedAt" as "updatedAt", json_agg(json_build_object(
                'questionId', q.id,
                'title', q.title,
                'titleSlug', q."titleSlug",
                'difficulty', q.difficulty,
                'status', s.status,
                'updatedAt', s."updatedAt",
                'url', s.url,
                'code', s.code,
                'lang', s.lang
            ) ORDER BY q.id) as submissions
            FROM "User" u
            JOIN "RoomUser" ru ON u.id = ru."userId" AND ru."roomId" = ${roomId}
            LEFT JOIN "RoomQuestion" rq ON rq."roomId" = ${roomId}
            LEFT JOIN "Question" q ON rq."questionId" = q.id
            LEFT JOIN "Submission" s ON s."questionId" = rq."questionId" AND s."roomId" = ${roomId} AND s."userId" = u.id
            WHERE u.id = ${userId}
            GROUP BY u.id, ru."joinedAt";`;

            let allAccepted = response.every((player) => {
                return player.submissions.every((submission) => {
                    return submission.status === SubmissionStatus.Accepted;
                });
            });

            let lastAcceptedSubmission = response[0].submissions.filter(
                (submission) => {
                    return submission.titleSlug === questionTitleSlug;
                }
            )[0];

            let playerEnteredAt = response[0].updatedAt;

            let completedTimeString = getSubmissionTime(
                playerEnteredAt,
                lastAcceptedSubmission
            );

            if (allAccepted && completedTimeString) {
                sendCompletedRoomMessage(
                    req.session.passport.user.username,
                    room,
                    completedTimeString
                );
            }
            return res.json(200);
        });
    } catch (error) {
        return next(error);
    }
}

function sendCompletedRoomMessage(
    username: string,
    room: RoomSession,
    completedTimeString: string
) {
    let completedRoomMessage: MessageInterface = {
        timestamp: Date.now(),
        username: username,
        body: `completed the room in ${completedTimeString}!`,
        chatEvent: ChatEvent.Complete,
        color: room.userColor,
    };
    io.to(room.roomId).emit("chat-message", completedRoomMessage);
}

function calculateTimeDifference(playerEnteredAt: Date | string, submittedAt: Date | string) {
    const dateConvertedSubmissionTime = new Date(submittedAt);
    const dateConvertedPlayerEnteredAt = new Date(playerEnteredAt);

    return dateConvertedSubmissionTime.getTime() - dateConvertedPlayerEnteredAt.getTime();
}

function getSubmissionTime(
    playerEnteredAt: Date | string,
    submission: PlayerSubmission
) {
    const submissionTime = submission.updatedAt;
    if (submission.status !== SubmissionStatus.Accepted || !submissionTime) {
        return undefined;
    }

    const solvedTime = calculateTimeDifference(playerEnteredAt, submissionTime);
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
