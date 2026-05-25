import numpy as np
from sklearn.preprocessing import MinMaxScaler


scaler = MinMaxScaler(feature_range=(0, 1))


def preprocess_data(data):
    close_prices = data["Close"].values
    close_prices = close_prices.reshape(-1, 1)

    scaled_data = scaler.fit_transform(close_prices)

    return scaled_data


def create_sequences(data, seq_length=60):
    X = []
    y = []

    for i in range(seq_length, len(data)):
        X.append(data[i - seq_length : i])
        y.append(data[i])

    X = np.array(X)
    y = np.array(y)

    return X, y


def inverse_transform(scaled_value):
    return scaler.inverse_transform(scaled_value)
