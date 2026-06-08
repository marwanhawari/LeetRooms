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
    return (
        <span className="relative inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#3A5BEF] align-middle shadow-sm">
            <span className="absolute bottom-[-3px] left-[5px] h-0 w-0 border-l-[5px] border-r-[1px] border-t-[6px] border-l-transparent border-r-transparent border-t-[#3A5BEF]" />
            <span className="absolute left-[6px] top-[10px] h-1.5 w-1.5 rounded-full bg-white" />
            <span className="absolute right-[6px] top-[10px] h-1.5 w-1.5 rounded-full bg-white" />
            {mood === "smile" ? (
                <span className="absolute left-[10px] top-[13px] h-[5px] w-[7px] rounded-b-full border-b-2 border-white" />
            ) : mood === "sad" ? (
                <span className="absolute left-[10px] top-[15px] h-[5px] w-[7px] rounded-t-full border-t-2 border-white" />
            ) : (
                <span className="absolute left-[10px] top-[14px] h-[2px] w-[7px] rounded-full bg-white" />
            )}
        </span>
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
