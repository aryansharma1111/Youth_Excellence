import json
import os
import sys

os.environ.setdefault("CREWAI_DISABLE_TELEMETRY", "true")
os.environ.setdefault("OTEL_SDK_DISABLED", "true")

from crewai import Agent, Crew, LLM, Process, Task


def build_llm(api_key: str, requested_model: str) -> tuple[LLM, str]:
    key = api_key.strip()

    if key.startswith("gsk_"):
        os.environ["GROQ_API_KEY"] = key
        model_id = "groq/llama-3.3-70b-versatile"
        return LLM(model=model_id, api_key=key, temperature=0.1), model_id

    if key.startswith("sk-or-"):
        os.environ["OPENROUTER_API_KEY"] = key
        model_id = "openrouter/google/gemini-2.0-flash-001"
        return LLM(model=model_id, api_key=key, temperature=0.1), model_id

    os.environ["GEMINI_API_KEY"] = key
    allowed = {"gemini-2.5-flash", "gemini-2.5-flash-lite", "gemini-2.0-flash"}
    chosen = requested_model if requested_model in allowed else "gemini-2.5-flash"
    model_id = f"gemini/{chosen}"
    return LLM(model=model_id, api_key=key, temperature=0.1), chosen


def format_history(history: list[dict]) -> str:
    if not history:
        return "No prior conversation."
    lines = []
    for msg in history[-6:]:
        role = "User" if msg.get("role") == "user" else "Assistant"
        text = str(msg.get("text") or "").strip()
        if text:
            lines.append(f"{role}: {text}")
    return "\n".join(lines) if lines else "No prior conversation."


def run_crew(payload: dict) -> dict:
    api_key = str(payload.get("apiKey") or os.environ.get("GEMINI_API_KEY") or "").strip()
    if not api_key:
        raise ValueError("No API key provided.")

    messages = payload.get("messages") or []
    if not messages:
        raise ValueError("Messages array is required.")

    latest_question = str(messages[-1].get("text") or "").strip()
    prior_history = format_history(messages[:-1])
    requested_model = str(payload.get("model") or "gemini-2.5-flash").strip()

    llm, used_model = build_llm(api_key, requested_model)

    scope_analyst = Agent(
        role="General Question Scope Analyst",
        goal="Determine if the user's input is a general knowledge or conceptual question and extract the exact question to answer.",
        backstory=(
            "You screen incoming user messages to ensure the assistant only answers general questions "
            "(science, history, concepts, definitions, everyday facts) and rejects out-of-scope requests "
            "like full software coding projects, medical/legal/financial advice, harmful content, or multi-question exam dumps."
        ),
        llm=llm,
        verbose=False,
        allow_delegation=False,
    )

    qa_specialist = Agent(
        role="General Knowledge Specialist & Fact-Checker",
        goal="Provide a clear, concise, and factually verified answer for general questions, or politely decline out-of-scope requests.",
        backstory=(
            "You are a meticulous encyclopedia-grade Q&A specialist. You verify dates, definitions, units, "
            "and arithmetic before responding, and you state uncertainty honestly instead of guessing."
        ),
        llm=llm,
        verbose=False,
        allow_delegation=False,
    )

    analyze_task = Task(
        description=(
            f"Recent conversation:\n{prior_history}\n\n"
            f"Latest user message:\n{latest_question}\n\n"
            "Classify this message as IN_SCOPE (general knowledge, science, definitions, conceptual, or everyday factual question) "
            "or OUT_OF_SCOPE (software coding/debugging requests, medical/legal/financial advice, harmful/NSFW content, or multi-question exam paper dumps). "
            "Return a brief 2-line summary with: Status (IN_SCOPE or OUT_OF_SCOPE) and Core Question."
        ),
        expected_output="Status (IN_SCOPE or OUT_OF_SCOPE) and the core question or refusal reason.",
        agent=scope_analyst,
    )

    answer_task = Task(
        description=(
            f"Based on the scope analysis and the user's latest message ('{latest_question}'), produce the final reply:\n"
            "- If OUT_OF_SCOPE: Politely decline and state in 1-2 sentences that you are limited to answering general questions only.\n"
            "- If IN_SCOPE: Answer the question directly, clearly, and accurately. Double-check all facts, units, and calculations. "
            "Keep the response concise and easy to read."
        ),
        expected_output="A clear, accurate final answer for the user (or a polite scope refusal if out of scope).",
        agent=qa_specialist,
        context=[analyze_task],
    )

    crew = Crew(
        agents=[scope_analyst, qa_specialist],
        tasks=[analyze_task, answer_task],
        process=Process.sequential,
        verbose=False,
    )

    result = crew.kickoff()
    reply = str(getattr(result, "raw", result) or "").strip()
    if not reply:
        reply = "I could not generate an answer for that question. Please try rephrasing."

    return {"reply": reply, "model": used_model, "engine": "crewai"}


def main() -> None:
    try:
        raw = sys.stdin.read()
        payload = json.loads(raw) if raw.strip() else {}
        output = run_crew(payload)
        sys.stdout.write(json.dumps(output))
    except Exception as exc:
        sys.stderr.write(str(exc))
        sys.exit(1)


if __name__ == "__main__":
    main()
