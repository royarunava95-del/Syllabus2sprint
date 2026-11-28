"use client";

import React, { useMemo, useRef, useState } from "react";

interface StudyDay {
  day: string;
  focus: string;
  tasks: string[];
  description?: string;
}

interface Flashcard {
  question: string;
  answer: string;
  topic?: string;
}

interface TopicBadge {
  title: string;
  category: "high" | "formula";
  dotClass: string;
  badgeText?: string;
  badgeClass?: string;
  probText?: string;
}

interface AnalyzeResponse {
  high_priority_topics: string[];
  study_plan: StudyDay[];
  flashcards: Flashcard[];
}

const SAMPLE_TOPICS: TopicBadge[] = [
  {
    title: "Deadlocks & Banker's Algo",
    category: "high",
    dotClass: "bg-error",
    badgeText: "15 Marks",
    badgeClass: "text-error bg-error-container/40",
    probText: "92% Prob",
  },
  {
    title: "SQL Normalization (3NF/BCNF)",
    category: "high",
    dotClass: "bg-error",
    badgeText: "15 Marks",
    badgeClass: "text-error bg-error-container/40",
    probText: "95% Prob",
  },
  {
    title: "B+ Trees & Indexing",
    category: "high",
    dotClass: "bg-tertiary-container",
    badgeText: "12 Marks",
    badgeClass: "text-on-tertiary-container bg-tertiary-fixed",
    probText: "88% Prob",
  },
  {
    title: "Virtual Memory & Paging",
    category: "formula",
    dotClass: "bg-primary-container",
    badgeText: "10 Marks",
    badgeClass: "text-primary bg-primary-fixed",
    probText: "85% Prob",
  },
  {
    title: "ACID & Concurrency Control",
    category: "formula",
    dotClass: "bg-secondary",
    badgeText: "10 Marks",
    badgeClass: "text-secondary bg-secondary-fixed",
    probText: "81% Prob",
  },
  {
    title: "CPU Scheduling (SJF, RR)",
    category: "formula",
    dotClass: "bg-outline",
    badgeText: "8 Marks",
    badgeClass: "text-on-surface-variant bg-surface-container",
    probText: "78% Prob",
  },
  {
    title: "Semaphores & Peterson's",
    category: "formula",
    dotClass: "bg-outline",
    badgeText: "8 Marks",
    badgeClass: "text-on-surface-variant bg-surface-container",
    probText: "75% Prob",
  },
];

const SAMPLE_STUDY_PLAN: StudyDay[] = [
  {
    day: "Day 1",
    focus: "Core Foundations",
    description:
      "Process synchronization, context switching, and scheduling mechanics.",
    tasks: [
      "Process Management & IPC Architecture",
      "CPU Scheduling Solved Numericals (SJF & RR)",
      "MAKAUT 10 MCQ Practice Set solved",
    ],
  },
  {
    day: "Day 2",
    focus: "Memory & Storage",
    description:
      "Heavy weightage on virtual memory mapping and page replacement theorems.",
    tasks: [
      "Paging vs Segmentation architecture comparison",
      "Page Replacement Numerical (FIFO, LRU, Optimal)",
      "Disk Scheduling algorithms (SCAN, C-LOOK)",
    ],
  },
  {
    day: "Day 3",
    focus: "Concurrency & DBMS Core",
    tasks: [
      "Banker's Algorithm safety state numerical",
      "Semaphores & Dining Philosophers synchronization",
      "ER Diagram to Relational Schema mapping",
    ],
  },
  {
    day: "Day 4",
    focus: "Normalization & ACID",
    tasks: [
      "1NF, 2NF, 3NF, BCNF step-by-step decomposition",
      "Serializability & Concurrency Control (2PL, Timestamp)",
      "Indexing techniques (Dense vs Sparse, B+ tree)",
    ],
  },
  {
    day: "Day 5",
    focus: "Mock Exam & PYQ Sprint",
    tasks: [
      "2023 & 2022 MAKAUT Solved Papers rapid drill",
      "2-hour simulated mock exam under timed rules",
      "Last-minute formula & definitions cram review",
    ],
  },
];

const SAMPLE_FLASHCARDS: Flashcard[] = [
  {
    topic: "Operating Systems",
    question:
      "What are the 4 Coffman conditions required for Deadlock to occur?",
    answer:
      "1. Mutual Exclusion\n2. Hold and Wait\n3. No Preemption\n4. Circular Wait.",
  },
  {
    topic: "Database Management",
    question: "What distinguishes BCNF from 3NF?",
    answer:
      "In BCNF, for every non-trivial functional dependency X → Y, X must strictly be a Super Key (no exceptions for prime attributes).",
  },
  {
    topic: "Memory Management",
    question: "What is Belady's Anomaly and when does it happen?",
    answer:
      "In FIFO page replacement, allocating more page frames can paradoxically increase the total number of page faults.",
  },
  {
    topic: "Transactions & Concurrency",
    question:
      "What is the key difference between Strict 2PL and Rigorous 2PL?",
    answer:
      "Strict 2PL holds exclusive (write) locks until commit/abort; Rigorous 2PL holds ALL locks (both shared and exclusive) until commit/abort.",
  },
];

