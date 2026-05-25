# Stock Price Forecasting

A Python project for fetching stock market data, preprocessing close prices, training an LSTM model, and exposing predictions with FastAPI.

## Project Structure

```text
stock-price-forecasting/
|-- app/
|   |-- main.py
|   |-- data/
|   |   `-- fetch_data.py
|   |-- preprocessing/
|   |   `-- preprocess.py
|   |-- model/
|   |   |-- train.py
|   |   |-- predict.py
|   |   `-- lstm_model.h5
|   `-- routes/
|       `-- prediction.py
|-- requirements.txt
`-- README.md
```

## Setup

Use Python 3.10, 3.11, 3.12, or 3.13 for TensorFlow. Python 3.14 is not currently supported by TensorFlow wheels on Windows.

```bash
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
```

## Fetch Stock Data

```python
from app.data.fetch_data import get_stock_data

data = get_stock_data("AAPL")
print(data.head())
```

## Train the Model

```bash
python -m app.model.train
```

This saves the trained model to:

```text
app/model/lstm_model.h5
```

## Run the API

```bash
uvicorn app.main:app --reload
```

Prediction endpoint:

```text
http://127.0.0.1:8000/predict/AAPL
```
