from forecasting import Forecaster
import os

# Adjust path to where data is
data_path = "data/Library_Data_Polished.csv" 
# Note: running from backend dir

if not os.path.exists(data_path):
    print(f"Error: {data_path} not found. CWD: {os.getcwd()}")
else:
    print("Initializing Library Forecaster...")
    forecaster = Forecaster(data_path, 'library')
    forecaster.train()
    
    print("Getting Stats...")
    stats = forecaster.get_dashboard_stats()
    print("Stats Keys:", stats.keys())
    print("KPIs:", stats['kpis'])
    print("Recommendations:", stats['recommendations'])
    print("Forecast Data Length:", len(stats['chart']['data']))
