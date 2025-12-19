import { useEffect, useRef, useState } from "react";
import dialogueSkip from "../assets/audio/skip.mp3";
import type { Chapter, InlineNode, Choice } from "../utils/types";

type Props = {
  chapter: Chapter;
  userName: string;
  onComplete?: () => void;
  onApplyEffects?: (effects?: { affection?: number }) => void;
};

export default function DialogueBox({
  chapter,
  userName,
  onComplete,
  onApplyEffects,
}: Props) {
  const [script, setScript] = useState<InlineNode[]>(
    chapter.nodes[chapter.startNode]
  );
  const [index, setIndex] = useState(0);
  const [displayText, setDisplayText] = useState("");
  const [isTyping, setIsTyping] = useState(false);

  console.log(isTyping);

  const typingRef = useRef<number | null>(null);
  const line = script[index];
  const formatText = (text: string) =>
    String(text).charAt(0).toUpperCase() + String(text).slice(1);

  const resolvedText = line.text.replace("{name}", userName);
  const speaker =
    line.speaker === "{name}" ? userName : formatText(line.speaker);

  useEffect(() => {
    let i = 0;
    setDisplayText("");
    setIsTyping(true);

    typingRef.current = window.setInterval(() => {
      if (i < resolvedText.length) {
        setDisplayText((p) => p + resolvedText[i - 1]);
        i++;
      } else {
        clearInterval(typingRef.current!);
        setIsTyping(false);
      }
    }, 20);

    return () => {
      if (typingRef.current) clearInterval(typingRef.current);
    };
  }, [index, script]);

  const handleNext = () => {
    const clickSound = new Audio(dialogueSkip);
    clickSound.volume = 0.3;

    if (isTyping) {
      setDisplayText(resolvedText);
      setIsTyping(false);
      if (typingRef.current) clearInterval(typingRef.current);
      return;
    }

    if (line.end) {
      onComplete?.();
      clickSound.play();
      return;
    }

    if (line.choices) {
      return;
    }

    if (index < script.length - 1) {
      setIndex((i) => i + 1);
      setIsTyping(true);
      clickSound.play();
    } else {
      onComplete?.();
      clickSound.play();
    }
  };

  const choose = (choice: Choice) => {
    onApplyEffects?.(choice.effects);

    const injected = Array.isArray(choice.next) ? choice.next : [choice.next];

    setScript((prev) => {
      const before = prev.slice(0, index + 1);
      const after = prev.slice(index + 1);
      console.log([before, injected, after]);

      return [...before, ...injected, ...after];
    });

    setIndex((i) => i + 1);
  };

  return (
    <div
      className="cursor-pointer rounded-2xl border border-black py-5 px-10 relative w-xl min-h-24 flex flex-col justify-center"
      onClick={handleNext}
    >
      <h2 className="absolute text-2xl -top-5 left-5 bg-amber-500 py-1 px-2.5 rounded-xl">
        {speaker}
      </h2>
      <p className="select-none">{displayText}</p>

      {!isTyping && line.choices && (
        <div className="w-full flex flex-col gap-2 mt-2">
          {line.choices.map((c, i) => (
            <button
              className="bg-amber-50/75 text-black text-start hover:bg-pink-100 transition-colors"
              key={i}
              onClick={(e) => {
                e.stopPropagation();
                choose(c);
              }}
            >
              {c.text}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
