import pandas as pd
import numpy as np
import os
from sklearn.preprocessing import LabelEncoder, MinMaxScaler
from sklearn.metrics import mean_absolute_error, r2_score
from xgboost import XGBRegressor
try:
    from tensorflow.keras.models import Sequential
    from tensorflow.keras.layers import LSTM, Dense, Dropout
    from tensorflow.keras.optimizers import Adam
    HAS_TENSORFLOW = True
except ImportError:
    HAS_TENSORFLOW = False
    print("Warning: TensorFlow not found. LSTM model will be disabled.")

import warnings

warnings.filterwarnings('ignore')

class Forecaster:
    def __init__(self, data_path, facility_type='library'):
        self.data_path = data_path
        self.facility_type = facility_type
        self.model_xgb = None
        self.model_lstm = None
        self.scaler = MinMaxScaler()
        self.encoders = {}
        self.df_test_raw = None
        self.final_preds = None
        self.features = []
        
    def load_and_preprocess(self):
        print(f"Loading dataset: {self.data_path}")
        df = pd.read_csv(self.data_path)
        
        # Ensure Date is datetime and sorted
        df['Date'] = pd.to_datetime(df['Date'], dayfirst=True)
        df = df.sort_values('Date').reset_index(drop=True)
        
        if 'Festive_Day' in df.columns:
            df['Festive_Day'] = df['Festive_Day'].fillna('None')
        
        # Split
        train_split = 0.8
        split_idx = int(len(df) * train_split)
        df_train = df.iloc[:split_idx]
        df_test = df.iloc[split_idx:]
        self.df_test_raw = df_test.copy()
        
        # Preprocess
        df_train_proc, self.encoders = self._preprocess_features(df_train)
        df_test_proc, _ = self._preprocess_features(df_test, le_dict=self.encoders)
        
        # Select Features
        potential_features = ['Day_of_Week', 'Weather', 'Menu_Item', 'Festive_Day', 
                              'Hour_sin', 'Hour_cos', 'Occupancy_Lag_1', 'Occupancy_Rolling_3', 'Weather_Menu']
        self.features = [f for f in potential_features if f in df_train_proc.columns]
        
        X_train = df_train_proc[self.features].values
        y_train = df_train_proc['Occupancy'].values
        X_test = df_test_proc[self.features].values
        y_test = df_test_proc['Occupancy'].values
        
        # Scale
        X_train_scaled = self.scaler.fit_transform(X_train)
        X_test_scaled = self.scaler.transform(X_test)
        
        return X_train, y_train, X_test, y_test, X_train_scaled, X_test_scaled

    def _preprocess_features(self, df, le_dict=None):
        df = df.copy()
        
        # Cyclical Time Encoding
        if 'Hour' in df.columns:
            df['Hour_sin'] = np.sin(2 * np.pi * df['Hour']/23.0)
            df['Hour_cos'] = np.cos(2 * np.pi * df['Hour']/23.0)
        
        # Dynamic Interaction
        cols_to_encode = []
        if 'Menu_Item' in df.columns:
            if 'Weather' in df.columns:
                 df['Weather_Menu'] = df['Weather'].astype(str) + "_" + df['Menu_Item'].astype(str)
                 cols_to_encode = ['Day_of_Week', 'Weather', 'Menu_Item', 'Festive_Day', 'Weather_Menu']
        else:
             cols_to_encode = ['Day_of_Week', 'Weather', 'Festive_Day']
        
        # Filter cols that actually exist
        cols_to_encode = [c for c in cols_to_encode if c in df.columns]

        # Lag Features
        if 'Occupancy' in df.columns:
            df['Occupancy_Lag_1'] = df['Occupancy'].shift(1).fillna(method='bfill')
            df['Occupancy_Rolling_3'] = df['Occupancy'].shift(1).rolling(window=3).mean().fillna(method='bfill')

        # Label Encoding
        if le_dict is None:
            le_dict = {}
            for col in cols_to_encode:
                le = LabelEncoder()
                df[col] = le.fit_transform(df[col].astype(str))
                le_dict[col] = le
        else:
            for col in cols_to_encode:
                if col in le_dict:
                    le = le_dict[col]
                    # Handle unseen labels
                    df[col] = df[col].astype(str).apply(lambda x: x if x in le.classes_ else le.classes_[0])
                    df[col] = le.transform(df[col])
                
        return df, le_dict

    def train(self):
        X_train, y_train, X_test, y_test, X_train_scaled, X_test_scaled = self.load_and_preprocess()
        
        # XGBoost
        print(f"Training XGBoost for {self.facility_type}...")
        self.model_xgb = XGBRegressor(n_estimators=1000, learning_rate=0.01, max_depth=7, subsample=0.8, colsample_bytree=0.8)
        self.model_xgb.fit(X_train, y_train)
        xgb_pred = self.model_xgb.predict(X_test)
        
        # LSTM
        lstm_pred = np.zeros_like(xgb_pred)
        if HAS_TENSORFLOW:
            print(f"Training LSTM for {self.facility_type}...")
            X_train_lstm = X_train_scaled.reshape((X_train_scaled.shape[0], 1, X_train_scaled.shape[1]))
            X_test_lstm = X_test_scaled.reshape((X_test_scaled.shape[0], 1, X_test_scaled.shape[1]))
            
            self.model_lstm = Sequential([
                LSTM(50, activation='relu', input_shape=(1, X_train_scaled.shape[1]), return_sequences=False), # Simplified for speed
                Dense(1)
            ])
            self.model_lstm.compile(optimizer=Adam(learning_rate=0.001), loss='mse')
            self.model_lstm.fit(X_train_lstm, y_train, epochs=10, batch_size=16, verbose=0) # Reduced epochs for prototype speed
            lstm_pred = self.model_lstm.predict(X_test_lstm).flatten()
        else:
            print("Skipping LSTM (TensorFlow not installed). Using XGBoost only.")
            lstm_pred = xgb_pred # Fallback to XGBoost predictions for the ensemble component
        
        # Ensemble
        if HAS_TENSORFLOW:
            self.final_preds = (xgb_pred * 0.7) + (lstm_pred * 0.3)
        else:
            self.final_preds = xgb_pred
            
        self.final_preds = np.maximum(0, self.final_preds) # Ensure no negative occupancy
        
        mae = mean_absolute_error(y_test, self.final_preds)
        print(f"Model trained. MAE: {mae:.2f}")

    def get_dashboard_stats(self):
        """
        Returns a dictionary with KPIs, Chart Data, and Recommendations.
        """
        weekly_data = self.get_weekly_forecast()
        
        # Simulated "Live" Stats based on the latest prediction or average
        if self.final_preds is not None and len(self.final_preds) > 0:
            avg_occupancy = int(np.mean(self.final_preds))
            current_occupancy = int(self.final_preds[-1]) # Last predicted value as "current"
            
            # Trend Logic
            trend = "neutral"
            trend_label = "Stable"
            if current_occupancy > avg_occupancy + 10:
                trend = "up"
                trend_label = "Rising Fast"
            elif current_occupancy < avg_occupancy - 10:
                trend = "down"
                trend_label = "Dropping"
            
            # Resource Logic
            resource_status = "Available"
            resource_trend = "up"
            if current_occupancy > 80:
                resource_status = "Critical Low"
                resource_trend = "down"
            elif current_occupancy > 50:
                resource_status = "Moderate"
                resource_trend = "neutral"
                
            # Recommendations Logic
            recommendations = []
            if current_occupancy > 85:
                recommendations.append({"type": "high", "title": "High Demand", "message": f"{self.facility_type.capitalize()} is busy. " + ("Level 3 North Wing is only 40% full." if self.facility_type == 'library' else "Outdoor seating has space.")})
                if self.facility_type == 'library':
                    recommendations.append({"type": "info", "title": "Quiet Zone", "message": "Quiet Zone full. Try the collaboratory."})
                else:
                    recommendations.append({"type": "info", "title": "Seating", "message": "Main hall full. Grab-and-go recommended."})
            elif current_occupancy < 30:
                recommendations.append({"type": "success", "title": "Great Time", "message": f"Perfect time to visit. " + ("All quiet zones open." if self.facility_type=='library' else "No queues at counter.")})
            else:
                recommendations.append({"type": "info", "title": "Status", "message": f"Normal flow. " + ("Group rooms available." if self.facility_type=='library' else "Short wait times.")})

                
            # Peak Hour Calculation
            peak_hour_idx = np.argmax(self.final_preds)
            best_time_idx = np.argmin(self.final_preds)
            
            # Helper to format time
            def format_hour(idx):
                if 'Hour' in self.df_test_raw.columns:
                    row = self.df_test_raw.iloc[idx]
                    val = int(row['Hour'])
                    suffix = "AM" if val < 12 else "PM"
                    disp = val if val <= 12 else val - 12
                    if disp == 0: disp = 12
                    return f"{disp}:00 {suffix}"
                return "Unknown"

            peak_time_str = format_hour(peak_hour_idx)
            best_time_str = format_hour(best_time_idx) if peak_hour_idx != best_time_idx else "Now"

            return {
                "kpis": [
                    { 
                        "title": "Predicted Occupancy", 
                        "value": f"{current_occupancy}%", 
                        "trend": trend, 
                        "trendLabel": trend_label,
                        "icon": "👥" 
                    },
                    { 
                        "title": "Resource Availability", 
                        "value": resource_status, 
                        "trend": resource_trend, 
                        "trendLabel": "vs. Avg",
                        "icon": "💻" if self.facility_type == 'library' else "🍽️"
                    },
                    { 
                        "title": "Peak Hour", 
                        "value": peak_time_str, 
                        "trend": "neutral", 
                        "trendLabel": "Expected Today",
                        "icon": "⏰"
                    },
                     { 
                        "title": "Best Time to Visit", 
                        "value": best_time_str, 
                        "trend": "success", 
                        "trendLabel": "Lowest Traffic",
                        "icon": "✨"
                    },
                ],
                "chart": weekly_data,
                "hourly_chart": self.get_hourly_forecast(),
                "recommendations": recommendations,
                "raw_occupancy": current_occupancy
            }
        
        return None

    def get_weekly_forecast(self):
        # Aggregate the test predictions by day of week to simulate a weekly forecast
        if self.final_preds is None:
            return {"labels": [], "data": []}
            
        results = self.df_test_raw.copy()
        results['Predicted'] = self.final_preds
        
        # simple aggregation: get average predicted occupancy per day name
        # Order: Mon -> Sun
        days_order = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
        
        weekly_avg = results.groupby('Day_of_Week')['Predicted'].mean()
        
        data = []
        labels = []
        for day in days_order:
            val = weekly_avg.get(day, 0)
            labels.append(day[:3]) # Mon, Tue, etc.
            data.append(int(val))
            
        return {"labels": labels, "data": data}

    def get_hourly_forecast(self):
        # Aggregate predictions by Hour for the "Current Day" (simulated)
        if self.final_preds is None:
            return {"labels": [], "data": []}

        results = self.df_test_raw.copy()
        results['Predicted'] = self.final_preds
        
        # Determine "Current Day" based on the last row of data to simulate "Now"
        # Let's assume the "current day" is the day of the last data point
        last_date = results.iloc[-1]['Date']
        current_day_name = last_date.day_name()
        
        # Filter for this specific day of week in the test set
        day_data = results[results['Day_of_Week'] == current_day_name]
        
        if day_data.empty:
            # Fallback to all data if specific day empty
            day_data = results
            
        # Group by Hour
        hourly_avg = day_data.groupby('Hour')['Predicted'].mean()
        
        # Sort hours 8 to 20 (typical operating hours)
        hours = sorted(hourly_avg.index)
        
        labels = []
        data = []
        for h in hours:
            suffix = "AM" if h < 12 else "PM"
            disp_hour = h if h <= 12 else h - 12
            if disp_hour == 0: disp_hour = 12
            labels.append(f"{disp_hour}{suffix}")
            data.append(int(hourly_avg[h]))
            
        return {"labels": labels, "data": data}
