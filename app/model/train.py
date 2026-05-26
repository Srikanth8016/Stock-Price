import os
import json
import numpy as np
from tensorflow.keras.layers import Dense, Dropout, LSTM
from tensorflow.keras.models import Sequential

try:
    import matplotlib
    matplotlib.use('Agg')
    import matplotlib.pyplot as plt
    HAS_MATPLOTLIB = True
except ImportError:
    HAS_MATPLOTLIB = False

from app.data.fetch_data import get_stock_data
from app.preprocessing.preprocess import create_sequences, preprocess_data, inverse_transform


def build_model(input_shape):
    model = Sequential()
    model.add(LSTM(64, return_sequences=True, input_shape=input_shape))
    model.add(Dropout(0.2))
    model.add(LSTM(64))
    model.add(Dropout(0.2))
    model.add(Dense(1))
    model.compile(optimizer="adam", loss="mean_squared_error")
    return model


def train_stock_model(ticker="AAPL", epochs=20, batch_size=32):
    print(f"\n--- Training Model for {ticker} ---")
    data = get_stock_data(ticker)
    
    if data.empty:
        print(f"No data found for {ticker}")
        return None

    scaled_data = preprocess_data(data)
    X, y = create_sequences(scaled_data)

    # Train/Test Split (80/20)
    split = int(0.8 * len(X))
    X_train, X_test = X[:split], X[split:]
    y_train, y_test = y[:split], y[split:]

    model = build_model((X_train.shape[1], 1))
    
    model.fit(
        X_train,
        y_train,
        epochs=epochs,
        batch_size=batch_size,
        validation_data=(X_test, y_test),
        verbose=1
    )

    # Save model dynamically
    model_path = f"app/model/{ticker}.h5"
    model.save(model_path)
    print(f"Saved model for {ticker} to {model_path}")

    # Evaluate
    predictions = model.predict(X_test)
    
    predictions_inv = inverse_transform(predictions)
    y_test_inv = inverse_transform(y_test.reshape(-1, 1))

    rmse = np.sqrt(np.mean((predictions_inv - y_test_inv)**2))
    mae = np.mean(np.abs(predictions_inv - y_test_inv))
    
    print(f"{ticker} - RMSE: {rmse:.2f}, MAE: {mae:.2f}")

    chart_path = None
    if HAS_MATPLOTLIB:
        os.makedirs("app/static", exist_ok=True)
        plt.figure(figsize=(10, 6))
        plt.plot(y_test_inv, color="blue", label="Actual Price")
        plt.plot(predictions_inv, color="red", linestyle="dashed", label="Predicted Price")
        plt.title(f"{ticker} Model Accuracy - Actual vs Predicted")
        plt.xlabel("Time (Test Set)")
        plt.ylabel("Price")
        plt.legend()
        chart_path = f"app/static/eval_{ticker}.png"
        plt.savefig(chart_path)
        plt.close()

    return {
        "ticker": ticker,
        "rmse": float(rmse),
        "mae": float(mae),
        "chart_path": chart_path
    }


def train_all_models():
    tickers = ["AAPL", "TSLA", "MSFT", "GOOGL", "NVDA", "META", "AMZN"]
    metrics_log = {}

    for t in tickers:
        metrics = train_stock_model(t, epochs=10, batch_size=32)
        if metrics:
            metrics_log[t] = metrics
    
    # Save metrics
    with open("app/model/metrics.json", "w") as f:
        json.dump(metrics_log, f, indent=4)
        
    print("\nAll models trained and metrics saved to metrics.json!")


if __name__ == "__main__":
    train_all_models()

