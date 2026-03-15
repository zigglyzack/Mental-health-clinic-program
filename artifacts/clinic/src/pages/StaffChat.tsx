import { useRef, useEffect, useState } from "react";
import { useParams, Link } from "wouter";
import { useGetCurrentUser, useGetPatientById, useGetChatMessages, useSendChatMessage } from "@workspace/api-client-react";
import { Button } from "@/components/ui/Button";
import { queryClient } from "@/App";
import { ArrowLeft, Send, MessageCircle, User2, UserCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";

function formatTime(dateStr: string) {
  return new Date(dateStr).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}
function formatDay(dateStr: string) {
  return new Date(dateStr).toLocaleDateString([], { weekday: "long", month: "short", day: "numeric" });
}

export default function StaffChat() {
  const params = useParams();
  const patientId = parseInt(params.patientId || "0");

  const { data: user } = useGetCurrentUser();
  const { data: patient, isLoading: patientLoading } = useGetPatientById(patientId);
  const { data: messages = [], isLoading } = useGetChatMessages(patientId, {
    query: { enabled: !!patientId, refetchInterval: 5000 },
  });

  const [content, setContent] = useState("");
  const sendMutation = useSendChatMessage();
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = () => {
    if (!content.trim()) return;
    sendMutation.mutate({ patientId, data: { content: content.trim() } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: [`/api/chat/${patientId}`] });
        setContent("");
      },
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // Group by day
  const grouped: { day: string; msgs: typeof messages }[] = [];
  messages.forEach((msg) => {
    const day = formatDay(msg.createdAt);
    const last = grouped[grouped.length - 1];
    if (last && last.day === day) last.msgs.push(msg);
    else grouped.push({ day, msgs: [msg] });
  });

  const canChat = user?.role === "student" && patient?.studentId === user?.id;

  if (patientLoading) return <div className="animate-pulse h-96 bg-secondary/50 rounded-3xl" />;
  if (!patient) return <div className="text-center text-destructive font-bold mt-20">Patient not found.</div>;

  return (
    <div className="space-y-4 flex flex-col h-[calc(100vh-8rem)]">
      {/* Back & header */}
      <div>
        <Link href={`/patients/${patientId}`} className="inline-flex items-center text-sm font-medium text-muted-foreground hover:text-primary transition-colors mb-4">
          <ArrowLeft className="w-4 h-4 mr-2" /> Back to {patient.name}
        </Link>
        <div className="bg-white border border-border rounded-2xl p-4 flex items-center gap-3 shadow-sm">
          <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xl">
            {patient.name[0]}
          </div>
          <div>
            <p className="font-display font-bold text-lg">{patient.name}</p>
            <p className="text-xs text-muted-foreground">Private conversation — visible to therapist and patient only</p>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto bg-white rounded-2xl border border-border p-4 space-y-6 shadow-sm">
        {isLoading ? (
          <div className="flex items-center justify-center h-full">
            <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full" />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <MessageCircle className="w-16 h-16 text-muted-foreground/20 mb-4" />
            <p className="font-medium text-foreground">No messages yet</p>
            <p className="text-sm text-muted-foreground mt-1">Start the conversation with {patient.name}</p>
          </div>
        ) : (
          grouped.map(({ day, msgs }) => (
            <div key={day}>
              <div className="flex items-center gap-3 my-4">
                <div className="flex-1 h-px bg-border" />
                <span className="text-xs text-muted-foreground font-medium px-2">{day}</span>
                <div className="flex-1 h-px bg-border" />
              </div>
              <div className="space-y-3">
                {msgs.map((msg) => {
                  const isMe = msg.senderType === "staff";
                  return (
                    <div key={msg.id} className={cn("flex gap-3 items-end", isMe ? "flex-row-reverse" : "flex-row")}>
                      <div className={cn(
                        "w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0",
                        isMe ? "bg-primary/10 text-primary" : "bg-emerald-100 text-emerald-700"
                      )}>
                        {isMe ? <User2 className="w-4 h-4" /> : <UserCircle2 className="w-4 h-4" />}
                      </div>
                      <div className={cn("max-w-[75%] flex flex-col", isMe ? "items-end" : "items-start")}>
                        <div className={cn(
                          "px-4 py-2.5 rounded-2xl text-sm leading-relaxed",
                          isMe ? "bg-primary text-primary-foreground rounded-br-sm" : "bg-secondary text-foreground rounded-bl-sm"
                        )}>
                          {msg.content}
                        </div>
                        <span className="text-[10px] text-muted-foreground px-1 mt-1">
                          {msg.senderName} · {formatTime(msg.createdAt)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input — only the assigned therapist can send */}
      {!canChat ? (
        <div className="p-4 bg-secondary/50 border border-border rounded-2xl text-center text-sm text-muted-foreground">
          {user?.role === "supervisor" || user?.role === "admin"
            ? "Supervisors and admins can view chat history but cannot send messages."
            : "Only the assigned therapist can send messages to this patient."}
        </div>
      ) : (
        <div className="flex gap-3">
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type a message... (Enter to send)"
            rows={2}
            className="flex-1 resize-none rounded-2xl border border-border bg-white px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
          />
          <Button
            onClick={handleSend}
            disabled={!content.trim() || sendMutation.isPending}
            isLoading={sendMutation.isPending}
            className="self-end h-12 w-12 p-0 rounded-2xl"
          >
            {!sendMutation.isPending && <Send className="w-5 h-5" />}
          </Button>
        </div>
      )}
    </div>
  );
}
