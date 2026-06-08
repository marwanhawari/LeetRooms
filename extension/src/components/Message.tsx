import { ChatEvent, MessageInterface } from "../types/Message";

// This just needs to be here so that these colors get bundled in the final distribution.
// The userColor is actually assigned on the server.
const colorChoices = [
    "text-red-400",
    "text-orange-400",
    "text-amber-400",
    "text-yellow-400",
    "text-green-400",
    "text-emerald-400",
    "text-teal-400",
    "text-cyan-400",
    "text-sky-400",
    "text-blue-400",
    "text-indigo-400",
    "text-violet-400",
    "text-purple-400",
    "text-fuchsia-400",
    "text-pink-400",
    "text-rose-400",
];

function TipsCharacter({ mood }: { mood: "smile" | "sad" | "neutral" }) {
    const mouth =
        mood === "smile"
            ? "M11 18.2c1.35 1.6 3.45 2.35 5.85 2.35s4.5-.75 5.85-2.35"
            : mood === "sad"
            ? "M11 20.55c1.35-1.6 3.45-2.35 5.85-2.35s4.5.75 5.85 2.35"
            : "M12.2 19.15h9.3";

    return (
        <svg
            className="mt-0.5 h-7 w-7 shrink-0 drop-shadow-sm"
            viewBox="0 0 32 32"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
        >
            <path
                d="M16.7 3.4C9.9 3.4 4.8 8.08 4.8 14.14v12.04l5.78-3.38c1.76.93 3.86 1.43 6.12 1.43 6.77 0 11.9-4.67 11.9-10.62S23.47 3.4 16.7 3.4Z"
                fill="#3A5BEF"
                fillRule="evenodd"
                clipRule="evenodd"
            />
            <circle cx="11.55" cy="14.2" r="1.95" fill="white" />
            <circle cx="21.85" cy="14.2" r="1.95" fill="white" />
            <path
                d={mouth}
                stroke="white"
                strokeWidth="2.1"
                strokeLinecap="round"
                fill="none"
            />
        </svg>
    );
}

function EventMessage({
    message,
    mood,
    tone,
}: {
    message: MessageInterface;
    mood: "smile" | "sad" | "neutral";
    tone: "default" | "success" | "warning";
}) {
    const toneClass =
        tone === "success"
            ? "bg-[#EAF0FF] ring-1 ring-[#3A5BEF]/20 dark:bg-[#26345F]"
            : tone === "warning"
            ? "bg-[#FFF0F0] ring-1 ring-red-400/20 dark:bg-[#4A2A32]"
            : "bg-lc-fg-message-light ring-1 ring-[#3A5BEF]/10 dark:bg-[hsl(0,0%,20%)]";

    return (
        <li
            className={`flex flex-row items-start gap-x-2 rounded-md px-2 py-1.5 ${toneClass}`}
        >
            <TipsCharacter mood={mood} />
            <span>
                <span className={`${message.color} font-bold`}>
                    {`${message.username}`}&nbsp;&nbsp;
                </span>
                <span className="chat-message">{`${message.body}`}</span>
            </span>
        </li>
    );
}

export default function Message({ message }: { message: MessageInterface }) {
    switch (message.chatEvent) {
        case ChatEvent.Message:
            return (
                <li className="flex flex-row items-start gap-x-1">
                    <span>
                        <span className={`${message.color} font-bold`}>
                            {message.username}
                        </span>
                        <span>:&nbsp;</span>
                        <span className="chat-message">{`${message.body}`}</span>
                    </span>
                </li>
            );
        case ChatEvent.Join:
        case ChatEvent.Leave:
            return <EventMessage message={message} mood="neutral" tone="default" />;
        case ChatEvent.Submit:
            return <EventMessage message={message} mood="neutral" tone="default" />;
        case ChatEvent.Verdict:
            return <EventMessage message={message} mood="sad" tone="warning" />;
        case ChatEvent.Accepted:
            return <EventMessage message={message} mood="smile" tone="success" />;
        case ChatEvent.Complete:
            return <EventMessage message={message} mood="smile" tone="success" />;
    }
}
