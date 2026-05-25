from fastapi import APIRouter

from app.model.predict import predict_stock


router = APIRouter()


@router.get("/predict/{ticker}")
def predict(ticker: str):
    return predict_stock(ticker)