function createInitialSampleTasks(): Record<string, boolean> {
  return {
    "0-0": true,
    "0-1": true,
    "0-2": true,
    "1-0": true,
  };
}

function mapGeneratedTopics(topics: string[]): TopicBadge[] {
  const splitIndex = Math.max(1, Math.ceil(topics.length / 2));
  return topics.map((title, idx) => {
    const isHigh = idx < splitIndex;
    return {
      title,
      category: isHigh ? "high" : "formula",
      dotClass:
        idx < 2
          ? "bg-error"
          : isHigh
            ? "bg-tertiary-container"
            : "bg-primary-container",
      badgeText: isHigh ? `Priority #${idx + 1}` : "Key Concept",
      badgeClass: isHigh
        ? "text-error bg-error-container/40"
        : "text-primary bg-primary-fixed",
      probText: "AI Extracted",
    };
  });
}

export default function HomePage() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileName, setFileName] = useState<string>("");
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [logoFailed, setLogoFailed] = useState<boolean>(false);
  const [isSuccessBanner, setIsSuccessBanner] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isGeneratedPlan, setIsGeneratedPlan] = useState<boolean>(false);

  const [topics, setTopics] = useState<TopicBadge[]>(SAMPLE_TOPICS);
  const [topicFilter, setTopicFilter] = useState<"all" | "high" | "formula">(
    "all"
  );

  const [studyPlan, setStudyPlan] = useState<StudyDay[]>(SAMPLE_STUDY_PLAN);
  const [completedTasks, setCompletedTasks] = useState<Record<string, boolean>>(
    createInitialSampleTasks
  );

  const [flashcards, setFlashcards] = useState<Flashcard[]>(SAMPLE_FLASHCARDS);
  const [currentCardIndex, setCurrentCardIndex] = useState<number>(0);
  const [isAnswerShowing, setIsAnswerShowing] = useState<boolean>(false);
  const [masteredCards, setMasteredCards] = useState<Record<number, boolean>>(
    {}
  );

  const [activeNav, setActiveNav] = useState<string>("sprint-plan");

  const filteredTopics = useMemo(() => {
    if (topicFilter === "all") return topics;
    return topics.filter((item) => item.category === topicFilter);
  }, [topics, topicFilter]);

  const { totalTasks, checkedTasksCount, completedDaysCount, readyPercent } =
    useMemo(() => {
      let total = 0;
      let checked = 0;
      let doneDays = 0;

      studyPlan.forEach((dayItem, dayIdx) => {
        const dayTasks = dayItem.tasks ?? [];
        total += dayTasks.length;
        let dayChecked = 0;
        dayTasks.forEach((_, taskIdx) => {
          if (completedTasks[`${dayIdx}-${taskIdx}`]) {
            checked += 1;
            dayChecked += 1;
          }
        });
        if (dayTasks.length > 0 && dayChecked === dayTasks.length) {
          doneDays += 1;
        }
      });

      const pct = total > 0 ? Math.round((checked / total) * 100) : 0;
      return {
        totalTasks: total,
        checkedTasksCount: checked,
        completedDaysCount: doneDays,
        readyPercent: pct,
      };
    }, [studyPlan, completedTasks]);

  const activeDayIndex = useMemo(() => {
    const firstIncomplete = studyPlan.findIndex((dayItem, dayIdx) => {
      const tasks = dayItem.tasks ?? [];
      return tasks.some((_, taskIdx) => !completedTasks[`${dayIdx}-${taskIdx}`]);
    });
    return firstIncomplete === -1 ? studyPlan.length - 1 : firstIncomplete;
  }, [studyPlan, completedTasks]);

  const handleFileSelect = (file: File | null) => {
    if (!file) return;
    const isPdf =
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      setErrorMessage("Please select a valid PDF (.pdf) file.");
      return;
    }
    setErrorMessage(null);
    setSelectedFile(file);
    setFileName(file.name);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    handleFileSelect(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0] ?? null;
    handleFileSelect(file);
  };

  const handleGenerateSprintPlan = async () => {
    if (!selectedFile) {
      setErrorMessage(
        "Please choose a syllabus PDF first (or click the sample plan below)."
      );
      return;
    }

    setErrorMessage(null);
    setIsSuccessBanner(false);
    setIsLoading(true);

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);

      const response = await fetch("/api/analyze", {
        method: "POST",
        body: formData,
      });

      if (response.status === 413) {
        throw new Error(
          "This PDF is larger than the 4.5MB serverless upload limit. Please try a smaller or compressed PDF."
        );
      }

      const rawText = await response.text();
      let data: Partial<AnalyzeResponse> & { error?: string } = {};
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        throw new Error(
          response.ok
            ? "Received an invalid response from the server."
            : `Server returned status ${response.status}. Please try again.`
        );
      }

      if (!response.ok) {
        throw new Error(
          data?.error || `Request failed with status ${response.status}`
        );
      }

      const result = data as AnalyzeResponse;

      if (
        !Array.isArray(result.high_priority_topics) ||
        !Array.isArray(result.study_plan) ||
        !Array.isArray(result.flashcards)
      ) {
        throw new Error("Unexpected response format from /api/analyze.");
      }

      setTopics(mapGeneratedTopics(result.high_priority_topics));
      setTopicFilter("all");
      setStudyPlan(result.study_plan);
      setCompletedTasks({});
      setFlashcards(
        result.flashcards.map((fc) => ({
          question: fc.question,
          answer: fc.answer,
          topic: "Syllabus Revision",
        }))
      );
      setCurrentCardIndex(0);
      setIsAnswerShowing(false);
      setMasteredCards({});
      setIsGeneratedPlan(true);
      setIsSuccessBanner(true);

      setTimeout(() => {
        setIsSuccessBanner(false);
      }, 3000);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Something went wrong while analyzing your PDF.";
      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLoadSample = () => {
    setErrorMessage(null);
    setSelectedFile(null);
    setFileName("MAKAUT_4thSem_OS_DBMS_Syllabus.pdf");
    setTopics(SAMPLE_TOPICS);
    setTopicFilter("all");
    setStudyPlan(SAMPLE_STUDY_PLAN);
    setCompletedTasks(createInitialSampleTasks());
    setFlashcards(SAMPLE_FLASHCARDS);
    setCurrentCardIndex(0);
    setIsAnswerShowing(false);
    setMasteredCards({});
    setIsGeneratedPlan(false);
    setIsSuccessBanner(true);
    setTimeout(() => {
      setIsSuccessBanner(false);
    }, 2500);
  };

  const toggleTask = (dayIdx: number, taskIdx: number) => {
    const key = `${dayIdx}-${taskIdx}`;
    setCompletedTasks((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const activeCard = flashcards[currentCardIndex] ?? flashcards[0];

  const handleFlipCard = () => {
    if (!flashcards.length) return;
    setIsAnswerShowing((prev) => !prev);
  };

  const handleNextCard = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!flashcards.length) return;
    setIsAnswerShowing(false);
    setCurrentCardIndex((prev) => (prev + 1) % flashcards.length);
  };

  const handleShuffleCard = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (flashcards.length <= 1) return;
    setIsAnswerShowing(false);
    let nextIdx = currentCardIndex;
    while (nextIdx === currentCardIndex) {
      nextIdx = Math.floor(Math.random() * flashcards.length);
    }
    setCurrentCardIndex(nextIdx);
  };

  const handleMasteredCard = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!flashcards.length) return;
    setMasteredCards((prev) => ({ ...prev, [currentCardIndex]: true }));
    setIsAnswerShowing(false);
    setCurrentCardIndex((prev) => (prev + 1) % flashcards.length);
  };

  const scrollToSection = (navId: string, elementId: string) => {
    setActiveNav(navId);
    const el = document.getElementById(elementId);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const masteredCount = Object.values(masteredCards).filter(Boolean).length;

  return (
    <>
      <header className="fixed top-0 w-full z-50 bg-surface/80 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.04)] pt-safe">
        <div className="h-16 px-margin-mobile flex items-center justify-between gap-space-sm">
          <div className="flex items-center gap-space-sm min-w-0">
            {logoFailed ? (
              <div className="h-8 w-8 rounded-lg bg-primary-container text-on-primary flex items-center justify-center flex-shrink-0 shadow-sm">
                <span
                  className="material-symbols-outlined text-[20px]"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                >
                  bolt
                </span>
              </div>
            ) : (
              <img
                alt="Syllabus2Sprint Logo"
                className="h-8 w-auto object-contain flex-shrink-0"
                onError={() => setLogoFailed(true)}
                src="https://lh3.googleusercontent.com/aida/ALJJyrB_letqYRUU7TCmyuVC9rjovYM4LLfMnJPxnojTvhOTSOCxLqkL142uEgUrDZ7Ibdw6Ny75fuizUhnshnTiH7X1cMTlcOaQTGea6OcaEMyYp3VFEt6Q4WEXdrjhf_JVr1zQTOnRNRXmvAo5uBVyqjM6nsqqkk3YaQB4L-HrDOn7f_piFKnOLWzcESvy25HRomXJS1oPSIqUuOM6O1WbJhGwRV7OCngWQVE-cCpXq_pUUA"
              />
            )}
            <div className="flex flex-col min-w-0">
              <div className="flex items-center gap-space-xs">
                <span className="font-headline-sm text-headline-sm text-primary leading-none truncate">
                  Syllabus2Sprint
                </span>
                <span className="font-label-sm text-label-sm text-on-surface-variant truncate hidden min-[360px]:inline">
                  • Sprint Plan
                </span>
              </div>
              <span className="font-label-sm text-label-sm text-on-surface-variant leading-none truncate mt-0.5">
                MAKAUT AI Exam Prep
              </span>
            </div>
          </div>
          <div className="flex items-center gap-space-xs flex-shrink-0">
            <button
              aria-label="Notifications"
              type="button"
              className="w-11 h-11 flex items-center justify-center rounded-full text-on-surface-variant hover:text-primary transition-colors"
            >
              <span className="material-symbols-outlined text-[22px]">
                notifications
              </span>
            </button>
            <a
              aria-label="Profile"
              className="w-11 h-11 flex items-center justify-center rounded-full focus:outline-none focus:ring-2 focus:ring-primary"
              href="#top"
            >
              <img
                alt="Profile"
                className="w-8 h-8 rounded-full object-cover"
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuA8YlTbyhMbN5jRrDLbjbHhUGxhpqCda7xiCs_Q5K_JI52Q9sfGZgAq0eevib56RaOdfVoaYGOFC4hSKl3pnMMBV5CfC5Dwl87cZxoD11Or7emS7F398CLdaI_LWl1BHE6zmXGcmTfmFgQNmwbLguECQqBVb_bkHCTB-POEUOA_nT3_BFo_JS9wWiXCDqA_-w3d-yUNML9CK3ieZAR1x6hcvmfFp6q0WT_UZBQs7_HL"
              />
            </a>
          </div>
        </div>
      </header>

      <main
        id="top"
        className="flex-1 flex flex-col relative w-full pt-16 pb-20 bg-surface"
      >
        <div className="flex flex-col w-full max-w-[480px] mx-auto px-margin-mobile space-y-space-lg pb-12">
          {/* Sub-header & Countdown Banner */}
          <section
            id="upload-section"
            className="flex flex-col space-y-space-sm pt-space-xs scroll-mt-20"
          >
            {/* Countdown Pill */}
            <div className="inline-flex items-center gap-space-xs bg-surface-container-high text-primary px-3 py-1.5 rounded-full shadow-sm self-start">
              <span
                className="material-symbols-outlined text-[16px] text-primary"
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                bolt
              </span>
              <span className="font-label-sm text-label-sm uppercase tracking-wide">
                {isGeneratedPlan
                  ? `Custom PDF Sprint • ${studyPlan.length} Days`
                  : "6 Days Left • MAKAUT CS/IT / ECE"}
              </span>
            </div>

            {/* Intro Text */}
            <div className="flex flex-col space-y-1">
              <h1 className="font-display-lg-mobile text-display-lg-mobile text-on-surface tracking-tight">
                Syllabus<span className="text-primary-container">2Sprint</span>
              </h1>
              <p className="font-body-md text-body-md text-on-surface-variant leading-snug">
                Turn 60-page PDF syllabuses into a focused exam-cracking sprint
                in 10 seconds.
              </p>
            </div>
          </section>

          {/* Upload Card */}
          <section className="bg-surface-container-lowest rounded-2xl p-space-md shadow-md flex flex-col items-center text-center space-y-space-md relative overflow-hidden">
            {/* Stylized drop area */}
            <div
              id="dropZone"
              onClick={() => fileInputRef.current?.click()}
              onDragEnter={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                setIsDragging(false);
              }}
              onDrop={handleDrop}
              className={`w-full rounded-xl p-space-lg flex flex-col items-center justify-center transition-all cursor-pointer relative group ${
                isDragging
                  ? "bg-surface-container-high ring-2 ring-primary-container/50"
                  : "bg-surface-container-low"
              }`}
            >
              {/* Icon Glow Container */}
              <div className="w-14 h-14 rounded-2xl bg-surface-container-highest flex items-center justify-center text-primary-container shadow-inner mb-space-sm group-hover:scale-105 transition-transform">
                <span className="material-symbols-outlined text-[32px]">
                  upload_file
                </span>
              </div>
              <span className="font-headline-sm text-headline-sm text-on-surface">
                Drop MAKAUT Syllabus or PYQ
              </span>
              <span className="font-body-sm text-body-sm text-on-surface-variant mt-1 max-w-[260px]">
                Supports PDF up to 25MB (Auto-parses modules, weightage, &amp;
                repeat questions)
              </span>

              {/* Action Row inside dropzone */}
              <div
                className="mt-space-md flex items-center gap-space-sm"
                onClick={(e) => e.stopPropagation()}
              >
                <label
                  className="px-4 py-2 bg-surface-container text-on-surface font-label-md text-label-md rounded-lg shadow-sm hover:bg-surface-container-high transition-colors cursor-pointer"
                  htmlFor="pdfUploadInput"
                >
                  Choose File
                </label>
                <input
                  ref={fileInputRef}
                  accept=".pdf,application/pdf"
                  className="hidden"
                  id="pdfUploadInput"
                  type="file"
                  onChange={handleInputChange}
                />
                {fileName && (
                  <span
                    className="font-body-sm text-body-sm text-primary font-medium max-w-[160px] truncate"
                    id="fileNameDisplay"
                    title={fileName}
                  >
                    {fileName}
                  </span>
                )}
              </div>
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="w-full rounded-xl bg-error-container/70 text-on-error-container px-3 py-2 text-left font-body-sm text-body-sm flex items-start gap-2"
              >
                <span className="material-symbols-outlined text-[18px] shrink-0 mt-0.5">
                  error
                </span>
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Generate CTA Button */}
            <button
              id="generateBtn"
              type="button"
              disabled={isLoading}
              onClick={handleGenerateSprintPlan}
              className={`w-full py-3.5 px-space-md text-on-primary font-headline-sm text-headline-sm rounded-xl shadow-lg shadow-primary-container/20 flex items-center justify-center gap-space-xs transition-all active:scale-[0.98] disabled:opacity-75 disabled:cursor-not-allowed ${
                isSuccessBanner
                  ? "bg-secondary hover:bg-secondary"
                  : "bg-primary-container hover:bg-primary"
              }`}
            >
              {isLoading ? (
                <>
                  <span className="material-symbols-outlined text-[20px] animate-spin">
                    refresh
                  </span>
                  <span>Analyzing Syllabus with Gemini...</span>
                </>
              ) : isSuccessBanner ? (
                <>
                  <span className="material-symbols-outlined text-[20px]">
                    check_circle
                  </span>
                  <span>Sprint Plan Ready ({studyPlan.length} Days)</span>
                </>
              ) : (
                <>
                  <span
                    className="material-symbols-outlined text-[20px]"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                  >
                    bolt
                  </span>
                  <span>Generate Sprint Plan</span>
                </>
              )}
            </button>

            {/* Sample Prompt Link */}
            <button
              id="samplePlanBtn"
              type="button"
              onClick={handleLoadSample}
              className="font-label-sm text-label-sm text-primary-container hover:underline inline-flex items-center gap-1 transition-colors"
            >
              <span className="material-symbols-outlined text-[14px]">
                auto_awesome
              </span>
              <span>Or try sample: MAKAUT 4th Sem OS &amp; DBMS</span>
            </button>
          </section>

          {/* High Priority Topics Section */}
          <section
            id="topics-section"
            className="flex flex-col space-y-space-md scroll-mt-20"
          >
            <div className="flex flex-col space-y-0.5">
              <div className="flex items-center justify-between">
                <h2 className="font-headline-lg text-headline-lg text-on-surface flex items-center gap-1.5">
                  <span>🔥 High Priority Topics</span>
                </h2>
                <span className="font-label-sm text-label-sm bg-tertiary-fixed text-on-tertiary-fixed px-2 py-0.5 rounded-full font-bold">
                  {isGeneratedPlan ? "PDF Parsed" : "5-Yr Trends"}
                </span>
              </div>
              <p className="font-body-sm text-body-sm text-on-surface-variant">
                {isGeneratedPlan
                  ? `Extracted ${topics.length} high-yield topics from ${fileName || "your PDF"}`
                  : "Based on MAKAUT 5-year PYQ repeat probability"}
              </p>
            </div>

            {/* Filter Pills */}
            <div className="flex items-center gap-space-xs overflow-x-auto no-scrollbar pb-1">
              <button
                type="button"
                onClick={() => setTopicFilter("all")}
                className={`topic-filter-btn px-3 py-1.5 rounded-full font-label-md text-label-md transition-colors ${
                  topicFilter === "all"
                    ? "bg-primary text-on-primary shadow-sm"
                    : "bg-surface-container text-on-surface hover:bg-surface-container-high"
                }`}
              >
                All Topics
              </button>
              <button
                type="button"
                onClick={() => setTopicFilter("high")}
                className={`topic-filter-btn px-3 py-1.5 rounded-full font-label-md text-label-md transition-colors ${
                  topicFilter === "high"
                    ? "bg-primary text-on-primary shadow-sm"
                    : "bg-surface-container text-on-surface hover:bg-surface-container-high"
                }`}
              >
                High Weightage
              </button>
              <button
                type="button"
                onClick={() => setTopicFilter("formula")}
                className={`topic-filter-btn px-3 py-1.5 rounded-full font-label-md text-label-md transition-colors ${
                  topicFilter === "formula"
                    ? "bg-primary text-on-primary shadow-sm"
                    : "bg-surface-container text-on-surface hover:bg-surface-container-high"
                }`}
              >
                {isGeneratedPlan ? "Core Concepts" : "Formula Sheet"}
              </button>
            </div>

            {/* Topics Pill Badges Grid/Stack */}
            <div className="flex flex-wrap gap-space-sm" id="topicsContainer">
              {filteredTopics.map((topic, idx) => (
                <div
                  key={`${topic.title}-${idx}`}
                  className="topic-item flex items-center gap-space-xs bg-surface-container-lowest text-on-surface px-3 py-2 rounded-xl shadow-sm max-w-full"
                >
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${topic.dotClass}`}
                  />
                  <div className="flex flex-col min-w-0">
                    <span className="font-label-md text-label-md font-semibold truncate">
                      {topic.title}
                    </span>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      {topic.badgeText && (
                        <span
                          className={`font-label-sm text-label-sm px-1.5 rounded ${topic.badgeClass}`}
                        >
                          {topic.badgeText}
                        </span>
                      )}
                      {topic.probText && (
                        <span className="font-label-sm text-label-sm text-on-surface-variant">
                          {topic.probText}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* 5-Day Study Roadmap Section */}
          <section
            id="roadmap-section"
            className="flex flex-col space-y-space-md scroll-mt-20"
          >
            <div className="flex items-center justify-between">
              <div className="flex flex-col">
                <h2 className="font-headline-lg text-headline-lg text-on-surface">
                  📅 5-Day Study Roadmap
                </h2>
                <span className="font-label-sm text-label-sm text-secondary font-semibold">
                  Sprint in progress • {readyPercent}% Ready ({checkedTasksCount}/
                  {totalTasks} tasks)
                </span>
              </div>
              <div className="w-12 h-12 flex items-center justify-center rounded-full bg-surface-container-highest text-primary shrink-0">
                <span className="font-label-md text-label-md font-bold">
                  {completedDaysCount}/{studyPlan.length} d
                </span>
              </div>
            </div>

            {/* Segmented Roadmap Flow */}
            <div className="space-y-space-sm">
              {studyPlan.map((dayItem, dayIdx) => {
                const tasks = dayItem.tasks ?? [];
                const checkedInDay = tasks.filter(
                  (_, tIdx) => completedTasks[`${dayIdx}-${tIdx}`]
                ).length;
                const isDayCompleted =
                  tasks.length > 0 && checkedInDay === tasks.length;
                const isDayActive = !isDayCompleted && dayIdx === activeDayIndex;
                const isFinalDay = dayIdx === studyPlan.length - 1;

                const dayLabel = dayItem.day?.trim() || `Day ${dayIdx + 1}`;
                const cardTitle = dayItem.focus
                  ? `${dayLabel} • ${dayItem.focus}`
                  : dayLabel;

                return (
                  <div
                    key={`${dayLabel}-${dayIdx}`}
                    className={`bg-surface-container-lowest rounded-xl p-space-md relative overflow-hidden flex flex-col space-y-space-sm ${
                      isDayActive
                        ? "shadow-md bg-gradient-to-r from-surface-container-high/40 to-surface-container-lowest"
                        : isDayCompleted
                          ? "shadow-sm opacity-90"
                          : "shadow-sm"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-space-xs min-w-0">
                        {isDayCompleted ? (
                          <span className="w-6 h-6 rounded-full bg-secondary-fixed text-secondary flex items-center justify-center font-label-sm text-label-sm shrink-0">
                            <span className="material-symbols-outlined text-[16px]">
                              check
                            </span>
                          </span>
                        ) : isDayActive ? (
                          <span className="w-6 h-6 rounded-full bg-primary-container text-on-primary flex items-center justify-center font-label-sm text-label-sm font-bold shrink-0">
                            {dayIdx + 1}
                          </span>
                        ) : (
                          <span className="w-6 h-6 rounded-full bg-surface-container-high text-on-surface-variant flex items-center justify-center font-label-sm text-label-sm font-bold shrink-0">
                            {dayIdx + 1}
                          </span>
                        )}
                        <span className="font-headline-sm text-headline-sm text-on-surface truncate">
                          {cardTitle}
                        </span>
                      </div>

                      {isDayCompleted ? (
                        <span className="font-label-sm text-label-sm bg-secondary-fixed text-secondary px-2.5 py-0.5 rounded-full font-semibold shrink-0">
                          Completed
                        </span>
                      ) : isDayActive ? (
                        <span className="font-label-sm text-label-sm bg-primary-fixed text-primary px-2.5 py-0.5 rounded-full font-semibold flex items-center gap-1 shrink-0">
                          <span className="w-1.5 h-1.5 rounded-full bg-primary animate-ping" />
                          In Progress
                        </span>
                      ) : (
                        <span className="font-label-sm text-label-sm bg-surface-container text-on-surface-variant px-2.5 py-0.5 rounded-full shrink-0">
                          {isFinalDay
                            ? "Final Sprint"
                            : dayIdx === activeDayIndex + 1
                              ? "Up Next"
                              : "Scheduled"}
                        </span>
                      )}
                    </div>

                    {dayItem.description && (
                      <p className="font-body-sm text-body-sm text-on-surface-variant">
                        {dayItem.description}
                      </p>
                    )}

                    <div className="space-y-1.5 pl-2">
                      {tasks.map((taskText, taskIdx) => {
                        const isChecked = Boolean(
                          completedTasks[`${dayIdx}-${taskIdx}`]
                        );
                        return (
                          <label
                            key={`${dayIdx}-${taskIdx}`}
                            className={`flex items-start gap-2 font-body-sm text-body-sm cursor-pointer ${
                              isChecked
                                ? "text-on-surface-variant line-through"
                                : "text-on-surface"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => toggleTask(dayIdx, taskIdx)}
                              className={`mt-0.5 w-4 h-4 rounded shrink-0 ${
                                isDayCompleted
                                  ? "accent-secondary"
                                  : "accent-primary-container"
                              }`}
                            />
                            <span
                              className={
                                !isChecked && isDayActive && taskIdx === 1
                                  ? "font-medium text-primary"
                                  : undefined
                              }
                            >
                              {taskText}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Quick Revision Flashcards Interactive Module */}
          <section
            id="flashcards-section"
            className="flex flex-col space-y-space-md scroll-mt-20"
          >
            <div className="flex items-center justify-between">
              <div className="flex flex-col">
                <h2 className="font-headline-lg text-headline-lg text-on-surface">
                  ⚡ Quick Revision Flashcards
                </h2>
                <span className="font-body-sm text-body-sm text-on-surface-variant">
                  Tap card to flip between Question and Answer
                </span>
              </div>
              <span
                className="font-label-sm text-label-sm bg-surface-container px-2.5 py-1 rounded-full text-on-surface font-semibold shrink-0"
                id="cardProgress"
              >
                {flashcards.length > 0
                  ? `${currentCardIndex + 1} / ${flashcards.length}`
                  : "0 / 0"}
              </span>
            </div>

            {/* Active Flashcard Viewport */}
            {activeCard && (
              <div
                className="relative w-full min-h-[170px] cursor-pointer"
                id="flashcardDeck"
                onClick={handleFlipCard}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    handleFlipCard();
                  }
                }}
              >
                <div
                  id="flashcardInner"
                  className={`w-full h-full min-h-[170px] rounded-2xl p-space-lg shadow-md transition-all flex flex-col justify-between select-none ${
                    isAnswerShowing
                      ? "bg-surface-container-high"
                      : "bg-surface-container-lowest"
                  }`}
                >
                  {/* Top row: Tag & Flip icon */}
                  <div className="flex items-center justify-between w-full gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className="font-label-sm text-label-sm bg-primary-fixed text-primary px-2 py-0.5 rounded-full font-bold uppercase truncate"
                        id="fcTopicTag"
                      >
                        {activeCard.topic || "Revision"}
                      </span>
                      {masteredCards[currentCardIndex] && (
                        <span className="font-label-sm text-label-sm bg-secondary-fixed text-secondary px-2 py-0.5 rounded-full font-bold uppercase">
                          Mastered
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1 text-on-surface-variant text-label-sm font-label-sm shrink-0">
                      <span className="material-symbols-outlined text-[16px]">
                        sync
                      </span>
                      <span id="fcStateLabel">
                        {isAnswerShowing
                          ? "Showing Answer"
                          : "Tap to view Answer"}
                      </span>
                    </div>
                  </div>

                  {/* Center content: Dynamic text */}
                  <div className="my-auto py-3">
                    <p
                      className="font-headline-sm text-headline-sm text-on-surface leading-snug whitespace-pre-line"
                      id="fcContentText"
                    >
                      {isAnswerShowing
                        ? activeCard.answer
                        : activeCard.question}
                    </p>
                  </div>

                  {/* Bottom row indicators */}
                  <div className="flex items-center justify-between pt-2">
                    <span
                      className="font-body-sm text-body-sm text-on-surface-variant"
                      id="fcTypeLabel"
                    >
                      {isAnswerShowing
                        ? "Answer Explanation"
                        : `Question #${currentCardIndex + 1}`}
                    </span>
                    <div className="flex items-center gap-2">
                      {masteredCount > 0 && (
                        <span className="font-label-sm text-label-sm text-secondary">
                          {masteredCount} mastered
                        </span>
                      )}
                      <span
                        className="material-symbols-outlined text-[18px] text-primary"
                        style={{ fontVariationSettings: "'FILL' 1" }}
                      >
                        lightbulb
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Flashcard Controls */}
            <div className="flex items-center justify-between gap-space-sm pt-1">
              <button
                type="button"
                id="fcShuffleBtn"
                onClick={handleShuffleCard}
                className="flex-1 py-2.5 px-3 bg-surface-container hover:bg-surface-container-high text-on-surface font-label-md text-label-md rounded-xl flex items-center justify-center gap-1.5 transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]">
                  shuffle
                </span>
                <span>Shuffle</span>
              </button>
              <button
                type="button"
                id="fcMasteredBtn"
                onClick={handleMasteredCard}
                className="flex-1 py-2.5 px-3 bg-secondary-fixed text-on-secondary-fixed font-label-md text-label-md rounded-xl flex items-center justify-center gap-1.5 transition-all active:scale-95 shadow-sm"
              >
                <span
                  className="material-symbols-outlined text-[18px]"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                >
                  check_circle
                </span>
                <span>Mastered</span>
              </button>
              <button
                type="button"
                id="fcNextBtn"
                onClick={handleNextCard}
                className="flex-1 py-2.5 px-3 bg-primary-container text-on-primary font-label-md text-label-md rounded-xl flex items-center justify-center gap-1.5 transition-all active:scale-95 shadow-sm"
              >
                <span>Next</span>
                <span className="material-symbols-outlined text-[18px]">
                  arrow_forward
                </span>
              </button>
            </div>
          </section>
        </div>
      </main>

      <nav className="fixed bottom-0 w-full z-50 pb-safe bg-surface/80 backdrop-blur-xl shadow-[0_-1px_8px_rgba(0,0,0,0.04)]">
        <div className="flex justify-around items-center h-16 px-space-xs">
          <button
            type="button"
            onClick={() => scrollToSection("sprint-plan", "roadmap-section")}
            className={`flex flex-col items-center justify-center gap-0.5 min-w-[64px] h-12 transition-colors ${
              activeNav === "sprint-plan"
                ? "text-primary font-label-md"
                : "text-on-surface-variant hover:text-primary"
            }`}
          >
            <span className="material-symbols-outlined text-[24px]">timer</span>
            <span className="font-label-sm text-label-sm">Sprint Plan</span>
          </button>
          <button
            type="button"
            onClick={() => scrollToSection("syllabus", "upload-section")}
            className={`flex flex-col items-center justify-center gap-0.5 min-w-[64px] h-12 transition-colors ${
              activeNav === "syllabus"
                ? "text-primary font-label-md"
                : "text-on-surface-variant hover:text-primary"
            }`}
          >
            <span className="material-symbols-outlined text-[24px]">
              menu_book
            </span>
            <span className="font-label-sm text-label-sm">Syllabus</span>
          </button>
          <button
            type="button"
            onClick={() => scrollToSection("flashcards", "flashcards-section")}
            className={`flex flex-col items-center justify-center gap-0.5 min-w-[64px] h-12 transition-colors ${
              activeNav === "flashcards"
                ? "text-primary font-label-md"
                : "text-on-surface-variant hover:text-primary"
            }`}
          >
            <span className="material-symbols-outlined text-[24px]">style</span>
            <span className="font-label-sm text-label-sm">Flashcards</span>
          </button>
          <button
            type="button"
            onClick={() => scrollToSection("analytics", "topics-section")}
            className={`flex flex-col items-center justify-center gap-0.5 min-w-[64px] h-12 transition-colors ${
              activeNav === "analytics"
                ? "text-primary font-label-md"
                : "text-on-surface-variant hover:text-primary"
            }`}
          >
            <span className="material-symbols-outlined text-[24px]">
              insights
            </span>
            <span className="font-label-sm text-label-sm">Analytics</span>
          </button>
        </div>
      </nav>
    </>
  );
}
