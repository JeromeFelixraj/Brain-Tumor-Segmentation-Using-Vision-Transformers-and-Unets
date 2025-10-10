import os
import torch
import torch.nn as nn
import torch.optim as optim
from torchvision import datasets, transforms, models
from torch.utils.data import DataLoader
from tqdm import tqdm

# 1. DEVICE SETUP
device = torch.device("cuda" if torch.cuda.is_available() else "cpu")

# 2. PATHS
train_dir = "dataset/Training"
test_dir = "dataset/Testing"

# 3. TRANSFORMS
transform = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
])

# 4. DATA LOADERS
train_set = datasets.ImageFolder(train_dir, transform=transform)
test_set = datasets.ImageFolder(test_dir, transform=transform)

train_loader = DataLoader(train_set, batch_size=32, shuffle=True)
test_loader = DataLoader(test_set, batch_size=32, shuffle=False)

# 5. MODEL: CNN + SWIN TRANSFORMER HYBRID
class HybridModel(nn.Module):
    def __init__(self, num_classes=4):
        super(HybridModel, self).__init__()
        self.backbone = models.swin_v2_t(weights="IMAGENET1K_V1")
        self.backbone.head = nn.Identity()

        self.cnn = nn.Sequential(
            nn.Conv2d(3, 16, kernel_size=3, padding=1),
            nn.ReLU(),
            nn.MaxPool2d(2)
        )

        with torch.no_grad():
            dummy = torch.zeros(1, 3, 224, 224)
            cnn_out = self.cnn(dummy)
            self.cnn_out_features = cnn_out.view(1, -1).shape[1]

        self.fc = nn.Sequential(
            nn.Linear(1000 + self.cnn_out_features, 512),
            nn.ReLU(),
            nn.Dropout(0.3),
            nn.Linear(512, num_classes)
        )

    def forward(self, x):
        swin_out = self.backbone(x)
        cnn_out = self.cnn(x)
        cnn_out = cnn_out.view(x.size(0), -1)
        combined = torch.cat((swin_out, cnn_out), dim=1)
        return self.fc(combined)

model = HybridModel(num_classes=4).to(device)

# 6. TRAINING SETUP
criterion = nn.CrossEntropyLoss()
optimizer = optim.Adam(model.parameters(), lr=1e-4)
epochs = 5

# 7. TRAINING LOOP
for epoch in range(epochs):
    model.train()
    running_loss = 0
    correct = 0
    total = 0
    loop = tqdm(train_loader, desc=f"Epoch [{epoch+1}/{epochs}]")
    for imgs, labels in loop:
        imgs, labels = imgs.to(device), labels.to(device)

        optimizer.zero_grad()
        outputs = model(imgs)
        loss = criterion(outputs, labels)
        loss.backward()
        optimizer.step()

        running_loss += loss.item()
        _, predicted = torch.max(outputs.data, 1)
        total += labels.size(0)
        correct += (predicted == labels).sum().item()
        loop.set_postfix(loss=loss.item(), acc=100. * correct / total)

    # ✅ Save model after each epoch
    model_path = f"model_epoch_{epoch+1}.pth"
    torch.save(model.state_dict(), model_path)
    print(f"✅ Model saved to {model_path}")

# 8. EVALUATION
model.eval()
correct = 0
total = 0
with torch.no_grad():
    for imgs, labels in test_loader:
        imgs, labels = imgs.to(device), labels.to(device)
        outputs = model(imgs)
        _, predicted = torch.max(outputs.data, 1)
        total += labels.size(0)
        correct += (predicted == labels).sum().item()

print(f"\n✅ Final Test Accuracy: {100 * correct / total:.2f}%")
