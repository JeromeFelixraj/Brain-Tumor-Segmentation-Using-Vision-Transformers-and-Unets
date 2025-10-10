# Brain-Tumor-Classification-Using-Vision-Transformers-and-CNN-Architectures
Project Summary  This project implements a deep learning pipeline for brain tumor classification using a hybrid Vision Transformer (ViT) and Convolutional Neural Network (CNN) approach. The model is fine-tuned on a Kaggle brain tumor MRI dataset, aiming to accurately classify MRI scans into distinct tumor categories.
Objective

Accurate and automated brain tumor classification plays a critical role in medical diagnostics, enabling early detection and improved treatment planning. Traditional CNN architectures like ResNet and DenseNet perform well on image recognition tasks but often struggle with capturing long-range dependencies across MRI scans.
Vision Transformers (ViT) address this limitation through self-attention mechanisms that capture global spatial relationships. This project integrates both approaches, resulting in a hybrid model that leverages:

CNN layers for fine-grained spatial feature extraction

Vision Transformer blocks for contextual understanding across the full image

Source: Kaggle — Brain Tumor MRI Classification Dataset

Classes:

Glioma Tumor

Meningioma Tumor

Pituitary Tumor

No Tumor

Data Type: T1-weighted MRI slices (grayscale or RGB depending on preprocessing)

Split: Typically 70% training / 15% validation / 15% test

Size: ~more than 10,000 images 
Training and Fine-Tuning

Framework: PyTorch / TensorFlow (depending on your implementation).

Pretrained weights: Models initialized with ImageNet pretraining for faster convergence.

Loss Function: Cross-Entropy Loss (multi-class classification).

Optimizer: AdamW / Adam with weight decay.

Learning Rate Schedule: Cosine Annealing or StepLR.

Batch Size: Typically 16–64 depending on GPU memory.

Epochs: 50–100, with early stopping based on validation accuracy.
