from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import os
from forecasting import Forecaster
import asyncio

app = FastAPI()

# Enable CORS for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In production, specify the frontend URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global instances
library_forecaster = None
cafeteria_forecaster = None

@app.on_event("startup")
async def startup_event():
    global library_forecaster, cafeteria_forecaster
    
    # Paths to data
    base_dir = os.path.dirname(os.path.abspath(__file__))
    data_dir = os.path.join(base_dir, "data")
    
    lib_path = os.path.join(data_dir, "Library_Data_Polished.csv")
    caf_path = os.path.join(data_dir, "Cafeteria_Data_Polished.csv")
    
    # Initialize and Train (async to not block if possible, but for startup strictness we do sync)
    print("Initializing Forecast Models...")
    
    if os.path.exists(lib_path):
        library_forecaster = Forecaster(lib_path, 'library')
        library_forecaster.train()
    else:
        print(f"Warning: Library data not found at {lib_path}")
        
    if os.path.exists(caf_path):
        cafeteria_forecaster = Forecaster(caf_path, 'cafeteria')
        cafeteria_forecaster.train()
    else:
        print(f"Warning: Cafeteria data not found at {caf_path}")

@app.get("/")
def read_root():
    return {"message": "CampusFlow Backend is running"}

@app.get("/forecast/library")
def get_library_forecast():
    if library_forecaster:
        return library_forecaster.get_dashboard_stats()
    return {}

from pydantic import BaseModel

class ChatRequest(BaseModel):
    message: str

import sqlite3
from passlib.context import CryptContext

# --- AUTH & DATABASE SETUP ---
# Switching to pbkdf2_sha256 to avoid bcrypt's 72-byte limit and Windows build issues
pwd_context = CryptContext(schemes=["pbkdf2_sha256"], deprecated="auto")
DB_NAME = "users.db"

def init_db():
    conn = sqlite3.connect(DB_NAME)
    c = conn.cursor()
    c.execute('''CREATE TABLE IF NOT EXISTS users 
                 (email TEXT PRIMARY KEY, hashed_password TEXT)''')
    conn.commit()
    conn.close()

init_db() # Run on startup

def verify_password(plain_password, hashed_password):
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password):
    return pwd_context.hash(password)

class LoginRequest(BaseModel):
    email: str
    password: str

@app.post("/register")
def register_endpoint(request: LoginRequest):
    try:
        conn = sqlite3.connect(DB_NAME)
        c = conn.cursor()
        hashed_pw = get_password_hash(request.password)
        c.execute("INSERT INTO users (email, hashed_password) VALUES (?, ?)", (request.email, hashed_pw))
        conn.commit()
        return {"success": True, "message": "User registered successfully"}
    except sqlite3.IntegrityError:
        return {"success": False, "message": "Email already exists"}
    except Exception as e:
        return {"success": False, "message": str(e)}
    finally:
        conn.close()

@app.post("/login")
def login_endpoint(request: LoginRequest):
    conn = sqlite3.connect(DB_NAME)
    c = conn.cursor()
    c.execute("SELECT hashed_password FROM users WHERE email=?", (request.email,))
    row = c.fetchone()
    conn.close()
    
    if row and verify_password(request.password, row[0]):
        return {"success": True, "token": f"token-for-{request.email}"}
    
    return {"success": False, "message": "Invalid credentials"}

@app.post("/chat")
def chat_endpoint(request: ChatRequest):
    msg = request.message.lower()
    
    # Determine Facility
    facility = None
    if "library" in msg or "books" in msg or "study" in msg:
        facility = library_forecaster
    elif "cafeteria" in msg or "food" in msg or "eat" in msg or "lunch" in msg:
        facility = cafeteria_forecaster
        
    # Determine Intent
    if "hello" in msg or "hi" in msg:
        return {"reply": "Hello! I can help you with Library occupancy and Cafeteria wait times."}
        
    if facility:
        stats = facility.get_dashboard_stats()
        # stats structure: { "kpis": [...], "recommendations": [...] }
        
        # Intent: Best Time
        if "best time" in msg or "when" in msg:
            best_time = stats['kpis'][3]['value'] # Index 3 is Best Time
            return {"reply": f"The best time to visit the {facility.facility_type} is around {best_time}."}
            
        # Intent: Status/Busy
        curr_val = stats['kpis'][0]['value']
        rec_msg = stats['recommendations'][0]['message']
        return {"reply": f"Current {facility.facility_type} status: {curr_val}. {rec_msg}"}
        
    return {"reply": "I'm not sure. Try asking 'Is the library busy?' or 'Best time for cafeteria'."}

@app.get("/forecast/cafeteria")
def get_cafeteria_forecast():
    if cafeteria_forecaster:
        return cafeteria_forecaster.get_dashboard_stats()
    return {}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
