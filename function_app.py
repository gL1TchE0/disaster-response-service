import azure.functions as func
import json
import logging
import joblib
import os

app = func.FunctionApp(http_auth_level=func.AuthLevel.ANONYMOUS)

# Load the ML model once at startup (cold start)
MODEL_PATH = os.path.join(os.path.dirname(__file__), "model.pkl")
artifact = joblib.load(MODEL_PATH)
model = artifact["model"]
rainfall_encoder = artifact["rainfall_encoder"]
population_encoder = artifact["population_encoder"]


@app.route(route="predict_disaster", methods=["POST", "OPTIONS"])
@app.service_bus_queue_output(
    arg_name="sbmessage",
    connection="ServiceBusConnection",
    queue_name="disasterqueue"
)
def predict_disaster(req: func.HttpRequest, sbmessage: func.Out[str]) -> func.HttpResponse:
    logging.info('Disaster prediction function triggered.')

    # Handle CORS preflight
    if req.method == "OPTIONS":
        return func.HttpResponse(
            status_code=200,
            headers={
                "Access-Control-Allow-Origin": "*",
                "Access-Control-Allow-Methods": "POST, OPTIONS",
                "Access-Control-Allow-Headers": "Content-Type",
            }
        )

    try:
        data = req.get_json()

        water_level = float(data["water_level"])
        rainfall = data["rainfall"]
        population = data["population_density"]

        # Encode categorical features using the saved encoders
        rainfall_encoded = rainfall_encoder.transform([rainfall])[0]
        population_encoded = population_encoder.transform([population])[0]

        # Predict using the ML model
        features = [[water_level, rainfall_encoded, population_encoded]]
        prediction = model.predict(features)[0]

        result = {
            "prediction": prediction
        }

        # Send message to Service Bus queue (triggers Logic App)
        sb_message = {
            "water_level": water_level,
            "rainfall": rainfall,
            "population_density": population,
            "prediction": prediction
        }
        sbmessage.set(json.dumps(sb_message))

        logging.info(f'Prediction: {prediction} — message sent to Service Bus.')

        return func.HttpResponse(
            json.dumps(result),
            mimetype="application/json",
            status_code=200,
            headers={
                "Access-Control-Allow-Origin": "*",
            }
        )

    except Exception as e:
        logging.error(f'Error: {str(e)}')
        return func.HttpResponse(
            str(e),
            status_code=400,
            headers={
                "Access-Control-Allow-Origin": "*",
            }
        )


@app.route(route="predict_only", methods=["POST"])
def predict_only(req: func.HttpRequest) -> func.HttpResponse:
    """Prediction endpoint WITHOUT Service Bus — for Logic App to call."""
    logging.info('predict_only triggered (no Service Bus).')

    try:
        data = req.get_json()

        water_level = float(data["water_level"])
        rainfall = data["rainfall"]
        population = data["population_density"]

        rainfall_encoded = rainfall_encoder.transform([rainfall])[0]
        population_encoded = population_encoder.transform([population])[0]

        features = [[water_level, rainfall_encoded, population_encoded]]
        prediction = model.predict(features)[0]

        result = {"prediction": prediction}

        return func.HttpResponse(
            json.dumps(result),
            mimetype="application/json",
            status_code=200
        )

    except Exception as e:
        logging.error(f'Error: {str(e)}')
        return func.HttpResponse(str(e), status_code=400)