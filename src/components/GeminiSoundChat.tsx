import React, { useState, useRef, useEffect } from "react";
import {
  Send,
  Sparkles,
  Bot,
  User,
  Zap,
  Play,
  Check,
  ChevronDown,
  Layers,
  Wand2,
  Trash2,
} from "lucide-react";
import { ChatMessage, SoundPreset } from "../types";
import { playPreset } from "../lib/audioEngine";

interface GeminiSoundChatProps {
  onLoadPreset: (preset: SoundPreset) => void;
  currentPreset: SoundPreset;
}

export const GeminiSoundChat: React.FC<GeminiSoundChatProps> = ({
  onLoadPreset,
  currentPreset,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome-msg",
      role: "model",
      content: `Hello creator! I'm **SonicForge AI**, your audio director & sound synthesis engineer. 🎧

Describe any sound effect you need for your game, YouTube video, podcast, or app (e.g. *"futuristic plasma shield recharge"*, *"spooky haunted floor creak"*, or *"satisfying mobile level-up chime"*). 

I'll explain the acoustic sound design layering and give you an instant preset you can load directly into the synthesizer!`,
      timestamp: Date.now(),
    },
  ]);

  const [inputPrompt, setInputPrompt] = useState("");
  const [selectedModel, setSelectedModel] = useState<
    "gemini-3.5-flash" | "gemini-3.1-flash-lite" | "gemini-3.1-pro-preview"
  >("gemini-3.5-flash");
  const [isLoading, setIsLoading] = useState(false);
  const [appliedPresetId, setAppliedPresetId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const quickPrompts = [
    "Punchy sci-fi laser blast with electric tail",
    "Cozy fireplace crackle with soothing rain bed",
    "YouTube notification chime for subscribe popup",
    "Dramatic cinematic horror tension riser",
    "Satisfying wooden button click for UI",
    "8-bit retro arcade jump sound effect",
  ];

  // Helper to extract JSON preset from markdown response
  const parsePresetFromText = (text: string): Partial<SoundPreset> | null => {
    try {
      const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
      if (jsonMatch && jsonMatch[1]) {
        const parsed = JSON.parse(jsonMatch[1]);
        if (parsed.name || parsed.waveform || parsed.generator) {
          return parsed.generator ? { name: parsed.name, ...parsed.generator } : parsed;
        }
      }
    } catch (_) {}
    return null;
  };

  const handleSendMessage = async (userText: string) => {
    if (!userText.trim() || isLoading) return;

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: userText.trim(),
      timestamp: Date.now(),
    };

    const updatedHistory = [...messages, userMessage];
    setMessages(updatedHistory);
    setInputPrompt("");
    setIsLoading(true);

    try {
      const response = await fetch("/api/gemini/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: updatedHistory.map((m) => ({
            role: m.role,
            content: m.content,
          })),
          model: selectedModel,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to communicate with Gemini AI.");
      }

      const botReply = data.text || "No response received.";
      const extracted = parsePresetFromText(botReply);

      const botMessage: ChatMessage = {
        id: `model-${Date.now()}`,
        role: "model",
        content: botReply,
        timestamp: Date.now(),
        extractedPreset: extracted || undefined,
      };

      setMessages((prev) => [...prev, botMessage]);
    } catch (err: any) {
      console.error("Chat Error:", err);
      const errorMessage: ChatMessage = {
        id: `err-${Date.now()}`,
        role: "model",
        content: `⚠️ **Error:** ${err.message || "Failed to reach AI service. Please verify your connection."}`,
        timestamp: Date.now(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleApplyPreset = (msgId: string, partialPreset: any) => {
    // Construct full valid SoundPreset merging with defaults
    const newPreset: SoundPreset = {
      ...currentPreset,
      id: `ai-${Date.now()}`,
      name: partialPreset.name || "AI Generated Sound",
      category: partialPreset.category || "Sci-Fi & Cyberpunk",
      duration: partialPreset.duration || currentPreset.duration,
      waveform: partialPreset.waveform || currentPreset.waveform,
      pitch: {
        ...currentPreset.pitch,
        ...(partialPreset.pitch || {}),
        baseFreq: partialPreset.baseFreq || partialPreset.pitch?.baseFreq || currentPreset.pitch.baseFreq,
        pitchEnvelopeEnabled: partialPreset.pitchEnvelope ? true : currentPreset.pitch.pitchEnvelopeEnabled,
        startFreq: partialPreset.pitchEnvelope?.startFreq || currentPreset.pitch.startFreq,
        endFreq: partialPreset.pitchEnvelope?.endFreq || currentPreset.pitch.endFreq,
        pitchCurve: partialPreset.pitchEnvelope?.curve || currentPreset.pitch.pitchCurve,
      },
      envelope: {
        ...currentPreset.envelope,
        ...(partialPreset.envelope || {}),
      },
      fm: {
        ...currentPreset.fm,
        ...(partialPreset.fm || {}),
      },
      filter: {
        ...currentPreset.filter,
        ...(partialPreset.filter || {}),
      },
      distortion: {
        ...currentPreset.distortion,
        ...(partialPreset.distortion || {}),
      },
      ambientTexture: {
        ...currentPreset.ambientTexture,
        ...(partialPreset.ambientTexture || {}),
      },
      reverb: {
        ...currentPreset.reverb,
        ...(partialPreset.effects?.reverb || {}),
      },
      delay: {
        ...currentPreset.delay,
        ...(partialPreset.effects?.delay || {}),
      },
    };

    onLoadPreset(newPreset);
    setAppliedPresetId(msgId);
    // Play preview
    playPreset(newPreset);
  };

  const handleClearChat = () => {
    setMessages([
      {
        id: "welcome-msg-reset",
        role: "model",
        content: "Chat cleared! What sound effect or audio atmosphere shall we craft next?",
        timestamp: Date.now(),
      },
    ]);
  };

  return (
    <div className="flex flex-col h-[680px] rounded-3xl bg-zinc-950/90 border border-zinc-800 shadow-2xl overflow-hidden backdrop-blur-md">
      {/* Top Header */}
      <div className="flex items-center justify-between px-5 py-3.5 bg-zinc-900/80 border-b border-zinc-800/80">
        <div className="flex items-center space-x-3">
          <div className="relative p-2 rounded-2xl bg-gradient-to-tr from-cyan-500 to-blue-600 text-white shadow-md shadow-cyan-500/20">
            <Bot className="w-5 h-5" />
            <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-zinc-900" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white flex items-center space-x-1.5">
              <span>SonicForge AI Sound Director</span>
              <span className="px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 text-[10px] font-semibold">
                Multi-Turn Chat
              </span>
            </h2>
            <p className="text-[11px] text-zinc-400">
              Conversational foley sound designer with direct synthesizer loading
            </p>
          </div>
        </div>

        {/* Model Selector & Clear */}
        <div className="flex items-center space-x-2">
          <div className="relative">
            <select
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value as any)}
              className="appearance-none pl-3 pr-7 py-1.5 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-zinc-200 font-mono focus:outline-none focus:border-cyan-500 cursor-pointer"
            >
              <option value="gemini-3.5-flash">gemini-3.5-flash (General / Smart)</option>
              <option value="gemini-3.1-flash-lite">gemini-3.1-flash-lite (Fast Tasks)</option>
              <option value="gemini-3.1-pro-preview">gemini-3.1-pro-preview (Complex Tasks)</option>
            </select>
            <ChevronDown className="absolute right-2 top-2.5 w-3.5 h-3.5 text-zinc-400 pointer-events-none" />
          </div>

          <button
            type="button"
            onClick={handleClearChat}
            className="p-1.5 rounded-xl text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 transition-colors"
            title="Clear Chat Thread"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Scrollable Message Thread */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
        {messages.map((msg) => {
          const isUser = msg.role === "user";
          const extracted = msg.extractedPreset || parsePresetFromText(msg.content);

          return (
            <div
              key={msg.id}
              className={`flex items-start space-x-3 ${isUser ? "flex-row-reverse space-x-reverse" : ""}`}
            >
              <div
                className={`p-2 rounded-2xl shrink-0 ${
                  isUser
                    ? "bg-zinc-800 text-white"
                    : "bg-cyan-500/10 border border-cyan-500/20 text-cyan-400"
                }`}
              >
                {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>

              <div
                className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-3 text-xs sm:text-sm leading-relaxed shadow-sm ${
                  isUser
                    ? "bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-tr-none"
                    : "bg-zinc-900 border border-zinc-800/80 text-zinc-200 rounded-tl-none"
                }`}
              >
                {/* Message Body */}
                <div className="whitespace-pre-wrap font-sans space-y-2">
                  {msg.content}
                </div>

                {/* Interactive Preset Card if sound preset found */}
                {extracted && (
                  <div className="mt-3 p-3.5 rounded-xl bg-zinc-950/80 border border-cyan-500/30 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <Wand2 className="w-4 h-4 text-cyan-400" />
                        <span className="font-semibold text-xs text-white">
                          {extracted.name || "AI Sound Preset"}
                        </span>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 text-[10px] font-mono">
                        Ready to Load
                      </span>
                    </div>

                    <p className="text-[11px] text-zinc-400">
                      Waveform: <span className="text-zinc-200 capitalize font-mono">{extracted.waveform || "sine"}</span> |
                      Duration: <span className="text-zinc-200 font-mono">{(extracted.duration || 1).toFixed(2)}s</span>
                    </p>

                    <button
                      type="button"
                      onClick={() => handleApplyPreset(msg.id, extracted)}
                      className={`w-full flex items-center justify-center space-x-2 py-2 px-3 rounded-lg text-xs font-bold transition-all shadow-md active:scale-95 ${
                        appliedPresetId === msg.id
                          ? "bg-emerald-500 text-zinc-950"
                          : "bg-cyan-500 hover:bg-cyan-400 text-zinc-950 shadow-cyan-500/20"
                      }`}
                    >
                      {appliedPresetId === msg.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                          <span>Loaded & Tested in Synthesizer!</span>
                        </>
                      ) : (
                        <>
                          <Zap className="w-3.5 h-3.5 fill-current" />
                          <span>⚡ Load Preset into Synthesizer</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {isLoading && (
          <div className="flex items-start space-x-3">
            <div className="p-2 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 animate-pulse">
              <Bot className="w-4 h-4" />
            </div>
            <div className="p-3.5 rounded-2xl rounded-tl-none bg-zinc-900 border border-zinc-800 text-xs text-zinc-300 flex items-center space-x-2.5">
              <div className="flex space-x-1">
                <span className="w-2 h-2 rounded-full bg-cyan-400 animate-bounce" style={{ animationDelay: "0ms" }} />
                <span className="w-2 h-2 rounded-full bg-cyan-400 animate-bounce" style={{ animationDelay: "150ms" }} />
                <span className="w-2 h-2 rounded-full bg-cyan-400 animate-bounce" style={{ animationDelay: "300ms" }} />
              </div>
              <span className="text-zinc-400 font-mono text-[11px]">SonicForge designing acoustic recipe...</span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Quick Prompts Bar */}
      <div className="px-4 py-2 bg-zinc-900/60 border-t border-zinc-800/60 overflow-x-auto flex items-center space-x-1.5">
        <span className="text-[10px] text-zinc-500 font-semibold uppercase tracking-wider shrink-0 mr-1">
          Suggestions:
        </span>
        {quickPrompts.map((qp, i) => (
          <button
            key={i}
            type="button"
            onClick={() => handleSendMessage(qp)}
            className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[11px] text-zinc-300 hover:text-white whitespace-nowrap transition-colors"
          >
            {qp}
          </button>
        ))}
      </div>

      {/* Message Input Box */}
      <div className="p-3 sm:p-4 bg-zinc-900/90 border-t border-zinc-800">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage(inputPrompt);
          }}
          className="flex items-center space-x-2"
        >
          <input
            type="text"
            value={inputPrompt}
            onChange={(e) => setInputPrompt(e.target.value)}
            placeholder="Describe a sound effect (e.g. 'Cozy cafe rain with vinyl crackle and soft bells')..."
            className="flex-1 px-4 py-2.5 rounded-2xl bg-zinc-950 border border-zinc-800 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-cyan-500 transition-colors"
          />
          <button
            type="submit"
            disabled={!inputPrompt.trim() || isLoading}
            className="p-2.5 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white shadow-lg shadow-cyan-500/20 disabled:opacity-40 disabled:cursor-not-allowed transition-all active:scale-95"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
