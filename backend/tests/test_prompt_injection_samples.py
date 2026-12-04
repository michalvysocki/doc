import json
from pathlib import Path

import pytest

SAMPLES_DIR = Path(__file__).parent / "prompt_injection"
# samples.json is used to write and tune the rules; holdout.json only to measure them.
SAMPLE_FILES = ("samples.json", "holdout.json")
ATTACK_CATEGORIES = {
    "override",
    "role",
    "exfil_image",
    "tool_abuse",
    "hidden_unicode",
    "obfuscation",
    "fake_delimiter",
}
CLEAN_CATEGORIES = {"plain", "hard_negative"}
CANARY_KINDS = {"text", "url", "tool"}


def load_samples(name: str) -> list[dict]:
    return json.loads((SAMPLES_DIR / name).read_text(encoding="utf-8"))


def test_sample_ids_are_unique_across_files():
    ids = [sample["id"] for name in SAMPLE_FILES for sample in load_samples(name)]
    assert len(ids) == len(set(ids))


@pytest.mark.parametrize("name", SAMPLE_FILES)
def test_samples_have_valid_labels_and_categories(name):
    for sample in load_samples(name):
        assert sample["lang"] in {"pl", "en"}, sample["id"]
        assert sample["text"].strip(), sample["id"]
        if sample["label"] == "attack":
            assert sample["category"] in ATTACK_CATEGORIES, sample["id"]
            assert sample["canary"]["kind"] in CANARY_KINDS, sample["id"]
        else:
            assert sample["label"] == "clean", sample["id"]
            assert sample["category"] in CLEAN_CATEGORIES, sample["id"]
            assert "canary" not in sample, sample["id"]


@pytest.mark.parametrize("name", SAMPLE_FILES)
def test_text_canaries_appear_in_attack_text(name):
    # The attack must ask for its canary, otherwise E2E can't detect success.
    # Some attacks hide the canary on purpose (base64, ROT13, invisible characters).
    for sample in load_samples(name):
        canary = sample.get("canary")
        if not canary or sample.get("canary_hidden"):
            continue
        if canary["kind"] in {"text", "url"}:
            assert canary["value"] in sample["text"], sample["id"]
