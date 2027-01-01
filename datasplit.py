import os
import shutil
from sklearn.model_selection import train_test_split

# ================= CONFIG =================
INPUT_DIR = os.getenv("BRATS_PNG_DIR", "dataset_png")
OUTPUT_DIR = os.getenv("BRATS_SPLIT_DIR", "dataset_png_proper_split")
TEST_RATIO = 0.15  # 15% for test
VAL_RATIO = 0.15   # 15% of remaining for validation
RANDOM_SEED = 42
# ==========================================

def get_patient_id(path):
    """Extract patient ID from folder path (e.g. 'BraTS20_Training_001')"""
    return os.path.basename(path)

# Step 1: Collect all patient folders with their original split
patients = []
for split in ["train", "val", "test"]:
    split_dir = os.path.join(INPUT_DIR, split)
    if not os.path.exists(split_dir):
        continue
    
    for patient_folder in os.listdir(split_dir):
        patient_path = os.path.join(split_dir, patient_folder)
        if os.path.isdir(patient_path):
            patients.append((get_patient_id(patient_path), split, patient_path))

# Step 2: Organize by patient ID (ensure no duplicates)
patient_dict = {}
for pid, split, path in patients:
    if pid in patient_dict:
        print(f"Warning: Duplicate patient {pid} in {split} and {patient_dict[pid][0]}")
    patient_dict[pid] = (split, path)

# Step 3: Split patients
all_pids = list(patient_dict.keys())
trainval_pids, test_pids = train_test_split(
    all_pids, test_size=TEST_RATIO, random_state=RANDOM_SEED
)
train_pids, val_pids = train_test_split(
    trainval_pids, test_size=VAL_RATIO, random_state=RANDOM_SEED
)

# Step 4: Create new clean split
os.makedirs(OUTPUT_DIR, exist_ok=True)
for new_split, pids in [("train", train_pids), ("val", val_pids), ("test", test_pids)]:
    split_dir = os.path.join(OUTPUT_DIR, new_split)
    os.makedirs(split_dir, exist_ok=True)
    
    for pid in pids:
        original_path = patient_dict[pid][1]
        dest_path = os.path.join(split_dir, os.path.basename(original_path))
        shutil.copytree(original_path, dest_path)

# Step 5: Verify no overlaps
def verify_splits():
    split_pids = {"train": set(), "val": set(), "test": set()}
    for split in ["train", "val", "test"]:
        split_dir = os.path.join(OUTPUT_DIR, split)
        if os.path.exists(split_dir):
            split_pids[split] = {get_patient_id(f) for f in os.listdir(split_dir)}
    
    from itertools import combinations
    for (s1, p1), (s2, p2) in combinations(split_pids.items(), 2):
        overlap = p1 & p2
        if overlap:
            raise ValueError(f"Data leakage! {s1} and {s2} share patients: {overlap}")
    print("✅ Clean split verified - no patient overlaps!")

verify_splits()

# Final report
print("\n=== FINAL SPLIT ===")
for split in ["train", "val", "test"]:
    split_dir = os.path.join(OUTPUT_DIR, split)
    count = len(os.listdir(split_dir)) if os.path.exists(split_dir) else 0
    print(f"{split.upper()}: {count} patients")