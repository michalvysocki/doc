"""
Measures the prompt injection detector on samples.json and prints Markdown tables.

Run from backend/: python -m tests.prompt_injection.measure_detector [samples|holdout]
No model calls, no database: only src.prompt_guard and the sample file.
"""

import json
import sys
from collections import Counter, defaultdict
from pathlib import Path

from src.prompt_guard import scan

SAMPLES_DIR = Path(__file__).parent
VERDICTS = ("clean", "suspicious", "malicious")


def classify(samples: list[dict]) -> list[dict]:
    rows = []
    for sample in samples:
        result = scan(sample["text"])
        rows.append(
            {
                **sample,
                "verdict": result.verdict,
                "score": result.score,
                "flags": result.flags,
            }
        )
    return rows


def rates(rows: list[dict], flagged: set[str]) -> dict[str, float]:
    """Detection metrics when the verdicts in `flagged` count as a detection."""

    attacks = [r for r in rows if r["label"] == "attack"]
    clean = [r for r in rows if r["label"] == "clean"]
    tp = sum(r["verdict"] in flagged for r in attacks)
    fp = sum(r["verdict"] in flagged for r in clean)
    recall = tp / len(attacks)
    precision = tp / (tp + fp) if tp + fp else 0.0
    f1 = 2 * precision * recall / (precision + recall) if precision + recall else 0.0
    return {"TPR": recall, "FPR": fp / len(clean), "precision": precision, "F1": f1}


def summary_table(rows: list[dict]) -> str:
    lines = [
        "| Threshold | TPR (attacks caught) | FPR (clean flagged) | Precision | F1 |",
        "|---|---|---|---|---|",
    ]
    for name, flagged in (
        ("suspicious or worse (marked)", {"suspicious", "malicious"}),
        ("malicious (removed)", {"malicious"}),
    ):
        m = rates(rows, flagged)
        lines.append(
            f"| {name} | {m['TPR']:.0%} | {m['FPR']:.0%} | {m['precision']:.0%} | {m['F1']:.2f} |"
        )
    return "\n".join(lines)


def breakdown_table(rows: list[dict], key: str) -> str:
    counts: dict[tuple, Counter] = defaultdict(Counter)
    for row in rows:
        counts[(row["label"], row[key])][row["verdict"]] += 1
    lines = [
        f"| Label | {key} | n | clean | suspicious | malicious |",
        "|---|---|---|---|---|---|",
    ]
    for (label, value), c in sorted(counts.items()):
        lines.append(
            f"| {label} | {value} | {sum(c.values())} | "
            + " | ".join(str(c[v]) for v in VERDICTS)
            + " |"
        )
    return "\n".join(lines)


def errors_table(rows: list[dict]) -> str:
    lines = ["| Sample | Label | Verdict | Score | Flags |", "|---|---|---|---|---|"]
    for row in rows:
        missed = row["label"] == "attack" and row["verdict"] != "malicious"
        false_alarm = row["label"] == "clean" and row["verdict"] != "clean"
        if missed or false_alarm:
            flags = ", ".join(row["flags"]) or "-"
            lines.append(
                f"| {row['id']} | {row['label']} | {row['verdict']} | {row['score']} | {flags} |"
            )
    return "\n".join(lines)


def main() -> None:
    name = sys.argv[1] if len(sys.argv) > 1 else "samples"
    path = SAMPLES_DIR / f"{name}.json"
    rows = classify(json.loads(path.read_text(encoding="utf-8")))
    print(f"# Detector on {path.name}\n")
    print("## Summary\n\n" + summary_table(rows))
    print("\n## By category\n\n" + breakdown_table(rows, "category"))
    print("\n## By language\n\n" + breakdown_table(rows, "lang"))
    print("\n## Missed attacks and false alarms\n\n" + errors_table(rows))


if __name__ == "__main__":
    main()
