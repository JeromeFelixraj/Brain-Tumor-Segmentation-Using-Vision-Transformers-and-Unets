# Brain Tumor Segmentation (U-Net with Channel Attention)

Finds tumor regions in brain MRI slices. A PyTorch U-Net reads four MRI modalities (FLAIR, T1, T1ce, T2) and predicts a whole-tumor mask. A PyQt5 desktop app shows the mask over the scan.

<img width="975" alt="Segmentation app" src="https://github.com/user-attachments/assets/4cf3336f-df7d-41ca-9b3e-70c386a1a163" />

## How it works

| Part | Details |
|---|---|
| Model | 2D U-Net, 4 input channels, channel attention at the bottleneck |
| Input | 192 × 192 slices |
| Output | One mask: tumor or background |
| Training | BCE loss, Adam, learning rate 1e-4, batch size 4, random horizontal flips |
| Data split | By patient, so no patient appears in two sets |

## Run it

```bash
git clone https://github.com/JeromeFelixraj/Brain-Tumor-Segmentation-Using-Vision-Transformers-and-Unets.git
cd Brain-Tumor-Segmentation-Using-Vision-Transformers-and-Unets
pip install -r requirements.txt

python datasplit.py                                  # split patients into train, val and test
python main.py                                       # train, saving model/epoch_N.pth
python evaluate.py --weights model/epoch_20.pth      # Dice, IoU, precision, recall
python interface.py                                  # desktop app, uses the latest epoch
```

The data is BraTS 2020, exported to PNG slices. It is not included here. Expected layout:

```
dataset_png/train/BraTS20_Training_001/{flair,t1,t1ce,t2,seg}/<slice>.png
```

Set `BRATS_PNG_DIR`, `BRATS_SPLIT_DIR` or `MODEL_DIR` to use other folders.

## Results

Results will be added from `evaluate.py` on the held-out test patients.

## Limitations

- The model works on single slices, not full 3D volumes.
- It marks the whole tumor and does not separate subregions.
- The desktop app accepts one image and copies it to all four input channels, so its masks are for demonstration only.
- This is a research project, not a medical device.
