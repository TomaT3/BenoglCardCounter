# Dockerfile for TensorFlow.js conversion (Python 3.8, TF 2.8, TFJS 3.20)

FROM python:3.8-slim

WORKDIR /workspace

# Install system dependencies
RUN apt-get update && apt-get install -y build-essential && rm -rf /var/lib/apt/lists/*

# Install Python dependencies
RUN pip install --no-cache-dir tensorflow==2.8.0 tensorflowjs==3.20.0 numpy==1.24.3 h5py

# Copy model file into container
COPY model.h5 /workspace/model.h5

# Default command: convert model
CMD ["tensorflowjs_converter", "--input_format=keras", "model.h5", "tfjs_model"]
