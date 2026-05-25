import yfinance as yf


def get_stock_data(ticker):
    data = yf.download(ticker, start="2020-01-01")
    return data
