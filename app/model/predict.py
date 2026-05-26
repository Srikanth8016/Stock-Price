import numpy as np
import pandas as pd
import os
from tensorflow.keras.models import load_model
from fastapi import HTTPException

from app.data.fetch_data import get_stock_data
from app.preprocessing.preprocess import inverse_transform, preprocess_data


def predict_stock(ticker):
    ticker = ticker.upper()
    model_path = f"app/model/{ticker}.h5"
    
    if not os.path.exists(model_path):
        raise HTTPException(status_code=404, detail=f"Model for '{ticker}' is not trained yet. Try AAPL, TSLA, MSFT, GOOGL, NVDA, META, or AMZN.")

    model = load_model(model_path)

    data = get_stock_data(ticker)
    
    if data is None or data.empty or 'Close' not in data.columns or len(data['Close'].dropna()) < 60:
        raise HTTPException(status_code=404, detail=f"Stock ticker '{ticker}' not found or insufficient data (minimum 60 days required).")

    scaled_data = preprocess_data(data)

    last_60 = scaled_data[-60:]

    X_test = np.array([last_60])

    prediction = model.predict(X_test)

    prediction = inverse_transform(prediction)

    predicted_price = prediction[0][0]

    # Get last 100 days of actual historical prices and dates for the chart
    history_data = data.tail(100)
    dates = history_data.index.strftime('%Y-%m-%d').tolist()
    prices = history_data['Close'].values.flatten().tolist()

    current_price = prices[-1]
    change = float(predicted_price) - current_price
    change_percent = (change / current_price) * 100

    # Phase 2 Technical Indicators
    # 1. Volume
    try:
        vol_val = data['Volume'].iloc[-1]
        volume = float(np.ravel(vol_val)[0])
    except:
        volume = 0.0

    # 2. SMA (50)
    sma_val = data['Close'].rolling(window=50).mean().iloc[-1]
    sma_50 = float(np.ravel(sma_val)[0])
    if np.isnan(sma_50): sma_50 = current_price # Fallback

    # 3. EMA (20)
    ema_val = data['Close'].ewm(span=20, adjust=False).mean().iloc[-1]
    ema_20 = float(np.ravel(ema_val)[0])

    # 4. RSI (14)
    delta = data['Close'].diff()
    gain = delta.where(delta > 0, 0)
    loss = -delta.where(delta < 0, 0)
    avg_gain = gain.ewm(alpha=1/14, adjust=False).mean()
    avg_loss = loss.ewm(alpha=1/14, adjust=False).mean()
    rs = avg_gain / avg_loss
    rsi = 100 - (100 / (1 + rs))
    rsi_val = rsi.iloc[-1]
    rsi_14 = float(np.ravel(rsi_val)[0])
    if np.isnan(rsi_14): rsi_14 = 50.0 # Fallback

    # 5. MACD (12, 26)
    short_ema = data['Close'].ewm(span=12, adjust=False).mean()
    long_ema = data['Close'].ewm(span=26, adjust=False).mean()
    macd_val = (short_ema - long_ema).iloc[-1]
    macd = float(np.ravel(macd_val)[0])
    if np.isnan(macd): macd = 0.0

    return {
        "ticker": ticker.upper(),
        "current_price": float(current_price),
        "predicted_price": float(predicted_price),
        "change": float(change),
        "change_percent": float(change_percent),
        "historical_dates": dates,
        "historical_prices": prices,
        "volume": volume,
        "sma": sma_50,
        "ema": ema_20,
        "rsi": rsi_14,
        "macd": macd
    }


