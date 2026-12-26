from pathlib import Path
import json
import sys

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from app.training import train_and_save

# The System Evaluation page reads this file. Run this script again to change it, do not edit it by hand.
REPORT = ROOT.parent / "frontend" / "src" / "data" / "modelAccuracy.json"
TEST_SHARE = 0.2


def accuracy_report(metadata):
    def row(name, model):
        rows = metadata[f"{model}TrainingSamples"]
        return {
            "name": name,
            "accuracy": metadata[f"{model}ValidationAccuracy"],
            "rows": rows,
            "tested": round(rows * TEST_SHARE),
        }

    return {
        "measuredOn": metadata["trainedAt"][:10],
        "models": [row("Crop recommendation", "crop"), row("Fertilizer prediction", "fertilizer")],
    }


if __name__ == "__main__":
    metadata = train_and_save(Path("models"))
    print(f"Training complete. Version: {metadata['version']} | Trained at: {metadata['trainedAt']}")
    if REPORT.parent.is_dir():
        REPORT.write_text(json.dumps(accuracy_report(metadata), indent=2) + "\n")
        print(f"Accuracy written to {REPORT}")
