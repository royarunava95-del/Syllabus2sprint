import { ApiError, GoogleGenAI, Type } from "@google/genai";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_PDF_BYTES = 25 * 1024 * 1024; // 25MB

const MODEL_FALLBACK_CHAIN = [
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
  "gemini-3.8-flash",
  "gemini-3.7-flash",
  "gemini-3.5-flash",
  "gemini-4-hydrogen",
] as const;

function getErrorStatus(err: unknown): number | undefined {
  if (err instanceof ApiError) {
    return err.status;
  }
  if (err && typeof err === "object") {
    const maybeStatus = (err as { status?: unknown; statusCode?: unknown })
      .status;
    if (typeof maybeStatus === "number") return maybeStatus;
    const maybeStatusCode = (err as { statusCode?: unknown }).statusCode;
    if (typeof maybeStatusCode === "number") return maybeStatusCode;
  }
  if (err instanceof Error) {
    if (/\b503\b/i.test(err.message)) return 503;
    if (/\b504\b/i.test(err.message)) return 504;
    if (/\b429\b/i.test(err.message)) return 429;
  }
  return undefined;
}

function isRetryableCapacityError(err: unknown): boolean {
  const status = getErrorStatus(err);
  if (status === 503 || status === 504 || status === 429) {
    return true;
  }
  if (err instanceof Error) {
    if (err.name === "AbortError") return true;
    return /UNAVAILABLE|RESOURCE_EXHAUSTED|DEADLINE_EXCEEDED|high demand|overloaded|rate limit|too many requests|aborted|timed out/i.test(
      err.message
    );
  }
  return false;
}

function toUserFriendlyError(err: unknown): {
  message: string;
  status: number;
} {
  const status = getErrorStatus(err);
  if (status === 429) {
    return {
      status: 429,
      message:
        "AI rate limit reached across all available models. Please wait a moment and try again.",
    };
  }
  if (status === 503 || isRetryableCapacityError(err)) {
    return {
      status: 503,
      message:
        "Our AI models are currently experiencing high demand. All automatic retries failed—please try again in a few seconds.",
    };
  }
  if (status === 401 || status === 403) {
    return {
      status,
      message:
        "Gemini API authentication failed. Please verify your GEMINI_API_KEY in .env.local.",
    };
  }
  return {
    status: 500,
    message:
      "We couldn't analyze this PDF right now. Please make sure it's a valid PDF and try again shortly.",
  };
}

const sprintResponseSchema = {
  type: Type.OBJECT,
  properties: {
    high_priority_topics: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        "List of high-priority exam topics ordered by exam weightage and repeat frequency.",
    },
    study_plan: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          day: {
            type: Type.STRING,
            description: "Day label such as Day 1, Day 2, Day 3, Day 4, Day 5.",
          },
          focus: {
            type: Type.STRING,
            description: "Concise focus theme for this study day.",
          },
          tasks: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "Actionable study tasks to complete on this day.",
          },
        },
        required: ["day", "focus", "tasks"],
      },
      description: "Focused 5-day study roadmap covering the syllabus.",
    },
    flashcards: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          question: {
            type: Type.STRING,
            description: "High-yield exam revision question.",
          },
          answer: {
            type: Type.STRING,
            description: "Clear, concise exam-ready answer.",
          },
        },
        required: ["question", "answer"],
      },
      description: "Quick revision Q&A flashcards.",
    },
  },
  required: ["high_priority_topics", "study_plan", "flashcards"],
};

export async function POST(request: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        {
          error:
            "GEMINI_API_KEY is not configured. Ensure .env.local is a file containing GEMINI_API_KEY=your_key and restart the server.",
        },
        { status: 500 }
      );
    }

    const formData = await request.formData();
    const uploaded = formData.get("file") ?? formData.get("pdf");

    if (!(uploaded instanceof File) || uploaded.size === 0) {
      return NextResponse.json(
        { error: "Please upload a valid PDF file." },
        { status: 400 }
      );
    }

    const isPdfMime = uploaded.type === "application/pdf";
    const isPdfName = uploaded.name.toLowerCase().endsWith(".pdf");
    if (!isPdfMime && !isPdfName) {
      return NextResponse.json(
        { error: "Only PDF files (.pdf) are supported." },
        { status: 400 }
      );
    }

    if (uploaded.size > MAX_PDF_BYTES) {
      return NextResponse.json(
        { error: "PDF exceeds the 25MB size limit." },
        { status: 400 }
      );
    }

    const arrayBuffer = await uploaded.arrayBuffer();
    const base64Data = Buffer.from(arrayBuffer).toString("base64");

    const ai = new GoogleGenAI({ apiKey, httpOptions: { timeout: 20000 } });

    const contents = [
      {
        role: "user" as const,
        parts: [
          {
            inlineData: {
              mimeType: "application/pdf",
              data: base64Data,
            },
          },
          {
            text: [
              "You are an expert academic exam strategist.",
              "Analyze the attached syllabus or previous-year question paper PDF and create a focused 5-day exam sprint plan.",
              "Return valid JSON matching the required schema with:",
              "- high_priority_topics: 6 to 10 high-priority topic names ordered by importance.",
              "- study_plan: exactly 5 days (Day 1 through Day 5), each with a short focus summary and 3 to 4 concrete tasks.",
              "- flashcards: 6 to 10 high-yield Q&A flashcards for rapid revision.",
            ].join("\n"),
          },
        ],
      },
    ];

    const config = {
      responseMimeType: "application/json",
      responseSchema: sprintResponseSchema,
    };

    let response;
    let lastError: unknown = null;

    for (let i = 0; i < MODEL_FALLBACK_CHAIN.length; i++) {
      const model = MODEL_FALLBACK_CHAIN[i];
      try {
        response = await ai.models.generateContent({
          model,
          contents,
          config,
        });
        lastError = null;
        break;
      } catch (err) {
        lastError = err;
        const status = getErrorStatus(err);
        const hasNextModel = i < MODEL_FALLBACK_CHAIN.length - 1;
        const shouldRetry =
          hasNextModel && (isRetryableCapacityError(err) || status === 404);

        if (shouldRetry) {
          console.warn(
            `Model ${model} failed (status=${status ?? "unknown"}), retrying with ${MODEL_FALLBACK_CHAIN[i + 1]}...`
          );
          if (status === 429) {
            await new Promise((resolve) => setTimeout(resolve, 1000));
          }
          continue;
        }
        break;
      }
    }

    if (!response) {
      if (lastError) {
        console.error("All Gemini model attempts failed:", lastError);
        const friendly = toUserFriendlyError(lastError);
        return NextResponse.json(
          { error: friendly.message },
          { status: friendly.status }
        );
      }
      return NextResponse.json(
        {
          error:
            "Our AI models are currently unavailable. Please try again in a few moments.",
        },
        { status: 503 }
      );
    }

    const rawText = response.text;
    if (!rawText) {
      return NextResponse.json(
        {
          error:
            "The AI returned an empty response for this PDF. Please try again.",
        },
        { status: 502 }
      );
    }

    const parsed = JSON.parse(rawText);
    return NextResponse.json(parsed);
  } catch (err) {
    console.error("Error in /api/analyze:", err);
    const friendly = toUserFriendlyError(err);
    return NextResponse.json(
      { error: friendly.message },
      { status: friendly.status }
    );
  }
}
