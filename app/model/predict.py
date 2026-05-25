import numpy as np
from tensorflow.keras.models import load_model

from app.data.fetch_data import get_stock_data
from app.preprocessing.preprocess import inverse_transform, preprocess_data


def predict_stock(ticker):
    model = load_model("app/model/lstm_model.h5")

    data = get_stock_data(ticker)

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

    return {
        "ticker": ticker.upper(),
        "current_price": float(current_price),
        "predicted_price": float(predicted_price),
        "change": float(change),
        "change_percent": float(change_percent),
        "historical_dates": dates,
        "historical_prices": prices
    }

