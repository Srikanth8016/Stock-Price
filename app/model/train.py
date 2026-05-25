from tensorflow.keras.layers import Dense, Dropout, LSTM
from tensorflow.keras.models import Sequential

from app.data.fetch_data import get_stock_data
from app.preprocessing.preprocess import create_sequences, preprocess_data


def build_model(input_shape):
    model = Sequential()

    model.add(
        LSTM(
            64,
            return_sequences=True,
            input_shape=input_shape,
        )
    )

    model.add(Dropout(0.2))

    model.add(LSTM(64))

    model.add(Dropout(0.2))

    model.add(Dense(1))

    model.compile(
        optimizer="adam",
        loss="mean_squared_error",
    )

    return model


def train_stock_model(ticker="AAPL", epochs=20, batch_size=32):
    data = get_stock_data(ticker)

    scaled_data = preprocess_data(data)

    X, y = create_sequences(scaled_data)

    model = build_model((X.shape[1], 1))

    model.fit(
        X,
        y,
        epochs=epochs,
        batch_size=batch_size,
    )

    model.save("app/model/lstm_model.h5")

    return model


if __name__ == "__main__":
    train_stock_model()
