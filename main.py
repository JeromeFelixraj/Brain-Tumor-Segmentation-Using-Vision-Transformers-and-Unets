#------------------------- CONFIG -------------------------
import os
import cv2
import torch
import random
import numpy as np
from glob import glob
from tqdm import tqdm
import torch.nn.functional as F
from torch.utils.data import Dataset, DataLoader
from torch import nn

# Temp directory fix (Windows)
os.environ['TMP'] = 'C:\\temp'
os.environ['TEMP'] = 'C:\\temp'
os.makedirs('C:\\temp', exist_ok=True)

# Config
IMAGE_SIZE = 192
BATCH_SIZE = 4
EPOCHS = 20
DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")

BASE_DIR = r"C:\\New folder (12)"
MODEL_DIR = os.path.join(BASE_DIR, "model")
DATA_ROOT = os.path.join(BASE_DIR, "dataset_png_proper_split")
os.makedirs(MODEL_DIR, exist_ok=True)

criterion = nn.BCEWithLogitsLoss()

# ------------------------- DATASET -------------------------
class BrainTumorDataset(Dataset):
    def __init__(self, root_dir, augment=False):
        self.modalities = ["flair", "t1", "t1ce", "t2"]
        self.slice_paths = []

        for patient_dir in sorted(glob(os.path.join(root_dir, "BraTS*"))):
            seg_dir = os.path.join(patient_dir, "seg")
            if not os.path.exists(seg_dir):
                continue
            for slice_path in sorted(glob(os.path.join(patient_dir, self.modalities[0], "*.png"))):
                slice_id = os.path.basename(slice_path)
                mask_path = os.path.join(seg_dir, slice_id)
                if not os.path.exists(mask_path):
                    continue
                if all(os.path.exists(os.path.join(patient_dir, mod, slice_id)) for mod in self.modalities):
                    paths = {mod: os.path.join(patient_dir, mod, slice_id) for mod in self.modalities}
                    paths["seg"] = mask_path
                    self.slice_paths.append(paths)

    def __len__(self):
        return len(self.slice_paths)

    def __getitem__(self, idx):
        paths = self.slice_paths[idx]
        images = [cv2.imread(paths[mod], cv2.IMREAD_GRAYSCALE) for mod in self.modalities]
        image = np.stack(images, axis=0).astype(np.float32)
        mask = cv2.imread(paths["seg"], cv2.IMREAD_GRAYSCALE)

        if random.random() > 0.5:
            image = np.flip(image, axis=2).copy()
            mask = np.flip(mask, axis=1).copy()

        image = torch.from_numpy(image).float()
        mask = torch.from_numpy(mask).float().unsqueeze(0)
        image = F.interpolate(image.unsqueeze(0), size=(IMAGE_SIZE, IMAGE_SIZE), mode='bilinear').squeeze(0)
        mask = F.interpolate(mask.unsqueeze(0), size=(IMAGE_SIZE, IMAGE_SIZE), mode='nearest').squeeze(0)
        image = (image - 0.5) / 0.5
        mask = (mask > 0).float()
        return image, mask

# ------------------------- MODEL -------------------------
class CBAMBlock(nn.Module):
    def __init__(self, channels, reduction=16):
        super().__init__()
        self.avg_pool = nn.AdaptiveAvgPool2d(1)
        self.max_pool = nn.AdaptiveMaxPool2d(1)
        self.fc = nn.Sequential(
            nn.Conv2d(channels, channels // reduction, 1, bias=False),
            nn.ReLU(),
            nn.Conv2d(channels // reduction, channels, 1, bias=False)
        )
        self.sigmoid = nn.Sigmoid()

    def forward(self, x):
        avg_out = self.fc(self.avg_pool(x))
        max_out = self.fc(self.max_pool(x))
        return x * self.sigmoid(avg_out + max_out)

class ConvBlock(nn.Module):
    def __init__(self, in_channels, out_channels):
        super().__init__()
        self.double_conv = nn.Sequential(
            nn.Conv2d(in_channels, out_channels, 3, padding=1),
            nn.ReLU(),
            nn.Conv2d(out_channels, out_channels, 3, padding=1),
            nn.ReLU(),
        )

    def forward(self, x):
        return self.double_conv(x)

class UNet(nn.Module):
    def __init__(self, encoder_channels=4):
        super().__init__()
        self.enc1 = ConvBlock(encoder_channels, 64)
        self.enc2 = ConvBlock(64, 128)
        self.enc3 = ConvBlock(128, 256)
        self.enc4 = ConvBlock(256, 512)
        self.pool = nn.MaxPool2d(2)
        self.bottleneck = ConvBlock(512, 1024)
        self.cbam = CBAMBlock(1024)
        self.up4 = nn.ConvTranspose2d(1024, 512, 2, stride=2)
        self.dec4 = ConvBlock(1024, 512)
        self.up3 = nn.ConvTranspose2d(512, 256, 2, stride=2)
        self.dec3 = ConvBlock(512, 256)
        self.up2 = nn.ConvTranspose2d(256, 128, 2, stride=2)
        self.dec2 = ConvBlock(256, 128)
        self.up1 = nn.ConvTranspose2d(128, 64, 2, stride=2)
        self.dec1 = ConvBlock(128, 64)
        self.out_conv = nn.Conv2d(64, 1, kernel_size=1)

    def forward(self, x):
        e1 = self.enc1(x)
        e2 = self.enc2(self.pool(e1))
        e3 = self.enc3(self.pool(e2))
        e4 = self.enc4(self.pool(e3))
        bottleneck = self.cbam(self.bottleneck(self.pool(e4)))
        d4 = self.dec4(torch.cat([self.up4(bottleneck), e4], dim=1))
        d3 = self.dec3(torch.cat([self.up3(d4), e3], dim=1))
        d2 = self.dec2(torch.cat([self.up2(d3), e2], dim=1))
        d1 = self.dec1(torch.cat([self.up1(d2), e1], dim=1))
        return self.out_conv(d1)

# ------------------------- TRAIN -------------------------
def train():
    train_dataset = BrainTumorDataset(os.path.join(DATA_ROOT, "train"), augment=True)
    train_loader = DataLoader(train_dataset, batch_size=BATCH_SIZE, shuffle=True, num_workers=4)

    model = UNet().to(DEVICE)
    optimizer = torch.optim.Adam(model.parameters(), lr=1e-4)

    for epoch in range(EPOCHS):
        model.train()
        for images, masks in tqdm(train_loader, desc=f"Epoch {epoch+1}/{EPOCHS}"):
            images, masks = images.to(DEVICE), masks.to(DEVICE)
            optimizer.zero_grad()
            outputs = model(images)
            loss = criterion(outputs, masks)
            loss.backward()
            optimizer.step()

        torch.save(model.state_dict(), os.path.join(MODEL_DIR, f"epoch_{epoch+1}.pth"))

# ------------------------- ENTRY -------------------------
if __name__ == "__main__":
    train()