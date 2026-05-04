# PharmaCast – LSTM Demand Prediction Web App

## How to Run

1. **Unzip** this folder anywhere on your computer
2. **Open** `index.html` in Chrome or Firefox (double-click it)
3. **Upload** your `pharmacy_sales_data.csv`
4. **Select** a medicine and configure the model settings
5. **Click** ▶ Run LSTM Prediction
6. **Download** the forecast CSV or report

## Required CSV Columns
| Column       | Description                      |
|------------- |----------------------------------|
| Date         | Transaction date (YYYY-MM-DD)    |
| MedicineName | Name of the medicine             |
| QuantitySold | Units sold (target variable)     |

Extra columns (Price, Stock, etc.) are ignored automatically.

## Features
- 🧠 Real LSTM model runs in the browser via TensorFlow.js
- 📊 3 interactive charts (Actual vs Predicted, Loss, Forecast)
- ⚙️ Configurable: lookback window, epochs, units, forecast days
- ⬇️ Download forecast as CSV or text report
- 🌐 No server needed — 100% offline capable

## Notes
- More data = better accuracy (aim for 60+ days per medicine)
- Suggested Stock = Predicted Qty × 1.2 (20% buffer)
- Works best in Chrome or Edge
