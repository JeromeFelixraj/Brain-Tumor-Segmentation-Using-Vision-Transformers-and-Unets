import sys
import os
import torch
import torch.nn as nn
import torchvision.models as models
from torchvision import transforms
from PIL import Image
from PyQt5.QtWidgets import (
    QApplication, QWidget, QLabel, QVBoxLayout, QMessageBox, QFileDialog
)
from PyQt5.QtCore import Qt
from PyQt5.QtGui import QDragEnterEvent, QDropEvent

# ===== MODEL DEFINITION =====
class HybridModel(nn.Module):
    def __init__(self, num_classes=4):
        super().__init__()

        # Load Swin V2 Tiny without pretrained weights
        self.backbone = models.swin_v2_t(weights=None)
        self.backbone.head = nn.Identity()

        # CNN branch
        self.cnn = nn.Sequential(
            nn.Conv2d(3, 16, kernel_size=3, padding=1),
            nn.ReLU(),
            nn.MaxPool2d(2),
            nn.Conv2d(16, 32, kernel_size=3, padding=1),
            nn.ReLU(),
            nn.MaxPool2d(2),
            nn.Conv2d(32, 64, kernel_size=3, padding=1),
            nn.ReLU(),
            nn.AdaptiveAvgPool2d((1, 1))
        )

        # Feature size calculation
        with torch.no_grad():
            dummy = torch.zeros(1, 3, 224, 224)
            swin_features = self.backbone(dummy).shape[1]
            cnn_features = self.cnn(dummy).view(1, -1).shape[1]
            self.total_features = swin_features + cnn_features

        # Final classifier
        self.fc = nn.Sequential(
            nn.Linear(self.total_features, 512),
            nn.ReLU(),
            nn.Dropout(0.3),
            nn.Linear(512, num_classes)
        )

    def forward(self, x):
        swin_out = self.backbone(x)
        cnn_out = self.cnn(x).view(x.size(0), -1)
        combined = torch.cat((swin_out, cnn_out), dim=1)
        return self.fc(combined)

# ===== MODEL LOADING =====
device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
model = HybridModel(num_classes=4).to(device)

# Path fix for PyInstaller .exe and normal run
if getattr(sys, 'frozen', False):
    base_path = sys._MEIPASS
    script_dir = os.path.dirname(sys.executable)
else:
    script_dir = os.path.dirname(os.path.abspath(__file__))

model_path = os.path.join(script_dir, "model", "model_epoch_5.pth")

try:
    state_dict = torch.load(model_path, map_location=device)
    if all(k.startswith('module.') for k in state_dict.keys()):
        state_dict = {k.replace('module.', ''): v for k, v in state_dict.items()}
    model.load_state_dict(state_dict)
    model.eval()
except Exception as e:
    QMessageBox.critical(None, "Model Load Error", f"Could not load model:\n{str(e)}")
    sys.exit(1)

# ===== IMAGE TRANSFORM =====
transform = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor()
])
class_names = ['Glioma', 'Meningioma', 'No Tumor', 'Pituitary']

# ===== PREDICTION FUNCTION =====
def predict(image_path):
    try:
        image = Image.open(image_path).convert("RGB")
        input_tensor = transform(image).unsqueeze(0).to(device)
        with torch.no_grad():
            outputs = model(input_tensor)
            probs = torch.softmax(outputs, dim=1)
            conf, predicted = torch.max(probs, 1)
            return class_names[predicted.item()], conf.item()
    except Exception as e:
        raise RuntimeError(f"Prediction failed:\n{str(e)}")

# ===== GUI APP =====
class BrainTumorApp(QWidget):
    def __init__(self):
        super().__init__()
        self.setWindowTitle("Brain Tumor Detector - Swin V2 + CNN")
        self.setFixedSize(400, 400)
        self.setAcceptDrops(True)

        self.label = QLabel("Click or Drop MRI Image Here", self)
        self.label.setAlignment(Qt.AlignCenter)
        self.label.setStyleSheet("""
            QLabel {
                border: 3px dashed #aaa;
                font-size: 16px;
                padding: 40px;
                color: #555;
                background-color: #f9f9f9;
            }
        """)

        layout = QVBoxLayout()
        layout.addWidget(self.label)
        self.setLayout(layout)

        self.label.mousePressEvent = self.select_file

    def select_file(self, event):
        path, _ = QFileDialog.getOpenFileName(
            self, "Select MRI Image", "", "Images (*.png *.jpg *.jpeg)"
        )
        if path:
            self.process_image(path)

    def dragEnterEvent(self, event: QDragEnterEvent):
        if event.mimeData().hasUrls():
            event.acceptProposedAction()

    def dropEvent(self, event: QDropEvent):
        path = event.mimeData().urls()[0].toLocalFile()
        self.process_image(path)

    def process_image(self, path):
        try:
            pred, conf = predict(path)
            QMessageBox.information(
                self, "Prediction Result",
                f"<b>Prediction:</b> {pred}<br><b>Confidence:</b> {conf:.2%}"
            )
        except Exception as e:
            QMessageBox.critical(self, "Error", str(e))

# ===== MAIN EXECUTION =====
if __name__ == "__main__":
    app = QApplication(sys.argv)
    window = BrainTumorApp()
    window.show()
    sys.exit(app.exec_())
