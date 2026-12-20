export default function TypingIndicator() {
  return (
    <div className="mt-3 flex animate-fade-in" aria-label="typing">
      <div className="flex items-center gap-1 rounded-2xl rounded-tl-md bg-base-100 px-4 py-3 text-base-content/60 shadow-sm">
        <span className="typing-dot" /><span className="typing-dot" /><span className="typing-dot" />
      </div>
    </div>
  );
}
