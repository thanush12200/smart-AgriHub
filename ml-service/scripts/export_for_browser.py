"""Write the crop and the fertilizer model as small files that the website can use without a server.

    python scripts/export_for_browser.py [--models models]

frontend/src/demo/models/  the two models and the tables that belong to them, read by the website
frontend/test/python/      answers of this service, the tests of the website compare with them

Run it again after training. Do not edit the files by hand.
"""

import argparse
import base64
import json
import sys
from pathlib import Path

import joblib
import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from app import main
from app.schemas import ChatQueryRequest, CropPredictionRequest, FertilizerRequest
from app.training import split_crop_rows, split_fertilizer_rows

FRONTEND = ROOT.parent / "frontend"
RANDOM_ROWS = 100

# In "nodes" a number below LEAF is the column that is compared with the next threshold: up to the
# threshold the next node follows, above it the branch behind that one. LEAF + n ends a branch with
# the shares of n classes. A single class has the share 1, which is not written down.
LEAF = 200

QUESTIONS = [
    "There is leaf spot on my beans",
    "Why are the leaves yellow?",
    "My tomatoes wilt at noon",
    "Powdery mildew on okra",
    "How do I treat blight in potato?",
    "Red rust appearing on sugarcane",
    "How to control stem borer in maize?",
    "Aphids are destroying my mustard",
    "Yellow mosaic virus in mungbean",
    "The roots rot in standing water",
    "I need fertilizer for wheat",
    "Which crop fits black soil?",
    "How often should I water my rice?",
    "Where can I sell my onions?",
    "Hello",
]


def pack(numbers, kind):
    return base64.b64encode(np.asarray(numbers).astype(kind).tobytes()).decode()


def round_down(thresholds):
    """The next 32 bit numbers that are not larger. The inputs have 32 bits too, so every comparison stays the same."""
    thresholds = np.asarray(thresholds)
    short = thresholds.astype(np.float32)
    return np.where(short.astype(np.float64) > thresholds, np.nextafter(short, np.float32(-np.inf)), short)


def pack_trees(forest):
    nodes, thresholds, leaf_classes, leaf_shares = [], [], [], []
    for tree in (estimator.tree_ for estimator in forest.estimators_):
        left, columns, limits, shares = tree.children_left, tree.feature, tree.threshold, tree.value[:, 0, :]
        for node in range(tree.node_count):
            if left[node] != -1:
                assert left[node] == node + 1, "the left branch must follow its node"
                nodes.append(columns[node])
                thresholds.append(limits[node])
                continue
            present = np.flatnonzero(shares[node])
            nodes.append(LEAF + len(present))
            leaf_classes.extend(present)
            if len(present) > 1:
                leaf_shares.extend(shares[node][present])
    return {
        "trees": len(forest.estimators_),
        "nodes": pack(nodes, "u1"),
        "thresholds": pack(round_down(thresholds), "<f4"),
        "leafClasses": pack(leaf_classes, "u1"),
        "leafShares": pack(leaf_shares, "<f4"),
    }


def scaled_columns(scaler, names):
    return [{"input": name, "mean": float(mean), "scale": float(scale)}
            for name, mean, scale in zip(names, scaler.mean_, scaler.scale_)]


def columns_of(model, names):
    """How each column of the forest is made from the values that a visitor enters."""
    if "scaler" in model.named_steps:
        return scaled_columns(model.named_steps["scaler"], names)
    (_, encoder, words), (_, scaler, numbers) = model.named_steps["preprocessor"].transformers_
    choices = [{"input": name, "is": str(choice)}
               for name, values in zip(words, encoder.categories_) for choice in values]
    return choices + scaled_columns(scaler, numbers)


def allowed_values(request, columns):
    allowed = {}
    for name, rule in request.model_json_schema()["properties"].items():
        choices = [column["is"] for column in columns if column["input"] == name and "is" in column]
        allowed[name] = {"choices": choices} if choices else {"min": rule["minimum"], "max": rule["maximum"]}
    return allowed


