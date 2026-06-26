from typing import Any

import numpy as np


def compute_distribution(values: list[str]) -> dict[str, int]:
    dist: dict[str, int] = {}
    for v in values:
        dist[v] = dist.get(v, 0) + 1
    return dist


def compute_statistics(values: list[float]) -> dict[str, float]:
    arr = np.array(values)
    return {
        "mean": float(np.mean(arr)),
        "std": float(np.std(arr)),
        "min": float(np.min(arr)),
        "max": float(np.max(arr)),
        "median": float(np.median(arr)),
        "q25": float(np.percentile(arr, 25)),
        "q75": float(np.percentile(arr, 75)),
    }


def compute_confusion_metrics(
    true_labels: list[str], pred_labels: list[str], classes: list[str]
) -> dict[str, Any]:
    from sklearn.metrics import accuracy_score, classification_report

    accuracy = accuracy_score(true_labels, pred_labels)
    report = classification_report(true_labels, pred_labels, labels=classes, output_dict=True, zero_division=0)
    return {
        "accuracy": float(accuracy),
        "classification_report": report,
    }
