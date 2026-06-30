import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Zap, Calendar, Clock, Tag, Plus, Check, X, Loader, AlertCircle, Edit3 } from "lucide-react";
import { Task, TaskPriority } from "../types";

interface AddTaskProps {
  onAddTask: (task: Omit<Task, "id" | "completed" | "createdAt">) => void;
  activeSection: string;
}

export default function AddTask({ onAddTask, activeSection }: AddTaskProps) {
  const [isManualMode, setIsManualMode] = useState(false);
  const [nlpInput, setNlpInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  // Draft state (when AI parses, we load it into an editable draft before user deploys)
  const [draft, setDraft] = useState<{
    title: string;
    deadline: string;
    time: string;
    priority: TaskPriority;
    tags: string[];
    details: string;
    section?: string;
  } | null>(null);

  // Manual input states
  const [manualTitle, setManualTitle] = useState("");
  const [manualDeadline, setManualDeadline] = useState("");
  const [manualTime, setManualTime] = useState("");
  const [manualPriority, setManualPriority] = useState<TaskPriority>("medium");
  const [manualTags, setManualTags] = useState("");
  const [manualDetails, setManualDetails] = useState("");
  const [manualSection, setManualSection] = useState("general");

  const handleNlpParse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nlpInput.trim()) return;

    setIsLoading(true);
    setApiError(null);
    setDraft(null);

    try {
      const response = await fetch("/api/parse-task", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: nlpInput,
          currentDate: new Date().toISOString()
        })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || "Failed to parse input via AI.");
      }

      const parsed = await response.json();
      
      // Set draft with parsed values or sensible defaults
      setDraft({
        title: parsed.title || nlpInput,
        deadline: parsed.deadline || "",
        time: parsed.time || "",
        priority: (parsed.priority as TaskPriority) || "medium",
        tags: Array.isArray(parsed.tags) ? parsed.tags : [],
        details: parsed.details || "",
        section: parsed.section || (activeSection !== "home" ? activeSection : "general")
      });
    } catch (err: any) {
      console.error(err);
      setApiError(err.message || "AI parsing is currently offline. Please check your key or use Manual Form instead.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeployDraft = () => {
    if (!draft || !draft.title.trim()) return;
    onAddTask({
      title: draft.title,
      deadline: draft.deadline,
      time: draft.time,
      priority: draft.priority,
      tags: draft.tags,
      details: draft.details,
      section: draft.section || (activeSection !== "home" ? activeSection : "general")
    });
    setDraft(null);
    setNlpInput("");
  };

  const handleCancelDraft = () => {
    setDraft(null);
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualTitle.trim()) return;

    // Process manual tags
    const tagsArr = manualTags
      .split(",")
      .map(t => t.replace("#", "").trim())
      .filter(t => t.length > 0)
      .slice(0, 3);

    onAddTask({
      title: manualTitle.trim(),
      deadline: manualDeadline,
      time: manualTime,
      priority: manualPriority,
      tags: tagsArr,
      details: manualDetails.trim(),
      section: activeSection !== "home" ? activeSection : manualSection
    });

    // Reset manual form
    setManualTitle("");
    setManualDeadline("");
    setManualTime("");
    setManualPriority("medium");
    setManualTags("");
    setManualDetails("");
    setManualSection("general");
  };

  return (
    <div className="w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-850 rounded-2xl p-5 shadow-sm dark:shadow-md transition-colors duration-200" id="add-task-container">
      {/* Header Tabs */}
      <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-3 mb-4">
        <h2 className="text-xs font-extrabold uppercase tracking-widest text-zinc-600 dark:text-zinc-300 flex items-center gap-1.5">
          <Zap className="w-4 h-4 text-red-600 dark:text-red-500" />
          Add New Task
        </h2>
        <div className="flex gap-1 bg-zinc-100 dark:bg-zinc-950 p-1 rounded-xl">
          <button
            onClick={() => {
              setIsManualMode(false);
              setDraft(null);
            }}
            className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all duration-150 ${
              !isManualMode 
                ? "bg-white dark:bg-zinc-900 text-red-600 dark:text-red-400 shadow-sm border border-zinc-200/50 dark:border-zinc-800" 
                : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200"
            }`}
            id="nlp-mode-tab"
          >
            ⚡ AI Magic Add
          </button>
          <button
            onClick={() => {
              setIsManualMode(true);
              setDraft(null);
            }}
            className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all duration-150 ${
              isManualMode 
                ? "bg-white dark:bg-zinc-900 text-red-600 dark:text-red-400 shadow-sm border border-zinc-200/50 dark:border-zinc-800" 
                : "text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200"
            }`}
            id="manual-mode-tab"
          >
            ✏️ Manual Form
          </button>
        </div>
      </div>

      {/* NLP Mode Input */}
      {!isManualMode && (
        <div className="space-y-4">
          <form onSubmit={handleNlpParse} className="relative">
            <input
              type="text"
              value={nlpInput}
              onChange={(e) => setNlpInput(e.target.value)}
              placeholder="e.g., Read biology chapter tomorrow at 3pm #school urgent"
              disabled={isLoading || draft !== null}
              className="w-full pr-28 pl-4 py-3 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 focus:border-red-500 dark:focus:border-red-500 rounded-xl focus:outline-none focus:ring-1 focus:ring-red-500 text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-600 text-xs transition-colors duration-200"
              id="nlp-task-input"
            />
            <button
              type="submit"
              disabled={isLoading || draft !== null || !nlpInput.trim()}
              className="absolute right-1.5 top-1.5 bottom-1.5 px-3.5 bg-red-600 hover:bg-red-500 text-white font-extrabold text-[10px] rounded-lg shadow transition-all duration-150 flex items-center gap-1 disabled:bg-zinc-100 dark:disabled:bg-zinc-800 disabled:text-zinc-400 dark:disabled:text-zinc-500 disabled:shadow-none uppercase tracking-wider cursor-pointer"
              id="analyze-task-btn"
            >
              {isLoading ? (
                <>
                  <Loader className="w-3 h-3 animate-spin text-white" />
                  Analyzing...
                </>
              ) : (
                <>
                  <Zap className="w-3 h-3 fill-white" />
                  Add With AI
                </>
              )}
            </button>
          </form>

          {/* Quick NLP Help Suggestions */}
          {!draft && !isLoading && !apiError && (
            <div className="flex flex-wrap gap-1.5 items-center">
              <span className="text-[9px] text-zinc-400 dark:text-zinc-500 font-bold uppercase tracking-wider">Try typing:</span>
              {[
                "Study for exam tomorrow at 10am #school high",
                "Fix website login tonight urgent",
                "Stretch session tomorrow at 8am #health"
              ].map((s, idx) => (
                <button
                  key={idx}
                  onClick={() => setNlpInput(s)}
                  className="px-2.5 py-1 bg-zinc-50 dark:bg-zinc-950 text-[10px] text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 border border-zinc-200 dark:border-zinc-800/80 hover:border-zinc-300 dark:hover:border-zinc-700 rounded-lg transition-all"
                >
                  "{s}"
                </button>
              ))}
            </div>
          )}

          {/* Error Message */}
          {apiError && (
            <div className="flex items-start gap-2.5 p-3.5 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/30 rounded-xl text-red-600 dark:text-red-400 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-500" />
              <div>
                <p className="font-bold">AI Helper Unavailable</p>
                <p className="text-red-600/80 dark:text-red-400/80 leading-relaxed mt-0.5 text-[11px]">{apiError}</p>
                <button 
                  onClick={() => setIsManualMode(true)}
                  className="text-[9px] underline hover:text-red-500 dark:hover:text-red-300 font-extrabold mt-1.5 uppercase tracking-wider block"
                >
                  Switch to Manual Form
                </button>
              </div>
            </div>
          )}

          {/* Loading Indicator */}
          {isLoading && (
            <div className="py-6 flex flex-col items-center justify-center gap-2">
              <div className="relative w-10 h-10 flex items-center justify-center">
                <Loader className="w-8 h-8 text-red-600 dark:text-red-500 animate-spin absolute" />
                <span className="text-lg">🤖</span>
              </div>
              <div className="text-center">
                <p className="text-xs text-zinc-700 dark:text-zinc-300 font-bold tracking-wider animate-pulse uppercase">AI is analyzing...</p>
                <p className="text-[10px] text-zinc-400 dark:text-zinc-500 mt-0.5">Setting dates, priorities, and labels</p>
              </div>
            </div>
          )}

          {/* AI Task Draft Box */}
          <AnimatePresence>
            {draft && (
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                className="border border-red-200 dark:border-red-500/20 bg-red-50/30 dark:bg-red-950/5 shadow-md rounded-xl p-4 space-y-4"
                id="task-draft-box"
              >
                <div className="flex items-center justify-between border-b border-red-100 dark:border-red-500/10 pb-2">
                  <span className="text-[10px] font-black uppercase tracking-wider text-red-600 dark:text-red-400 bg-red-100 dark:bg-red-500/10 px-2 py-0.5 rounded flex items-center gap-1">
                    <Edit3 className="w-2.5 h-2.5" />
                    AI Task Draft Ready
                  </span>
                  <span className="text-[10px] text-zinc-400 dark:text-zinc-500 font-medium">Verify details before adding</span>
                </div>

                {/* Draft Editable Fields */}
                <div className="space-y-3">
                  <div>
                    <span className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider block mb-1">Title</span>
                    <input
                      type="text"
                      value={draft.title}
                      onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                      className="w-full px-3 py-1.5 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-xs text-zinc-800 dark:text-zinc-200 focus:border-red-500 dark:focus:border-red-500 focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <span className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider block mb-1 flex items-center gap-1">
                        <Calendar className="w-2.5 h-2.5 text-zinc-400" />
                        Deadline Date
                      </span>
                      <input
                        type="date"
                        value={draft.deadline}
                        onChange={(e) => setDraft({ ...draft, deadline: e.target.value })}
                        className="w-full px-3 py-1.5 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-xs text-zinc-800 dark:text-zinc-200 focus:border-red-500 dark:focus:border-red-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider block mb-1 flex items-center gap-1">
                        <Clock className="w-2.5 h-2.5 text-zinc-400" />
                        Due Time
                      </span>
                      <input
                        type="time"
                        value={draft.time}
                        onChange={(e) => setDraft({ ...draft, time: e.target.value })}
                        className="w-full px-3 py-1.5 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-xs text-zinc-800 dark:text-zinc-200 focus:border-red-500 dark:focus:border-red-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <span className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider block mb-1">Priority</span>
                      <select
                        value={draft.priority}
                        onChange={(e) => setDraft({ ...draft, priority: e.target.value as TaskPriority })}
                        className="w-full px-3 py-1.5 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-xs text-zinc-800 dark:text-zinc-200 focus:border-red-500 dark:focus:border-red-500 focus:outline-none"
                      >
                        <option value="urgent">🔴 Urgent</option>
                        <option value="high">🟠 High</option>
                        <option value="medium">🟡 Medium</option>
                        <option value="low">🟢 Low</option>
                      </select>
                    </div>

                    <div>
                      <span className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider block mb-1 flex items-center gap-1">
                        <Tag className="w-2.5 h-2.5 text-zinc-400" />
                        Tags (comma-separated)
                      </span>
                      <input
                        type="text"
                        value={draft.tags.join(", ")}
                        onChange={(e) => setDraft({ ...draft, tags: e.target.value.split(",").map(s => s.trim()).filter(s => s.length > 0) })}
                        placeholder="e.g. school, work"
                        className="w-full px-3 py-1.5 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-xs text-zinc-800 dark:text-zinc-200 focus:border-red-500 dark:focus:border-red-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <span className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider block mb-1">Task Notes / Details</span>
                    <input
                      type="text"
                      value={draft.details}
                      onChange={(e) => setDraft({ ...draft, details: e.target.value })}
                      placeholder="No extra notes"
                      className="w-full px-3 py-1.5 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-xs text-zinc-800 dark:text-zinc-200 focus:border-red-500 dark:focus:border-red-500 focus:outline-none"
                    />
                  </div>

                  {activeSection === "home" && (
                    <div>
                      <span className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider block mb-1">Dojo Section</span>
                      <select
                        value={draft.section || "general"}
                        onChange={(e) => setDraft({ ...draft, section: e.target.value })}
                        className="w-full px-3 py-1.5 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-xs text-zinc-800 dark:text-zinc-200 focus:border-red-500 dark:focus:border-red-500 focus:outline-none"
                      >
                        <option value="general">🏠 Home Dojo (General)</option>
                        <option value="shadow">📚 Study Dojo (Student)</option>
                        <option value="katana">💻 Dev Dojo (Developer)</option>
                        <option value="shinobi">💼 Shinobi Dojo (Professional)</option>
                        <option value="sakura">🎨 Creator Dojo (Creator)</option>
                      </select>
                    </div>
                  )}
                </div>

                {/* Controls */}
                <div className="flex gap-2.5 pt-2">
                  <button
                    onClick={handleDeployDraft}
                    className="flex-1 py-2 bg-red-600 hover:bg-red-500 text-white font-extrabold text-[10px] rounded-lg transition-all shadow flex items-center justify-center gap-1 uppercase tracking-wider cursor-pointer"
                    id="deploy-draft-btn"
                  >
                    <Check className="w-3.5 h-3.5 stroke-[3px]" />
                    Add Task
                  </button>
                  <button
                    onClick={handleCancelDraft}
                    className="px-4 py-2 bg-zinc-100 dark:bg-zinc-950 hover:bg-zinc-200 dark:hover:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 font-extrabold text-[10px] rounded-lg transition-all flex items-center justify-center gap-1 uppercase tracking-wider cursor-pointer"
                    id="cancel-draft-btn"
                  >
                    <X className="w-3.5 h-3.5" />
                    Discard
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Manual Mode Input */}
      {isManualMode && (
        <form onSubmit={handleManualSubmit} className="space-y-4">
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider block">Task Title</span>
            <input
              type="text"
              required
              value={manualTitle}
              onChange={(e) => setManualTitle(e.target.value)}
              placeholder="What do you need to complete?"
              className="w-full px-4 py-2 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl focus:border-red-500 dark:focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500 text-xs text-zinc-900 dark:text-zinc-100 transition-colors duration-200"
              id="manual-title-input"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <span className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider block mb-1 flex items-center gap-1">
                <Calendar className="w-2.5 h-2.5 text-zinc-400" />
                Deadline Date
              </span>
              <input
                type="date"
                value={manualDeadline}
                onChange={(e) => setManualDeadline(e.target.value)}
                className="w-full px-4 py-2 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl focus:border-red-500 dark:focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500 text-xs text-zinc-800 dark:text-zinc-200 transition-colors duration-200"
                id="manual-deadline-input"
              />
            </div>
            <div>
              <span className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider block mb-1 flex items-center gap-1">
                <Clock className="w-2.5 h-2.5 text-zinc-400" />
                Due Time
              </span>
              <input
                type="time"
                value={manualTime}
                onChange={(e) => setManualTime(e.target.value)}
                className="w-full px-4 py-2 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl focus:border-red-500 dark:focus:border-red-500 focus:outline-none focus:ring-1 focus:ring-red-500 text-xs text-zinc-800 dark:text-zinc-200 transition-colors duration-200"
                id="manual-time-input"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <span className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider block mb-1">Priority</span>
              <select
                value={manualPriority}
                onChange={(e) => setManualPriority(e.target.value as TaskPriority)}
                className="w-full px-4 py-2 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl focus:border-red-500 dark:focus:border-red-500 focus:outline-none text-xs text-zinc-800 dark:text-zinc-200 transition-colors duration-200"
                id="manual-priority-select"
              >
                <option value="urgent">🔴 Urgent</option>
                <option value="high">🟠 High</option>
                <option value="medium">🟡 Medium</option>
                <option value="low">🟢 Low</option>
              </select>
            </div>
            <div>
              <span className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider block mb-1 flex items-center gap-1">
                <Tag className="w-2.5 h-2.5 text-zinc-400" />
                Tags (comma-separated)
              </span>
              <input
                type="text"
                value={manualTags}
                onChange={(e) => setManualTags(e.target.value)}
                placeholder="e.g. study, code"
                className="w-full px-4 py-2 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl focus:border-red-500 dark:focus:border-red-500 focus:outline-none text-xs text-zinc-800 dark:text-zinc-200 transition-colors duration-200"
                id="manual-tags-input"
              />
            </div>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider block">Extra Notes</span>
            <input
              type="text"
              value={manualDetails}
              onChange={(e) => setManualDetails(e.target.value)}
              placeholder="e.g., read summary, prepare slides"
              className="w-full px-4 py-2 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl focus:border-red-500 dark:focus:border-red-500 focus:outline-none text-xs text-zinc-900 dark:text-zinc-100 transition-colors duration-200"
              id="manual-details-input"
            />
          </div>

          {activeSection === "home" && (
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider block">Dojo Section / Archetype</span>
              <select
                value={manualSection}
                onChange={(e) => setManualSection(e.target.value)}
                className="w-full px-4 py-2 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl focus:border-red-500 dark:focus:border-red-500 focus:outline-none text-xs text-zinc-800 dark:text-zinc-200 transition-colors duration-200"
              >
                <option value="general">🏠 Home Dojo (General)</option>
                <option value="shadow">📚 Study Dojo (Student)</option>
                <option value="katana">💻 Dev Dojo (Developer)</option>
                <option value="shinobi">💼 Shinobi Dojo (Professional)</option>
                <option value="sakura">🎨 Creator Dojo (Creator)</option>
              </select>
            </div>
          )}

          <button
            type="submit"
            className="w-full py-2.5 bg-red-600 hover:bg-red-500 text-white font-extrabold text-[10px] rounded-xl shadow hover:shadow-md tracking-wider uppercase transition-all duration-150 flex items-center justify-center gap-1 cursor-pointer"
            id="manual-submit-btn"
          >
            <Plus className="w-4 h-4 text-white" />
            Add New Task
          </button>
        </form>
      )}
    </div>
  );
}
