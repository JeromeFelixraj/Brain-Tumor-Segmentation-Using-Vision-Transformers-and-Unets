import sys
import os
import torch
import cv2
import numpy as np
from PyQt5.QtWidgets import (
    QApplication, QLabel, QWidget, QVBoxLayout, QPushButton, 
    QFileDialog, QHBoxLayout, QMessageBox
)
from PyQt5.QtGui import QPixmap, QImage, QFont, QIcon
from PyQt5.QtCore import Qt
from main import UNet, IMAGE_SIZE, DEVICE, MODEL_DIR

class BrainTumorSegmentationApp(QWidget):
    def __init__(self):
        super().__init__()
        self.setWindowTitle("Brain Tumor Segmentation")
        self.setWindowIcon(QIcon("icon.png"))  # Add your icon file
        self.setStyleSheet("""
            background-color: #f5f5f5;
            QLabel {
                font-family: Arial;
            }
            QPushButton {
                background-color: #4CAF50;
                color: white;
                border: none;
                padding: 12px;
                font-size: 16px;
                border-radius: 5px;
            }
            QPushButton:hover {
                background-color: #45a049;
            }
        """)
        self.setFixedSize(1000, 850)  # Slightly larger window

        # Initialize UI components
        self.label_input = QLabel()
        self.label_mask = QLabel()
        self.label_overlay = QLabel()
        
        self.init_ui()
        self.load_model()

    def init_ui(self):
        main_layout = QVBoxLayout()
        main_layout.setContentsMargins(20, 20, 20, 20)
        main_layout.setSpacing(20)

        # Title
        title = QLabel("Brain Tumor Segmentation (UNet)")
        title.setFont(QFont("Arial", 20, QFont.Bold))
        title.setAlignment(Qt.AlignCenter)
        title.setStyleSheet("color: #333;")
        main_layout.addWidget(title)

        # Image display section
        img_layout = QHBoxLayout()
        img_layout.setSpacing(30)

        # Create image display containers
        input_container = self.create_image_label("Input MRI", self.label_input)
        mask_container = self.create_image_label("Tumor Mask", self.label_mask)
        overlay_container = self.create_image_label("Segmentation", self.label_overlay)

        img_layout.addLayout(input_container)
        img_layout.addLayout(mask_container)
        img_layout.addLayout(overlay_container)
        main_layout.addLayout(img_layout)

        # Control buttons
        btn_layout = QHBoxLayout()
        self.btn_load = QPushButton("📁 Load MRI Image")
        self.btn_load.setToolTip("Load a grayscale MRI image (JPG/PNG)")
        self.btn_load.clicked.connect(self.load_image)
        
        self.btn_clear = QPushButton("🔄 Clear")
        self.btn_clear.clicked.connect(self.clear_display)
        
        btn_layout.addWidget(self.btn_load)
        btn_layout.addWidget(self.btn_clear)
        main_layout.addLayout(btn_layout)

        # Status bar
        self.status_bar = QLabel("Ready to load MRI images")
        self.status_bar.setAlignment(Qt.AlignCenter)
        self.status_bar.setStyleSheet("color: #666; font-style: italic;")
        main_layout.addWidget(self.status_bar)

        self.setLayout(main_layout)

    def create_image_label(self, title, image_label):
        """Helper to create consistent image labels"""
        container = QVBoxLayout()
        title_label = QLabel(title)
        title_label.setAlignment(Qt.AlignCenter)
        title_label.setStyleSheet("font-weight: bold; margin-bottom: 5px;")
        
        image_label.setFixedSize(300, 300)
        image_label.setAlignment(Qt.AlignCenter)
        image_label.setStyleSheet("""
            border: 2px solid #ddd;
            background-color: white;
            padding: 5px;
        """)
        image_label.setText(title)  # Initial text
        
        container.addWidget(title_label)
        container.addWidget(image_label)
        return container

    def load_model(self):
        """Load the trained UNet model"""
        try:
            self.model = UNet().to(DEVICE)

            # --- Robust path resolution (fix for C: vs D:) ---
            base_dir = os.path.dirname(os.path.abspath(__file__))
            resolved_model_dir = MODEL_DIR if os.path.isabs(MODEL_DIR) else os.path.join(base_dir, MODEL_DIR)
            model_path = os.path.join(resolved_model_dir, "epoch_1.pth")

            # If not found, also try replacing C: with D:
            if not os.path.exists(model_path) and model_path.startswith("C:"):
                alt_path = "D:" + model_path[2:]
                if os.path.exists(alt_path):
                    model_path = alt_path
            # --------------------------------------------------

            if not os.path.exists(model_path):
                raise FileNotFoundError(f"Model file not found at {model_path}")
            
            self.model.load_state_dict(torch.load(model_path, map_location=DEVICE))
            self.model.eval()
            self.status_bar.setText("Model loaded successfully")
        except Exception as e:
            self.show_error(f"Failed to load model: {str(e)}")
            sys.exit(1)

    def load_image(self):
        """Load and process an MRI image"""
        img_path, _ = QFileDialog.getOpenFileName(
            self, 
            "Select MRI Image", 
            "", 
            "Images (*.png *.jpg *.jpeg *.bmp);;All Files (*)"
        )
        
        if not img_path:
            return

        try:
            # Load and validate image
            img = cv2.imread(img_path, cv2.IMREAD_GRAYSCALE)
            if img is None:
                raise ValueError("Failed to load image")
                
            if len(img.shape) != 2:
                raise ValueError("Please use grayscale images only")

            self.status_bar.setText("Processing image...")
            QApplication.processEvents()  # Update UI immediately

            # Preprocess
            img_resized = cv2.resize(img, (IMAGE_SIZE, IMAGE_SIZE))
            input_4ch = np.stack([img_resized] * 4, axis=0).astype(np.float32)
            input_tensor = torch.from_numpy(input_4ch).unsqueeze(0).to(DEVICE)
            input_tensor = (input_tensor - 0.5) / 0.5  # Normalize

            # Predict
            with torch.no_grad():
                output = self.model(input_tensor)
                pred_mask = torch.sigmoid(output).squeeze().cpu().numpy()
                binary_mask = (pred_mask > 0.5).astype(np.uint8) * 255

            # Create overlay
            input_rgb = cv2.cvtColor(img_resized, cv2.COLOR_GRAY2BGR)
            overlay = input_rgb.copy()
            overlay[binary_mask == 255] = [0, 0, 255]  # Red for tumor
            
            # Display results
            self.display_images(img_resized, binary_mask, overlay)
            self.status_bar.setText("Analysis complete")
            
        except Exception as e:
            self.show_error(f"Error processing image: {str(e)}")
            self.clear_display()

    def display_images(self, original, mask, overlay):
        """Display all three images with proper formatting"""
        def prepare_display(img):
            if len(img.shape) == 2:  # Grayscale
                img = cv2.cvtColor(img, cv2.COLOR_GRAY2BGR)
            img = cv2.resize(img, (300, 300))
            return QPixmap.fromImage(
                QImage(img.data, img.shape[1], img.shape[0], 
                       img.shape[1]*3, QImage.Format_RGB888)
            )

        self.label_input.setPixmap(prepare_display(original))
        self.label_mask.setPixmap(prepare_display(mask))
        
        # Enhance overlay visibility
        overlay = cv2.addWeighted(
            cv2.cvtColor(original, cv2.COLOR_GRAY2BGR), 0.7, 
            overlay, 0.3, 0
        )
        self.label_overlay.setPixmap(prepare_display(overlay))

    def clear_display(self):
        """Clear all image displays"""
        self.label_input.clear()
        self.label_mask.clear()
        self.label_overlay.clear()
        self.label_input.setText("Input MRI")
        self.label_mask.setText("Tumor Mask")
        self.label_overlay.setText("Segmentation")
        self.status_bar.setText("Ready to load MRI images")

    def show_error(self, message):
        """Show error message dialog"""
        QMessageBox.critical(
            self, 
            "Error", 
            message, 
            QMessageBox.Ok
        )
        self.status_bar.setText("Error occurred - " + message)

if __name__ == "__main__":
    app = QApplication(sys.argv)
    app.setStyle('Fusion')  # Modern style
    
    # Set application font
    font = QFont("Arial", 10)
    app.setFont(font)
    
    window = BrainTumorSegmentationApp()
    window.show()
    sys.exit(app.exec_())
