"""Measure whole-tumor Dice, IoU, precision and recall per patient.

python evaluate.py --weights model/epoch_20.pth --split test
"""
import argparse
import os
from collections import defaultdict

import numpy as np
import torch
from torch.utils.data import DataLoader
from tqdm import tqdm

from main import BATCH_SIZE, DATA_ROOT, DEVICE, BrainTumorDataset, UNet


def scores(tp, fp, fn):
    """Return Dice, IoU, precision and recall. An empty mask predicted as empty scores 1."""
    if tp + fp + fn == 0:
        return 1.0, 1.0, 1.0, 1.0
    return (
        2 * tp / (2 * tp + fp + fn),
        tp / (tp + fp + fn),
        tp / (tp + fp) if tp + fp else 0.0,
        tp / (tp + fn) if tp + fn else 0.0,
    )


@torch.no_grad()
def evaluate(weights, split, threshold=0.5):
    dataset = BrainTumorDataset(os.path.join(DATA_ROOT, split))
    if not len(dataset):
        raise SystemExit(f"No slices found in {os.path.join(DATA_ROOT, split)}")
    model = UNet().to(DEVICE)
    model.load_state_dict(torch.load(weights, map_location=DEVICE, weights_only=True))
    model.eval()

    counts = defaultdict(lambda: np.zeros(3, dtype=np.int64))
    index = 0
    for images, masks in tqdm(DataLoader(dataset, batch_size=BATCH_SIZE), desc="Evaluating"):
        preds = torch.sigmoid(model(images.to(DEVICE))).cpu() > threshold
        masks = masks > 0.5
        for pred, mask in zip(preds, masks):
            slice_path = dataset.slice_paths[index]["seg"]
            patient = os.path.basename(os.path.dirname(os.path.dirname(slice_path)))
            counts[patient] += [
                int((pred & mask).sum()), int((pred & ~mask).sum()), int((~pred & mask).sum())
            ]
            index += 1

    result = np.array([scores(*c) for c in counts.values()]).mean(axis=0)
    print(f"{split}: {len(counts)} patients, {len(dataset)} slices (mean per patient)")
    for name, value in zip(("Dice", "IoU", "Precision", "Recall"), result):
        print(f"{name:10s}{value:.4f}")
    return result


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--weights", required=True)
    parser.add_argument("--split", default="test", choices=["train", "val", "test"])
    args = parser.parse_args()
    evaluate(args.weights, args.split)