def random_rows(allowed, names, count):
    rng = np.random.default_rng(2026)
    return [
        {name: str(rng.choice(allowed[name]["choices"])) if "choices" in allowed[name]
         else round(float(rng.uniform(allowed[name]["min"], allowed[name]["max"])), 1)
         for name in names}
        for _ in range(count)
    ]


def rows_to_compare(model, unseen, labels, extra, ask):
    """The rows that judged the model, then random ones over everything that may be entered, with full answers."""
    unseen = unseen.to_dict("records")
    rows = []
    for at, shares in enumerate(model.predict_proba(pd.DataFrame(unseen + extra))):
        row = {
            "input": (unseen + extra)[at],
            "probabilities": {str(name): round(float(share), 9) for name, share in zip(model.classes_, shares) if share},
        }
        if at < len(unseen):
            row["label"] = str(labels.iloc[at])
        else:
            row["answer"] = ask(row["input"])
        rows.append(row)
    return rows


def write(path, text):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text + "\n", encoding="utf-8")
    print(f"{path.stat().st_size:>9,} bytes  {path}")


def one_per_line(rows):
    return "[\n" + ",\n".join(json.dumps(row, ensure_ascii=False) for row in rows) + "\n]"


def export(name, request, predict, split, tables):
    model = getattr(main.store, f"{name}_model")
    _, unseen, _, labels = split()
    accuracy = round(float((model.predict(unseen) == labels).mean()), 4)
    if accuracy != main.store.metadata[f"{name}ValidationAccuracy"]:
        raise SystemExit(f"{name}: these are not the rows that the model was tested with")

    columns = columns_of(model, list(unseen.columns))
    allowed = allowed_values(request, columns)
    ask = lambda row: predict(request(**row))
    extra = random_rows(allowed, list(unseen.columns), RANDOM_ROWS)
    write(FRONTEND / "src" / "demo" / "models" / f"{name}.json", json.dumps({
        "version": main.store.metadata["version"],
        "allowed": allowed,
        **tables(ask(extra[0])),
        "classes": [str(label) for label in model.classes_],
        "columns": columns,
        **pack_trees(model.named_steps["model"]),
    }, ensure_ascii=False, separators=(",", ":")))
    write(FRONTEND / "test" / "python" / f"{name}.json",
          one_per_line(rows_to_compare(model, unseen, labels, extra, ask)))


class SameIntent:
    """Stands in for the trained intent model, to reach the fixed rules and the seasonal tips."""

    def __init__(self, intent, confidence):
        self.classes_ = [intent]
        self.confidence = confidence

    def predict_proba(self, messages):
        return [[self.confidence]]


def export_chat():
    def answer(question, intent, confidence):
        main.store.intent_model = SameIntent(intent, confidence)
        return main.chatbot_query(ChatQueryRequest(message=question))["answer"]

    rows = [{"question": question, "answer": answer(question, "none", 0.0)} for question in QUESTIONS]
    rows += [{"question": question, "answer": answer(question, "seasonal_advice", 1.0)}
             for question in ("What should I sow in kharif?", "What should I sow in rabi?")]
    write(FRONTEND / "test" / "python" / "chat.json", one_per_line(rows))


if __name__ == "__main__":
    options = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    options.add_argument("--models", type=Path, default=ROOT / "models", help="folder written by train_models.py")
    folder = options.parse_args().models
    main.store.crop_model = joblib.load(folder / "crop_model.joblib")
    main.store.fertilizer_model = joblib.load(folder / "fertilizer_model.joblib")
    main.store.metadata = joblib.load(folder / "metadata.joblib")

    export("crop", CropPredictionRequest, main.predict_crop, split_crop_rows,
           lambda answer: {"cropInfo": main.CROP_INFO, "featureImportance": answer["featureImportance"]})
    export("fertilizer", FertilizerRequest, main.predict_fertilizer, split_fertilizer_rows,
           lambda answer: {"idealNpk": main.IDEAL_NPK, "organicChoices": main.ORGANIC_MAP})
    export_chat()
